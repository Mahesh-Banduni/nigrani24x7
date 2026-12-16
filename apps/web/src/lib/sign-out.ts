"use client";

import { signOut } from "next-auth/react";
import { apiFetch } from "./api-client";
import { clearWorkspaceCache } from "./use-workspace";

export async function signOutEverywhere(): Promise<void> {
  try {
    await apiFetch<{ ok: boolean }>("/api/v1/auth/logout", {
      method: "POST",
    });
  } catch (error) {
    console.error("[auth] API session revocation failed during sign out:", error);
  }

  clearWorkspaceCache();
  await signOut({ redirect: true, redirectTo: "/login" });
}
