import type { MiddlewareHandler } from "hono";
import { and, eq } from "drizzle-orm";
import {
  hasMinOrgRole,
  hasOrgPermission,
  uuidSchema,
  type OrgPermission,
  type OrgRole,
} from "@nigrani24x7/shared";
import { createHttpDb, organizationMembers } from "@nigrani24x7/db";
import type { AppEnv } from "../env.js";
import { orgMembershipCache } from "../lib/cache.js";

async function resolveMembershipRole(
  databaseUrl: string,
  orgId: string,
  userId: string
): Promise<string | null> {
  const cacheKey = `${orgId}:${userId}`;
  const cached = orgMembershipCache.get(cacheKey);
  if (cached) return cached;

  const db = createHttpDb(databaseUrl);
  const [membership] = await db
    .select({ role: organizationMembers.role })
    .from(organizationMembers)
    .where(
      and(
        eq(organizationMembers.organizationId, orgId),
        eq(organizationMembers.userId, userId)
      )
    )
    .limit(1);

  if (!membership) return null;
  orgMembershipCache.set(cacheKey, membership.role, 15_000);
  return membership.role;
}

/**
 * Verifies the authenticated user (or API token) has access to `:orgId`
 * and enforces a minimum organization role.
 */
export function requireOrgAccess(
  minRole: OrgRole = "viewer"
): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const orgId = c.req.param("orgId");
    const validOrgId = uuidSchema.safeParse(orgId);
    if (!validOrgId.success) {
      return c.json({ error: "Invalid organization ID" }, 400);
    }

    const tokenOrgId = c.get("organizationId");
    if (tokenOrgId) {
      if (tokenOrgId !== validOrgId.data) {
        return c.json({ error: "Forbidden" }, 403);
      }
      if (!hasMinOrgRole("api_token", minRole)) {
        return c.json({ error: "Insufficient permissions" }, 403);
      }
      await next();
      return;
    }

    const userId = c.get("userId");
    if (!userId) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const role = await resolveMembershipRole(
      c.env.DATABASE_URL,
      validOrgId.data,
      userId
    );
    if (!role) {
      return c.json({ error: "Forbidden" }, 403);
    }

    if (!hasMinOrgRole(role, minRole)) {
      return c.json({ error: "Insufficient permissions" }, 403);
    }

    c.set("organizationId", validOrgId.data);
    c.set("orgRole", role);
    await next();
  };
}

/**
 * Enforces a granular RBAC permission within `:orgId`.
 */
export function requireOrgPermission(
  permission: OrgPermission
): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const orgId = c.req.param("orgId");
    const validOrgId = uuidSchema.safeParse(orgId);
    if (!validOrgId.success) {
      return c.json({ error: "Invalid organization ID" }, 400);
    }

    const tokenOrgId = c.get("organizationId");
    if (tokenOrgId) {
      if (tokenOrgId !== validOrgId.data) {
        return c.json({ error: "Forbidden" }, 403);
      }
      if (!hasOrgPermission("api_token", permission)) {
        return c.json({ error: "Insufficient permissions" }, 403);
      }
      await next();
      return;
    }

    const userId = c.get("userId");
    if (!userId) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const role = await resolveMembershipRole(
      c.env.DATABASE_URL,
      validOrgId.data,
      userId
    );
    if (!role) {
      return c.json({ error: "Forbidden" }, 403);
    }

    if (!hasOrgPermission(role, permission)) {
      return c.json({ error: "Insufficient permissions" }, 403);
    }

    c.set("organizationId", validOrgId.data);
    c.set("orgRole", role);
    await next();
  };
}
