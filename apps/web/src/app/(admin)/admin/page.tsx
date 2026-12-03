"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  CreditCard,
  Radio,
  Users,
} from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import { useWorkspace } from "@/lib/use-workspace";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ResponseTimeChart,
  UptimeChart,
  type AnalyticsPoint,
} from "@/components/charts/monitoring-charts";
import {
  PlatformGrowthChart,
  type SignupPoint,
} from "@/components/admin/growth-chart";

interface AdminOverviewResponse {
  totals: {
    users: number;
    verifiedUsers: number;
    superAdmins: number;
    organizations: number;
    projects: number;
    monitors: number;
    activeMonitors: number;
    pausedMonitors: number;
    healthyMonitors: number;
    degradedMonitors: number;
    downMonitors: number;
    openIncidents: number;
    criticalOpenIncidents: number;
    totalIncidents: number;
    checks24h: number;
    uptime24hPct: number;
    avgLatency24hMs: number;
    mrrInrPaise: number;
    pendingOutbox: number;
    failedOutbox: number;
  };
  monitorTypeBreakdown: {
    website: number;
    api: number;
    cron: number;
  };
  planBreakdown: Array<{
    code: string;
    name: string;
    count: number;
    mrrInrPaise: number;
  }>;
  series24h: AnalyticsPoint[];
  signupSeries7d: SignupPoint[];
}

function formatInr(paise: number): string {
  return `₹${(paise / 100).toLocaleString("en-IN")}`;
}

export default function AdminOverviewPage() {
  const { user } = useWorkspace();
  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    if (user?.systemRole !== "super_admin") return;
    try {
      const res = await apiFetch<AdminOverviewResponse>(
        "/api/v1/admin/overview"
      );
      setOverview(res);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load admin overview"
      );
    }
  }, [user?.systemRole]);

  useEffect(() => {
    loadOverview().catch(() => {});
  }, [loadOverview]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Platform Overview & Analytics
        </h1>
        <p className="text-sm text-muted-foreground">
          Real-time visibility across all users, organizations, monitors, and
          worker telemetry.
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
              <span>Total Users</span>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardDescription>
            <CardTitle className="text-3xl">
              {overview?.totals.users ?? 0}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {overview?.totals.verifiedUsers ?? 0} verified ·{" "}
            {overview?.totals.superAdmins ?? 0} super admins
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between">
              <span>Organizations & MRR</span>
              <CreditCard className="h-4 w-4 text-muted-foreground" />
            </CardDescription>
            <CardTitle className="text-3xl">
              {overview?.totals.organizations ?? 0}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            MRR:{" "}
            <span className="font-medium text-foreground">
              {formatInr(overview?.totals.mrrInrPaise ?? 0)}
            </span>{" "}
            · {overview?.totals.projects ?? 0} projects
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between">
              <span>Global Monitors</span>
              <Radio className="h-4 w-4 text-muted-foreground" />
            </CardDescription>
            <CardTitle className="text-3xl">
              {overview?.totals.monitors ?? 0}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            <span className="text-emerald-400">
              {overview?.totals.healthyMonitors ?? 0} healthy
            </span>{" "}
            ·{" "}
            <span className="text-amber-400">
              {overview?.totals.degradedMonitors ?? 0} degraded
            </span>{" "}
            ·{" "}
            <span className="text-red-400">
              {overview?.totals.downMonitors ?? 0} down
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between">
              <span>24h Checks & Uptime</span>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardDescription>
            <CardTitle className="text-3xl">
              {overview?.totals.uptime24hPct ?? 100}%
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {overview?.totals.checks24h ?? 0} checks · avg{" "}
            {overview?.totals.avgLatency24hMs ?? 0} ms
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">
              Platform Response Latency (24h)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponseTimeChart data={overview?.series24h ?? []} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">
              Platform Uptime History (24h)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <UptimeChart data={overview?.series24h ?? []} />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-sm">
              7-Day User & Organization Signups
            </CardTitle>
          </CardHeader>
          <CardContent>
            <PlatformGrowthChart data={overview?.signupSeries7d ?? []} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Plan & Monitor Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground">
                Subscriptions by Plan
              </p>
              {(overview?.planBreakdown ?? []).map((p) => (
                <div
                  key={p.code}
                  className="flex items-center justify-between text-xs"
                >
                  <span className="capitalize">{p.name}</span>
                  <span className="text-muted-foreground">
                    {p.count} orgs ({formatInr(p.mrrInrPaise)})
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-2 border-t pt-3">
              <p className="text-xs font-medium text-muted-foreground">
                Monitors by Type
              </p>
              <div className="flex items-center justify-between text-xs">
                <span>Website</span>
                <span>{overview?.monitorTypeBreakdown.website ?? 0}</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span>API</span>
                <span>{overview?.monitorTypeBreakdown.api ?? 0}</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span>Cron Heartbeat</span>
                <span>{overview?.monitorTypeBreakdown.cron ?? 0}</span>
              </div>
            </div>

            <div className="space-y-1 border-t pt-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Open Incidents</span>
                <span className="font-medium">
                  {overview?.totals.openIncidents ?? 0} (
                  {overview?.totals.criticalOpenIncidents ?? 0} critical)
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Outbox Queue</span>
                <span>
                  {overview?.totals.pendingOutbox ?? 0} pending ·{" "}
                  <span className="text-red-400">
                    {overview?.totals.failedOutbox ?? 0} failed
                  </span>
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
