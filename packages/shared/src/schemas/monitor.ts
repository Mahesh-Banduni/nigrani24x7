import { z } from "zod";
import { MONITOR_DEFAULTS } from "../constants/defaults";

export const monitorTypeSchema = z.enum(["website", "api", "cron"]);
export const monitorStatusSchema = z.enum(["active", "paused"]);
export const monitorHealthStatusSchema = z.enum([
  "healthy",
  "degraded",
  "down",
  "unknown",
]);
export const httpMethodSchema = z.enum(["GET", "POST"]);

const httpUrlSchema = z
  .string()
  .trim()
  .url()
  .refine(
    (val) => {
      try {
        const parsed = new URL(val);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "URL must use http or https protocol" }
  );

export const apiSecretsSchema = z.object({
  authType: z.enum(["none", "bearer", "api_key"]).default("none"),
  token: z.string().max(4096).optional(),
  apiKeyHeader: z.string().trim().min(1).max(128).optional(),
  apiKeyValue: z.string().max(4096).optional(),
  secretHeaders: z.record(z.string().min(1).max(128), z.string().max(4096)).optional(),
});

const baseMonitorSchema = z.object({
  projectId: z.string().uuid(),
  name: z.string().trim().min(2).max(120),
  intervalSeconds: z
    .number()
    .int()
    .min(60)
    .max(86400)
    .default(MONITOR_DEFAULTS.INTERVAL_SECONDS),
});

export const createWebsiteMonitorSchema = baseMonitorSchema.extend({
  type: z.literal("website"),
  target: httpUrlSchema,
  timeoutSeconds: z
    .number()
    .int()
    .min(1)
    .max(MONITOR_DEFAULTS.MAX_TIMEOUT_SECONDS)
    .default(MONITOR_DEFAULTS.TIMEOUT_SECONDS),
  expectedStatus: z.array(z.number().int().min(100).max(599)).min(1).default([200]),
});

export const createApiMonitorSchema = baseMonitorSchema.extend({
  type: z.literal("api"),
  target: httpUrlSchema,
  method: httpMethodSchema.default("GET"),
  timeoutSeconds: z
    .number()
    .int()
    .min(1)
    .max(MONITOR_DEFAULTS.MAX_TIMEOUT_SECONDS)
    .default(MONITOR_DEFAULTS.TIMEOUT_SECONDS),
  expectedStatus: z.array(z.number().int().min(100).max(599)).min(1).default([200]),
  headers: z.record(z.string().min(1).max(128), z.string().max(2048)).optional(),
  body: z.string().max(65536).optional(),
  secrets: apiSecretsSchema.optional(),
});

export const createCronMonitorSchema = baseMonitorSchema.extend({
  type: z.literal("cron"),
  gracePeriodSeconds: z
    .number()
    .int()
    .min(30)
    .max(86400)
    .default(MONITOR_DEFAULTS.CRON_GRACE_PERIOD_SECONDS),
});

export const createMonitorSchema = z.discriminatedUnion("type", [
  createWebsiteMonitorSchema,
  createApiMonitorSchema,
  createCronMonitorSchema,
]);

export const updateMonitorSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  target: httpUrlSchema.optional(),
  method: httpMethodSchema.optional(),
  intervalSeconds: z.number().int().min(60).max(86400).optional(),
  timeoutSeconds: z
    .number()
    .int()
    .min(1)
    .max(MONITOR_DEFAULTS.MAX_TIMEOUT_SECONDS)
    .optional(),
  gracePeriodSeconds: z.number().int().min(30).max(86400).optional(),
  expectedStatus: z.array(z.number().int().min(100).max(599)).min(1).optional(),
  headers: z.record(z.string().min(1).max(128), z.string().max(2048)).optional(),
  body: z.string().max(65536).nullable().optional(),
  secrets: apiSecretsSchema.optional(),
});

export type MonitorType = z.infer<typeof monitorTypeSchema>;
export type MonitorStatus = z.infer<typeof monitorStatusSchema>;
export type MonitorHealthStatus = z.infer<typeof monitorHealthStatusSchema>;
export type CreateMonitorInput = z.infer<typeof createMonitorSchema>;
export type UpdateMonitorInput = z.infer<typeof updateMonitorSchema>;
export type ApiSecretsInput = z.infer<typeof apiSecretsSchema>;
