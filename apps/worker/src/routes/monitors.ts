import { Hono } from "hono";
import { and, count, desc, eq } from "drizzle-orm";
import {
  PLANS,
  createMonitorSchema,
  updateMonitorSchema,
} from "@nigrani24x7/shared";
import {
  createHttpDb,
  createPoolDb,
  monitors,
  monitorSecrets,
  monitorChecks,
  cronHeartbeats,
  projects,
  subscriptions,
  plans,
} from "@nigrani24x7/db";
import type { AppEnv } from "../env.js";
import { validateTargetUrl } from "../engine/ssrf.js";
import { encryptSecret, generateSecureToken } from "../lib/crypto.js";
import { parseJsonBody } from "../lib/validation.js";
import { requireAuth } from "../middleware/auth.js";
import { requireOrgAccess } from "../middleware/org.js";

export const monitorRoutes = new Hono<AppEnv>();

monitorRoutes.use("/:orgId/monitors*", requireAuth);

async function getOrgPlanLimits(
  db: ReturnType<typeof createHttpDb> | ReturnType<typeof createPoolDb>["db"],
  orgId: string
) {
  const [row] = await db
    .select({
      maxMonitors: plans.maxMonitors,
      minIntervalSeconds: plans.minIntervalSeconds,
    })
    .from(subscriptions)
    .innerJoin(plans, eq(subscriptions.planId, plans.id))
    .where(eq(subscriptions.organizationId, orgId))
    .limit(1);

  return (
    row ?? {
      maxMonitors: PLANS.free.maxMonitors,
      minIntervalSeconds: PLANS.free.minIntervalSeconds,
    }
  );
}

monitorRoutes.get("/:orgId/monitors", requireOrgAccess("viewer"), async (c) => {
  const orgId = c.req.param("orgId");
  const type = c.req.query("type");
  const status = c.req.query("status");
  const projectId = c.req.query("projectId");

  const conditions = [eq(monitors.organizationId, orgId)];
  if (type) conditions.push(eq(monitors.type, type));
  if (status) conditions.push(eq(monitors.status, status));
  if (projectId) conditions.push(eq(monitors.projectId, projectId));

  const db = createHttpDb(c.env.DATABASE_URL);
  const rows = await db
    .select()
    .from(monitors)
    .where(and(...conditions))
    .orderBy(desc(monitors.createdAt));

  return c.json({ monitors: rows });
});

monitorRoutes.post("/:orgId/monitors", requireOrgAccess("member"), async (c) => {
  const orgId = c.req.param("orgId");
  const body = await parseJsonBody(c, createMonitorSchema);
  if (!body.ok) return body.response;

  const input = body.data;
  const { db, pool } = createPoolDb(c.env.DATABASE_URL);
  try {
    // Verify project belongs to org
  const [project] = await db
    .select({ id: projects.id })
    .from(projects)
    .where(
      and(eq(projects.id, input.projectId), eq(projects.organizationId, orgId))
    )
    .limit(1);

  if (!project) {
    return c.json({ error: "Project not found in organization" }, 404);
  }

  // Enforce plan quotas
  const limits = await getOrgPlanLimits(db, orgId);
  const [usage] = await db
    .select({ total: count() })
    .from(monitors)
    .where(eq(monitors.organizationId, orgId));

  if ((usage?.total ?? 0) >= limits.maxMonitors) {
    return c.json(
      {
        error: `Monitor limit reached (${limits.maxMonitors}). Upgrade your plan to add more monitors.`,
      },
      403
    );
  }

  if (input.intervalSeconds < limits.minIntervalSeconds) {
    return c.json(
      {
        error: `Minimum check interval on your current plan is ${limits.minIntervalSeconds} seconds.`,
      },
      403
    );
  }

  if (input.type === "website" || input.type === "api") {
    const urlCheck = validateTargetUrl(input.target);
    if (!urlCheck.ok) {
      return c.json({ error: urlCheck.reason }, 400);
    }
  }

  if (input.type === "api" && input.secrets && !c.env.ENCRYPTION_KEY) {
    return c.json(
      { error: "Server encryption key is not configured for monitor secrets" },
      500
    );
  }

  const now = new Date();
  const monitor = await db.transaction(async (tx) => {
    const target =
      input.type === "cron" ? generateSecureToken(32) : input.target;
    const nextCheckAt =
      input.type === "cron"
        ? new Date(
            now.getTime() +
              (input.intervalSeconds + input.gracePeriodSeconds) * 1000
          )
        : now;

    const [created] = await tx
      .insert(monitors)
      .values({
        organizationId: orgId,
        projectId: input.projectId,
        name: input.name,
        type: input.type,
        target,
        method: input.type === "api" ? input.method : "GET",
        intervalSeconds: input.intervalSeconds,
        timeoutSeconds: input.type === "cron" ? 10 : input.timeoutSeconds,
        gracePeriodSeconds:
          input.type === "cron" ? input.gracePeriodSeconds : null,
        expectedStatus: input.type === "cron" ? [200] : input.expectedStatus,
        configuration:
          input.type === "api"
            ? {
                headers: input.headers ?? {},
                body: input.body ?? null,
              }
            : {},
        status: "active",
        healthStatus: "unknown",
        nextCheckAt,
      })
      .returning();

    if (!created) throw new Error("Failed to create monitor");

    if (input.type === "api" && input.secrets) {
      const encrypted = await encryptSecret(
        JSON.stringify(input.secrets),
        c.env.ENCRYPTION_KEY
      );
      await tx.insert(monitorSecrets).values({
        monitorId: created.id,
        organizationId: orgId,
        encryptedPayload: encrypted.encryptedPayload,
        iv: encrypted.iv,
      });
    }

    return created;
  });

    return c.json({ monitor }, 201);
  } finally {
    c.executionCtx.waitUntil(pool.end().catch(() => {}));
  }
});

monitorRoutes.get(
  "/:orgId/monitors/:monitorId",
  requireOrgAccess("viewer"),
  async (c) => {
    const orgId = c.req.param("orgId");
    const monitorId = c.req.param("monitorId");
    const db = createHttpDb(c.env.DATABASE_URL);

    const [monitor] = await db
      .select()
      .from(monitors)
      .where(
        and(eq(monitors.id, monitorId), eq(monitors.organizationId, orgId))
      )
      .limit(1);

    if (!monitor) {
      return c.json({ error: "Monitor not found" }, 404);
    }

    const [secretRow] = await db
      .select({ id: monitorSecrets.id })
      .from(monitorSecrets)
      .where(eq(monitorSecrets.monitorId, monitor.id))
      .limit(1);

    return c.json({
      monitor,
      hasSecrets: Boolean(secretRow),
    });
  }
);

monitorRoutes.patch(
  "/:orgId/monitors/:monitorId",
  requireOrgAccess("member"),
  async (c) => {
    const orgId = c.req.param("orgId");
    const monitorId = c.req.param("monitorId");
    const body = await parseJsonBody(c, updateMonitorSchema);
    if (!body.ok) return body.response;

    const input = body.data;
    const { db, pool } = createPoolDb(c.env.DATABASE_URL);
    try {
      const [existing] = await db
      .select()
      .from(monitors)
      .where(
        and(eq(monitors.id, monitorId), eq(monitors.organizationId, orgId))
      )
      .limit(1);

    if (!existing) {
      return c.json({ error: "Monitor not found" }, 404);
    }

    if (input.target !== undefined) {
      if (existing.type === "cron") {
        return c.json(
          { error: "Cron heartbeat target token cannot be edited directly" },
          400
        );
      }
      const urlCheck = validateTargetUrl(input.target);
      if (!urlCheck.ok) {
        return c.json({ error: urlCheck.reason }, 400);
      }
    }

    if (input.intervalSeconds !== undefined) {
      const limits = await getOrgPlanLimits(db, orgId);
      if (input.intervalSeconds < limits.minIntervalSeconds) {
        return c.json(
          {
            error: `Minimum check interval on your current plan is ${limits.minIntervalSeconds} seconds.`,
          },
          403
        );
      }
    }

    const updated = await db.transaction(async (tx) => {
      const nextConfig = {
        ...existing.configuration,
        ...(input.headers !== undefined ? { headers: input.headers } : {}),
        ...(input.body !== undefined ? { body: input.body } : {}),
      };

      const [row] = await tx
        .update(monitors)
        .set({
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.target !== undefined ? { target: input.target } : {}),
          ...(input.method !== undefined ? { method: input.method } : {}),
          ...(input.intervalSeconds !== undefined
            ? { intervalSeconds: input.intervalSeconds }
            : {}),
          ...(input.timeoutSeconds !== undefined
            ? { timeoutSeconds: input.timeoutSeconds }
            : {}),
          ...(input.gracePeriodSeconds !== undefined
            ? { gracePeriodSeconds: input.gracePeriodSeconds }
            : {}),
          ...(input.expectedStatus !== undefined
            ? { expectedStatus: input.expectedStatus }
            : {}),
          configuration: nextConfig,
          updatedAt: new Date(),
        })
        .where(eq(monitors.id, monitorId))
        .returning();

      if (input.secrets !== undefined && existing.type === "api") {
        const encrypted = await encryptSecret(
          JSON.stringify(input.secrets),
          c.env.ENCRYPTION_KEY
        );
        await tx
          .insert(monitorSecrets)
          .values({
            monitorId,
            organizationId: orgId,
            encryptedPayload: encrypted.encryptedPayload,
            iv: encrypted.iv,
          })
          .onConflictDoUpdate({
            target: monitorSecrets.monitorId,
            set: {
              encryptedPayload: encrypted.encryptedPayload,
              iv: encrypted.iv,
              updatedAt: new Date(),
            },
          });
      }

      return row;
    });

      return c.json({ monitor: updated });
    } finally {
      c.executionCtx.waitUntil(pool.end().catch(() => {}));
    }
  }
);

monitorRoutes.delete(
  "/:orgId/monitors/:monitorId",
  requireOrgAccess("member"),
  async (c) => {
    const orgId = c.req.param("orgId");
    const monitorId = c.req.param("monitorId");
    const db = createHttpDb(c.env.DATABASE_URL);

    const deleted = await db
      .delete(monitors)
      .where(
        and(eq(monitors.id, monitorId), eq(monitors.organizationId, orgId))
      )
      .returning({ id: monitors.id });

    if (deleted.length === 0) {
      return c.json({ error: "Monitor not found" }, 404);
    }

    return c.json({ ok: true });
  }
);

monitorRoutes.post(
  "/:orgId/monitors/:monitorId/pause",
  requireOrgAccess("member"),
  async (c) => {
    const orgId = c.req.param("orgId");
    const monitorId = c.req.param("monitorId");
    const db = createHttpDb(c.env.DATABASE_URL);

    const [updated] = await db
      .update(monitors)
      .set({ status: "paused", claimedUntil: null, updatedAt: new Date() })
      .where(
        and(eq(monitors.id, monitorId), eq(monitors.organizationId, orgId))
      )
      .returning();

    if (!updated) {
      return c.json({ error: "Monitor not found" }, 404);
    }

    return c.json({ monitor: updated });
  }
);

monitorRoutes.post(
  "/:orgId/monitors/:monitorId/resume",
  requireOrgAccess("member"),
  async (c) => {
    const orgId = c.req.param("orgId");
    const monitorId = c.req.param("monitorId");
    const db = createHttpDb(c.env.DATABASE_URL);

    const [existing] = await db
      .select()
      .from(monitors)
      .where(
        and(eq(monitors.id, monitorId), eq(monitors.organizationId, orgId))
      )
      .limit(1);

    if (!existing) {
      return c.json({ error: "Monitor not found" }, 404);
    }

    const now = new Date();
    const nextCheckAt =
      existing.type === "cron"
        ? new Date(
            now.getTime() +
              (existing.intervalSeconds + (existing.gracePeriodSeconds ?? 180)) *
                1000
          )
        : now;

    const [updated] = await db
      .update(monitors)
      .set({
        status: "active",
        nextCheckAt,
        claimedUntil: null,
        updatedAt: now,
      })
      .where(eq(monitors.id, monitorId))
      .returning();

    return c.json({ monitor: updated });
  }
);

monitorRoutes.get(
  "/:orgId/monitors/:monitorId/checks",
  requireOrgAccess("viewer"),
  async (c) => {
    const orgId = c.req.param("orgId");
    const monitorId = c.req.param("monitorId");
    const limitParam = Number(c.req.query("limit") ?? "50");
    const limit = Number.isFinite(limitParam)
      ? Math.min(Math.max(limitParam, 1), 200)
      : 50;

    const db = createHttpDb(c.env.DATABASE_URL);
    const [monitor] = await db
      .select({ id: monitors.id, type: monitors.type })
      .from(monitors)
      .where(
        and(eq(monitors.id, monitorId), eq(monitors.organizationId, orgId))
      )
      .limit(1);

    if (!monitor) {
      return c.json({ error: "Monitor not found" }, 404);
    }

    if (monitor.type === "cron") {
      const heartbeats = await db
        .select()
        .from(cronHeartbeats)
        .where(eq(cronHeartbeats.monitorId, monitor.id))
        .orderBy(desc(cronHeartbeats.receivedAt))
        .limit(limit);

      return c.json({ type: "cron", heartbeats });
    }

    const checks = await db
      .select()
      .from(monitorChecks)
      .where(eq(monitorChecks.monitorId, monitor.id))
      .orderBy(desc(monitorChecks.checkedAt))
      .limit(limit);

    return c.json({ type: monitor.type, checks });
  }
);
