import type { MiddlewareHandler } from "hono";
import { and, eq } from "drizzle-orm";
import { createHttpDb, organizationMembers } from "@nigrani24x7/db";
import type { AppEnv } from "../env.js";

const ROLE_WEIGHT: Record<string, number> = {
  viewer: 1,
  member: 2,
  admin: 3,
  owner: 4,
  api_token: 3,
};

/**
 * Verifies the authenticated user (or API token) has access to `:orgId`
 * and optionally enforces a minimum role.
 */
export function requireOrgAccess(
  minRole: "viewer" | "member" | "admin" | "owner" = "viewer"
): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const orgId = c.req.param("orgId");
    if (!orgId) {
      return c.json({ error: "Missing organization ID" }, 400);
    }

    const tokenOrgId = c.get("organizationId");
    if (tokenOrgId) {
      if (tokenOrgId !== orgId) {
        return c.json({ error: "Forbidden" }, 403);
      }
      if ((ROLE_WEIGHT.api_token ?? 0) < (ROLE_WEIGHT[minRole] ?? 0)) {
        return c.json({ error: "Insufficient permissions" }, 403);
      }
      await next();
      return;
    }

    const userId = c.get("userId");
    if (!userId) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const db = createHttpDb(c.env.DATABASE_URL);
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

    if (!membership) {
      return c.json({ error: "Forbidden" }, 403);
    }

    if ((ROLE_WEIGHT[membership.role] ?? 0) < (ROLE_WEIGHT[minRole] ?? 0)) {
      return c.json({ error: "Insufficient permissions" }, 403);
    }

    c.set("organizationId", orgId);
    c.set("orgRole", membership.role);
    await next();
  };
}
