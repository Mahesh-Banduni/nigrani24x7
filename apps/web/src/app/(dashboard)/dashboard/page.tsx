"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Plus,
  Radio,
  RefreshCw,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import { useWorkspace } from "@/lib/use-workspace";
import { Button, buttonVariants } from "@/components/ui/button";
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
  LatencyPercentilesChart,
  MonitorTypeDonut,
  ResponseTimeChart,
  StatusCodeDistributionChart,
  UptimeChart,
  type AnalyticsPoint,
  type PercentileStats,
  type StatusCodeBucket,
} from "@/components/charts/monitoring-charts";

interface DashboardResponse {
  summary: {
    totalMonitors: number;
    operationalMonitors: number;
    activeIncidents: number;
    overallUptimePct: number;
    totalChecks24h?: number;
    avgLatency24hMs?: number;
  };
  monitorTypeBreakdown?: {
    website: number;
    api: number;
    cron: number;
  };
  healthBreakdown?: {
    healthy: number;
    degraded: number;
    down: number;
    unknown: number;
  };
  recentIncidents: Array<{
    id: string;
    title: string;
    status: string;
    startedAt: string;
  }>;
  recentChecks: Array<{
    id: string;
    monitorId: string;
    status: string;
    responseCode: number | null;
    responseTimeMs: number | null;
    checkedAt: string;
  }>;
}

interface AnalyticsResponse {
  series: AnalyticsPoint[];
  percentiles?: PercentileStats;
  statusCodeBreakdown?: StatusCodeBucket[];
  avgLatencyMs?: number;
}

export default function DashboardPage() {
  const { org } = useWorkspace();
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null);
  const [latencyMode, setLatencyMode] = useState<"avg" | "percentiles">("percentiles");
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const loadAll = useCallback(async () => {
    if (!org) return;
    setRefreshing(true);
    try {
      const [dashRes, analyticsRes] = await Promise.all([
        apiFetch<DashboardResponse>(`/api/v1/orgs/${org.id}/dashboard`),
        apiFetch<AnalyticsResponse>(`/api/v1/orgs/${org.id}/analytics?range=24h`),
      ]);
      setData(dashRes);
      setAnalytics(analyticsRes);
      setLastUpdated(new Date());
    } catch {
      // Errors handled gracefully by empty states
    } finally {
      setRefreshing(false);
    }
  }, [org]);

  useEffect(() => {
    loadAll().catch(() => {});
  }, [loadAll]);

  const summary = data?.summary ?? {
    totalMonitors: 0,
    operationalMonitors: 0,
    activeIncidents: 0,
    overallUptimePct: 100,
    totalChecks24h: 0,
    avgLatency24hMs: 0,
  };

  const health = data?.healthBreakdown ?? {
    healthy: summary.operationalMonitors,
    degraded: 0,
    down: 0,
    unknown: Math.max(0, summary.totalMonitors - summary.operationalMonitors),
  };

  const types = data?.monitorTypeBreakdown ?? { website: 0, api: 0, cron: 0 };
  const series = analytics?.series ?? [];
  const allOperational =
    summary.totalMonitors > 0 && summary.activeIncidents === 0 && health.down === 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                allOperational
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                  : summary.activeIncidents > 0 || health.down > 0
                    ? "border-red-500/30 bg-red-500/10 text-red-400"
                    : "border-border bg-secondary/50 text-muted-foreground"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  allOperational
                    ? "bg-emerald-400"
                    : summary.activeIncidents > 0 || health.down > 0
                      ? "bg-red-400"
                      : "bg-zinc-400"
                }`}
              />
              {allOperational
                ? "All Systems Operational"
                : summary.activeIncidents > 0 || health.down > 0
                  ? `${summary.activeIncidents || health.down} Attention Needed`
                  : "Monitoring Ready"}
            </span>
          </div>
          <p className="text-sm text-muted-foreground">
            Live health overview across your websites, APIs, and cron jobs.
            {lastUpdated && (
              <span className="ml-2 text-xs">
                Updated {lastUpdated.toLocaleTimeString()}
              </span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadAll()}
            disabled={refreshing}
            className="gap-1.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Link href="/monitors/new" className={buttonVariants({ size: "sm" })}>
            <Plus className="h-4 w-4" /> Add Monitor
          </Link>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between text-xs font-medium">
              <span>Total Monitors</span>
              <Radio className="h-4 w-4 text-muted-foreground" />
            </CardDescription>
            <CardTitle className="text-3xl font-bold">{summary.totalMonitors}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {types.website} web · {types.api} api · {types.cron} cron
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between text-xs font-medium">
              <span>Operational</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            </CardDescription>
            <CardTitle className="text-3xl font-bold text-emerald-400">
              {summary.operationalMonitors}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {health.degraded} degraded · {health.down} down
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between text-xs font-medium">
              <span>Active Incidents</span>
              <AlertTriangle
                className={`h-4 w-4 ${
                  summary.activeIncidents > 0 ? "text-red-400" : "text-muted-foreground"
                }`}
              />
            </CardDescription>
            <CardTitle
              className={`text-3xl font-bold ${
                summary.activeIncidents > 0 ? "text-red-400" : ""
              }`}
            >
              {summary.activeIncidents}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            <Link href="/incidents" className="hover:text-foreground hover:underline">
              View incident timeline &rarr;
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between text-xs font-medium">
              <span>Overall Uptime (24h)</span>
              <ShieldCheck className="h-4 w-4 text-primary" />
            </CardDescription>
            <CardTitle className="text-3xl font-bold">
              {summary.overallUptimePct}%
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {summary.totalChecks24h ?? 0} checks · avg{" "}
            {analytics?.avgLatencyMs ?? summary.avgLatency24hMs ?? 0} ms
          </CardContent>
        </Card>
      </div>

      {/* Hero Row: Latency Graph + Health Donut */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Zap className="h-4 w-4 text-emerald-400" />
                  Response Latency (24h)
                </CardTitle>
                <CardDescription className="text-xs">
                  Average, P95, and peak latency across all monitors.
                </CardDescription>
              </div>
              <div className="inline-flex rounded-md border bg-background p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setLatencyMode("percentiles")}
                  className={`rounded px-2 py-0.5 transition-colors ${
                    latencyMode === "percentiles"
                      ? "bg-secondary font-medium text-foreground"
                      : "text-muted-foreground"
                  }`}
                >
                  Percentiles
                </button>
                <button
                  type="button"
                  onClick={() => setLatencyMode("avg")}
                  className={`rounded px-2 py-0.5 transition-colors ${
                    latencyMode === "avg"
                      ? "bg-secondary font-medium text-foreground"
                      : "text-muted-foreground"
                  }`}
                >
                  Avg Only
                </button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-2">
            {latencyMode === "percentiles" ? (
              <LatencyPercentilesChart data={series} height="h-64" />
            ) : (
              <ResponseTimeChart data={series} height="h-64" />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Monitor Health Distribution</CardTitle>
            <CardDescription className="text-xs">
              Live status breakdown across your workspace.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <HealthDistributionDonut
              healthy={health.healthy}
              degraded={health.degraded}
              down={health.down}
              unknown={health.unknown}
            />
          </CardContent>
        </Card>
      </div>

      {/* Analytics Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Uptime History (24h)</CardTitle>
            <CardDescription className="text-xs">
              Hourly uptime percentage with 99.9% SLA target line.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <UptimeChart data={series} height="h-56" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Check Outcomes (24h)</CardTitle>
            <CardDescription className="text-xs">
              Volume of successful vs failed checks per hour.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <CheckOutcomeChart data={series} height="h-56" />
          </CardContent>
        </Card>
      </div>

      {/* Type + Status Breakdown Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Monitors by Type</CardTitle>
            <CardDescription className="text-xs">
              Coverage across websites, APIs, and cron heartbeats.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <MonitorTypeDonut
              website={types.website}
              api={types.api}
              cron={types.cron}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">HTTP Status Breakdown (24h)</CardTitle>
            <CardDescription className="text-xs">
              Distribution of response codes and errors.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <StatusCodeDistributionChart
              data={analytics?.statusCodeBreakdown ?? []}
              height="h-48"
            />
          </CardContent>
        </Card>
      </div>

      {/* Activity Feed Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <div>
              <CardTitle className="text-sm">Recent Incidents</CardTitle>
              <CardDescription className="text-xs">
                Latest downtime and recovery events.
              </CardDescription>
            </div>
            <Link
              href="/incidents"
              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              View all <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent>
            {!data?.recentIncidents.length ? (
              <div className="flex items-center gap-2 rounded-lg border border-dashed border-emerald-500/30 bg-emerald-500/5 p-4 text-xs text-emerald-400">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                No incidents recorded. Everything is running smoothly.
              </div>
            ) : (
              <ul className="divide-y">
                {data.recentIncidents.map((inc) => (
                  <li
                    key={inc.id}
                    className="flex items-center justify-between gap-3 py-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">{inc.title}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {new Date(inc.startedAt).toLocaleString()}
                      </p>
                    </div>
                    <Badge
                      variant={inc.status === "resolved" ? "default" : "destructive"}
                      className="uppercase"
                    >
                      {inc.status}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <div>
              <CardTitle className="flex items-center gap-1.5 text-sm">
                <Activity className="h-4 w-4 text-primary" />
                Recent Monitoring Checks
              </CardTitle>
              <CardDescription className="text-xs">
                Click any check to open its live monitor graph.
              </CardDescription>
            </div>
            <Link
              href="/analytics"
              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              Analytics <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent>
            {!data?.recentChecks.length ? (
              <p className="text-sm text-muted-foreground">
                No checks executed yet. Add a monitor to start tracking.
              </p>
            ) : (
              <ul className="divide-y">
                {data.recentChecks.slice(0, 8).map((chk) => (
                  <li key={chk.id}>
                    <Link
                      href={`/monitors/${chk.monitorId}`}
                      className="flex items-center justify-between rounded-md px-2 py-2.5 text-xs transition-colors hover:bg-secondary/50"
                    >
                      <Badge
                        variant={chk.status === "success" ? "default" : "destructive"}
                      >
                        {chk.status.toUpperCase()} ({chk.responseCode ?? "-"})
                      </Badge>
                      <span
                        className={`font-mono font-medium ${
                          chk.responseTimeMs == null
                            ? "text-muted-foreground"
                            : chk.responseTimeMs < 250
                              ? "text-emerald-400"
                              : chk.responseTimeMs < 750
                                ? "text-amber-400"
                                : "text-red-400"
                        }`}
                      >
                        {chk.responseTimeMs != null ? `${chk.responseTimeMs} ms` : "-"}
                      </span>
                      <span className="text-muted-foreground">
                        {new Date(chk.checkedAt).toLocaleTimeString()}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
