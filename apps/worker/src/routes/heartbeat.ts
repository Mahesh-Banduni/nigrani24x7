import { Hono, type Context } from "hono";
import { and, eq, ne } from "drizzle-orm";
import {
  createPoolDb,
  monitors,
  cronHeartbeats,
  incidents,
  incidentEvents,
} from "@nigrani24x7/db";
import type { AppEnv } from "../env.js";

export const heartbeatRoutes = new Hono<AppEnv>();

async function handleHeartbeat(c: Context<AppEnv>) {
  const token = c.req.param("token");
  if (!token || token.length < 16) {
    return c.json({ error: "Invalid heartbeat token" }, 400);
  }

  const { db, pool } = createPoolDb(c.env.DATABASE_URL);

  try {
    const [monitor] = await db
      .select()
      .from(monitors)
      .where(and(eq(monitors.type, "cron"), eq(monitors.target, token)))
      .limit(1);

    if (!monitor) {
      return c.json({ error: "Heartbeat monitor not found" }, 404);
    }

    if (monitor.status !== "active") {
      return c.json({ ok: true, ignored: true, reason: "monitor_paused" });
    }

    const now = new Date();
    const grace = monitor.gracePeriodSeconds ?? 180;
    const nextDeadline = new Date(
      now.getTime() + (monitor.intervalSeconds + grace) * 1000
    );
    const sourceIp = c.req.header("cf-connecting-ip") ?? null;

    await db.transaction(async (tx) => {
      await tx.insert(cronHeartbeats).values({
        monitorId: monitor.id,
        receivedAt: now,
        status: "success",
        sourceIp,
      });

      await tx
        .update(monitors)
        .set({
          lastHeartbeatAt: now,
          lastCheckedAt: now,
          nextCheckAt: nextDeadline,
          healthStatus: "healthy",
          consecutiveFailures: 0,
          updatedAt: now,
        })
        .where(eq(monitors.id, monitor.id));

      const openIncidents = await tx
        .update(incidents)
        .set({
          status: "resolved",
          resolvedAt: now,
        })
        .where(
          and(eq(incidents.monitorId, monitor.id), ne(incidents.status, "resolved"))
        )
        .returning({ id: incidents.id });

      for (const inc of openIncidents) {
        await tx.insert(incidentEvents).values({
          incidentId: inc.id,
          eventType: "resolved",
          message: "Cron heartbeat received; incident automatically resolved.",
        });
      }
    });

    return c.json({ ok: true, receivedAt: now.toISOString() });
  } finally {
    c.executionCtx.waitUntil(pool.end().catch(() => {}));
  }
}

heartbeatRoutes.on(["GET", "POST"], "/heartbeat/:token", handleHeartbeat);
