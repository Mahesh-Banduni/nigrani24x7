"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  CheckCircle2,
  Gauge,
  RefreshCw,
  XCircle,
  Zap,
} from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import { useWorkspace } from "@/lib/use-workspace";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  CheckOutcomeChart,
  LatencyHistogramChart,
  LatencyPercentilesChart,
  MonitorPerformanceTable,
  StatusCodeDistributionChart,
  UptimeChart,
  type AnalyticsPoint,
  type LatencyHistogramBucket,
  type MonitorPerformanceRow,
  type PercentileStats,
  type StatusCodeBucket,
} from "@/components/charts/monitoring-charts";

type MonitorCategory = "all" | "website" | "api" | "cron";
type TimeRange = "1h" | "6h" | "24h" | "7d";

interface MonitorOption {
  id: string;
  name: string;
  type: "website" | "api" | "cron";
}

interface AnalyticsResponse {
  range: TimeRange;
  series: AnalyticsPoint[];
  totalChecks24h: number;
  avgLatencyMs: number;
  uptimePct: number;
  successCount: number;
  failCount: number;
  percentiles: PercentileStats;
  statusCodeBreakdown: StatusCodeBucket[];
  latencyHistogram: LatencyHistogramBucket[];
  monitorBreakdown: MonitorPerformanceRow[];
}

const CATEGORY_TABS: Array<{ value: MonitorCategory; label: string }> = [
  { value: "all", label: "All" },
  { value: "website", label: "Website" },
  { value: "api", label: "API" },
  { value: "cron", label: "Cron" },
];

const RANGE_OPTIONS: Array<{ value: TimeRange; label: string }> = [
  { value: "1h", label: "1H" },
  { value: "6h", label: "6H" },
  { value: "24h", label: "24H" },
  { value: "7d", label: "7D" },
];

export default function AnalyticsPage() {
  const { org } = useWorkspace();
  const [monitors, setMonitors] = useState<MonitorOption[]>([]);
  const [category, setCategory] = useState<MonitorCategory>("all");
  const [range, setRange] = useState<TimeRange>("24h");
  const [selectedMonitorId, setSelectedMonitorId] = useState<string>("all");
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!org) return;
    apiFetch<{ monitors: MonitorOption[] }>(`/api/v1/orgs/${org.id}/monitors`)
      .then((res) => setMonitors(res.monitors))
      .catch(() => {});
  }, [org]);

  const filteredMonitors = useMemo(() => {
    if (category === "all") return monitors;
    return monitors.filter((m) => m.type === category);
  }, [monitors, category]);

  const loadAnalytics = useCallback(async () => {
    if (!org) return;
    setRefreshing(true);
    try {
      const params = new URLSearchParams();
      params.set("range", range);
      if (category !== "all") params.set("type", category);
      if (selectedMonitorId !== "all") params.set("monitorId", selectedMonitorId);
      const res = await apiFetch<AnalyticsResponse>(
        `/api/v1/orgs/${org.id}/analytics?${params.toString()}`
      );
      setData(res);
    } catch {
      // keep previous state on transient error
    } finally {
      setRefreshing(false);
    }
  }, [org, category, selectedMonitorId, range]);

  useEffect(() => {
    loadAnalytics().catch(() => {});
  }, [loadAnalytics]);

  const activeCategoryLabel =
    CATEGORY_TABS.find((t) => t.value === category)?.label ?? "All";
  const activeRangeLabel =
    RANGE_OPTIONS.find((r) => r.value === range)?.label ?? "24H";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Analytics</h1>
          <p className="text-sm text-muted-foreground">
            Deep performance telemetry, latency percentiles, status breakdowns,
            and reliability trends across your monitors.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div
            role="tablist"
            aria-label="Time range"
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
            onClick={() => loadAnalytics()}
            disabled={refreshing}
            className="h-8 gap-1.5 text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Monitor category"
          className="inline-flex gap-1 rounded-lg border bg-card p-1"
        >
          {CATEGORY_TABS.map((tab) => (
            <Button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={category === tab.value}
              size="sm"
              variant={category === tab.value ? "default" : "ghost"}
              onClick={() => {
                setCategory(tab.value);
                setSelectedMonitorId("all");
              }}
            >
              {tab.label}
            </Button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="analytics-monitor-select"
            className="text-xs font-medium text-muted-foreground"
          >
            Monitor
          </label>
          <select
            id="analytics-monitor-select"
            value={selectedMonitorId}
            onChange={(e) => setSelectedMonitorId(e.target.value)}
            className="flex h-9 min-w-[220px] rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            <option value="all">
              {category === "all"
                ? "All Monitors"
                : `All ${activeCategoryLabel} Monitors`}
            </option>
            {filteredMonitors.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between text-xs">
              <span>Uptime ({activeRangeLabel})</span>
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            </CardDescription>
            <CardTitle
              className={`text-2xl font-bold ${
                (data?.uptimePct ?? 100) >= 99
                  ? "text-emerald-400"
                  : (data?.uptimePct ?? 100) >= 95
                    ? "text-amber-400"
                    : "text-red-400"
              }`}
            >
              {data?.uptimePct ?? 100}%
            </CardTitle>
          </CardHeader>
          <CardContent className="text-[11px] text-muted-foreground">
            {data?.successCount ?? 0} successful checks
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between text-xs">
              <span>Total Checks</span>
              <Activity className="h-3.5 w-3.5 text-primary" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold">
              {data?.totalChecks24h ?? 0}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-[11px] text-muted-foreground">
            Last {activeRangeLabel}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between text-xs">
              <span>Avg Latency</span>
              <Zap className="h-3.5 w-3.5 text-sky-400" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold">
              {data?.avgLatencyMs ?? 0}{" "}
              <span className="text-sm font-normal text-muted-foreground">ms</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="text-[11px] text-muted-foreground">
            Min {data?.percentiles.min ?? 0}ms · Max {data?.percentiles.max ?? 0}ms
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between text-xs">
              <span>P95 Latency</span>
              <Gauge className="h-3.5 w-3.5 text-amber-400" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold">
              {data?.percentiles.p95 ?? 0}{" "}
              <span className="text-sm font-normal text-muted-foreground">ms</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="text-[11px] text-muted-foreground">
            P50 {data?.percentiles.p50 ?? 0}ms · P99 {data?.percentiles.p99 ?? 0}ms
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between text-xs">
              <span>Failed Checks</span>
              <XCircle
                className={`h-3.5 w-3.5 ${
                  (data?.failCount ?? 0) > 0 ? "text-red-400" : "text-muted-foreground"
                }`}
              />
            </CardDescription>
            <CardTitle
              className={`text-2xl font-bold ${
                (data?.failCount ?? 0) > 0 ? "text-red-400" : ""
              }`}
            >
              {data?.failCount ?? 0}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-[11px] text-muted-foreground">
            Errors &amp; timeouts
          </CardContent>
        </Card>
      </div>

      {/* Primary Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">
              Latency Percentiles ({activeRangeLabel})
            </CardTitle>
            <CardDescription className="text-xs">
              Average, P95, and Max response times over time.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <LatencyPercentilesChart data={data?.series ?? []} height="h-64" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">
              Uptime History ({activeRangeLabel})
            </CardTitle>
            <CardDescription className="text-xs">
              Availability percentage per bucket with 99.9% SLA target.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <UptimeChart data={data?.series ?? []} height="h-64" />
          </CardContent>
        </Card>
      </div>

      {/* Secondary Charts */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Check Outcomes</CardTitle>
            <CardDescription className="text-xs">
              Pass vs fail volume.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <CheckOutcomeChart data={data?.series ?? []} height="h-56" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Latency Distribution</CardTitle>
            <CardDescription className="text-xs">
              Response time histogram.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <LatencyHistogramChart
              data={data?.latencyHistogram ?? []}
              height="h-56"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">HTTP Status Codes</CardTitle>
            <CardDescription className="text-xs">
              Response code breakdown.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <StatusCodeDistributionChart
              data={data?.statusCodeBreakdown ?? []}
              height="h-56"
            />
          </CardContent>
        </Card>
      </div>

      {/* Per-Monitor Breakdown */}
      {selectedMonitorId === "all" && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">
              Per-Monitor Performance Breakdown ({activeRangeLabel})
            </CardTitle>
            <CardDescription className="text-xs">
              Compare uptime and average latency across individual monitors.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <MonitorPerformanceTable rows={data?.monitorBreakdown ?? []} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
