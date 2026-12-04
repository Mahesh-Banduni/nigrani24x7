import { Hono } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { eq } from "drizzle-orm";
import { PLANS, loginSchema, registerSchema } from "@nigrani24x7/shared";
import {
  createHttpDb,
  createPoolDb,
  users,
  sessions,
  organizations,
  organizationMembers,
  projects,
  notificationChannels,
  plans,
  subscriptions,
} from "@nigrani24x7/db";
import type { AppEnv } from "../env.js";
import { sessionCache } from "../lib/cache.js";
import {
  generateSecureToken,
  hashPassword,
  sha256Hex,
  verifyPassword,
} from "../lib/crypto.js";
import { rateLimit } from "../lib/rate-limit.js";
import { parseJsonBody } from "../lib/validation.js";
import { requireAuth, SESSION_COOKIE_NAME } from "../middleware/auth.js";

export const authRoutes = new Hono<AppEnv>();

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  const suffix = generateSecureToken(4).toLowerCase().slice(0, 6);
  return `${base || "org"}-${suffix}`;
}

function setSessionCookie(
  c: Parameters<typeof setCookie>[0],
  token: string,
  appBaseUrl: string
) {
  const isSecure = appBaseUrl.startsWith("https://");
  setCookie(c, SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: isSecure,
    sameSite: "Lax",
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
}

authRoutes.post(
  "/register",
  rateLimit({ keyPrefix: "auth-register", windowMs: 60_000, max: 10 }),
  async (c) => {
  const body = await parseJsonBody(c, registerSchema);
  if (!body.ok) return body.response;

  const { name, email, password, organizationName } = body.data;
  const { db, pool } = createPoolDb(c.env.DATABASE_URL);

  try {
    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (existing) {
      return c.json({ error: "An account with this email already exists" }, 409);
    }

    const passwordHash = await hashPassword(password);
    const rawToken = generateSecureToken(32);
    const tokenHash = await sha256Hex(rawToken);
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
    const orgName = organizationName ?? `${name}'s Workspace`;

    const result = await db.transaction(async (tx) => {
      const [user] = await tx
        .insert(users)
        .values({
          name,
          email,
          passwordHash,
        })
        .returning({
          id: users.id,
          name: users.name,
          email: users.email,
        });

      if (!user) throw new Error("Failed to create user");

      const [org] = await tx
        .insert(organizations)
        .values({
          name: orgName,
          slug: slugify(orgName),
          ownerId: user.id,
        })
        .returning({
          id: organizations.id,
          name: organizations.name,
          slug: organizations.slug,
          timezone: organizations.timezone,
        });

      if (!org) throw new Error("Failed to create organization");

      await tx.insert(organizationMembers).values({
        organizationId: org.id,
        userId: user.id,
        role: "owner",
      });

      const [project] = await tx
        .insert(projects)
        .values({
          organizationId: org.id,
          name: "Production",
          slug: "production",
          environment: "production",
        })
        .returning({
          id: projects.id,
          name: projects.name,
          slug: projects.slug,
          environment: projects.environment,
        });

      await tx.insert(notificationChannels).values({
        organizationId: org.id,
        channelType: "email",
        name: "Default Email",
        configuration: { emails: [email] },
        isActive: true,
      });

      // Ensure free plan exists even on an unseeded database
      const freePlanDef = PLANS.free;
      await tx
        .insert(plans)
        .values({
          code: freePlanDef.code,
          name: freePlanDef.name,
          priceInrPaise: freePlanDef.priceInrPaise,
          maxMonitors: freePlanDef.maxMonitors,
          minIntervalSeconds: freePlanDef.minIntervalSeconds,
          historyDays: freePlanDef.historyDays,
          maxMembers: freePlanDef.maxMembers,
          features: freePlanDef.features,
        })
        .onConflictDoNothing({ target: plans.code });

      const [freePlan] = await tx
        .select({ id: plans.id })
        .from(plans)
        .where(eq(plans.code, "free"))
        .limit(1);

      if (freePlan) {
        await tx.insert(subscriptions).values({
          organizationId: org.id,
          planId: freePlan.id,
          provider: "internal",
          status: "active",
          billingCycle: "monthly",
        });
      }

      await tx.insert(sessions).values({
        userId: user.id,
        tokenHash,
        expiresAt,
      });

      return { user, org, project };
    });

    setSessionCookie(c, rawToken, c.env.APP_BASE_URL ?? "");
    return c.json(result, 201);
  } finally {
    c.executionCtx.waitUntil(pool.end().catch(() => {}));
  }
});

authRoutes.post(
  "/login",
  rateLimit({ keyPrefix: "auth-login", windowMs: 60_000, max: 20 }),
  async (c) => {
  const body = await parseJsonBody(c, loginSchema);
  if (!body.ok) return body.response;

  const { email, password } = body.data;
  const db = createHttpDb(c.env.DATABASE_URL);

  const [user] = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      passwordHash: users.passwordHash,
      systemRole: users.systemRole,
    })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return c.json({ error: "Invalid email or password" }, 401);
  }

  const rawToken = generateSecureToken(32);
  const tokenHash = await sha256Hex(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await db.insert(sessions).values({
    userId: user.id,
    tokenHash,
    expiresAt,
  });

  setSessionCookie(c, rawToken, c.env.APP_BASE_URL ?? "");
  return c.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      systemRole: user.systemRole,
    },
  });
});

authRoutes.post("/logout", async (c) => {
  const sessionToken = getCookie(c, SESSION_COOKIE_NAME);
  if (sessionToken) {
    const db = createHttpDb(c.env.DATABASE_URL);
    const tokenHash = await sha256Hex(sessionToken);
    sessionCache.delete(tokenHash);
    await db.delete(sessions).where(eq(sessions.tokenHash, tokenHash));
  }
  deleteCookie(c, SESSION_COOKIE_NAME, { path: "/" });
  return c.json({ ok: true });
});

authRoutes.get("/me", requireAuth, async (c) => {
  const userId = c.get("userId");
  if (!userId) {
    return c.json({ error: "Session user required" }, 401);
  }

  const db = createHttpDb(c.env.DATABASE_URL);
  const [user] = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      systemRole: users.systemRole,
      emailVerifiedAt: users.emailVerifiedAt,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user) {
    return c.json({ error: "User not found" }, 404);
  }

  const orgs = await db
    .select({
      id: organizations.id,
      name: organizations.name,
      slug: organizations.slug,
      timezone: organizations.timezone,
      role: organizationMembers.role,
    })
    .from(organizationMembers)
    .innerJoin(
      organizations,
      eq(organizationMembers.organizationId, organizations.id)
    )
    .where(eq(organizationMembers.userId, userId));

  return c.json({ user, organizations: orgs });
});
