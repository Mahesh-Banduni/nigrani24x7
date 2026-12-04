import { z } from "zod";

export const uuidSchema = z.string().uuid("Invalid UUID format");

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const monitorListQuerySchema = z.object({
  type: z.enum(["website", "api", "cron"]).optional(),
  status: z.enum(["active", "paused"]).optional(),
  projectId: uuidSchema.optional(),
  healthStatus: z.enum(["healthy", "degraded", "down", "unknown"]).optional(),
});

export const incidentListQuerySchema = z.object({
  status: z.enum(["open", "acknowledged", "resolved"]).optional(),
  severity: z.enum(["minor", "major", "critical"]).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(100),
});

export const analyticsRangeSchema = z.enum(["24h", "7d", "30d"]).default("24h");
