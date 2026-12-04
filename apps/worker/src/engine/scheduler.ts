import { and, count, eq, isNull, lt, lte, or, sql } from "drizzle-orm";
import { SCHEDULER_DEFAULTS } from "@nigrani24x7/shared";
import {
  createPoolDb,
  type PoolDatabase,
  monitorChecks,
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

const SCHEDULER_RUN_RETENTION_DAYS = 7;
const MONITOR_CHECK_RETENTION_DAYS = 30;
const TRANSIENT_DB_ERRORS = [
  "Connection terminated unexpectedly",
  "ECONNRESET",
  "ETIMEDOUT",
  "terminating connection",
];

function isTransientDbError(err: unknown): boolean {
  const message = err instanceof Error ? err.message : String(err ?? "");
  return TRANSIENT_DB_ERRORS.some((pattern) => message.includes(pattern));
}

async function claimDueWithRetry(
  databaseUrl: string,
  batchSize: number,
  leaseSeconds: number
): Promise<{
  db: PoolDatabase;
  pool: ReturnType<typeof createPoolDb>["pool"];
  claimed: MonitorRow[];
  totalDue: number;
}> {
  let lastErr: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    const conn = createPoolDb(databaseUrl);
    try {
      const result = await claimDueHttpMonitors(
        conn.db,
        batchSize,
        leaseSeconds
      );
      return { ...conn, ...result };
    } catch (err) {
      await conn.pool.end().catch(() => {});
      lastErr = err;
      if (attempt === 0 && isTransientDbError(err)) {
        await new Promise((r) => setTimeout(r, 500));
        continue;
      }
      throw err;
    }
  }
  throw lastErr;
}

async function pruneOldTelemetry(db: PoolDatabase): Promise<void> {
  const now = Date.now();
  const runCutoff = new Date(
    now - SCHEDULER_RUN_RETENTION_DAYS * 24 * 60 * 60 * 1000
  );
  const checkCutoff = new Date(
    now - MONITOR_CHECK_RETENTION_DAYS * 24 * 60 * 60 * 1000
  );
  await db.delete(schedulerRuns).where(lt(schedulerRuns.startedAt, runCutoff));
  await db.delete(monitorChecks).where(lt(monitorChecks.checkedAt, checkCutoff));
}

/**
 * Main Cloudflare Cron Trigger handler:
 * 1. Claims a bounded batch of due website/API monitors with FOR UPDATE SKIP LOCKED
 *    (retrying once on transient Neon cold-start connection drops).
 * 2. Executes checks in controlled concurrency chunks.
 * 3. Evaluates missed cron heartbeats.
 * 4. Dispatches pending notifications via Resend/webhooks.
 * 5. Prunes expired telemetry and records non-idle scheduler run metrics.
 */
export async function runScheduledCycle(env: WorkerBindings): Promise<void> {
  if (!env.DATABASE_URL) {
    console.warn("Skipping scheduled run: DATABASE_URL not configured");
    return;
  }

  const startedAt = new Date();
  let db: PoolDatabase | null = null;
  let pool: ReturnType<typeof createPoolDb>["pool"] | null = null;

  let monitorsSelected = 0;
  let checksCompleted = 0;
  let checksFailed = 0;
  let checksDeferred = 0;
  let outboxProcessed = 0;
  let errorSummary: string | null = null;

  try {
    const conn = await claimDueWithRetry(
      env.DATABASE_URL,
      SCHEDULER_DEFAULTS.BATCH_SIZE,
      SCHEDULER_DEFAULTS.CLAIM_LEASE_SECONDS
    );
    db = conn.db;
    pool = conn.pool;
    const { claimed, totalDue } = conn;

    monitorsSelected = claimed.length;
    checksDeferred = Math.max(0, totalDue - claimed.length);

    for (let i = 0; i < claimed.length; i += SCHEDULER_DEFAULTS.CONCURRENCY) {
      const chunk = claimed.slice(i, i + SCHEDULER_DEFAULTS.CONCURRENCY);
      const results = await Promise.allSettled(
        chunk.map(async (monitor) => {
          const outcome = await executeHttpCheck(
            db!,
            monitor,
            env.ENCRYPTION_KEY
          );
          await recordCheckOutcome(db!, monitor, outcome);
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

    const hasActivity =
      monitorsSelected > 0 || checksCompleted > 0 || outboxProcessed > 0;
    if (hasActivity) {
      try {
        await pruneOldTelemetry(db);
      } catch (pruneErr) {
        console.error("Failed to prune old telemetry:", pruneErr);
      }
    }
  } catch (err) {
    errorSummary = err instanceof Error ? err.message : "Unknown scheduler error";
    console.error("Scheduler cycle failed:", err);
  } finally {
    const shouldRecordRun =
      monitorsSelected > 0 ||
      checksCompleted > 0 ||
      checksFailed > 0 ||
      outboxProcessed > 0 ||
      errorSummary !== null;

    if (db && shouldRecordRun) {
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
    }
    if (pool) {
      await pool.end().catch(() => {});
    }
  }
}
