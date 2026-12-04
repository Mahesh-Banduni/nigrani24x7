import type { OrgRole } from "../schemas/org";

export const ORG_ROLES = ["viewer", "member", "admin", "owner"] as const;
export const SYSTEM_ROLES = ["user", "super_admin"] as const;

export type SystemRole = (typeof SYSTEM_ROLES)[number];
export type EffectiveOrgRole = OrgRole | "api_token";

export const ORG_ROLE_WEIGHT: Record<EffectiveOrgRole, number> = {
  viewer: 1,
  member: 2,
  admin: 3,
  owner: 4,
  api_token: 3,
};

export type OrgPermission =
  | "monitor:read"
  | "monitor:write"
  | "monitor:delete"
  | "incident:read"
  | "incident:write"
  | "notification:read"
  | "notification:write"
  | "project:read"
  | "project:write"
  | "org:read"
  | "org:update"
  | "team:read"
  | "team:manage"
  | "billing:manage"
  | "audit:read"
  | "scheduler:read";

const PERMISSION_MIN_ROLE: Record<OrgPermission, OrgRole> = {
  "monitor:read": "viewer",
  "monitor:write": "member",
  "monitor:delete": "admin",
  "incident:read": "viewer",
  "incident:write": "member",
  "notification:read": "viewer",
  "notification:write": "admin",
  "project:read": "viewer",
  "project:write": "member",
  "org:read": "viewer",
  "org:update": "admin",
  "team:read": "viewer",
  "team:manage": "admin",
  "billing:manage": "owner",
  "audit:read": "admin",
  "scheduler:read": "admin",
};

export function hasMinOrgRole(
  role: string | null | undefined,
  minRole: OrgRole
): boolean {
  if (!role) return false;
  const currentWeight = ORG_ROLE_WEIGHT[role as EffectiveOrgRole] ?? 0;
  const requiredWeight = ORG_ROLE_WEIGHT[minRole] ?? Infinity;
  return currentWeight >= requiredWeight;
}

export function hasOrgPermission(
  role: string | null | undefined,
  permission: OrgPermission
): boolean {
  return hasMinOrgRole(role, PERMISSION_MIN_ROLE[permission]);
}
