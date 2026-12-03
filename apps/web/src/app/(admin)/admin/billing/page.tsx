"use client";

import { useCallback, useEffect, useState } from "react";
import { CreditCard, Search } from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PaginationBar } from "@/components/admin/pagination-bar";

interface PlanRow {
  id: string;
  code: string;
  name: string;
  priceInrPaise: number;
  maxMonitors: number;
  minIntervalSeconds: number;
  historyDays: number;
  maxMembers: number;
}

interface SubItem {
  id: string;
  organizationId: string;
  organizationName: string;
  organizationSlug: string;
  ownerEmail: string;
  planCode: string;
  planName: string;
  priceInrPaise: number;
  status: string;
  billingCycle: string;
  provider: string;
  updatedAt: string;
}

interface BillingResponse {
  summary: {
    mrrInrPaise: number;
    arrInrPaise: number;
    activePaid: number;
    pastDue: number;
    totalSubscriptions: number;
  };
  plans: PlanRow[];
  subscriptions: {
    items: SubItem[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
}

function formatInr(paise: number): string {
  return `₹${(paise / 100).toLocaleString("en-IN")}`;
}

export default function AdminBillingPage() {
  const [data, setData] = useState<BillingResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [planCode, setPlanCode] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [planDraft, setPlanDraft] = useState<{
    priceInr: number;
    maxMonitors: number;
    minIntervalSeconds: number;
    historyDays: number;
    maxMembers: number;
  }>({
    priceInr: 0,
    maxMonitors: 5,
    minIntervalSeconds: 300,
    historyDays: 7,
    maxMembers: 1,
  });
  const [savingPlan, setSavingPlan] = useState(false);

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
        status,
      });
      const res = await apiFetch<BillingResponse>(
        `/api/v1/admin/billing?${qs.toString()}`
      );
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load billing data"
      );
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, search, planCode, status]);

  useEffect(() => {
    load().catch(() => {});
  }, [load]);

  function startEditPlan(p: PlanRow) {
    setEditingPlanId(p.id);
    setPlanDraft({
      priceInr: Math.round(p.priceInrPaise / 100),
      maxMonitors: p.maxMonitors,
      minIntervalSeconds: p.minIntervalSeconds,
      historyDays: p.historyDays,
      maxMembers: p.maxMembers,
    });
  }

  async function savePlan(planId: string) {
    setSavingPlan(true);
    try {
      await apiFetch(`/api/v1/admin/plans/${planId}`, {
        method: "PATCH",
        body: JSON.stringify({
          priceInrPaise: Math.round(planDraft.priceInr * 100),
          maxMonitors: planDraft.maxMonitors,
          minIntervalSeconds: planDraft.minIntervalSeconds,
          historyDays: planDraft.historyDays,
          maxMembers: planDraft.maxMembers,
        }),
      });
      setEditingPlanId(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update plan");
    } finally {
      setSavingPlan(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Billing & Plans</h1>
        <p className="text-sm text-muted-foreground">
          Platform revenue metrics, subscription plans configuration, and
          organization subscriptions.
        </p>
      </div>

      {error && (
        <div className="rounded-md border border-red-500/30 bg-red-500/10 px-4 py-2 text-xs text-red-400">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between">
              <span>Monthly Recurring Revenue</span>
              <CreditCard className="h-4 w-4 text-muted-foreground" />
            </CardDescription>
            <CardTitle className="text-3xl">
              {formatInr(data?.summary.mrrInrPaise ?? 0)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            ARR: {formatInr(data?.summary.arrInrPaise ?? 0)}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Active Paid Orgs</CardDescription>
            <CardTitle className="text-3xl">
              {data?.summary.activePaid ?? 0}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            of {data?.summary.totalSubscriptions ?? 0} total subscriptions
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Past Due Subscriptions</CardDescription>
            <CardTitle className="text-3xl text-amber-400">
              {data?.summary.pastDue ?? 0}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Requires billing follow-up
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Configured Plans</CardDescription>
            <CardTitle className="text-3xl">
              {data?.plans.length ?? 0}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Free, Starter, Pro, Business
          </CardContent>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle className="text-sm">Subscription Plans</CardTitle>
          <CardDescription>
            Edit plan pricing and quota limits globally.
          </CardDescription>
        </CardHeader>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Plan</TableHead>
              <TableHead>Price (INR/mo)</TableHead>
              <TableHead>Max Monitors</TableHead>
              <TableHead>Min Interval (s)</TableHead>
              <TableHead>History (days)</TableHead>
              <TableHead>Max Members</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(data?.plans ?? []).map((p) => {
              const editing = editingPlanId === p.id;
              return (
                <TableRow key={p.id}>
                  <TableCell>
                    <div className="font-medium">{p.name}</div>
                    <div className="text-xs text-muted-foreground">{p.code}</div>
                  </TableCell>
                  <TableCell>
                    {editing ? (
                      <Input
                        type="number"
                        value={planDraft.priceInr}
                        onChange={(e) =>
                          setPlanDraft({
                            ...planDraft,
                            priceInr: Number(e.target.value),
                          })
                        }
                        className="h-7 w-24 text-xs"
                      />
                    ) : (
                      formatInr(p.priceInrPaise)
                    )}
                  </TableCell>
                  <TableCell>
                    {editing ? (
                      <Input
                        type="number"
                        value={planDraft.maxMonitors}
                        onChange={(e) =>
                          setPlanDraft({
                            ...planDraft,
                            maxMonitors: Number(e.target.value),
                          })
                        }
                        className="h-7 w-20 text-xs"
                      />
                    ) : (
                      p.maxMonitors
                    )}
                  </TableCell>
                  <TableCell>
                    {editing ? (
                      <Input
                        type="number"
                        value={planDraft.minIntervalSeconds}
                        onChange={(e) =>
                          setPlanDraft({
                            ...planDraft,
                            minIntervalSeconds: Number(e.target.value),
                          })
                        }
                        className="h-7 w-20 text-xs"
                      />
                    ) : (
                      `${p.minIntervalSeconds}s`
                    )}
                  </TableCell>
                  <TableCell>
                    {editing ? (
                      <Input
                        type="number"
                        value={planDraft.historyDays}
                        onChange={(e) =>
                          setPlanDraft({
                            ...planDraft,
                            historyDays: Number(e.target.value),
                          })
                        }
                        className="h-7 w-20 text-xs"
                      />
                    ) : (
                      `${p.historyDays}d`
                    )}
                  </TableCell>
                  <TableCell>
                    {editing ? (
                      <Input
                        type="number"
                        value={planDraft.maxMembers}
                        onChange={(e) =>
                          setPlanDraft({
                            ...planDraft,
                            maxMembers: Number(e.target.value),
                          })
                        }
                        className="h-7 w-20 text-xs"
                      />
                    ) : (
                      p.maxMembers
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {editing ? (
                      <div className="inline-flex gap-1">
                        <Button
                          size="sm"
                          disabled={savingPlan}
                          onClick={() => savePlan(p.id)}
                          className="h-7 px-2 text-xs"
                        >
                          Save
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={savingPlan}
                          onClick={() => setEditingPlanId(null)}
                          className="h-7 px-2 text-xs"
                        >
                          Cancel
                        </Button>
                      </div>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => startEditPlan(p)}
                        className="h-7 px-2.5 text-xs"
                      >
                        Edit Plan
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>

      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search subscriptions by organization or owner email..."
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
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-md border bg-background px-3 text-xs"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="trialing">Trialing</option>
            <option value="past_due">Past Due</option>
            <option value="canceled">Canceled</option>
          </select>
        </div>

        <Card className="overflow-hidden">
          {loading && !data ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              Loading subscriptions...
            </div>
          ) : !data || data.subscriptions.items.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              No subscriptions match the current filters.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Organization</TableHead>
                  <TableHead>Owner</TableHead>
                  <TableHead>Plan</TableHead>
                  <TableHead>Cycle</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Updated</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.subscriptions.items.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell>
                      <div className="font-medium">{s.organizationName}</div>
                      <div className="text-xs text-muted-foreground">
                        {s.organizationSlug}
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {s.ownerEmail}
                    </TableCell>
                    <TableCell>
                      <Badge variant="default">{s.planName}</Badge>
                    </TableCell>
                    <TableCell className="text-xs capitalize text-muted-foreground">
                      {s.billingCycle}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          s.status === "active" ? "secondary" : "warning"
                        }
                      >
                        {s.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(s.updatedAt).toLocaleDateString()}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {data && (
            <PaginationBar
              page={data.subscriptions.page}
              pageSize={data.subscriptions.pageSize}
              total={data.subscriptions.total}
              totalPages={data.subscriptions.totalPages}
              onPageChange={setPage}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setPage(1);
              }}
            />
          )}
        </Card>
      </div>
    </div>
  );
}
