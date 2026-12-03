"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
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

export function useWorkspace() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<MeResponse["user"] | null>(null);
  const [org, setOrg] = useState<OrgSummary | null>(null);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const me = await apiFetch<MeResponse>("/api/v1/auth/me");
        if (!active) return;
        setUser(me.user);
        const primaryOrg = me.organizations[0] ?? null;
        setOrg(primaryOrg);

        if (primaryOrg) {
          const projRes = await apiFetch<{ projects: ProjectSummary[] }>(
            `/api/v1/orgs/${primaryOrg.id}/projects`
          );
          if (active) setProjects(projRes.projects);
        }
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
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

  return { loading, user, org, projects };
}
