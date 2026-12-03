import { z } from "zod";

export const incidentSeveritySchema = z.enum(["minor", "major", "critical"]);
export const incidentStatusSchema = z.enum(["open", "acknowledged", "resolved"]);
export const incidentEventTypeSchema = z.enum([
  "detected",
  "notified",
  "acknowledged",
  "resolved",
]);

export type IncidentSeverity = z.infer<typeof incidentSeveritySchema>;
export type IncidentStatus = z.infer<typeof incidentStatusSchema>;
export type IncidentEventType = z.infer<typeof incidentEventTypeSchema>;
