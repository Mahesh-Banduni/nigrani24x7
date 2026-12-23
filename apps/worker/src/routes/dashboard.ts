import { Hono } from "hono";
import { and, desc, eq, gte, inArray, ne, sql } from "drizzle-orm";
import {
  createHttpDb,
  monitors,
  incidents,
  monitorChecks,
  cronHeartbeats,
  schedulerRuns,
} from "@nigrani24x7/db";
import type { AppEnv } from "../env.js";
import {
  buildTimeSeries,
  computeLatencyHistogram,
  computePercentiles,
  computeStatusCodeBreakdown,
  resolveAnalyticsRange,
} from "../lib/analytics.js";
import { dashboardCache } from "../lib/cache.js";
import { requireAuth } from "../middleware/auth.js";
import { requireOrgAccess } from "../middleware/org.js";

export const dashboardRoutes = new Hono<AppEnv>();

dashboardRoutes.use("/:orgId/dashboard*", requireAuth);
dashboardRoutes.use("/:orgId/analytics*", requireAuth);
dashboardRoutes.use("/:orgId/scheduler-runs*", requireAuth);

dashboardRoutes.get(
  "/:orgId/dashboard",
  requireOrgAccess("viewer"),
  async (c) => {
    const orgId = c.req.param("orgId");
    const cacheKey = `dashboard:${orgId}:summary`;

    const payload = await dashboardCache.getOrSet(cacheKey, 15_000, async () => {
      const db = createHttpDb(c.env.DATABASE_URL);

      const [orgMonitors, activeIncidents, recentIncidents] = await Promise.all([
        db
          .select()
          .from(monitors)
          .where(eq(monitors.organizationId, orgId)),
        db
          .select()
          .from(incidents)
          .where(
            and(
              eq(incidents.organizationId, orgId),
              ne(incidents.status, "resolved")
            )
          )
          .orderBy(desc(incidents.startedAt))
          .limit(10),
        db
          .select()
          .from(incidents)
          .where(eq(incidents.organizationId, orgId))
          .orderBy(desc(incidents.startedAt))
          .limit(10),
      ]);

      const totalMonitors = orgMonitors.length;
      const operationalMonitors = orgMonitors.filter(
        (m) => m.healthStatus === "healthy"
      ).length;

      const monitorIds = orgMonitors.map((m) => m.id);
      let overallUptimePct = 100;
      let totalChecks24h = 0;
      let avgLatency24hMs = 0;
      let recentChecks: Array<typeof monitorChecks.$inferSelect> = [];

      const monitorTypeBreakdown = {
        website: orgMonitors.filter((m) => m.type === "website").length,
        api: orgMonitors.filter((m) => m.type === "api").length,
        cron: orgMonitors.filter((m) => m.type === "cron").length,
      };
      const healthBreakdown = {
        healthy: orgMonitors.filter((m) => m.healthStatus === "healthy").length,
        degraded: orgMonitors.filter((m) => m.healthStatus === "degraded").length,
        down: orgMonitors.filter((m) => m.healthStatus === "down").length,
        unknown: orgMonitors.filter(
          (m) =>
            m.healthStatus !== "healthy" &&
            m.healthStatus !== "degraded" &&
            m.healthStatus !== "down"
        ).length,
      };

      if (monitorIds.length > 0) {
        const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
        const [[stats], checks] = await Promise.all([
          db
            .select({
              total: sql<number>`count(*)::int`,
              successes: sql<number>`count(*) filter (where ${monitorChecks.status} = 'success')::int`,
              avgLatencyMs: sql<number>`coalesce(round(avg(${monitorChecks.responseTimeMs}))::int, 0)`,
            })
            .from(monitorChecks)
            .where(
              and(
                inArray(monitorChecks.monitorId, monitorIds),
                gte(monitorChecks.checkedAt, since24h)
              )
            ),
          db
            .select()
            .from(monitorChecks)
            .where(inArray(monitorChecks.monitorId, monitorIds))
            .orderBy(desc(monitorChecks.checkedAt))
            .limit(20),
        ]);

        if (stats) {
          totalChecks24h = stats.total;
          avgLatency24hMs = stats.avgLatencyMs;
          if (stats.total > 0) {
            overallUptimePct = Number(
              ((stats.successes / stats.total) * 100).toFixed(2)
            );
          }
        }
        recentChecks = checks;
      }

      return {
        summary: {
          totalMonitors,
          operationalMonitors,
          activeIncidents: activeIncidents.length,
          overallUptimePct,
          totalChecks24h,
          avgLatency24hMs,
        },
        monitorTypeBreakdown,
        healthBreakdown,
        monitorsAttention: orgMonitors.filter(
          (m) => m.healthStatus === "down" || m.healthStatus === "degraded"
        ),
        recentIncidents,
        recentChecks,
      };
    });

    c.header("Cache-Control", "private, max-age=10, stale-while-revalidate=20");
    return c.json(payload);
  }
);

dashboardRoutes.get(
  "/:orgId/scheduler-runs",
  requireOrgAccess("admin"),
  async (c) => {
    const db = createHttpDb(c.env.DATABASE_URL);
    const runs = await db
      .select()
      .from(schedulerRuns)
      .orderBy(desc(schedulerRuns.startedAt))
      .limit(25);

    return c.json({ runs });
  }
);

dashboardRoutes.get(
  "/:orgId/analytics",
  requireOrgAccess("viewer"),
  async (c) => {
    const orgId = c.req.param("orgId");
    const typeParam = c.req.query("type");
    const monitorIdParam = c.req.query("monitorId");
    const { range, since, bucketMs } = resolveAnalyticsRange(c.req.query("range"));
    const db = createHttpDb(c.env.DATABASE_URL);

    const conditions = [eq(monitors.organizationId, orgId)];
    if (
      typeParam === "website" ||
      typeParam === "api" ||
      typeParam === "cron"
    ) {
      conditions.push(eq(monitors.type, typeParam));
    }
    if (monitorIdParam && monitorIdParam !== "all") {
      conditions.push(eq(monitors.id, monitorIdParam));
    }

    const orgMonitors = await db
      .select({
        id: monitors.id,
        name: monitors.name,
        type: monitors.type,
        healthStatus: monitors.healthStatus,
      })
      .from(monitors)
      .where(and(...conditions));

    if (orgMonitors.length === 0) {
      return c.json({
        range,
        series: [],
        recentChecks: [],
        totalChecks24h: 0,
        avgLatencyMs: 0,
        uptimePct: 100,
        successCount: 0,
        failCount: 0,
        percentiles: { p50: 0, p95: 0, p99: 0, min: 0, max: 0 },
        statusCodeBreakdown: [],
        latencyHistogram: [],
        monitorBreakdown: [],
      });
    }

    const httpMonitorIds = orgMonitors
      .filter((m) => m.type !== "cron")
      .map((m) => m.id);
    const cronMonitorIds = orgMonitors
      .filter((m) => m.type === "cron")
      .map((m) => m.id);

    const queryLimit = range === "7d" ? 2000 : 1000;

    const [httpChecks, cronChecks] = await Promise.all([
      httpMonitorIds.length > 0
        ? db
            .select({
              monitorId: monitorChecks.monitorId,
              status: monitorChecks.status,
              responseCode: monitorChecks.responseCode,
              responseTimeMs: monitorChecks.responseTimeMs,
              errorMessage: monitorChecks.errorMessage,
              checkedAt: monitorChecks.checkedAt,
            })
            .from(monitorChecks)
            .where(
              and(
                inArray(monitorChecks.monitorId, httpMonitorIds),
                gte(monitorChecks.checkedAt, since)
              )
            )
            .orderBy(desc(monitorChecks.checkedAt))
            .limit(queryLimit)
        : Promise.resolve([]),
      cronMonitorIds.length > 0
        ? db
            .select({
              monitorId: cronHeartbeats.monitorId,
              status: cronHeartbeats.status,
              responseTimeMs: cronHeartbeats.durationMs,
              checkedAt: cronHeartbeats.receivedAt,
            })
            .from(cronHeartbeats)
            .where(
              and(
                inArray(cronHeartbeats.monitorId, cronMonitorIds),
                gte(cronHeartbeats.receivedAt, since)
              )
            )
            .orderBy(desc(cronHeartbeats.receivedAt))
            .limit(queryLimit)
        : Promise.resolve([]),
    ]);

    const checksDesc = [
      ...httpChecks,
      ...cronChecks.map((hb) => ({
        ...hb,
        responseCode: hb.status === "success" ? 200 : null,
        errorMessage: hb.status === "success" ? null : hb.status,
      })),
    ].sort(
      (a, b) =>
        new Date(b.checkedAt).getTime() - new Date(a.checkedAt).getTime()
    );

    const checksAsc = [...checksDesc].reverse();

    const latencies: number[] = [];
    let successCount = 0;
    let failCount = 0;
    let totalLatency = 0;

    const perMonitor = new Map<
      string,
      { total: number; success: number; latencySum: number; latencyCount: number }
    >();

    for (const chk of checksAsc) {
      if (chk.status === "success") successCount++;
      else failCount++;
      if (chk.responseTimeMs != null && Number.isFinite(chk.responseTimeMs)) {
        latencies.push(chk.responseTimeMs);
        totalLatency += chk.responseTimeMs;
      }
      if (chk.monitorId) {
        const entry = perMonitor.get(chk.monitorId) ?? {
          total: 0,
          success: 0,
          latencySum: 0,
          latencyCount: 0,
        };
        entry.total++;
        if (chk.status === "success") entry.success++;
        if (chk.responseTimeMs != null && Number.isFinite(chk.responseTimeMs)) {
          entry.latencySum += chk.responseTimeMs;
          entry.latencyCount++;
        }
        perMonitor.set(chk.monitorId, entry);
      }
    }

    const totalChecks = checksAsc.length;
    const avgLatencyMs =
      latencies.length > 0 ? Math.round(totalLatency / latencies.length) : 0;
    const uptimePct =
      totalChecks > 0
        ? Number(((successCount / totalChecks) * 100).toFixed(2))
        : 100;

    const series = buildTimeSeries(checksAsc, range, bucketMs);
    const percentiles = computePercentiles(latencies);
    const statusCodeBreakdown = computeStatusCodeBreakdown(checksAsc);
    const latencyHistogram = computeLatencyHistogram(latencies);

    const recentChecks = checksDesc
      .slice(0, 60)
      .reverse()
      .map((chk) => ({
        status: chk.status,
        responseCode: chk.responseCode ?? null,
        responseTimeMs: chk.responseTimeMs ?? null,
        errorMessage: chk.errorMessage ?? null,
        checkedAt: chk.checkedAt,
        label: new Date(chk.checkedAt).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
      }));

    const monitorBreakdown = orgMonitors.map((m) => {
      const s = perMonitor.get(m.id);
      return {
        id: m.id,
        name: m.name,
        type: m.type,
        healthStatus: m.healthStatus,
        totalChecks: s?.total ?? 0,
        uptimePct:
          s && s.total > 0
            ? Number(((s.success / s.total) * 100).toFixed(2))
            : 100,
        avgLatencyMs:
          s && s.latencyCount > 0
            ? Math.round(s.latencySum / s.latencyCount)
            : 0,
      };
    });

    return c.json({
      range,
      series,
      recentChecks,
      totalChecks24h: totalChecks,
      avgLatencyMs,
      uptimePct,
      successCount,
      failCount,
      percentiles,
      statusCodeBreakdown,
      latencyHistogram,
      monitorBreakdown,
    });
  }
);
