"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  KeyRound,
  Search,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PaginationBar } from "./pagination-bar";

export interface AdminUserItem {
  id: string;
  name: string;
  email: string;
  systemRole: "user" | "super_admin";
  emailVerifiedAt: string | null;
  createdAt: string;
  orgCount: number;
  ownedOrgCount: number;
  activeSessionsCount: number;
}

interface UsersResponse {
  items: AdminUserItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export function UsersPanel({ currentUserId }: { currentUserId: string }) {
  const [data, setData] = useState<UsersResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [systemRole, setSystemRole] = useState("all");
  const [verified, setVerified] = useState("all");
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortDir, setSortDir] = useState("desc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        pageSize: String(pageSize),
        search,
        systemRole,
        verified,
        sortBy,
        sortDir,
      });
      const res = await apiFetch<UsersResponse>(
        `/api/v1/admin/users?${qs.toString()}`
      );
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load users");
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, search, systemRole, verified, sortBy, sortDir]);

  useEffect(() => {
    load().catch(() => {});
  }, [load]);

  async function toggleRole(u: AdminUserItem) {
    setBusyId(u.id);
    try {
      const nextRole = u.systemRole === "super_admin" ? "user" : "super_admin";
      await apiFetch(`/api/v1/admin/users/${u.id}`, {
        method: "PATCH",
        body: JSON.stringify({ systemRole: nextRole }),
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update user");
    } finally {
      setBusyId(null);
    }
  }

  async function toggleVerified(u: AdminUserItem) {
    setBusyId(u.id);
    try {
      await apiFetch(`/api/v1/admin/users/${u.id}`, {
        method: "PATCH",
        body: JSON.stringify({ emailVerified: !u.emailVerifiedAt }),
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update user");
    } finally {
      setBusyId(null);
    }
  }

  async function revokeSessions(u: AdminUserItem) {
    setBusyId(u.id);
    try {
      await apiFetch(`/api/v1/admin/users/${u.id}/revoke-sessions`, {
        method: "POST",
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to revoke sessions");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[240px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search users by name or email..."
            className="pl-9"
          />
        </div>

        <select
          value={systemRole}
          onChange={(e) => {
            setSystemRole(e.target.value);
            setPage(1);
          }}
          className="h-9 rounded-md border bg-background px-3 text-xs"
        >
          <option value="all">All Roles</option>
          <option value="super_admin">Super Admin</option>
          <option value="user">Standard User</option>
        </select>

        <select
          value={verified}
          onChange={(e) => {
            setVerified(e.target.value);
            setPage(1);
          }}
          className="h-9 rounded-md border bg-background px-3 text-xs"
        >
          <option value="all">All Verification</option>
          <option value="verified">Verified</option>
          <option value="unverified">Unverified</option>
        </select>

        <select
          value={`${sortBy}:${sortDir}`}
          onChange={(e) => {
            const [col, dir] = e.target.value.split(":");
            setSortBy(col ?? "createdAt");
            setSortDir(dir ?? "desc");
            setPage(1);
          }}
          className="h-9 rounded-md border bg-background px-3 text-xs"
        >
          <option value="createdAt:desc">Newest First</option>
          <option value="createdAt:asc">Oldest First</option>
          <option value="name:asc">Name (A–Z)</option>
          <option value="email:asc">Email (A–Z)</option>
        </select>
      </div>

      {error && (
        <div className="rounded-md border border-red-500/30 bg-red-500/10 px-4 py-2 text-xs text-red-400">
          {error}
        </div>
      )}

      <Card className="overflow-hidden">
        {loading && !data ? (
          <div className="p-8 text-center text-sm text-muted-foreground">
            Loading users...
          </div>
        ) : !data || data.items.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">
            No users match the current filters.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>System Role</TableHead>
                <TableHead>Email Status</TableHead>
                <TableHead>Orgs (Owned)</TableHead>
                <TableHead>Sessions</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((u) => {
                const isSelf = u.id === currentUserId;
                return (
                  <TableRow key={u.id}>
                    <TableCell>
                      <div className="font-medium">{u.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {u.email}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          u.systemRole === "super_admin"
                            ? "default"
                            : "secondary"
                        }
                      >
                        {u.systemRole === "super_admin"
                          ? "super_admin"
                          : "user"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {u.emailVerifiedAt ? (
                        <span className="inline-flex items-center gap-1 text-xs text-emerald-400">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs text-amber-400">
                          <XCircle className="h-3.5 w-3.5" /> Unverified
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {u.orgCount} ({u.ownedOrgCount} owned)
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {u.activeSessionsCount} active
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={busyId === u.id}
                          onClick={() => toggleVerified(u)}
                          title={
                            u.emailVerifiedAt
                              ? "Mark email unverified"
                              : "Verify email"
                          }
                          className="h-7 px-2 text-xs"
                        >
                          {u.emailVerifiedAt ? "Unverify" : "Verify"}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={busyId === u.id || isSelf}
                          onClick={() => toggleRole(u)}
                          title={
                            isSelf
                              ? "Cannot change your own role"
                              : u.systemRole === "super_admin"
                                ? "Demote to user"
                                : "Promote to super_admin"
                          }
                          className="h-7 px-2 text-xs"
                        >
                          {u.systemRole === "super_admin" ? (
                            <>
                              <ShieldAlert className="mr-1 h-3.5 w-3.5 text-amber-400" />
                              Demote
                            </>
                          ) : (
                            <>
                              <ShieldCheck className="mr-1 h-3.5 w-3.5 text-primary" />
                              Promote
                            </>
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={
                            busyId === u.id || u.activeSessionsCount === 0
                          }
                          onClick={() => revokeSessions(u)}
                          title="Revoke all active sessions"
                          className="h-7 px-2 text-xs text-muted-foreground hover:text-red-400"
                        >
                          <KeyRound className="mr-1 h-3.5 w-3.5" />
                          Revoke
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}

        {data && (
          <PaginationBar
            page={data.page}
            pageSize={data.pageSize}
            total={data.total}
            totalPages={data.totalPages}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
          />
        )}
      </Card>
    </div>
  );
}
