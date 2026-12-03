"use client";

import { useWorkspace } from "@/lib/use-workspace";
import { UsersPanel } from "@/components/admin/users-panel";

export default function AdminUsersPage() {
  const { user } = useWorkspace();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Users</h1>
        <p className="text-sm text-muted-foreground">
          Search, filter, verify, promote/demote, and manage sessions for all
          platform users.
        </p>
      </div>

      {user && <UsersPanel currentUserId={user.id} />}
    </div>
  );
}
