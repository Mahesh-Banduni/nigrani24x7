"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { hasOrgPermission, type OrgPermission } from "@nigrani24x7/shared";
import { apiFetch, ApiError } from "./api-client";

export interface OrgSummary {
  id: string;
  name: string;
  slug: string;
  timezone: string;
  role: string;
}

export interface ProjectSummary {
  id: string;
  name: string;
  slug: string;
  environment: string;
}

export interface MeResponse {
  user: {
    id: string;
    name: string;
    email: string;
    systemRole?: "user" | "super_admin";
  };
  organizations: OrgSummary[];
}

interface WorkspaceCache {
  user: MeResponse["user"];
  org: OrgSummary | null;
  projects: ProjectSummary[];
  expiresAt: number;
}

let workspaceCache: WorkspaceCache | null = null;
const WORKSPACE_CACHE_TTL_MS = 15_000;

export function clearWorkspaceCache() {
  workspaceCache = null;
}

export function useWorkspace() {
  const router = useRouter();
  const [loading, setLoading] = useState(!workspaceCache);
  const [user, setUser] = useState<MeResponse["user"] | null>(
    workspaceCache?.user ?? null
  );
  const [org, setOrg] = useState<OrgSummary | null>(
    workspaceCache?.org ?? null
  );
  const [projects, setProjects] = useState<ProjectSummary[]>(
    workspaceCache?.projects ?? []
  );

  useEffect(() => {
    let active = true;

    if (workspaceCache && workspaceCache.expiresAt > Date.now()) {
      setUser(workspaceCache.user);
      setOrg(workspaceCache.org);
      setProjects(workspaceCache.projects);
      setLoading(false);
      return;
    }

    async function load() {
      try {
        const me = await apiFetch<MeResponse>("/api/v1/auth/me");
        if (!active) return;
        const primaryOrg = me.organizations[0] ?? null;
        let loadedProjects: ProjectSummary[] = [];

        if (primaryOrg) {
          const projRes = await apiFetch<{ projects: ProjectSummary[] }>(
            `/api/v1/orgs/${primaryOrg.id}/projects`
          );
          loadedProjects = projRes.projects;
        }

        if (!active) return;
        workspaceCache = {
          user: me.user,
          org: primaryOrg,
          projects: loadedProjects,
          expiresAt: Date.now() + WORKSPACE_CACHE_TTL_MS,
        };
        setUser(me.user);
        setOrg(primaryOrg);
        setProjects(loadedProjects);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          workspaceCache = null;
          router.replace("/login");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [router]);

  const can = (permission: OrgPermission) =>
    hasOrgPermission(org?.role, permission);

  return { loading, user, org, projects, can };
}
