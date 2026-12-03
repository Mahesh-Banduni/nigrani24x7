"use client";

import { SystemPanel } from "@/components/admin/system-panel";

export default function AdminSystemPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">System & Logs</h1>
        <p className="text-sm text-muted-foreground">
          Worker scheduler runs, notification outbox queue, and platform audit
          logs.
        </p>
      </div>

      <SystemPanel />
    </div>
  );
}
