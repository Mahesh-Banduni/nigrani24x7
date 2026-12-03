import { and, asc, eq, lte } from "drizzle-orm";
import nodemailer from "nodemailer";
import { SCHEDULER_DEFAULTS } from "@nigrani24x7/shared";
import {
  type PoolDatabase,
  notificationOutbox,
  notificationChannels,
  notificationLogs,
  incidentEvents,
} from "@nigrani24x7/db";
import type { WorkerBindings } from "../env.js";
import { decryptSecret } from "../lib/crypto.js";
import { validateTargetUrl } from "./ssrf.js";

async function signWebhookPayload(
  payload: string,
  secret: string
): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(payload)
  );
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function sendSmtpEmail(
  env: WorkerBindings,
  to: string[],
  subject: string,
  text: string
): Promise<{ ok: true; messageId?: string } | { ok: false; error: string }> {
  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS) {
    return {
      ok: false,
      error: "SMTP credentials (SMTP_HOST, SMTP_USER, SMTP_PASS) are not configured",
    };
  }

  const port = Number(env.SMTP_PORT || "587");
  const secure =
    env.SMTP_SECURE !== undefined
      ? env.SMTP_SECURE === "true"
      : port === 465;

  const transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port,
    secure,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASS,
    },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 10_000,
  });

  try {
    const info = await transporter.sendMail({
      from: env.EMAIL_FROM || "alerts@nigrani24x7.com",
      to: to.join(", "),
      subject,
      text,
    });
    return { ok: true, messageId: info.messageId };
  } catch (err) {
    return {
      ok: false,
      error: `SMTP error: ${err instanceof Error ? err.message : String(err)}`.slice(
        0,
        300
      ),
    };
  }
}

async function sendWebhook(
  url: string,
  bodyStr: string,
  encryptedSecret: string | null,
  encryptionKey?: string
): Promise<{ ok: true; messageId?: string } | { ok: false; error: string }> {
  const urlCheck = validateTargetUrl(url);
  if (!urlCheck.ok) {
    return { ok: false, error: `Blocked webhook URL: ${urlCheck.reason}` };
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "User-Agent": "Nigrani24x7-Webhook/1.0",
  };

  if (encryptedSecret && encryptionKey) {
    const [iv, payload] = encryptedSecret.split(":");
    if (iv && payload) {
      const secret = await decryptSecret(payload, iv, encryptionKey);
      headers["X-Nigrani24x7-Signature"] = await signWebhookPayload(
        bodyStr,
        secret
      );
    }
  }

  const res = await fetch(urlCheck.url.toString(), {
    method: "POST",
    headers,
    body: bodyStr,
    redirect: "manual",
    signal: AbortSignal.timeout(10_000),
  });

  if (!res.ok) {
    return { ok: false, error: `Webhook HTTP ${res.status}` };
  }

  return { ok: true };
}

/**
 * Processes due `notification_outbox` rows with bounded retries and logs
 * every delivery attempt to `notification_logs`.
 */
export async function processNotificationOutbox(
  db: PoolDatabase,
  env: WorkerBindings
): Promise<number> {
  const now = new Date();
  const pendingRows = await db
    .select({
      outbox: notificationOutbox,
      channel: notificationChannels,
    })
    .from(notificationOutbox)
    .innerJoin(
      notificationChannels,
      eq(notificationOutbox.channelId, notificationChannels.id)
    )
    .where(
      and(
        eq(notificationOutbox.status, "pending"),
        lte(notificationOutbox.nextRetryAt, now)
      )
    )
    .orderBy(asc(notificationOutbox.nextRetryAt))
    .limit(SCHEDULER_DEFAULTS.OUTBOX_BATCH_SIZE);

  let processed = 0;

  for (const { outbox, channel } of pendingRows) {
    processed++;
    const payload = outbox.payload as {
      monitorName?: string;
      monitorTarget?: string;
      monitorType?: string;
      summary?: string;
    };

    const isResolved = outbox.eventType === "incident_resolved";
    const subject = isResolved
      ? `[Resolved] ${payload.monitorName ?? "Monitor"} recovered`
      : `[Alert] ${payload.monitorName ?? "Monitor"} is down`;
    const text = [
      subject,
      "",
      `Monitor: ${payload.monitorName ?? "Unknown"} (${payload.monitorType ?? "unknown"})`,
      `Target: ${payload.monitorTarget ?? "-"}`,
      `Details: ${payload.summary ?? "-"}`,
      `Time (UTC): ${now.toISOString()}`,
    ].join("\n");

    let delivery:
      | { ok: true; messageId?: string }
      | { ok: false; error: string };

    try {
      if (channel.channelType === "email") {
        const emails = channel.configuration?.emails ?? [];
        if (emails.length === 0) {
          delivery = { ok: false, error: "No recipient emails configured" };
        } else {
          delivery = await sendSmtpEmail(env, emails, subject, text);
        }
      } else if (channel.channelType === "webhook") {
        const url = channel.configuration?.url;
        if (!url) {
          delivery = { ok: false, error: "No webhook URL configured" };
        } else {
          delivery = await sendWebhook(
            url,
            JSON.stringify({
              event: outbox.eventType,
              incidentId: outbox.incidentId,
              monitorName: payload.monitorName,
              monitorTarget: payload.monitorTarget,
              monitorType: payload.monitorType,
              summary: payload.summary,
              timestamp: now.toISOString(),
            }),
            channel.encryptedSecret,
            env.ENCRYPTION_KEY
          );
        }
      } else {
        delivery = {
          ok: false,
          error: `Unsupported channel type: ${channel.channelType}`,
        };
      }
    } catch (err) {
      delivery = {
        ok: false,
        error: err instanceof Error ? err.message : "Delivery threw error",
      };
    }

    const provider = channel.channelType === "email" ? "smtp" : "webhook";

    await db.insert(notificationLogs).values({
      outboxId: outbox.id,
      provider,
      providerMessageId: delivery.ok ? (delivery.messageId ?? null) : null,
      status: delivery.ok ? "success" : "failure",
      responseSummary: delivery.ok ? "Delivered" : delivery.error,
      attemptedAt: now,
    });

    if (delivery.ok) {
      await db
        .update(notificationOutbox)
        .set({
          status: "sent",
          sentAt: now,
          attempts: outbox.attempts + 1,
          lastError: null,
        })
        .where(eq(notificationOutbox.id, outbox.id));

      await db.insert(incidentEvents).values({
        incidentId: outbox.incidentId,
        eventType: "notified",
        message: `Notification sent via ${channel.name} (${channel.channelType}).`,
      });
    } else {
      const nextAttempts = outbox.attempts + 1;
      const exhausted = nextAttempts >= outbox.maxAttempts;
      const backoffIdx = Math.min(
        nextAttempts - 1,
        SCHEDULER_DEFAULTS.OUTBOX_BACKOFF_MINUTES.length - 1
      );
      const delayMinutes =
        SCHEDULER_DEFAULTS.OUTBOX_BACKOFF_MINUTES[backoffIdx] ?? 30;
      const nextRetryAt = new Date(now.getTime() + delayMinutes * 60 * 1000);

      await db
        .update(notificationOutbox)
        .set({
          status: exhausted ? "failed" : "pending",
          attempts: nextAttempts,
          nextRetryAt,
          lastError: delivery.error,
        })
        .where(eq(notificationOutbox.id, outbox.id));
    }
  }

  return processed;
}
