import { Hono } from "hono";
import { and, asc, desc, eq, ne } from "drizzle-orm";
import { incidentListQuerySchema } from "@nigrani24x7/shared";
import {
  createHttpDb,
  createPoolDb,
  incidents,
  incidentEvents,
} from "@nigrani24x7/db";
import type { AppEnv } from "../env.js";
import { dashboardCache } from "../lib/cache.js";
import { parseQuery, parseUuidParam } from "../lib/validation.js";
import { requireAuth } from "../middleware/auth.js";
import { requireOrgPermission } from "../middleware/org.js";

export const incidentRoutes = new Hono<AppEnv>();

incidentRoutes.use("/:orgId/incidents*", requireAuth);

incidentRoutes.get(
  "/:orgId/incidents",
  requireOrgPermission("incident:read"),
  async (c) => {
    const orgId = c.req.param("orgId");
    const query = parseQuery(c, incidentListQuerySchema);
    if (!query.ok) return query.response;

    const db = createHttpDb(c.env.DATABASE_URL);
    const conditions = [eq(incidents.organizationId, orgId)];
    if (query.data.status) conditions.push(eq(incidents.status, query.data.status));
    if (query.data.severity)
      conditions.push(eq(incidents.severity, query.data.severity));

    const rows = await db
      .select()
      .from(incidents)
      .where(and(...conditions))
      .orderBy(desc(incidents.startedAt))
      .limit(query.data.limit);

    return c.json({ incidents: rows });
  }
);

incidentRoutes.get(
  "/:orgId/incidents/:incidentId",
  requireOrgPermission("incident:read"),
  async (c) => {
    const orgId = c.req.param("orgId");
    const incidentIdParam = parseUuidParam(c, "incidentId");
    if (!incidentIdParam.ok) return incidentIdParam.response;
    const incidentId = incidentIdParam.value;
    const db = createHttpDb(c.env.DATABASE_URL);

    const [incident] = await db
      .select()
      .from(incidents)
      .where(
        and(eq(incidents.id, incidentId), eq(incidents.organizationId, orgId))
      )
      .limit(1);

    if (!incident) {
      return c.json({ error: "Incident not found" }, 404);
    }

    const events = await db
      .select()
      .from(incidentEvents)
      .where(eq(incidentEvents.incidentId, incident.id))
      .orderBy(asc(incidentEvents.createdAt));

    return c.json({ incident, events });
  }
);

incidentRoutes.post(
  "/:orgId/incidents/:incidentId/acknowledge",
  requireOrgPermission("incident:write"),
  async (c) => {
    const orgId = c.req.param("orgId");
    const incidentIdParam = parseUuidParam(c, "incidentId");
    if (!incidentIdParam.ok) return incidentIdParam.response;
    const incidentId = incidentIdParam.value;
    const { db, pool } = createPoolDb(c.env.DATABASE_URL);

    try {
      const updated = await db.transaction(async (tx) => {
        const [row] = await tx
          .update(incidents)
          .set({ status: "acknowledged" })
          .where(
            and(
              eq(incidents.id, incidentId),
              eq(incidents.organizationId, orgId),
              eq(incidents.status, "open")
            )
          )
          .returning();

        if (!row) return null;

        await tx.insert(incidentEvents).values({
          incidentId: row.id,
          eventType: "acknowledged",
          message: "Incident acknowledged by team member.",
        });

        return row;
      });

      if (!updated) {
        return c.json({ error: "Open incident not found" }, 404);
      }

      dashboardCache.deleteByPrefix(`dashboard:${orgId}:`);
      return c.json({ incident: updated });
    } finally {
      c.executionCtx.waitUntil(pool.end().catch(() => {}));
    }
  }
);

incidentRoutes.post(
  "/:orgId/incidents/:incidentId/resolve",
  requireOrgPermission("incident:write"),
  async (c) => {
    const orgId = c.req.param("orgId");
    const incidentIdParam = parseUuidParam(c, "incidentId");
    if (!incidentIdParam.ok) return incidentIdParam.response;
    const incidentId = incidentIdParam.value;
    const { db, pool } = createPoolDb(c.env.DATABASE_URL);

    try {
      const now = new Date();
      const updated = await db.transaction(async (tx) => {
        const [row] = await tx
          .update(incidents)
          .set({ status: "resolved", resolvedAt: now })
          .where(
            and(
              eq(incidents.id, incidentId),
              eq(incidents.organizationId, orgId),
              ne(incidents.status, "resolved")
            )
          )
          .returning();

        if (!row) return null;

        await tx.insert(incidentEvents).values({
          incidentId: row.id,
          eventType: "resolved",
          message: "Incident manually resolved by team member.",
        });

        return row;
      });

      if (!updated) {
        return c.json({ error: "Active incident not found" }, 404);
      }

      return c.json({ incident: updated });
    } finally {
      c.executionCtx.waitUntil(pool.end().catch(() => {}));
    }
  }
);
