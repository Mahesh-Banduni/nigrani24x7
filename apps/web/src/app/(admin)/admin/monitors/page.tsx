"use client";

import { MonitorsPanel } from "@/components/admin/monitors-panel";

export default function AdminMonitorsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Global Monitors</h1>
        <p className="text-sm text-muted-foreground">
          Inspect and pause or resume monitors across all organizations.
        </p>
      </div>

      <MonitorsPanel />
    </div>
  );
}
