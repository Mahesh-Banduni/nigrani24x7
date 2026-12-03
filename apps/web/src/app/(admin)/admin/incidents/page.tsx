"use client";

import { IncidentsPanel } from "@/components/admin/incidents-panel";

export default function AdminIncidentsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Global Incidents</h1>
        <p className="text-sm text-muted-foreground">
          Track, acknowledge, and resolve active incidents across the platform.
        </p>
      </div>

      <IncidentsPanel />
    </div>
  );
}
