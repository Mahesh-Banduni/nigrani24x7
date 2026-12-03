import { and, eq, ne } from "drizzle-orm";
import { MONITOR_DEFAULTS } from "@nigrani24x7/shared";
import {
  type PoolDatabase,
  monitors,
  monitorChecks,
  incidents,
  incidentEvents,
  notificationChannels,
  notificationOutbox,
} from "@nigrani24x7/db";

export type MonitorRow = typeof monitors.$inferSelect;

export interface CheckOutcome {
  status: "success" | "failure";
  responseCode: number | null;
  responseTimeMs: number | null;
  errorMessage: string | null;
  responseSize: number | null;
}

type DbTransaction = Parameters<Parameters<PoolDatabase["transaction"]>[0]>[0];

async function enqueueOutboxForIncident(
  tx: DbTransaction,
  params: {
    organizationId: string;
    incidentId: string;
    monitorName: string;
    monitorTarget: string;
    monitorType: string;
    eventType: "incident_opened" | "incident_resolved";
    summary: string;
  }
) {
  const channels = await tx
    .select({ id: notificationChannels.id })
    .from(notificationChannels)
    .where(
      and(
        eq(notificationChannels.organizationId, params.organizationId),
        eq(notificationChannels.isActive, true)
      )
    );

  for (const channel of channels) {
    const idempotencyKey = `${params.eventType}:${params.incidentId}:${channel.id}`;
    await tx
      .insert(notificationOutbox)
      .values({
        organizationId: params.organizationId,
        incidentId: params.incidentId,
        channelId: channel.id,
        eventType: params.eventType,
        idempotencyKey,
        payload: {
          monitorName: params.monitorName,
          monitorTarget: params.monitorTarget,
          monitorType: params.monitorType,
          summary: params.summary,
        },
        status: "pending",
        nextRetryAt: new Date(),
      })
      .onConflictDoNothing({ target: notificationOutbox.idempotencyKey });
  }
}

async function openIncidentAndEnqueue(
  tx: DbTransaction,
  monitor: MonitorRow,
  title: string,
  description: string
) {
  const [created] = await tx
    .insert(incidents)
    .values({
      organizationId: monitor.organizationId,
      monitorId: monitor.id,
      title,
      description,
      severity: "major",
      status: "open",
    })
    .onConflictDoNothing()
    .returning();

  if (!created) return null;

  await tx.insert(incidentEvents).values({
    incidentId: created.id,
    eventType: "detected",
    message: description,
  });

  await enqueueOutboxForIncident(tx, {
    organizationId: monitor.organizationId,
    incidentId: created.id,
    monitorName: monitor.name,
    monitorTarget: monitor.target,
    monitorType: monitor.type,
    eventType: "incident_opened",
    summary: description,
  });

  return created;
}

/**
 * Persists a website/API check result and applies the 2-consecutive-failure
 * incident state machine inside a single database transaction.
 */
export async function recordCheckOutcome(
  db: PoolDatabase,
  monitor: MonitorRow,
  outcome: CheckOutcome
): Promise<void> {
  const now = new Date();
  const nextCheckAt = new Date(now.getTime() + monitor.intervalSeconds * 1000);

  await db.transaction(async (tx) => {
    await tx.insert(monitorChecks).values({
      monitorId: monitor.id,
      status: outcome.status,
      responseCode: outcome.responseCode,
      responseTimeMs: outcome.responseTimeMs,
      errorMessage: outcome.errorMessage,
      responseSize: outcome.responseSize,
      checkedAt: now,
    });

    if (outcome.status === "failure") {
      const nextFailures = monitor.consecutiveFailures + 1;
      const reachedThreshold =
        nextFailures >= MONITOR_DEFAULTS.FAILURE_THRESHOLD;

      await tx
        .update(monitors)
        .set({
          consecutiveFailures: nextFailures,
          healthStatus: reachedThreshold ? "down" : "degraded",
          lastCheckedAt: now,
          nextCheckAt,
          claimedUntil: null,
          updatedAt: now,
        })
        .where(eq(monitors.id, monitor.id));

      if (reachedThreshold) {
        const reason =
          outcome.errorMessage ??
          `Unexpected HTTP status ${outcome.responseCode ?? "unknown"}`;
        await openIncidentAndEnqueue(
          tx,
          monitor,
          `${monitor.name} is down`,
          `Monitor "${monitor.name}" failed ${nextFailures} consecutive checks: ${reason}`
        );
      }
      return;
    }

    // Check succeeded -> reset failures & resolve any active incident
    await tx
      .update(monitors)
      .set({
        consecutiveFailures: 0,
        healthStatus: "healthy",
        lastCheckedAt: now,
        nextCheckAt,
        claimedUntil: null,
        updatedAt: now,
      })
      .where(eq(monitors.id, monitor.id));

    const resolved = await tx
      .update(incidents)
      .set({
        status: "resolved",
        resolvedAt: now,
      })
      .where(
        and(eq(incidents.monitorId, monitor.id), ne(incidents.status, "resolved"))
      )
      .returning();

    for (const inc of resolved) {
      const msg = `Monitor "${monitor.name}" recovered (HTTP ${outcome.responseCode ?? 200}, ${outcome.responseTimeMs ?? 0}ms).`;
      await tx.insert(incidentEvents).values({
        incidentId: inc.id,
        eventType: "resolved",
        message: msg,
      });

      await enqueueOutboxForIncident(tx, {
        organizationId: monitor.organizationId,
        incidentId: inc.id,
        monitorName: monitor.name,
        monitorTarget: monitor.target,
        monitorType: monitor.type,
        eventType: "incident_resolved",
        summary: msg,
      });
    }
  });
}

/**
 * Marks a cron monitor as down when its heartbeat deadline is exceeded and
 * opens an incident + outbox notification if one is not already open.
 */
export async function openCronMissedIncident(
  db: PoolDatabase,
  monitor: MonitorRow,
  now: Date
): Promise<void> {
  const nextCheckAt = new Date(now.getTime() + monitor.intervalSeconds * 1000);

  await db.transaction(async (tx) => {
    await tx
      .update(monitors)
      .set({
        consecutiveFailures: monitor.consecutiveFailures + 1,
        healthStatus: "down",
        lastCheckedAt: now,
        nextCheckAt,
        claimedUntil: null,
        updatedAt: now,
      })
      .where(eq(monitors.id, monitor.id));

    const description = `Cron job "${monitor.name}" missed its expected heartbeat deadline.`;
    await openIncidentAndEnqueue(
      tx,
      monitor,
      `${monitor.name} missed heartbeat`,
      description
    );
  });
}
