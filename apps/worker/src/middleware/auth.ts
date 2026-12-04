import type { MiddlewareHandler } from "hono";
import { getCookie } from "hono/cookie";
import { and, eq, gt } from "drizzle-orm";
import { createHttpDb, sessions, apiTokens } from "@nigrani24x7/db";
import type { AppEnv } from "../env.js";
import { sessionCache } from "../lib/cache.js";
import { sha256Hex } from "../lib/crypto.js";

export const SESSION_COOKIE_NAME = "pm_session";

/**
 * Authenticates requests via HTTP-only `pm_session` cookie or `Authorization: Bearer <token>`.
 * Sets `userId` (for sessions) or `organizationId` (for org API tokens) on context.
 */
export const requireAuth: MiddlewareHandler<AppEnv> = async (c, next) => {
  const sessionToken = getCookie(c, SESSION_COOKIE_NAME);
  const authHeader = c.req.header("authorization");
  const bearer = authHeader?.startsWith("Bearer ")
    ? authHeader.slice("Bearer ".length).trim()
    : undefined;

  if (!sessionToken && (!bearer || bearer.length < 16)) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const db = createHttpDb(c.env.DATABASE_URL);

  if (sessionToken) {
    const tokenHash = await sha256Hex(sessionToken);
    const cached = sessionCache.get(tokenHash);
    if (cached && cached.expiresAt > Date.now()) {
      c.set("userId", cached.userId);
      await next();
      return;
    }

    const [session] = await db
      .select({
        userId: sessions.userId,
        expiresAt: sessions.expiresAt,
      })
      .from(sessions)
      .where(
        and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, new Date()))
      )
      .limit(1);

    if (session) {
      sessionCache.set(
        tokenHash,
        {
          userId: session.userId,
          expiresAt: session.expiresAt.getTime(),
        },
        15_000
      );
      c.set("userId", session.userId);
      await next();
      return;
    }
  }

  if (bearer && bearer.length >= 16) {
    const tokenHash = await sha256Hex(bearer);
    const [apiToken] = await db
      .select({
        id: apiTokens.id,
        organizationId: apiTokens.organizationId,
      })
      .from(apiTokens)
      .where(eq(apiTokens.tokenHash, tokenHash))
      .limit(1);

    if (apiToken) {
      c.set("organizationId", apiToken.organizationId);
      c.set("orgRole", "api_token");
      c.executionCtx.waitUntil(
        db
          .update(apiTokens)
          .set({ lastUsedAt: new Date() })
          .where(eq(apiTokens.id, apiToken.id))
          .catch(() => {})
      );
      await next();
      return;
    }
  }

  return c.json({ error: "Unauthorized" }, 401);
};
