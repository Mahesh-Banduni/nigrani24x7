import { Hono } from "hono";
import { and, desc, eq } from "drizzle-orm";
import { createNotificationChannelSchema } from "@nigrani24x7/shared";
import { createHttpDb, notificationChannels } from "@nigrani24x7/db";
import type { AppEnv } from "../env.js";
import { validateTargetUrl } from "../engine/ssrf.js";
import { encryptSecret } from "../lib/crypto.js";
import { parseJsonBody, parseUuidParam } from "../lib/validation.js";
import { requireAuth } from "../middleware/auth.js";
import { requireOrgPermission } from "../middleware/org.js";

export const notificationRoutes = new Hono<AppEnv>();

notificationRoutes.use("/:orgId/notification-channels*", requireAuth);

notificationRoutes.get(
  "/:orgId/notification-channels",
  requireOrgPermission("notification:read"),
  async (c) => {
    const orgId = c.req.param("orgId");
    const db = createHttpDb(c.env.DATABASE_URL);

    const rows = await db
      .select({
        id: notificationChannels.id,
        organizationId: notificationChannels.organizationId,
        channelType: notificationChannels.channelType,
        name: notificationChannels.name,
        configuration: notificationChannels.configuration,
        isActive: notificationChannels.isActive,
        createdAt: notificationChannels.createdAt,
      })
      .from(notificationChannels)
      .where(eq(notificationChannels.organizationId, orgId))
      .orderBy(desc(notificationChannels.createdAt));

    return c.json({ channels: rows });
  }
);

notificationRoutes.post(
  "/:orgId/notification-channels",
  requireOrgPermission("notification:write"),
  async (c) => {
    const orgId = c.req.param("orgId");
    const body = await parseJsonBody(c, createNotificationChannelSchema);
    if (!body.ok) return body.response;

    const input = body.data;
    let encryptedSecret: string | null = null;

    if (input.channelType === "webhook") {
      const urlCheck = validateTargetUrl(input.url);
      if (!urlCheck.ok) {
        return c.json({ error: urlCheck.reason }, 400);
      }
      if (input.secret) {
        const enc = await encryptSecret(input.secret, c.env.ENCRYPTION_KEY);
        encryptedSecret = `${enc.iv}:${enc.encryptedPayload}`;
      }
    }

    const db = createHttpDb(c.env.DATABASE_URL);
    const [channel] = await db
      .insert(notificationChannels)
      .values({
        organizationId: orgId,
        channelType: input.channelType,
        name: input.name,
        configuration:
          input.channelType === "email"
            ? { emails: input.emails }
            : { url: input.url },
        encryptedSecret,
        isActive: input.isActive,
      })
      .returning({
        id: notificationChannels.id,
        organizationId: notificationChannels.organizationId,
        channelType: notificationChannels.channelType,
        name: notificationChannels.name,
        configuration: notificationChannels.configuration,
        isActive: notificationChannels.isActive,
        createdAt: notificationChannels.createdAt,
      });

    return c.json({ channel }, 201);
  }
);

notificationRoutes.delete(
  "/:orgId/notification-channels/:channelId",
  requireOrgPermission("notification:write"),
  async (c) => {
    const orgId = c.req.param("orgId");
    const channelIdParam = parseUuidParam(c, "channelId");
    if (!channelIdParam.ok) return channelIdParam.response;
    const channelId = channelIdParam.value;
    const db = createHttpDb(c.env.DATABASE_URL);

    const deleted = await db
      .delete(notificationChannels)
      .where(
        and(
          eq(notificationChannels.id, channelId),
          eq(notificationChannels.organizationId, orgId)
        )
      )
      .returning({ id: notificationChannels.id });

    if (deleted.length === 0) {
      return c.json({ error: "Notification channel not found" }, 404);
    }

    return c.json({ ok: true });
  }
);
