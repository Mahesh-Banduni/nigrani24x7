"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CreditCard,
  Gauge,
  Radio,
  RefreshCw,
  Server,
  Users,
} from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import { useWorkspace } from "@/lib/use-workspace";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  CheckOutcomeChart,
  HealthDistributionDonut,
  LatencyHistogramChart,
  LatencyPercentilesChart,
  MonitorTypeDonut,
  StatusCodeDistributionChart,
  UptimeChart,
  type AnalyticsPoint,
  type LatencyHistogramBucket,
  type PercentileStats,
  type StatusCodeBucket,
} from "@/components/charts/monitoring-charts";
import {
  PlatformGrowthChart,
  type SignupPoint,
} from "@/components/admin/growth-chart";

type TimeRange = "6h" | "24h" | "7d";

interface AdminOverviewResponse {
  range?: TimeRange;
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
  percentiles?: PercentileStats;
  statusCodeBreakdown?: StatusCodeBucket[];
  latencyHistogram?: LatencyHistogramBucket[];
  signupSeries7d: SignupPoint[];
}

const RANGE_OPTIONS: Array<{ value: TimeRange; label: string }> = [
  { value: "6h", label: "6H" },
  { value: "24h", label: "24H" },
  { value: "7d", label: "7D" },
];

function formatInr(paise: number): string {
  return `₹${(paise / 100).toLocaleString("en-IN")}`;
}

export default function AdminOverviewPage() {
  const { user } = useWorkspace();
  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [range, setRange] = useState<TimeRange>("24h");
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const loadOverview = useCallback(async () => {
    if (user?.systemRole !== "super_admin") return;
    setRefreshing(true);
    try {
      const res = await apiFetch<AdminOverviewResponse>(
        `/api/v1/admin/overview?range=${range}`
      );
      setOverview(res);
      setLastUpdated(new Date());
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load admin overview"
      );
    } finally {
      setRefreshing(false);
    }
  }, [user?.systemRole, range]);

  useEffect(() => {
    loadOverview().catch(() => {});
  }, [loadOverview]);

  const totals = overview?.totals;
  const totalOrgs = totals?.organizations ?? 0;
  const unknownMonitors = Math.max(
    0,
    (totals?.monitors ?? 0) -
      (totals?.healthyMonitors ?? 0) -
      (totals?.degradedMonitors ?? 0) -
      (totals?.downMonitors ?? 0)
  );
  const rangeLabel = RANGE_OPTIONS.find((r) => r.value === range)?.label ?? "24H";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">
              Platform Overview &amp; Analytics
            </h1>
            <Badge
              variant="outline"
              className="border-emerald-500/30 bg-emerald-500/10 text-[11px] text-emerald-400"
            >
              Live Telemetry
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Real-time visibility across all users, organizations, monitors, and
            worker telemetry.
            {lastUpdated && (
              <span className="ml-2 text-xs">
                Updated {lastUpdated.toLocaleTimeString()}
              </span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div
            role="tablist"
            aria-label="Analytics range"
            className="inline-flex rounded-lg border bg-card p-0.5"
          >
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                role="tab"
                aria-selected={range === opt.value}
                onClick={() => setRange(opt.value)}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  range === opt.value
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadOverview()}
            disabled={refreshing}
            className="h-8 gap-1.5 text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-red-500/30 bg-red-500/10 px-4 py-2 text-xs text-red-400">
          {error}
        </div>
      )}

      {/* Primary KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between text-xs">
              <span>Users</span>
              <Users className="h-3.5 w-3.5 text-muted-foreground" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold">
              {totals?.users ?? 0}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-[11px] text-muted-foreground">
            {totals?.verifiedUsers ?? 0} verified
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between text-xs">
              <span>Organizations</span>
              <CreditCard className="h-3.5 w-3.5 text-muted-foreground" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold">{totalOrgs}</CardTitle>
          </CardHeader>
          <CardContent className="text-[11px] text-muted-foreground">
            MRR{" "}
            <span className="font-medium text-foreground">
              {formatInr(totals?.mrrInrPaise ?? 0)}
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between text-xs">
              <span>Monitors</span>
              <Radio className="h-3.5 w-3.5 text-primary" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold">
              {totals?.monitors ?? 0}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-[11px] text-muted-foreground">
            {totals?.activeMonitors ?? 0} active · {totals?.pausedMonitors ?? 0} paused
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between text-xs">
              <span>24h Uptime</span>
              <Activity className="h-3.5 w-3.5 text-emerald-400" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold text-emerald-400">
              {totals?.uptime24hPct ?? 100}%
            </CardTitle>
          </CardHeader>
          <CardContent className="text-[11px] text-muted-foreground">
            {totals?.checks24h ?? 0} checks
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between text-xs">
              <span>P95 Latency</span>
              <Gauge className="h-3.5 w-3.5 text-amber-400" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold">
              {overview?.percentiles?.p95 ?? totals?.avgLatency24hMs ?? 0}
              <span className="ml-1 text-xs font-normal text-muted-foreground">ms</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="text-[11px] text-muted-foreground">
            Avg {totals?.avgLatency24hMs ?? 0} ms
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between text-xs">
              <span>Open Incidents</span>
              <AlertTriangle
                className={`h-3.5 w-3.5 ${
                  (totals?.openIncidents ?? 0) > 0
                    ? "text-red-400"
                    : "text-muted-foreground"
                }`}
              />
            </CardDescription>
            <CardTitle
              className={`text-2xl font-bold ${
                (totals?.openIncidents ?? 0) > 0 ? "text-red-400" : ""
              }`}
            >
              {totals?.openIncidents ?? 0}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-[11px] text-muted-foreground">
            {totals?.criticalOpenIncidents ?? 0} critical
          </CardContent>
        </Card>
      </div>

      {/* Hero Row: Platform Latency Percentiles + Monitor Health Donut */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">
              Platform Latency Percentiles ({rangeLabel})
            </CardTitle>
            <CardDescription className="text-xs">
              Average, P95, and peak latency across all customer monitors.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <LatencyPercentilesChart data={overview?.series24h ?? []} height="h-64" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Global Monitor Health</CardTitle>
            <CardDescription className="text-xs">
              Fleet-wide status distribution.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <HealthDistributionDonut
              healthy={totals?.healthyMonitors ?? 0}
              degraded={totals?.degradedMonitors ?? 0}
              down={totals?.downMonitors ?? 0}
              unknown={unknownMonitors}
            />
          </CardContent>
        </Card>
      </div>

      {/* Uptime + Check Volume Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">
              Platform Uptime History ({rangeLabel})
            </CardTitle>
            <CardDescription className="text-xs">
              Availability percentage with 99.9% SLA reference line.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <UptimeChart data={overview?.series24h ?? []} height="h-56" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">
              Check Outcomes &amp; Volume ({rangeLabel})
            </CardTitle>
            <CardDescription className="text-xs">
              Successful vs failed monitoring executions.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <CheckOutcomeChart data={overview?.series24h ?? []} height="h-56" />
          </CardContent>
        </Card>
      </div>

      {/* Histogram + Status Codes + Type Donut */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Latency Distribution</CardTitle>
            <CardDescription className="text-xs">
              Response speed buckets ({rangeLabel}).
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <LatencyHistogramChart
              data={overview?.latencyHistogram ?? []}
              height="h-52"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">HTTP Status Breakdown</CardTitle>
            <CardDescription className="text-xs">
              Global response code distribution.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <StatusCodeDistributionChart
              data={overview?.statusCodeBreakdown ?? []}
              height="h-52"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Monitors by Type</CardTitle>
            <CardDescription className="text-xs">
              Website, API, and Cron coverage.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <MonitorTypeDonut
              website={overview?.monitorTypeBreakdown.website ?? 0}
              api={overview?.monitorTypeBreakdown.api ?? 0}
              cron={overview?.monitorTypeBreakdown.cron ?? 0}
            />
          </CardContent>
        </Card>
      </div>

      {/* Growth + Plan & System Queue Row */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">
              7-Day User &amp; Organization Signups
            </CardTitle>
            <CardDescription className="text-xs">
              Daily growth across accounts and workspaces.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <PlatformGrowthChart data={overview?.signupSeries7d ?? []} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Plans &amp; Worker Queue</CardTitle>
            <CardDescription className="text-xs">
              Revenue breakdown and notification delivery status.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2.5">
              <p className="text-xs font-medium text-muted-foreground">
                Subscriptions by Plan
              </p>
              {(overview?.planBreakdown ?? []).map((p) => {
                const pct =
                  totalOrgs > 0 ? Math.round((p.count / totalOrgs) * 100) : 0;
                return (
                  <div key={p.code} className="space-y-1 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="capitalize font-medium">{p.name}</span>
                      <span className="font-mono text-muted-foreground">
                        {p.count} ({formatInr(p.mrrInrPaise)})
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="space-y-2 border-t pt-3 text-xs">
              <div className="flex items-center gap-1.5 font-medium text-muted-foreground">
                <Server className="h-3.5 w-3.5" /> Notification Outbox
              </div>
              <div className="flex items-center justify-between rounded-md bg-background/60 px-3 py-2">
                <span className="text-muted-foreground">Pending Delivery</span>
                <span className="font-mono font-medium">
                  {totals?.pendingOutbox ?? 0}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-md bg-background/60 px-3 py-2">
                <span className="text-muted-foreground">Failed Delivery</span>
                <span
                  className={`font-mono font-medium ${
                    (totals?.failedOutbox ?? 0) > 0 ? "text-red-400" : ""
                  }`}
                >
                  {totals?.failedOutbox ?? 0}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
