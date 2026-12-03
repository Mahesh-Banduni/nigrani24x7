import { and, eq, lte } from "drizzle-orm";
import { SCHEDULER_DEFAULTS } from "@nigrani24x7/shared";
import { type PoolDatabase, monitors } from "@nigrani24x7/db";
import { openCronMissedIncident } from "./incidents.js";

/**
 * Finds active cron monitors whose heartbeat deadline (`next_check_at`) has
 * elapsed and opens missed-heartbeat incidents.
 */
export async function evaluateMissedCrons(db: PoolDatabase): Promise<number> {
  const now = new Date();
  const overdue = await db
    .select()
    .from(monitors)
    .where(
      and(
        eq(monitors.status, "active"),
        eq(monitors.type, "cron"),
        lte(monitors.nextCheckAt, now)
      )
    )
    .limit(SCHEDULER_DEFAULTS.BATCH_SIZE);

  for (const monitor of overdue) {
    await openCronMissedIncident(db, monitor, now);
  }

  return overdue.length;
}
