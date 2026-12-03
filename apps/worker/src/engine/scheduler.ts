import { and, count, eq, isNull, lte, or, sql } from "drizzle-orm";
import { SCHEDULER_DEFAULTS } from "@nigrani24x7/shared";
import {
  createPoolDb,
  type PoolDatabase,
  monitors,
  schedulerRuns,
} from "@nigrani24x7/db";
import type { WorkerBindings } from "../env.js";
import { executeHttpCheck } from "./executor.js";
import { recordCheckOutcome, type MonitorRow } from "./incidents.js";
import { evaluateMissedCrons } from "./cron-eval.js";
import { processNotificationOutbox } from "./outbox.js";

async function claimDueHttpMonitors(
  db: PoolDatabase,
  batchSize: number,
  leaseSeconds: number
): Promise<{ claimed: MonitorRow[]; totalDue: number }> {
  const now = new Date();
  const [dueCountRow] = await db
    .select({ total: count() })
    .from(monitors)
    .where(
      and(
        eq(monitors.status, "active"),
        or(eq(monitors.type, "website"), eq(monitors.type, "api")),
        lte(monitors.nextCheckAt, now),
        or(isNull(monitors.claimedUntil), lte(monitors.claimedUntil, now))
      )
    );

  const totalDue = dueCountRow?.total ?? 0;
  if (totalDue === 0) {
    return { claimed: [], totalDue: 0 };
  }

  const leaseUntil = new Date(now.getTime() + leaseSeconds * 1000);

  const claimed = await db.transaction(async (tx) => {
    const res = await tx.execute(sql`
      WITH due AS (
        SELECT id
        FROM monitors
        WHERE status = 'active'
          AND type IN ('website', 'api')
          AND next_check_at <= ${now}
          AND (claimed_until IS NULL OR claimed_until <= ${now})
        ORDER BY next_check_at ASC
        LIMIT ${batchSize}
        FOR UPDATE SKIP LOCKED
      )
      UPDATE monitors m
      SET claimed_until = ${leaseUntil}
      FROM due
      WHERE m.id = due.id
      RETURNING m.*
    `);

    // Map snake_case SQL rows to Drizzle MonitorRow shape
    return (res.rows as Array<Record<string, unknown>>).map(
      (r): MonitorRow => ({
        id: String(r.id),
        organizationId: String(r.organization_id),
        projectId: String(r.project_id),
        name: String(r.name),
        type: String(r.type),
        target: String(r.target),
        method: String(r.method),
        intervalSeconds: Number(r.interval_seconds),
        timeoutSeconds: Number(r.timeout_seconds),
        gracePeriodSeconds:
          r.grace_period_seconds != null ? Number(r.grace_period_seconds) : null,
        expectedStatus: (r.expected_status as number[]) ?? [200],
        configuration: (r.configuration as MonitorRow["configuration"]) ?? {},
        status: String(r.status),
        healthStatus: String(r.health_status),
        consecutiveFailures: Number(r.consecutive_failures),
        lastCheckedAt: r.last_checked_at ? new Date(String(r.last_checked_at)) : null,
        nextCheckAt: new Date(String(r.next_check_at)),
        claimedUntil: r.claimed_until ? new Date(String(r.claimed_until)) : null,
        lastHeartbeatAt: r.last_heartbeat_at
          ? new Date(String(r.last_heartbeat_at))
          : null,
        createdAt: new Date(String(r.created_at)),
        updatedAt: new Date(String(r.updated_at)),
      })
    );
  });

  return { claimed, totalDue };
}

/**
 * Main Cloudflare Cron Trigger handler:
 * 1. Claims a bounded batch of due website/API monitors with FOR UPDATE SKIP LOCKED.
 * 2. Executes checks in controlled concurrency chunks.
 * 3. Evaluates missed cron heartbeats.
 * 4. Dispatches pending notifications via Resend/webhooks.
 * 5. Records scheduler run metrics.
 */
export async function runScheduledCycle(env: WorkerBindings): Promise<void> {
  if (!env.DATABASE_URL) {
    console.warn("Skipping scheduled run: DATABASE_URL not configured");
    return;
  }

  const startedAt = new Date();
  const { db, pool } = createPoolDb(env.DATABASE_URL);

  let monitorsSelected = 0;
  let checksCompleted = 0;
  let checksFailed = 0;
  let checksDeferred = 0;
  let outboxProcessed = 0;
  let errorSummary: string | null = null;

  try {
    const { claimed, totalDue } = await claimDueHttpMonitors(
      db,
      SCHEDULER_DEFAULTS.BATCH_SIZE,
      SCHEDULER_DEFAULTS.CLAIM_LEASE_SECONDS
    );

    monitorsSelected = claimed.length;
    checksDeferred = Math.max(0, totalDue - claimed.length);

    for (let i = 0; i < claimed.length; i += SCHEDULER_DEFAULTS.CONCURRENCY) {
      const chunk = claimed.slice(i, i + SCHEDULER_DEFAULTS.CONCURRENCY);
      const results = await Promise.allSettled(
        chunk.map(async (monitor) => {
          const outcome = await executeHttpCheck(
            db,
            monitor,
            env.ENCRYPTION_KEY
          );
          await recordCheckOutcome(db, monitor, outcome);
          return outcome;
        })
      );

      for (const r of results) {
        if (r.status === "fulfilled") {
          checksCompleted++;
          if (r.value.status === "failure") {
            checksFailed++;
          }
        } else {
          checksFailed++;
          console.error("Monitor execution error:", r.reason);
        }
      }
    }

    await evaluateMissedCrons(db);
    outboxProcessed = await processNotificationOutbox(db, env);
  } catch (err) {
    errorSummary = err instanceof Error ? err.message : "Unknown scheduler error";
    console.error("Scheduler cycle failed:", err);
  } finally {
    try {
      await db.insert(schedulerRuns).values({
        startedAt,
        completedAt: new Date(),
        monitorsSelected,
        checksCompleted,
        checksFailed,
        checksDeferred,
        outboxProcessed,
        errorSummary,
      });
    } catch (logErr) {
      console.error("Failed to record scheduler_runs:", logErr);
    }
    await pool.end();
  }
}
