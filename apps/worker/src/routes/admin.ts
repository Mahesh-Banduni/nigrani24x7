import { Hono } from "hono";
import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  isNotNull,
  isNull,
  ne,
  or,
  sql,
} from "drizzle-orm";
import { z } from "zod";
import { PLANS, type PlanCode } from "@nigrani24x7/shared";
import {
  createHttpDb,
  users,
  sessions,
  organizations,
  organizationMembers,
  projects,
  monitors,
  monitorChecks,
  incidents,
  plans,
  subscriptions,
  schedulerRuns,
  notificationChannels,
  notificationOutbox,
  apiTokens,
  auditLogs,
} from "@nigrani24x7/db";
import type { AppEnv } from "../env.js";
import { hashPassword, verifyPassword } from "../lib/crypto.js";
import { sendSmtpEmail } from "../engine/outbox.js";
import { parseJsonBody } from "../lib/validation.js";
import { requireAuth } from "../middleware/auth.js";
import { requireSuperAdmin } from "../middleware/admin.js";

export const adminRoutes = new Hono<AppEnv>();

adminRoutes.use("*", requireAuth, requireSuperAdmin);

function parsePagination(c: { req: { query: (k: string) => string | undefined } }) {
  const rawPage = Number(c.req.query("page") ?? "1");
  const rawPageSize = Number(c.req.query("pageSize") ?? "15");
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const pageSize =
    Number.isFinite(rawPageSize) && rawPageSize >= 1
      ? Math.min(100, Math.floor(rawPageSize))
      : 15;
  return { page, pageSize, offset: (page - 1) * pageSize };
}

const updateUserSchema = z.object({
  systemRole: z.enum(["user", "super_admin"]).optional(),
  emailVerified: z.boolean().optional(),
  name: z.string().trim().min(1).max(120).optional(),
});

const updateOrgSubSchema = z.object({
  planCode: z.enum(["free", "starter", "pro", "business"]),
  status: z.enum(["active", "trialing", "past_due", "canceled"]).optional(),
  billingCycle: z.enum(["monthly", "yearly"]).optional(),
});

const updateIncidentSchema = z.object({
  status: z.enum(["open", "acknowledged", "resolved"]),
});

adminRoutes.get("/overview", async (c) => {
  const db = createHttpDb(c.env.DATABASE_URL);
  const now = Date.now();
  const since24h = new Date(now - 24 * 60 * 60 * 1000);
  const since7d = new Date(now - 7 * 24 * 60 * 60 * 1000);

  const [
    [userStats],
    [orgCount],
    [projectCount],
    [monitorStats],
    [incidentStats],
    [checkStats24h],
    [outboxStats],
    subRows,
    recentChecks,
    recentUsers,
    recentOrgs,
  ] = await Promise.all([
    db
      .select({
        total: sql<number>`count(*)::int`,
        verified: sql<number>`count(*) filter (where ${users.emailVerifiedAt} is not null)::int`,
        superAdmins: sql<number>`count(*) filter (where ${users.systemRole} = 'super_admin')::int`,
      })
      .from(users),
    db.select({ total: count() }).from(organizations),
    db.select({ total: count() }).from(projects),
    db
      .select({
        total: sql<number>`count(*)::int`,
        active: sql<number>`count(*) filter (where ${monitors.status} = 'active')::int`,
        paused: sql<number>`count(*) filter (where ${monitors.status} = 'paused')::int`,
        healthy: sql<number>`count(*) filter (where ${monitors.healthStatus} = 'healthy')::int`,
        degraded: sql<number>`count(*) filter (where ${monitors.healthStatus} = 'degraded')::int`,
        down: sql<number>`count(*) filter (where ${monitors.healthStatus} = 'down')::int`,
        website: sql<number>`count(*) filter (where ${monitors.type} = 'website')::int`,
        api: sql<number>`count(*) filter (where ${monitors.type} = 'api')::int`,
        cron: sql<number>`count(*) filter (where ${monitors.type} = 'cron')::int`,
      })
      .from(monitors),
    db
      .select({
        total: sql<number>`count(*)::int`,
        open: sql<number>`count(*) filter (where ${incidents.status} != 'resolved')::int`,
        criticalOpen: sql<number>`count(*) filter (where ${incidents.status} != 'resolved' and ${incidents.severity} = 'critical')::int`,
      })
      .from(incidents),
    db
      .select({
        total: sql<number>`count(*)::int`,
        successes: sql<number>`count(*) filter (where ${monitorChecks.status} = 'success')::int`,
        avgLatencyMs: sql<number>`coalesce(round(avg(${monitorChecks.responseTimeMs}))::int, 0)`,
      })
      .from(monitorChecks)
      .where(gte(monitorChecks.checkedAt, since24h)),
    db
      .select({
        pending: sql<number>`count(*) filter (where ${notificationOutbox.status} = 'pending')::int`,
        failed: sql<number>`count(*) filter (where ${notificationOutbox.status} = 'failed')::int`,
      })
      .from(notificationOutbox),
    db
      .select({
        planCode: plans.code,
        planName: plans.name,
        priceInrPaise: plans.priceInrPaise,
        status: subscriptions.status,
      })
      .from(subscriptions)
      .innerJoin(plans, eq(subscriptions.planId, plans.id)),
    db
      .select({
        status: monitorChecks.status,
        responseTimeMs: monitorChecks.responseTimeMs,
        checkedAt: monitorChecks.checkedAt,
      })
      .from(monitorChecks)
      .where(gte(monitorChecks.checkedAt, since24h))
      .orderBy(monitorChecks.checkedAt)
      .limit(2000),
    db
      .select({ createdAt: users.createdAt })
      .from(users)
      .where(gte(users.createdAt, since7d)),
    db
      .select({ createdAt: organizations.createdAt })
      .from(organizations)
      .where(gte(organizations.createdAt, since7d)),
  ]);

  // Plan breakdown & MRR
  const planCounts = new Map<string, { code: string; name: string; count: number; mrrInrPaise: number }>();
  for (const p of Object.values(PLANS)) {
    planCounts.set(p.code, { code: p.code, name: p.name, count: 0, mrrInrPaise: 0 });
  }
  let mrrInrPaise = 0;
  for (const s of subRows) {
    const entry = planCounts.get(s.planCode) ?? {
      code: s.planCode,
      name: s.planName,
      count: 0,
      mrrInrPaise: 0,
    };
    entry.count++;
    if (s.status === "active") {
      entry.mrrInrPaise += s.priceInrPaise;
      mrrInrPaise += s.priceInrPaise;
    }
    planCounts.set(s.planCode, entry);
  }

  // Hourly 24h series
  const hourBuckets = new Map<
    string,
    { total: number; success: number; latencySum: number; latencyCount: number }
  >();
  for (const chk of recentChecks) {
    const d = new Date(chk.checkedAt);
    d.setMinutes(0, 0, 0);
    const key = d.toISOString();
    const b = hourBuckets.get(key) ?? {
      total: 0,
      success: 0,
      latencySum: 0,
      latencyCount: 0,
    };
    b.total++;
    if (chk.status === "success") b.success++;
    if (chk.responseTimeMs != null) {
      b.latencySum += chk.responseTimeMs;
      b.latencyCount++;
    }
    hourBuckets.set(key, b);
  }

  const series24h = Array.from(hourBuckets.entries()).map(([time, b]) => ({
    time,
    label: new Date(time).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    }),
    uptimePct: b.total > 0 ? Number(((b.success / b.total) * 100).toFixed(2)) : 100,
    avgLatencyMs: b.latencyCount > 0 ? Math.round(b.latencySum / b.latencyCount) : 0,
    checks: b.total,
  }));

  // 7-day signup series
  const dayBuckets = new Map<string, { date: string; label: string; users: number; organizations: number }>();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now - i * 24 * 60 * 60 * 1000);
    const key = d.toISOString().slice(0, 10);
    dayBuckets.set(key, {
      date: key,
      label: d.toLocaleDateString([], { month: "short", day: "numeric" }),
      users: 0,
      organizations: 0,
    });
  }
  for (const u of recentUsers) {
    const key = new Date(u.createdAt).toISOString().slice(0, 10);
    const b = dayBuckets.get(key);
    if (b) b.users++;
  }
  for (const o of recentOrgs) {
    const key = new Date(o.createdAt).toISOString().slice(0, 10);
    const b = dayBuckets.get(key);
    if (b) b.organizations++;
  }

  const totalChecks24h = checkStats24h?.total ?? 0;
  const successChecks24h = checkStats24h?.successes ?? 0;
  const uptime24hPct =
    totalChecks24h > 0
      ? Number(((successChecks24h / totalChecks24h) * 100).toFixed(2))
      : 100;

  return c.json({
    totals: {
      users: userStats?.total ?? 0,
      verifiedUsers: userStats?.verified ?? 0,
      superAdmins: userStats?.superAdmins ?? 0,
      organizations: orgCount?.total ?? 0,
      projects: projectCount?.total ?? 0,
      monitors: monitorStats?.total ?? 0,
      activeMonitors: monitorStats?.active ?? 0,
      pausedMonitors: monitorStats?.paused ?? 0,
      healthyMonitors: monitorStats?.healthy ?? 0,
      degradedMonitors: monitorStats?.degraded ?? 0,
      downMonitors: monitorStats?.down ?? 0,
      openIncidents: incidentStats?.open ?? 0,
      criticalOpenIncidents: incidentStats?.criticalOpen ?? 0,
      totalIncidents: incidentStats?.total ?? 0,
      checks24h: totalChecks24h,
      uptime24hPct,
      avgLatency24hMs: checkStats24h?.avgLatencyMs ?? 0,
      mrrInrPaise,
      pendingOutbox: outboxStats?.pending ?? 0,
      failedOutbox: outboxStats?.failed ?? 0,
    },
    monitorTypeBreakdown: {
      website: monitorStats?.website ?? 0,
      api: monitorStats?.api ?? 0,
      cron: monitorStats?.cron ?? 0,
    },
    planBreakdown: Array.from(planCounts.values()),
    series24h,
    signupSeries7d: Array.from(dayBuckets.values()),
  });
});

adminRoutes.get("/users", async (c) => {
  const db = createHttpDb(c.env.DATABASE_URL);
  const { page, pageSize, offset } = parsePagination(c);
  const search = c.req.query("search")?.trim() ?? "";
  const systemRole = c.req.query("systemRole") ?? "all";
  const verified = c.req.query("verified") ?? "all";
  const sortBy = c.req.query("sortBy") ?? "createdAt";
  const sortDir = c.req.query("sortDir") === "asc" ? "asc" : "desc";

  const conditions = [];
  if (search) {
    conditions.push(
      or(ilike(users.name, `%${search}%`), ilike(users.email, `%${search}%`))
    );
  }
  if (systemRole === "user" || systemRole === "super_admin") {
    conditions.push(eq(users.systemRole, systemRole));
  }
  if (verified === "verified") {
    conditions.push(isNotNull(users.emailVerifiedAt));
  } else if (verified === "unverified") {
    conditions.push(isNull(users.emailVerifiedAt));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const orderColumn =
    sortBy === "name"
      ? users.name
      : sortBy === "email"
        ? users.email
        : users.createdAt;
  const orderExpr = sortDir === "asc" ? asc(orderColumn) : desc(orderColumn);

  const [[totalRow], userRows] = await Promise.all([
    db.select({ total: count() }).from(users).where(whereClause),
    db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        systemRole: users.systemRole,
        emailVerifiedAt: users.emailVerifiedAt,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      })
      .from(users)
      .where(whereClause)
      .orderBy(orderExpr)
      .limit(pageSize)
      .offset(offset),
  ]);

  const userIds = userRows.map((u) => u.id);
  const orgCountsMap = new Map<string, number>();
  const ownedCountsMap = new Map<string, number>();
  const sessionCountsMap = new Map<string, number>();

  if (userIds.length > 0) {
    const [memberCounts, ownerCounts, sessCounts] = await Promise.all([
      db
        .select({
          userId: organizationMembers.userId,
          total: count(),
        })
        .from(organizationMembers)
        .where(inArray(organizationMembers.userId, userIds))
        .groupBy(organizationMembers.userId),
      db
        .select({
          ownerId: organizations.ownerId,
          total: count(),
        })
        .from(organizations)
        .where(inArray(organizations.ownerId, userIds))
        .groupBy(organizations.ownerId),
      db
        .select({
          userId: sessions.userId,
          total: count(),
        })
        .from(sessions)
        .where(
          and(
            inArray(sessions.userId, userIds),
            gte(sessions.expiresAt, new Date())
          )
        )
        .groupBy(sessions.userId),
    ]);

    for (const r of memberCounts) orgCountsMap.set(r.userId, r.total);
    for (const r of ownerCounts) ownedCountsMap.set(r.ownerId, r.total);
    for (const r of sessCounts) sessionCountsMap.set(r.userId, r.total);
  }

  const total = totalRow?.total ?? 0;
  return c.json({
    items: userRows.map((u) => ({
      ...u,
      orgCount: orgCountsMap.get(u.id) ?? 0,
      ownedOrgCount: ownedCountsMap.get(u.id) ?? 0,
      activeSessionsCount: sessionCountsMap.get(u.id) ?? 0,
    })),
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  });
});

adminRoutes.patch("/users/:userId", async (c) => {
  const targetUserId = c.req.param("userId");
  const actorUserId = c.get("userId");
  const body = await parseJsonBody(c, updateUserSchema);
  if (!body.ok) return body.response;

  if (
    targetUserId === actorUserId &&
    body.data.systemRole !== undefined &&
    body.data.systemRole !== "super_admin"
  ) {
    return c.json({ error: "Cannot demote your own super_admin role" }, 400);
  }

  const db = createHttpDb(c.env.DATABASE_URL);
  const updateData: Partial<typeof users.$inferInsert> = {
    updatedAt: new Date(),
  };
  if (body.data.systemRole !== undefined) {
    updateData.systemRole = body.data.systemRole;
  }
  if (body.data.name !== undefined) {
    updateData.name = body.data.name;
  }
  if (body.data.emailVerified !== undefined) {
    updateData.emailVerifiedAt = body.data.emailVerified ? new Date() : null;
  }

  const [updated] = await db
    .update(users)
    .set(updateData)
    .where(eq(users.id, targetUserId))
    .returning({
      id: users.id,
      name: users.name,
      email: users.email,
      systemRole: users.systemRole,
      emailVerifiedAt: users.emailVerifiedAt,
      createdAt: users.createdAt,
    });

  if (!updated) {
    return c.json({ error: "User not found" }, 404);
  }

  return c.json({ user: updated });
});

adminRoutes.post("/users/:userId/revoke-sessions", async (c) => {
  const targetUserId = c.req.param("userId");
  const db = createHttpDb(c.env.DATABASE_URL);
  await db.delete(sessions).where(eq(sessions.userId, targetUserId));
  return c.json({ ok: true });
});

adminRoutes.get("/organizations", async (c) => {
  const db = createHttpDb(c.env.DATABASE_URL);
  const { page, pageSize, offset } = parsePagination(c);
  const search = c.req.query("search")?.trim() ?? "";
  const planCode = c.req.query("planCode") ?? "all";
  const subscriptionStatus = c.req.query("subscriptionStatus") ?? "all";
  const sortBy = c.req.query("sortBy") ?? "createdAt";
  const sortDir = c.req.query("sortDir") === "asc" ? "asc" : "desc";

  const conditions = [];
  if (search) {
    conditions.push(
      or(
        ilike(organizations.name, `%${search}%`),
        ilike(organizations.slug, `%${search}%`),
        ilike(users.email, `%${search}%`)
      )
    );
  }
  if (planCode !== "all") {
    conditions.push(eq(plans.code, planCode));
  }
  if (subscriptionStatus !== "all") {
    conditions.push(eq(subscriptions.status, subscriptionStatus));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const orderColumn =
    sortBy === "name" ? organizations.name : organizations.createdAt;
  const orderExpr = sortDir === "asc" ? asc(orderColumn) : desc(orderColumn);

  const [[totalRow], orgRows] = await Promise.all([
    db
      .select({ total: count() })
      .from(organizations)
      .innerJoin(users, eq(organizations.ownerId, users.id))
      .leftJoin(subscriptions, eq(organizations.id, subscriptions.organizationId))
      .leftJoin(plans, eq(subscriptions.planId, plans.id))
      .where(whereClause),
    db
      .select({
        id: organizations.id,
        name: organizations.name,
        slug: organizations.slug,
        timezone: organizations.timezone,
        createdAt: organizations.createdAt,
        ownerId: users.id,
        ownerName: users.name,
        ownerEmail: users.email,
        planCode: plans.code,
        planName: plans.name,
        maxMonitors: plans.maxMonitors,
        subscriptionStatus: subscriptions.status,
        billingCycle: subscriptions.billingCycle,
      })
      .from(organizations)
      .innerJoin(users, eq(organizations.ownerId, users.id))
      .leftJoin(subscriptions, eq(organizations.id, subscriptions.organizationId))
      .leftJoin(plans, eq(subscriptions.planId, plans.id))
      .where(whereClause)
      .orderBy(orderExpr)
      .limit(pageSize)
      .offset(offset),
  ]);

  const orgIds = orgRows.map((o) => o.id);
  const memberMap = new Map<string, number>();
  const monitorMap = new Map<string, { total: number; down: number }>();
  const incidentMap = new Map<string, number>();

  if (orgIds.length > 0) {
    const [mCounts, monCounts, incCounts] = await Promise.all([
      db
        .select({
          organizationId: organizationMembers.organizationId,
          total: count(),
        })
        .from(organizationMembers)
        .where(inArray(organizationMembers.organizationId, orgIds))
        .groupBy(organizationMembers.organizationId),
      db
        .select({
          organizationId: monitors.organizationId,
          total: sql<number>`count(*)::int`,
          down: sql<number>`count(*) filter (where ${monitors.healthStatus} = 'down')::int`,
        })
        .from(monitors)
        .where(inArray(monitors.organizationId, orgIds))
        .groupBy(monitors.organizationId),
      db
        .select({
          organizationId: incidents.organizationId,
          total: count(),
        })
        .from(incidents)
        .where(
          and(
            inArray(incidents.organizationId, orgIds),
            ne(incidents.status, "resolved")
          )
        )
        .groupBy(incidents.organizationId),
    ]);

    for (const r of mCounts) memberMap.set(r.organizationId, r.total);
    for (const r of monCounts)
      monitorMap.set(r.organizationId, { total: r.total, down: r.down });
    for (const r of incCounts) incidentMap.set(r.organizationId, r.total);
  }

  const total = totalRow?.total ?? 0;
  return c.json({
    items: orgRows.map((o) => ({
      id: o.id,
      name: o.name,
      slug: o.slug,
      timezone: o.timezone,
      createdAt: o.createdAt,
      owner: {
        id: o.ownerId,
        name: o.ownerName,
        email: o.ownerEmail,
      },
      planCode: o.planCode ?? "free",
      planName: o.planName ?? "Free",
      maxMonitors: o.maxMonitors ?? 5,
      subscriptionStatus: o.subscriptionStatus ?? "active",
      billingCycle: o.billingCycle ?? "monthly",
      memberCount: memberMap.get(o.id) ?? 0,
      monitorCount: monitorMap.get(o.id)?.total ?? 0,
      downMonitorCount: monitorMap.get(o.id)?.down ?? 0,
      openIncidentCount: incidentMap.get(o.id) ?? 0,
    })),
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  });
});

adminRoutes.patch("/organizations/:orgId/subscription", async (c) => {
  const orgId = c.req.param("orgId");
  const actorUserId = c.get("userId");
  const body = await parseJsonBody(c, updateOrgSubSchema);
  if (!body.ok) return body.response;

  const db = createHttpDb(c.env.DATABASE_URL);
  const [org] = await db
    .select({ id: organizations.id })
    .from(organizations)
    .where(eq(organizations.id, orgId))
    .limit(1);

  if (!org) {
    return c.json({ error: "Organization not found" }, 404);
  }

  const planDef = PLANS[body.data.planCode as PlanCode];
  await db
    .insert(plans)
    .values({
      code: planDef.code,
      name: planDef.name,
      priceInrPaise: planDef.priceInrPaise,
      maxMonitors: planDef.maxMonitors,
      minIntervalSeconds: planDef.minIntervalSeconds,
      historyDays: planDef.historyDays,
      maxMembers: planDef.maxMembers,
      features: planDef.features,
    })
    .onConflictDoNothing({ target: plans.code });

  const [planRow] = await db
    .select({ id: plans.id })
    .from(plans)
    .where(eq(plans.code, body.data.planCode))
    .limit(1);

  if (!planRow) {
    return c.json({ error: "Plan not found" }, 500);
  }

  const status = body.data.status ?? "active";
  const billingCycle = body.data.billingCycle ?? "monthly";

  await db
    .insert(subscriptions)
    .values({
      organizationId: orgId,
      planId: planRow.id,
      provider: "internal",
      status,
      billingCycle,
    })
    .onConflictDoUpdate({
      target: subscriptions.organizationId,
      set: {
        planId: planRow.id,
        status,
        billingCycle,
        updatedAt: new Date(),
      },
    });

  await db.insert(auditLogs).values({
    organizationId: orgId,
    userId: actorUserId,
    action: "admin.subscription.updated",
    resourceType: "subscription",
    metadata: {
      planCode: body.data.planCode,
      status,
      billingCycle,
    },
  });

  return c.json({ ok: true, planCode: body.data.planCode, status, billingCycle });
});

adminRoutes.get("/monitors", async (c) => {
  const db = createHttpDb(c.env.DATABASE_URL);
  const { page, pageSize, offset } = parsePagination(c);
  const search = c.req.query("search")?.trim() ?? "";
  const type = c.req.query("type") ?? "all";
  const healthStatus = c.req.query("healthStatus") ?? "all";
  const status = c.req.query("status") ?? "all";

  const conditions = [];
  if (search) {
    conditions.push(
      or(
        ilike(monitors.name, `%${search}%`),
        ilike(monitors.target, `%${search}%`),
        ilike(organizations.name, `%${search}%`)
      )
    );
  }
  if (type === "website" || type === "api" || type === "cron") {
    conditions.push(eq(monitors.type, type));
  }
  if (
    healthStatus === "healthy" ||
    healthStatus === "degraded" ||
    healthStatus === "down" ||
    healthStatus === "unknown"
  ) {
    conditions.push(eq(monitors.healthStatus, healthStatus));
  }
  if (status === "active" || status === "paused") {
    conditions.push(eq(monitors.status, status));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [[totalRow], rows] = await Promise.all([
    db
      .select({ total: count() })
      .from(monitors)
      .innerJoin(organizations, eq(monitors.organizationId, organizations.id))
      .where(whereClause),
    db
      .select({
        id: monitors.id,
        name: monitors.name,
        type: monitors.type,
        target: monitors.target,
        status: monitors.status,
        healthStatus: monitors.healthStatus,
        intervalSeconds: monitors.intervalSeconds,
        consecutiveFailures: monitors.consecutiveFailures,
        lastCheckedAt: monitors.lastCheckedAt,
        organizationId: organizations.id,
        organizationName: organizations.name,
        projectName: projects.name,
      })
      .from(monitors)
      .innerJoin(organizations, eq(monitors.organizationId, organizations.id))
      .innerJoin(projects, eq(monitors.projectId, projects.id))
      .where(whereClause)
      .orderBy(desc(monitors.createdAt))
      .limit(pageSize)
      .offset(offset),
  ]);

  const total = totalRow?.total ?? 0;
  return c.json({
    items: rows,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  });
});

adminRoutes.post("/monitors/:monitorId/toggle", async (c) => {
  const monitorId = c.req.param("monitorId");
  const actorUserId = c.get("userId");
  const db = createHttpDb(c.env.DATABASE_URL);

  const [mon] = await db
    .select({
      id: monitors.id,
      status: monitors.status,
      organizationId: monitors.organizationId,
    })
    .from(monitors)
    .where(eq(monitors.id, monitorId))
    .limit(1);

  if (!mon) {
    return c.json({ error: "Monitor not found" }, 404);
  }

  const nextStatus = mon.status === "active" ? "paused" : "active";
  await db
    .update(monitors)
    .set({ status: nextStatus, updatedAt: new Date() })
    .where(eq(monitors.id, monitorId));

  await db.insert(auditLogs).values({
    organizationId: mon.organizationId,
    userId: actorUserId,
    action: `admin.monitor.${nextStatus}`,
    resourceType: "monitor",
    resourceId: mon.id,
    metadata: { status: nextStatus },
  });

  return c.json({ ok: true, status: nextStatus });
});

adminRoutes.get("/incidents", async (c) => {
  const db = createHttpDb(c.env.DATABASE_URL);
  const { page, pageSize, offset } = parsePagination(c);
  const search = c.req.query("search")?.trim() ?? "";
  const status = c.req.query("status") ?? "all";
  const severity = c.req.query("severity") ?? "all";

  const conditions = [];
  if (search) {
    conditions.push(
      or(
        ilike(incidents.title, `%${search}%`),
        ilike(organizations.name, `%${search}%`),
        ilike(monitors.name, `%${search}%`)
      )
    );
  }
  if (status === "open" || status === "acknowledged" || status === "resolved") {
    conditions.push(eq(incidents.status, status));
  }
  if (severity === "minor" || severity === "major" || severity === "critical") {
    conditions.push(eq(incidents.severity, severity));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [[totalRow], rows] = await Promise.all([
    db
      .select({ total: count() })
      .from(incidents)
      .innerJoin(organizations, eq(incidents.organizationId, organizations.id))
      .innerJoin(monitors, eq(incidents.monitorId, monitors.id))
      .where(whereClause),
    db
      .select({
        id: incidents.id,
        title: incidents.title,
        severity: incidents.severity,
        status: incidents.status,
        startedAt: incidents.startedAt,
        resolvedAt: incidents.resolvedAt,
        organizationId: organizations.id,
        organizationName: organizations.name,
        monitorId: monitors.id,
        monitorName: monitors.name,
      })
      .from(incidents)
      .innerJoin(organizations, eq(incidents.organizationId, organizations.id))
      .innerJoin(monitors, eq(incidents.monitorId, monitors.id))
      .where(whereClause)
      .orderBy(desc(incidents.startedAt))
      .limit(pageSize)
      .offset(offset),
  ]);

  const total = totalRow?.total ?? 0;
  return c.json({
    items: rows,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  });
});

adminRoutes.patch("/incidents/:incidentId", async (c) => {
  const incidentId = c.req.param("incidentId");
  const actorUserId = c.get("userId");
  const body = await parseJsonBody(c, updateIncidentSchema);
  if (!body.ok) return body.response;

  const db = createHttpDb(c.env.DATABASE_URL);
  const [updated] = await db
    .update(incidents)
    .set({
      status: body.data.status,
      resolvedAt: body.data.status === "resolved" ? new Date() : null,
    })
    .where(eq(incidents.id, incidentId))
    .returning();

  if (!updated) {
    return c.json({ error: "Incident not found" }, 404);
  }

  await db.insert(auditLogs).values({
    organizationId: updated.organizationId,
    userId: actorUserId,
    action: `admin.incident.${body.data.status}`,
    resourceType: "incident",
    resourceId: updated.id,
    metadata: { status: body.data.status },
  });

  return c.json({ incident: updated });
});

adminRoutes.get("/system", async (c) => {
  const db = createHttpDb(c.env.DATABASE_URL);

  const [runs, outboxItems, logs] = await Promise.all([
    db
      .select()
      .from(schedulerRuns)
      .orderBy(desc(schedulerRuns.startedAt))
      .limit(20),
    db
      .select({
        id: notificationOutbox.id,
        eventType: notificationOutbox.eventType,
        status: notificationOutbox.status,
        attempts: notificationOutbox.attempts,
        maxAttempts: notificationOutbox.maxAttempts,
        lastError: notificationOutbox.lastError,
        createdAt: notificationOutbox.createdAt,
        sentAt: notificationOutbox.sentAt,
        organizationName: organizations.name,
      })
      .from(notificationOutbox)
      .innerJoin(
        organizations,
        eq(notificationOutbox.organizationId, organizations.id)
      )
      .orderBy(desc(notificationOutbox.createdAt))
      .limit(20),
    db
      .select({
        id: auditLogs.id,
        action: auditLogs.action,
        resourceType: auditLogs.resourceType,
        metadata: auditLogs.metadata,
        createdAt: auditLogs.createdAt,
        organizationName: organizations.name,
        userEmail: users.email,
      })
      .from(auditLogs)
      .innerJoin(organizations, eq(auditLogs.organizationId, organizations.id))
      .leftJoin(users, eq(auditLogs.userId, users.id))
      .orderBy(desc(auditLogs.createdAt))
      .limit(30),
  ]);

  return c.json({
    schedulerRuns: runs,
    outbox: outboxItems,
    auditLogs: logs,
  });
});

const updatePlanSchema = z.object({
  name: z.string().trim().min(1).max(64).optional(),
  priceInrPaise: z.number().int().min(0).optional(),
  maxMonitors: z.number().int().min(1).optional(),
  minIntervalSeconds: z.number().int().min(10).optional(),
  historyDays: z.number().int().min(1).optional(),
  maxMembers: z.number().int().min(1).optional(),
});

adminRoutes.get("/billing", async (c) => {
  const db = createHttpDb(c.env.DATABASE_URL);
  const { page, pageSize, offset } = parsePagination(c);
  const planCode = c.req.query("planCode") ?? "all";
  const status = c.req.query("status") ?? "all";
  const search = c.req.query("search")?.trim() ?? "";

  const conditions = [];
  if (planCode !== "all") {
    conditions.push(eq(plans.code, planCode));
  }
  if (status !== "all") {
    conditions.push(eq(subscriptions.status, status));
  }
  if (search) {
    conditions.push(
      or(
        ilike(organizations.name, `%${search}%`),
        ilike(organizations.slug, `%${search}%`),
        ilike(users.email, `%${search}%`)
      )
    );
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [planRows, allSubs, [totalRow], subRows] = await Promise.all([
    db.select().from(plans).orderBy(asc(plans.priceInrPaise)),
    db
      .select({
        status: subscriptions.status,
        billingCycle: subscriptions.billingCycle,
        priceInrPaise: plans.priceInrPaise,
      })
      .from(subscriptions)
      .innerJoin(plans, eq(subscriptions.planId, plans.id)),
    db
      .select({ total: count() })
      .from(subscriptions)
      .innerJoin(organizations, eq(subscriptions.organizationId, organizations.id))
      .innerJoin(users, eq(organizations.ownerId, users.id))
      .innerJoin(plans, eq(subscriptions.planId, plans.id))
      .where(whereClause),
    db
      .select({
        id: subscriptions.id,
        organizationId: organizations.id,
        organizationName: organizations.name,
        organizationSlug: organizations.slug,
        ownerEmail: users.email,
        planId: plans.id,
        planCode: plans.code,
        planName: plans.name,
        priceInrPaise: plans.priceInrPaise,
        status: subscriptions.status,
        billingCycle: subscriptions.billingCycle,
        provider: subscriptions.provider,
        currentPeriodEnd: subscriptions.currentPeriodEnd,
        updatedAt: subscriptions.updatedAt,
      })
      .from(subscriptions)
      .innerJoin(organizations, eq(subscriptions.organizationId, organizations.id))
      .innerJoin(users, eq(organizations.ownerId, users.id))
      .innerJoin(plans, eq(subscriptions.planId, plans.id))
      .where(whereClause)
      .orderBy(desc(subscriptions.updatedAt))
      .limit(pageSize)
      .offset(offset),
  ]);

  let mrrInrPaise = 0;
  let activePaid = 0;
  let pastDue = 0;
  for (const s of allSubs) {
    if (s.status === "active") {
      mrrInrPaise += s.priceInrPaise;
      if (s.priceInrPaise > 0) activePaid++;
    } else if (s.status === "past_due") {
      pastDue++;
    }
  }

  const total = totalRow?.total ?? 0;
  return c.json({
    summary: {
      mrrInrPaise,
      arrInrPaise: mrrInrPaise * 12,
      activePaid,
      pastDue,
      totalSubscriptions: allSubs.length,
    },
    plans: planRows,
    subscriptions: {
      items: subRows,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    },
  });
});

adminRoutes.patch("/plans/:planId", async (c) => {
  const planId = c.req.param("planId");
  const body = await parseJsonBody(c, updatePlanSchema);
  if (!body.ok) return body.response;

  const db = createHttpDb(c.env.DATABASE_URL);
  const [updated] = await db
    .update(plans)
    .set(body.data)
    .where(eq(plans.id, planId))
    .returning();

  if (!updated) {
    return c.json({ error: "Plan not found" }, 404);
  }

  return c.json({ plan: updated });
});

adminRoutes.get("/notifications", async (c) => {
  const db = createHttpDb(c.env.DATABASE_URL);
  const { page, pageSize, offset } = parsePagination(c);
  const search = c.req.query("search")?.trim() ?? "";
  const channelType = c.req.query("channelType") ?? "all";
  const outboxStatus = c.req.query("outboxStatus") ?? "all";

  const chanConditions = [];
  if (search) {
    chanConditions.push(
      or(
        ilike(notificationChannels.name, `%${search}%`),
        ilike(organizations.name, `%${search}%`)
      )
    );
  }
  if (channelType === "email" || channelType === "webhook") {
    chanConditions.push(eq(notificationChannels.channelType, channelType));
  }
  const chanWhere =
    chanConditions.length > 0 ? and(...chanConditions) : undefined;

  const outboxWhere =
    outboxStatus === "pending" ||
    outboxStatus === "sent" ||
    outboxStatus === "failed"
      ? eq(notificationOutbox.status, outboxStatus)
      : undefined;

  const [[totalChan], channels, outboxItems] = await Promise.all([
    db
      .select({ total: count() })
      .from(notificationChannels)
      .innerJoin(
        organizations,
        eq(notificationChannels.organizationId, organizations.id)
      )
      .where(chanWhere),
    db
      .select({
        id: notificationChannels.id,
        name: notificationChannels.name,
        channelType: notificationChannels.channelType,
        isActive: notificationChannels.isActive,
        configuration: notificationChannels.configuration,
        createdAt: notificationChannels.createdAt,
        organizationName: organizations.name,
      })
      .from(notificationChannels)
      .innerJoin(
        organizations,
        eq(notificationChannels.organizationId, organizations.id)
      )
      .where(chanWhere)
      .orderBy(desc(notificationChannels.createdAt))
      .limit(pageSize)
      .offset(offset),
    db
      .select({
        id: notificationOutbox.id,
        eventType: notificationOutbox.eventType,
        status: notificationOutbox.status,
        attempts: notificationOutbox.attempts,
        maxAttempts: notificationOutbox.maxAttempts,
        lastError: notificationOutbox.lastError,
        createdAt: notificationOutbox.createdAt,
        sentAt: notificationOutbox.sentAt,
        organizationName: organizations.name,
      })
      .from(notificationOutbox)
      .innerJoin(
        organizations,
        eq(notificationOutbox.organizationId, organizations.id)
      )
      .where(outboxWhere)
      .orderBy(desc(notificationOutbox.createdAt))
      .limit(25),
  ]);

  const total = totalChan?.total ?? 0;
  return c.json({
    smtp: {
      configured: Boolean(
        c.env.SMTP_HOST && c.env.SMTP_USER && c.env.SMTP_PASS
      ),
      host: c.env.SMTP_HOST || null,
      port: Number(c.env.SMTP_PORT || "587"),
      secure:
        c.env.SMTP_SECURE !== undefined
          ? c.env.SMTP_SECURE === "true"
          : Number(c.env.SMTP_PORT || "587") === 465,
      from: c.env.EMAIL_FROM || "alerts@nigrani24x7.com",
    },
    channels: {
      items: channels,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    },
    outbox: outboxItems,
  });
});

adminRoutes.post("/notifications/test-smtp", async (c) => {
  const body = await parseJsonBody(
    c,
    z.object({ to: z.string().trim().email() })
  );
  if (!body.ok) return body.response;

  const result = await sendSmtpEmail(
    c.env,
    [body.data.to],
    "[Nigrani24x7] SMTP Configuration Test",
    `This is a test email sent from the Nigrani24x7 Admin Console at ${new Date().toISOString()}.`
  );

  if (!result.ok) {
    return c.json({ error: result.error }, 400);
  }

  return c.json({ ok: true, messageId: result.messageId ?? null });
});

adminRoutes.post("/notifications/outbox/:outboxId/retry", async (c) => {
  const outboxId = c.req.param("outboxId");
  const db = createHttpDb(c.env.DATABASE_URL);

  const [updated] = await db
    .update(notificationOutbox)
    .set({
      status: "pending",
      attempts: 0,
      nextRetryAt: new Date(),
      lastError: null,
    })
    .where(eq(notificationOutbox.id, outboxId))
    .returning();

  if (!updated) {
    return c.json({ error: "Outbox item not found" }, 404);
  }

  return c.json({ ok: true });
});

adminRoutes.get("/settings", async (c) => {
  const userId = c.get("userId")!;
  const db = createHttpDb(c.env.DATABASE_URL);

  const [[adminUser], tokenRows] = await Promise.all([
    db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        systemRole: users.systemRole,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1),
    db
      .select({
        id: apiTokens.id,
        name: apiTokens.name,
        lastUsedAt: apiTokens.lastUsedAt,
        createdAt: apiTokens.createdAt,
        organizationName: organizations.name,
      })
      .from(apiTokens)
      .innerJoin(organizations, eq(apiTokens.organizationId, organizations.id))
      .orderBy(desc(apiTokens.createdAt))
      .limit(50),
  ]);

  return c.json({
    adminUser: adminUser ?? null,
    diagnostics: {
      databaseConnected: true,
      appBaseUrl: c.env.APP_BASE_URL || "http://localhost:3000",
      emailFrom: c.env.EMAIL_FROM || "alerts@nigrani24x7.com",
      smtpConfigured: Boolean(
        c.env.SMTP_HOST && c.env.SMTP_USER && c.env.SMTP_PASS
      ),
      encryptionKeyConfigured: Boolean(c.env.ENCRYPTION_KEY),
      sessionSecretConfigured: Boolean(c.env.SESSION_SECRET),
    },
    apiTokens: tokenRows,
  });
});

adminRoutes.patch("/settings/profile", async (c) => {
  const userId = c.get("userId")!;
  const body = await parseJsonBody(
    c,
    z.object({ name: z.string().trim().min(1).max(120) })
  );
  if (!body.ok) return body.response;

  const db = createHttpDb(c.env.DATABASE_URL);
  const [updated] = await db
    .update(users)
    .set({ name: body.data.name, updatedAt: new Date() })
    .where(eq(users.id, userId))
    .returning({
      id: users.id,
      name: users.name,
      email: users.email,
      systemRole: users.systemRole,
    });

  return c.json({ user: updated });
});

adminRoutes.post("/settings/password", async (c) => {
  const userId = c.get("userId")!;
  const body = await parseJsonBody(
    c,
    z.object({
      currentPassword: z.string().min(1),
      newPassword: z.string().min(8).max(128),
    })
  );
  if (!body.ok) return body.response;

  const db = createHttpDb(c.env.DATABASE_URL);
  const [user] = await db
    .select({ id: users.id, passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (
    !user ||
    !(await verifyPassword(body.data.currentPassword, user.passwordHash))
  ) {
    return c.json({ error: "Current password is incorrect" }, 400);
  }

  const nextHash = await hashPassword(body.data.newPassword);
  await db
    .update(users)
    .set({ passwordHash: nextHash, updatedAt: new Date() })
    .where(eq(users.id, userId));

  return c.json({ ok: true });
});

adminRoutes.delete("/api-tokens/:tokenId", async (c) => {
  const tokenId = c.req.param("tokenId");
  const db = createHttpDb(c.env.DATABASE_URL);
  await db.delete(apiTokens).where(eq(apiTokens.id, tokenId));
  return c.json({ ok: true });
});
