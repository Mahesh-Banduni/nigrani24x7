import { Hono } from "hono";
import { and, desc, eq, gte, inArray, ne, sql } from "drizzle-orm";
import {
  createHttpDb,
  monitors,
  incidents,
  monitorChecks,
  schedulerRuns,
} from "@nigrani24x7/db";
import type { AppEnv } from "../env.js";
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
    const db = createHttpDb(c.env.DATABASE_URL);

    const orgMonitors = await db
      .select()
      .from(monitors)
      .where(eq(monitors.organizationId, orgId));

    const totalMonitors = orgMonitors.length;
    const operationalMonitors = orgMonitors.filter(
      (m) => m.healthStatus === "healthy"
    ).length;

    const activeIncidents = await db
      .select()
      .from(incidents)
      .where(
        and(
          eq(incidents.organizationId, orgId),
          ne(incidents.status, "resolved")
        )
      )
      .orderBy(desc(incidents.startedAt))
      .limit(10);

    const recentIncidents = await db
      .select()
      .from(incidents)
      .where(eq(incidents.organizationId, orgId))
      .orderBy(desc(incidents.startedAt))
      .limit(10);

    const monitorIds = orgMonitors.map((m) => m.id);
    let overallUptimePct = 100;
    let recentChecks: Array<typeof monitorChecks.$inferSelect> = [];

    if (monitorIds.length > 0) {
      const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const [stats] = await db
        .select({
          total: sql<number>`count(*)::int`,
          successes: sql<number>`count(*) filter (where ${monitorChecks.status} = 'success')::int`,
        })
        .from(monitorChecks)
        .where(
          and(
            inArray(monitorChecks.monitorId, monitorIds),
            gte(monitorChecks.checkedAt, since24h)
          )
        );

      if (stats && stats.total > 0) {
        overallUptimePct = Number(
          ((stats.successes / stats.total) * 100).toFixed(2)
        );
      }

      recentChecks = await db
        .select()
        .from(monitorChecks)
        .where(inArray(monitorChecks.monitorId, monitorIds))
        .orderBy(desc(monitorChecks.checkedAt))
        .limit(20);
    }

    return c.json({
      summary: {
        totalMonitors,
        operationalMonitors,
        activeIncidents: activeIncidents.length,
        overallUptimePct,
      },
      monitorsAttention: orgMonitors.filter(
        (m) => m.healthStatus === "down" || m.healthStatus === "degraded"
      ),
      recentIncidents,
      recentChecks,
    });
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
    const db = createHttpDb(c.env.DATABASE_URL);

    const orgMonitors = await db
      .select({ id: monitors.id, name: monitors.name })
      .from(monitors)
      .where(eq(monitors.organizationId, orgId));

    const monitorIds = orgMonitors.map((m) => m.id);
    if (monitorIds.length === 0) {
      return c.json({ series: [], totalChecks24h: 0, avgLatencyMs: 0 });
    }

    const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const checks = await db
      .select({
        status: monitorChecks.status,
        responseTimeMs: monitorChecks.responseTimeMs,
        checkedAt: monitorChecks.checkedAt,
      })
      .from(monitorChecks)
      .where(
        and(
          inArray(monitorChecks.monitorId, monitorIds),
          gte(monitorChecks.checkedAt, since24h)
        )
      )
      .orderBy(monitorChecks.checkedAt)
      .limit(500);

    // Group into hourly buckets for clean chart visualization
    const buckets = new Map<
      string,
      { total: number; success: number; latencySum: number; latencyCount: number }
    >();

    let totalLatency = 0;
    let latencySamples = 0;

    for (const chk of checks) {
      const d = new Date(chk.checkedAt);
      d.setMinutes(0, 0, 0);
      const key = d.toISOString();
      const bucket = buckets.get(key) ?? {
        total: 0,
        success: 0,
        latencySum: 0,
        latencyCount: 0,
      };
      bucket.total++;
      if (chk.status === "success") bucket.success++;
      if (chk.responseTimeMs != null) {
        bucket.latencySum += chk.responseTimeMs;
        bucket.latencyCount++;
        totalLatency += chk.responseTimeMs;
        latencySamples++;
      }
      buckets.set(key, bucket);
    }

    const series = Array.from(buckets.entries()).map(([time, b]) => ({
      time,
      label: new Date(time).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      uptimePct:
        b.total > 0 ? Number(((b.success / b.total) * 100).toFixed(2)) : 100,
      avgLatencyMs:
        b.latencyCount > 0 ? Math.round(b.latencySum / b.latencyCount) : 0,
      checks: b.total,
    }));

    return c.json({
      series,
      totalChecks24h: checks.length,
      avgLatencyMs:
        latencySamples > 0 ? Math.round(totalLatency / latencySamples) : 0,
    });
  }
);
