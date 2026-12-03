import type { MiddlewareHandler } from "hono";
import { eq } from "drizzle-orm";
import { createHttpDb, users } from "@nigrani24x7/db";
import type { AppEnv } from "../env.js";

/**
 * Requires an authenticated session user with `systemRole === "super_admin"`.
 */
export const requireSuperAdmin: MiddlewareHandler<AppEnv> = async (c, next) => {
  const userId = c.get("userId");
  if (!userId) {
    return c.json({ error: "Session user required" }, 401);
  }

  const db = createHttpDb(c.env.DATABASE_URL);
  const [user] = await db
    .select({
      id: users.id,
      systemRole: users.systemRole,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user || user.systemRole !== "super_admin") {
    return c.json({ error: "Forbidden: super admin access required" }, 403);
  }

  await next();
};
