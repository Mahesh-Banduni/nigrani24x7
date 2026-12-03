"use client";

import { useCallback, useEffect, useState } from "react";
import { Search } from "lucide-react";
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

export interface AdminOrgItem {
  id: string;
  name: string;
  slug: string;
  timezone: string;
  createdAt: string;
  owner: {
    id: string;
    name: string;
    email: string;
  };
  planCode: string;
  planName: string;
  maxMonitors: number;
  subscriptionStatus: string;
  billingCycle: string;
  memberCount: number;
  monitorCount: number;
  downMonitorCount: number;
  openIncidentCount: number;
}

interface OrgsResponse {
  items: AdminOrgItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export function OrganizationsPanel() {
  const [data, setData] = useState<OrgsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [planCode, setPlanCode] = useState("all");
  const [subscriptionStatus, setSubscriptionStatus] = useState("all");
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortDir, setSortDir] = useState("desc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [editingOrgId, setEditingOrgId] = useState<string | null>(null);
  const [draftPlan, setDraftPlan] = useState("free");
  const [draftStatus, setDraftStatus] = useState("active");
  const [saving, setSaving] = useState(false);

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
        planCode,
        subscriptionStatus,
        sortBy,
        sortDir,
      });
      const res = await apiFetch<OrgsResponse>(
        `/api/v1/admin/organizations?${qs.toString()}`
      );
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load organizations"
      );
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, search, planCode, subscriptionStatus, sortBy, sortDir]);

  useEffect(() => {
    load().catch(() => {});
  }, [load]);

  function startEdit(org: AdminOrgItem) {
    setEditingOrgId(org.id);
    setDraftPlan(org.planCode);
    setDraftStatus(org.subscriptionStatus);
  }

  async function saveSubscription(orgId: string) {
    setSaving(true);
    setError(null);
    try {
      await apiFetch(`/api/v1/admin/organizations/${orgId}/subscription`, {
        method: "PATCH",
        body: JSON.stringify({
          planCode: draftPlan,
          status: draftStatus,
        }),
      });
      setEditingOrgId(null);
      await load();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update subscription"
      );
    } finally {
      setSaving(false);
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
            placeholder="Search organizations by name, slug, or owner email..."
            className="pl-9"
          />
        </div>

        <select
          value={planCode}
          onChange={(e) => {
            setPlanCode(e.target.value);
            setPage(1);
          }}
          className="h-9 rounded-md border bg-background px-3 text-xs"
        >
          <option value="all">All Plans</option>
          <option value="free">Free</option>
          <option value="starter">Starter</option>
          <option value="pro">Pro</option>
          <option value="business">Business</option>
        </select>

        <select
          value={subscriptionStatus}
          onChange={(e) => {
            setSubscriptionStatus(e.target.value);
            setPage(1);
          }}
          className="h-9 rounded-md border bg-background px-3 text-xs"
        >
          <option value="all">All Sub Status</option>
          <option value="active">Active</option>
          <option value="trialing">Trialing</option>
          <option value="past_due">Past Due</option>
          <option value="canceled">Canceled</option>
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
            Loading organizations...
          </div>
        ) : !data || data.items.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">
            No organizations match the current filters.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Organization</TableHead>
                <TableHead>Owner</TableHead>
                <TableHead>Plan & Status</TableHead>
                <TableHead>Members</TableHead>
                <TableHead>Monitors</TableHead>
                <TableHead>Incidents</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((org) => {
                const isEditing = editingOrgId === org.id;
                return (
                  <TableRow key={org.id}>
                    <TableCell>
                      <div className="font-medium">{org.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {org.slug} · {org.timezone}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-xs font-medium">{org.owner.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {org.owner.email}
                      </div>
                    </TableCell>
                    <TableCell>
                      {isEditing ? (
                        <div className="flex items-center gap-1.5">
                          <select
                            value={draftPlan}
                            onChange={(e) => setDraftPlan(e.target.value)}
                            className="h-7 rounded border bg-background px-2 text-xs"
                          >
                            <option value="free">Free</option>
                            <option value="starter">Starter</option>
                            <option value="pro">Pro</option>
                            <option value="business">Business</option>
                          </select>
                          <select
                            value={draftStatus}
                            onChange={(e) => setDraftStatus(e.target.value)}
                            className="h-7 rounded border bg-background px-2 text-xs"
                          >
                            <option value="active">active</option>
                            <option value="trialing">trialing</option>
                            <option value="past_due">past_due</option>
                            <option value="canceled">canceled</option>
                          </select>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <Badge variant="default" className="capitalize">
                            {org.planName}
                          </Badge>
                          <Badge
                            variant={
                              org.subscriptionStatus === "active"
                                ? "secondary"
                                : "warning"
                            }
                          >
                            {org.subscriptionStatus}
                          </Badge>
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {org.memberCount}
                    </TableCell>
                    <TableCell className="text-xs">
                      <span>
                        {org.monitorCount} / {org.maxMonitors}
                      </span>
                      {org.downMonitorCount > 0 && (
                        <span className="ml-1.5 text-red-400">
                          ({org.downMonitorCount} down)
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      {org.openIncidentCount > 0 ? (
                        <Badge variant="destructive">
                          {org.openIncidentCount} open
                        </Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">0</span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(org.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-right">
                      {isEditing ? (
                        <div className="inline-flex gap-1">
                          <Button
                            size="sm"
                            disabled={saving}
                            onClick={() => saveSubscription(org.id)}
                            className="h-7 px-2 text-xs"
                          >
                            Save
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={saving}
                            onClick={() => setEditingOrgId(null)}
                            className="h-7 px-2 text-xs"
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => startEdit(org)}
                          className="h-7 px-2.5 text-xs"
                        >
                          Manage Plan
                        </Button>
                      )}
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
