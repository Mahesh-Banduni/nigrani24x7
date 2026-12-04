import { Hono } from "hono";
import { and, count, eq } from "drizzle-orm";
import { createProjectSchema, updateOrgSchema } from "@nigrani24x7/shared";
import {
  createHttpDb,
  organizations,
  organizationMembers,
  users,
  projects,
  monitors,
  subscriptions,
  plans,
} from "@nigrani24x7/db";
import type { AppEnv } from "../env.js";
import { parseJsonBody } from "../lib/validation.js";
import { requireAuth } from "../middleware/auth.js";
import { requireOrgPermission } from "../middleware/org.js";

export const orgRoutes = new Hono<AppEnv>();

orgRoutes.use("/:orgId/*", requireAuth);
orgRoutes.use("/:orgId", requireAuth);

orgRoutes.get("/:orgId", requireOrgPermission("org:read"), async (c) => {
  const orgId = c.req.param("orgId");
  const db = createHttpDb(c.env.DATABASE_URL);

  const [[org], [monitorCount], [sub]] = await Promise.all([
    db
      .select()
      .from(organizations)
      .where(eq(organizations.id, orgId))
      .limit(1),
    db
      .select({ total: count() })
      .from(monitors)
      .where(eq(monitors.organizationId, orgId)),
    db
      .select({
        status: subscriptions.status,
        billingCycle: subscriptions.billingCycle,
        planCode: plans.code,
        planName: plans.name,
        maxMonitors: plans.maxMonitors,
        minIntervalSeconds: plans.minIntervalSeconds,
        historyDays: plans.historyDays,
      })
      .from(subscriptions)
      .innerJoin(plans, eq(subscriptions.planId, plans.id))
      .where(eq(subscriptions.organizationId, orgId))
      .limit(1),
  ]);

  if (!org) {
    return c.json({ error: "Organization not found" }, 404);
  }

  c.header("Cache-Control", "private, max-age=15, stale-while-revalidate=30");
  return c.json({
    organization: org,
    usage: {
      monitors: monitorCount?.total ?? 0,
    },
    subscription: sub ?? null,
  });
});

orgRoutes.patch("/:orgId", requireOrgPermission("org:update"), async (c) => {
  const orgId = c.req.param("orgId");
  const body = await parseJsonBody(c, updateOrgSchema);
  if (!body.ok) return body.response;

  const db = createHttpDb(c.env.DATABASE_URL);
  const [updated] = await db
    .update(organizations)
    .set({
      ...(body.data.name !== undefined ? { name: body.data.name } : {}),
      ...(body.data.timezone !== undefined
        ? { timezone: body.data.timezone }
        : {}),
      updatedAt: new Date(),
    })
    .where(eq(organizations.id, orgId))
    .returning();

  if (!updated) {
    return c.json({ error: "Organization not found" }, 404);
  }

  return c.json({ organization: updated });
});

orgRoutes.get("/:orgId/projects", requireOrgPermission("project:read"), async (c) => {
  const orgId = c.req.param("orgId");
  const db = createHttpDb(c.env.DATABASE_URL);

  const rows = await db
    .select()
    .from(projects)
    .where(eq(projects.organizationId, orgId));

  return c.json({ projects: rows });
});

orgRoutes.post("/:orgId/projects", requireOrgPermission("project:write"), async (c) => {
  const orgId = c.req.param("orgId");
  const body = await parseJsonBody(c, createProjectSchema);
  if (!body.ok) return body.response;

  const slug = body.data.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);

  if (!slug) {
    return c.json({ error: "Invalid project name" }, 400);
  }

  const db = createHttpDb(c.env.DATABASE_URL);
  const [existing] = await db
    .select({ id: projects.id })
    .from(projects)
    .where(and(eq(projects.organizationId, orgId), eq(projects.slug, slug)))
    .limit(1);

  if (existing) {
    return c.json(
      { error: "A project with this slug already exists in the organization" },
      409
    );
  }

  const [project] = await db
    .insert(projects)
    .values({
      organizationId: orgId,
      name: body.data.name,
      slug,
      environment: body.data.environment,
    })
    .returning();

  return c.json({ project }, 201);
});

orgRoutes.get("/:orgId/members", requireOrgPermission("team:read"), async (c) => {
  const orgId = c.req.param("orgId");
  const db = createHttpDb(c.env.DATABASE_URL);

  const members = await db
    .select({
      id: organizationMembers.id,
      role: organizationMembers.role,
      createdAt: organizationMembers.createdAt,
      userId: users.id,
      name: users.name,
      email: users.email,
    })
    .from(organizationMembers)
    .innerJoin(users, eq(organizationMembers.userId, users.id))
    .where(eq(organizationMembers.organizationId, orgId));

  return c.json({ members });
});
