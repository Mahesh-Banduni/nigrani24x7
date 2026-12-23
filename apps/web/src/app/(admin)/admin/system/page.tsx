"use client";

import { SystemPanel } from "@/components/admin/system-panel";

export default function AdminSystemPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">System & Logs</h1>
        <p className="text-sm text-muted-foreground">
          Scheduled check runs, alert delivery queue, and platform activity
          logs.
        </p>
      </div>

      <SystemPanel />
    </div>
  );
}
