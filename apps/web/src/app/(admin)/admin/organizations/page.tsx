"use client";

import { OrganizationsPanel } from "@/components/admin/organizations-panel";

export default function AdminOrganizationsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Organizations</h1>
        <p className="text-sm text-muted-foreground">
          View all organizations, monitor usage, and manage subscription plans
          and statuses.
        </p>
      </div>

      <OrganizationsPanel />
    </div>
  );
}
