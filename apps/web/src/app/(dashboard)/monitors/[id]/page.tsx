"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Gauge,
  Globe,
  Pencil,
  RefreshCw,
  Timer,
  XCircle,
  Zap,
} from "lucide-react";
import { apiFetch, getApiBaseUrl } from "@/lib/api-client";
import { useWorkspace } from "@/lib/use-workspace";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { PaginationBar } from "@/components/admin/pagination-bar";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  CheckOutcomeChart,
  HeartbeatStrip,
  LatencyHistogramChart,
  LatencyPercentilesChart,
  LivePulseChart,
  StatusCodeDistributionChart,
  UptimeChart,
  type AnalyticsPoint,
  type LatencyHistogramBucket,
  type PercentileStats,
  type RecentCheckPoint,
  type StatusCodeBucket,
} from "@/components/charts/monitoring-charts";

type TimeRange = "1h" | "6h" | "24h" | "7d";

interface MonitorDetail {
  id: string;
  name: string;
  type: "website" | "api" | "cron";
  target: string;
  method: string;
  status: string;
  healthStatus: string;
  intervalSeconds: number;
  lastCheckedAt?: string | null;
}

interface CheckRow {
  id: string;
  status: string;
  responseCode: number | null;
  responseTimeMs: number | null;
  errorMessage: string | null;
  checkedAt: string;
}

interface HeartbeatRow {
  id: string;
  status: string;
  receivedAt: string;
  sourceIp: string | null;
  durationMs?: number | null;
}

interface MonitorAnalyticsResponse {
  range: TimeRange;
  series: AnalyticsPoint[];
  recentChecks: RecentCheckPoint[];
  totalChecks24h: number;
  avgLatencyMs: number;
  uptimePct: number;
  successCount: number;
  failCount: number;
  percentiles: PercentileStats;
  statusCodeBreakdown: StatusCodeBucket[];
  latencyHistogram: LatencyHistogramBucket[];
}

const RANGE_OPTIONS: Array<{ value: TimeRange; label: string }> = [
  { value: "1h", label: "1H" },
  { value: "6h", label: "6H" },
  { value: "24h", label: "24H" },
  { value: "7d", label: "7D" },
];

function getLatencyColor(ms: number | null | undefined): string {
  if (ms == null) return "text-muted-foreground";
  if (ms < 250) return "text-emerald-400";
  if (ms < 750) return "text-amber-400";
  return "text-red-400";
}

function getStatusDotColor(status: string, health: string): string {
  if (status === "paused") return "bg-zinc-500";
  if (health === "healthy") return "bg-emerald-500";
  if (health === "degraded") return "bg-amber-400";
  if (health === "down") return "bg-red-500";
  return "bg-zinc-400";
}

export default function MonitorDetailPage() {
  const params = useParams<{ id: string }>();
  const { org } = useWorkspace();
  const [monitor, setMonitor] = useState<MonitorDetail | null>(null);
  const [analytics, setAnalytics] = useState<MonitorAnalyticsResponse | null>(null);
  const [checks, setChecks] = useState<CheckRow[]>([]);
  const [heartbeats, setHeartbeats] = useState<HeartbeatRow[]>([]);
  const [range, setRange] = useState<TimeRange>("24h");
  const [autoRefresh, setAutoRefresh] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [copiedTarget, setCopiedTarget] = useState(false);
  const [copiedCurl, setCopiedCurl] = useState(false);
  const [chartView, setChartView] = useState<"percentiles" | "uptime">("percentiles");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const loadMonitor = useCallback(async () => {
    if (!org || !params.id) return;
    const res = await apiFetch<{ monitor: MonitorDetail }>(
      `/api/v1/orgs/${org.id}/monitors/${params.id}`
    );
    setMonitor(res.monitor);
  }, [org, params.id]);

  const loadAnalytics = useCallback(async () => {
    if (!org || !params.id) return;
    const res = await apiFetch<MonitorAnalyticsResponse>(
      `/api/v1/orgs/${org.id}/analytics?monitorId=${params.id}&range=${range}`
    );
    setAnalytics(res);
    setLastUpdated(new Date());
  }, [org, params.id, range]);

  const loadLogs = useCallback(async () => {
    if (!org || !params.id) return;
    const query = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
    });
    const res = await apiFetch<{
      type: string;
      checks?: CheckRow[];
      heartbeats?: HeartbeatRow[];
      total?: number;
      totalPages?: number;
    }>(`/api/v1/orgs/${org.id}/monitors/${params.id}/checks?${query.toString()}`);
    setChecks(res.checks ?? []);
    setHeartbeats(res.heartbeats ?? []);
    if (typeof res.total === "number") setTotal(res.total);
    if (typeof res.totalPages === "number") setTotalPages(res.totalPages);
  }, [org, params.id, page, pageSize]);

  const refreshAll = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([loadMonitor(), loadAnalytics(), loadLogs()]);
    } finally {
      setRefreshing(false);
    }
  }, [loadMonitor, loadAnalytics, loadLogs]);

  useEffect(() => {
    loadMonitor().catch(() => {});
  }, [loadMonitor]);

  useEffect(() => {
    loadAnalytics().catch(() => {});
  }, [loadAnalytics]);

  useEffect(() => {
    loadLogs().catch(() => {});
  }, [loadLogs]);

  useEffect(() => {
    if (!autoRefresh || !org || !params.id) return;
    const timer = setInterval(() => {
      loadMonitor().catch(() => {});
      loadAnalytics().catch(() => {});
      if (page === 1) loadLogs().catch(() => {});
    }, 15_000);
    return () => clearInterval(timer);
  }, [autoRefresh, org, params.id, page, loadMonitor, loadAnalytics, loadLogs]);

  async function copyText(text: string, type: "target" | "curl") {
    try {
      await navigator.clipboard.writeText(text);
      if (type === "target") {
        setCopiedTarget(true);
        setTimeout(() => setCopiedTarget(false), 1800);
      } else {
        setCopiedCurl(true);
        setTimeout(() => setCopiedCurl(false), 1800);
      }
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  }

  if (!monitor) {
    return (
      <div className="space-y-4">
        <div className="h-6 w-32 animate-pulse rounded bg-secondary" />
        <div className="h-14 w-full animate-pulse rounded-xl bg-secondary/60" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-xl bg-secondary/50" />
          ))}
        </div>
        <div className="h-80 w-full animate-pulse rounded-xl bg-secondary/40" />
      </div>
    );
  }

  const heartbeatUrl = `${getApiBaseUrl()}/heartbeat/${monitor.target}`;
  const curlSnippet = `curl -fsS ${heartbeatUrl}`;
  const dotColor = getStatusDotColor(monitor.status, monitor.healthStatus);
  const isHealthy = monitor.status !== "paused" && monitor.healthStatus === "healthy";
  const rangeLabel = RANGE_OPTIONS.find((r) => r.value === range)?.label ?? "24H";
  const latestCheck = analytics?.recentChecks?.[analytics.recentChecks.length - 1];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/monitors"
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Monitors
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoRefresh((v) => !v)}
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
              autoRefresh
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
                : "border-border bg-card text-muted-foreground hover:text-foreground"
            }`}
          >
            <span className="relative flex h-2 w-2">
              {autoRefresh && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              )}
              <span
                className={`relative inline-flex h-2 w-2 rounded-full ${
                  autoRefresh ? "bg-emerald-500" : "bg-zinc-500"
                }`}
              />
            </span>
            {autoRefresh ? "Live (15s)" : "Auto-refresh Off"}
          </button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => refreshAll()}
            disabled={refreshing}
            className="h-8 gap-1.5 text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Hero Monitor Header */}
      <Card className="border-border/80 bg-gradient-to-br from-card via-card to-background">
        <CardContent className="flex flex-wrap items-start justify-between gap-4 p-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <span className="relative flex h-3 w-3">
                {isHealthy && (
                  <span
                    className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-60 ${dotColor}`}
                  />
                )}
                <span className={`relative inline-flex h-3 w-3 rounded-full ${dotColor}`} />
              </span>
              <h1 className="text-2xl font-bold tracking-tight">{monitor.name}</h1>
              <Badge
                variant={
                  monitor.status === "paused"
                    ? "secondary"
                    : monitor.healthStatus === "healthy"
                      ? "default"
                      : monitor.healthStatus === "down"
                        ? "destructive"
                        : "warning"
                }
                className="uppercase"
              >
                {monitor.status === "paused" ? "paused" : monitor.healthStatus}
              </Badge>
              <Badge variant="outline" className="text-[11px] uppercase">
                {monitor.type}
              </Badge>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 font-mono text-foreground/80">
                <Globe className="h-3.5 w-3.5 text-muted-foreground" />
                {monitor.type === "cron" ? `Token: ${monitor.target}` : monitor.target}
                <button
                  type="button"
                  onClick={() =>
                    copyText(monitor.type === "cron" ? heartbeatUrl : monitor.target, "target")
                  }
                  className="ml-0.5 rounded p-0.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
                  title="Copy URL"
                >
                  {copiedTarget ? (
                    <Check className="h-3 w-3 text-emerald-400" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                </button>
              </span>
              <span className="inline-flex items-center gap-1">
                <Timer className="h-3.5 w-3.5" /> Every {monitor.intervalSeconds / 60}m
              </span>
              {monitor.type === "api" && (
                <span className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[10px] text-foreground">
                  {monitor.method}
                </span>
              )}
              {lastUpdated && (
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" /> Updated{" "}
                  {lastUpdated.toLocaleTimeString()}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div
              role="tablist"
              aria-label="Time range"
              className="inline-flex rounded-lg border bg-background/80 p-0.5"
            >
              {RANGE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  role="tab"
                  aria-selected={range === opt.value}
                  onClick={() => setRange(opt.value)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    range === opt.value
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <Link
              href={`/monitors/${monitor.id}/edit`}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              <Pencil className="h-3.5 w-3.5" /> Edit
            </Link>
          </div>
        </CardContent>
      </Card>

      {/* KPI Metrics Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between text-xs">
              <span>Uptime ({rangeLabel})</span>
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            </CardDescription>
            <CardTitle
              className={`text-2xl font-bold ${
                (analytics?.uptimePct ?? 100) >= 99
                  ? "text-emerald-400"
                  : (analytics?.uptimePct ?? 100) >= 95
                    ? "text-amber-400"
                    : "text-red-400"
              }`}
            >
              {analytics?.uptimePct ?? 100}%
            </CardTitle>
          </CardHeader>
          <CardContent className="text-[11px] text-muted-foreground">
            {analytics?.successCount ?? 0} passed · {analytics?.failCount ?? 0} failed
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between text-xs">
              <span>Avg Latency</span>
              <Zap className="h-3.5 w-3.5 text-sky-400" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold">
              {analytics?.avgLatencyMs ?? 0}{" "}
              <span className="text-sm font-normal text-muted-foreground">ms</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="text-[11px] text-muted-foreground">
            Min {analytics?.percentiles.min ?? 0}ms · Max{" "}
            {analytics?.percentiles.max ?? 0}ms
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between text-xs">
              <span>P95 Latency</span>
              <Gauge className="h-3.5 w-3.5 text-amber-400" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold">
              {analytics?.percentiles.p95 ?? 0}{" "}
              <span className="text-sm font-normal text-muted-foreground">ms</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="text-[11px] text-muted-foreground">
            P50 {analytics?.percentiles.p50 ?? 0}ms · P99{" "}
            {analytics?.percentiles.p99 ?? 0}ms
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between text-xs">
              <span>Total Checks</span>
              <Activity className="h-3.5 w-3.5 text-primary" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold">
              {analytics?.totalChecks24h ?? 0}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-[11px] text-muted-foreground">
            Recorded in last {rangeLabel}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center justify-between text-xs">
              <span>Latest Check</span>
              {latestCheck?.status === "success" ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              ) : latestCheck ? (
                <XCircle className="h-3.5 w-3.5 text-red-400" />
              ) : (
                <Clock className="h-3.5 w-3.5 text-muted-foreground" />
              )}
            </CardDescription>
            <CardTitle
              className={`text-2xl font-bold ${getLatencyColor(
                latestCheck?.responseTimeMs
              )}`}
            >
              {latestCheck?.responseTimeMs != null
                ? `${latestCheck.responseTimeMs} ms`
                : "—"}
            </CardTitle>
          </CardHeader>
          <CardContent className="truncate text-[11px] text-muted-foreground">
            {latestCheck
              ? `${latestCheck.responseCode ?? latestCheck.status.toUpperCase()} • ${new Date(
                  latestCheck.checkedAt
                ).toLocaleTimeString()}`
              : "Awaiting first check"}
          </CardContent>
        </Card>
      </div>

      {/* Cron Integration Banner */}
      {monitor.type === "cron" && (
        <Card className="border-primary/30 bg-primary/5">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-sm">Heartbeat Integration</CardTitle>
                <CardDescription>
                  Ping this endpoint at the end of your scheduled job to report a healthy run.
                </CardDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => copyText(curlSnippet, "curl")}
                className="h-8 gap-1.5 text-xs"
              >
                {copiedCurl ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" /> Copy cURL
                  </>
                )}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <pre className="overflow-x-auto rounded-lg border bg-background/90 p-3 font-mono text-xs text-primary">
              {curlSnippet}
            </pre>
          </CardContent>
        </Card>
      )}

      {/* Real-time Heartbeat Status Strip */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-sm">Live Status Timeline</CardTitle>
              <CardDescription className="text-xs">
                Visual health strip of the last 60 individual checks. Hover any bar for details.
              </CardDescription>
            </div>
            <Badge variant="outline" className="font-mono text-[11px]">
              {analytics?.recentChecks.length ?? 0} / 60 ticks
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <HeartbeatStrip checks={analytics?.recentChecks ?? []} maxBars={60} />
        </CardContent>
      </Card>

      {/* Hero Live Response Time Graph */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Live {monitor.type === "cron" ? "Job Duration" : "Response Time"} Graph
              </CardTitle>
              <CardDescription className="text-xs">
                Individual check latencies plotted in real time with Avg and P95 reference thresholds.
              </CardDescription>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                <span className="h-2 w-2 rounded-full bg-emerald-500" /> Avg:{" "}
                <strong className="font-mono text-foreground">
                  {analytics?.avgLatencyMs ?? 0}ms
                </strong>
              </span>
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                <span className="h-2 w-2 rounded-full bg-amber-400" /> P95:{" "}
                <strong className="font-mono text-foreground">
                  {analytics?.percentiles.p95 ?? 0}ms
                </strong>
              </span>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-2">
          <LivePulseChart
            data={analytics?.recentChecks ?? []}
            avgLatencyMs={analytics?.avgLatencyMs}
            p95LatencyMs={analytics?.percentiles.p95}
            height="h-72"
          />
        </CardContent>
      </Card>

      {/* Secondary Analytics Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-sm">
                {chartView === "percentiles"
                  ? `Latency Trend — Avg / P95 / Max (${rangeLabel})`
                  : `Uptime Percentage (${rangeLabel})`}
              </CardTitle>
              <div className="inline-flex rounded-md border bg-background p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setChartView("percentiles")}
                  className={`rounded px-2 py-0.5 transition-colors ${
                    chartView === "percentiles"
                      ? "bg-secondary font-medium text-foreground"
                      : "text-muted-foreground"
                  }`}
                >
                  Latency
                </button>
                <button
                  type="button"
                  onClick={() => setChartView("uptime")}
                  className={`rounded px-2 py-0.5 transition-colors ${
                    chartView === "uptime"
                      ? "bg-secondary font-medium text-foreground"
                      : "text-muted-foreground"
                  }`}
                >
                  Uptime
                </button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-2">
            {chartView === "percentiles" ? (
              <LatencyPercentilesChart data={analytics?.series ?? []} height="h-60" />
            ) : (
              <UptimeChart data={analytics?.series ?? []} height="h-60" />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">
              Check Outcomes ({rangeLabel})
            </CardTitle>
            <CardDescription className="text-xs">
              Successful vs failed checks grouped over time.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <CheckOutcomeChart data={analytics?.series ?? []} height="h-60" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">
              Response Time Distribution ({rangeLabel})
            </CardTitle>
            <CardDescription className="text-xs">
              Latency bucket histogram showing speed consistency.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <LatencyHistogramChart
              data={analytics?.latencyHistogram ?? []}
              height="h-56"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">
              {monitor.type === "cron"
                ? "Heartbeat Status Breakdown"
                : `HTTP Status Distribution (${rangeLabel})`}
            </CardTitle>
            <CardDescription className="text-xs">
              Proportion of status codes and timeouts recorded.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <StatusCodeDistributionChart
              data={analytics?.statusCodeBreakdown ?? []}
              height="h-56"
            />
          </CardContent>
        </Card>
      </div>

      {/* Paginated Log Table */}
      <Card className="overflow-hidden">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
          <div>
            <CardTitle className="text-sm">
              {monitor.type === "cron" ? "Recent Heartbeats Log" : "Recent Checks Log"}
            </CardTitle>
            <CardDescription className="text-xs">
              Detailed audit trail of individual monitoring executions.
            </CardDescription>
          </div>
          {total > 0 && (
            <Badge variant="outline" className="font-mono text-[11px]">
              {total} total
            </Badge>
          )}
        </CardHeader>
        <CardContent className="p-0">
          {monitor.type === "cron" ? (
            heartbeats.length === 0 ? (
              <p className="p-6 text-center text-sm text-muted-foreground">
                No heartbeats received yet.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Status</TableHead>
                    <TableHead>Source IP</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead className="text-right">Received At</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {heartbeats.map((hb) => (
                    <TableRow key={hb.id}>
                      <TableCell>
                        <Badge
                          variant={hb.status === "success" ? "default" : "destructive"}
                          className="uppercase"
                        >
                          {hb.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {hb.sourceIp ?? "—"}
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {hb.durationMs != null ? `${hb.durationMs} ms` : "—"}
                      </TableCell>
                      <TableCell className="text-right text-xs text-muted-foreground">
                        {new Date(hb.receivedAt).toLocaleString()}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )
          ) : checks.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">
              No checks recorded yet. Scheduled checks run every minute.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Status</TableHead>
                  <TableHead>HTTP Code</TableHead>
                  <TableHead>Latency</TableHead>
                  <TableHead>Message</TableHead>
                  <TableHead className="text-right">Checked At</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {checks.map((chk) => (
                  <TableRow key={chk.id}>
                    <TableCell>
                      <Badge
                        variant={chk.status === "success" ? "default" : "destructive"}
                        className="uppercase"
                      >
                        {chk.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {chk.responseCode ?? "—"}
                    </TableCell>
                    <TableCell
                      className={`font-mono text-xs font-medium ${getLatencyColor(
                        chk.responseTimeMs
                      )}`}
                    >
                      {chk.responseTimeMs != null ? `${chk.responseTimeMs} ms` : "—"}
                    </TableCell>
                    <TableCell className="max-w-xs truncate text-xs text-muted-foreground">
                      {chk.errorMessage ?? "OK"}
                    </TableCell>
                    <TableCell className="text-right text-xs text-muted-foreground">
                      {new Date(chk.checkedAt).toLocaleString()}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
        {total > 0 && (
          <PaginationBar
            page={page}
            pageSize={pageSize}
            total={total}
            totalPages={totalPages}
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
