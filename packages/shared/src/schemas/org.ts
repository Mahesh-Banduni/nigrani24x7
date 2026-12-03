import { z } from "zod";

export const orgRoleSchema = z.enum(["owner", "admin", "member", "viewer"]);
export const projectEnvSchema = z.enum(["production", "staging", "development"]);

export const updateOrgSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  timezone: z.string().trim().min(1).max(64).optional(),
});

export const createProjectSchema = z.object({
  name: z.string().trim().min(2).max(100),
  environment: projectEnvSchema.default("production"),
});

export type OrgRole = z.infer<typeof orgRoleSchema>;
export type ProjectEnvironment = z.infer<typeof projectEnvSchema>;
export type UpdateOrgInput = z.infer<typeof updateOrgSchema>;
export type CreateProjectInput = z.infer<typeof createProjectSchema>;
