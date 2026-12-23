"use client";

import Link from "next/link";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  ReferenceLine,
} from "recharts";
import { Badge } from "@/components/ui/badge";

export interface AnalyticsPoint {
  time?: string;
  label: string;
  avgLatencyMs: number;
  uptimePct: number;
  minLatencyMs?: number;
  maxLatencyMs?: number;
  p95LatencyMs?: number;
  checks?: number;
  successCount?: number;
  failCount?: number;
}

export interface PercentileStats {
  p50: number;
  p95: number;
  p99: number;
  min: number;
  max: number;
}

export interface StatusCodeBucket {
  category: string;
  label: string;
  count: number;
}

export interface LatencyHistogramBucket {
  range: string;
  count: number;
}

export interface RecentCheckPoint {
  status: string;
  responseCode: number | null;
  responseTimeMs: number | null;
  errorMessage: string | null;
  checkedAt: string;
  label: string;
}

export interface MonitorPerformanceRow {
  id: string;
  name: string;
  type: "website" | "api" | "cron";
  healthStatus: string;
  totalChecks: number;
  uptimePct: number;
  avgLatencyMs: number;
}

const TOOLTIP_STYLE = {
  backgroundColor: "#09090b",
  borderColor: "#27272a",
  borderRadius: "10px",
  fontSize: "12px",
  color: "#fafafa",
  boxShadow: "0 12px 32px -12px rgba(0, 0, 0, 0.85)",
};

const STATUS_COLORS: Record<string, string> = {
  "2xx": "#22c55e",
  "3xx": "#38bdf8",
  "4xx": "#f59e0b",
  "5xx": "#ef4444",
  err: "#f43f5e",
};

const HEALTH_COLORS: Record<string, string> = {
  healthy: "#22c55e",
  degraded: "#f59e0b",
  down: "#ef4444",
  unknown: "#52525b",
};

const TYPE_COLORS: Record<string, string> = {
  website: "#22c55e",
  api: "#38bdf8",
  cron: "#a855f7",
};

function EmptyChart({ message, height = "h-56" }: { message: string; height?: string }) {
  return (
    <div
      className={`flex ${height} items-center justify-center rounded-lg border border-dashed border-border/60 bg-background/30 text-sm text-muted-foreground`}
    >
      {message}
    </div>
  );
}

export function ResponseTimeChart({
  data,
  height = "h-56",
}: {
  data: AnalyticsPoint[];
  height?: string;
}) {
  if (data.length === 0) {
    return <EmptyChart message="No latency data recorded yet." height={height} />;
  }

  return (
    <div className={`${height} w-full`}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id="latencyAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#22c55e" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#22c55e" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
          <XAxis
            dataKey="label"
            stroke="#71717a"
            fontSize={11}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            stroke="#71717a"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            unit="ms"
          />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Area
            type="monotone"
            dataKey="avgLatencyMs"
            name="Avg Latency (ms)"
            stroke="#22c55e"
            fill="url(#latencyAreaGrad)"
            strokeWidth={2}
            activeDot={{ r: 4, fill: "#22c55e", stroke: "#09090b", strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function LatencyPercentilesChart({
  data,
  height = "h-64",
}: {
  data: AnalyticsPoint[];
  height?: string;
}) {
  if (data.length === 0) {
    return <EmptyChart message="No latency percentile data yet." height={height} />;
  }

  return (
    <div className={`${height} w-full`}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
          <XAxis
            dataKey="label"
            stroke="#71717a"
            fontSize={11}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            stroke="#71717a"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            unit="ms"
          />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Legend wrapperStyle={{ fontSize: "11px" }} />
          <Line
            type="monotone"
            dataKey="avgLatencyMs"
            name="Avg (ms)"
            stroke="#22c55e"
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4 }}
          />
          <Line
            type="monotone"
            dataKey="p95LatencyMs"
            name="P95 (ms)"
            stroke="#f59e0b"
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4 }}
          />
          <Line
            type="monotone"
            dataKey="maxLatencyMs"
            name="Max (ms)"
            stroke="#f43f5e"
            strokeWidth={1.5}
            strokeDasharray="4 4"
            dot={false}
            activeDot={{ r: 3 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function UptimeChart({
  data,
  height = "h-56",
}: {
  data: AnalyticsPoint[];
  height?: string;
}) {
  if (data.length === 0) {
    return <EmptyChart message="No uptime data recorded yet." height={height} />;
  }

  return (
    <div className={`${height} w-full`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
          <XAxis
            dataKey="label"
            stroke="#71717a"
            fontSize={11}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            domain={[0, 100]}
            stroke="#71717a"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            unit="%"
          />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <ReferenceLine
            y={99.9}
            stroke="#10b981"
            strokeDasharray="3 3"
            strokeOpacity={0.6}
          />
          <Bar dataKey="uptimePct" name="Uptime (%)" radius={[4, 4, 0, 0]}>
            {data.map((entry, idx) => (
              <Cell
                key={idx}
                fill={
                  entry.uptimePct >= 99
                    ? "#22c55e"
                    : entry.uptimePct >= 95
                      ? "#f59e0b"
                      : "#ef4444"
                }
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CheckOutcomeChart({
  data,
  height = "h-56",
}: {
  data: AnalyticsPoint[];
  height?: string;
}) {
  if (data.length === 0) {
    return <EmptyChart message="No check volume data yet." height={height} />;
  }

  return (
    <div className={`${height} w-full`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
          <XAxis
            dataKey="label"
            stroke="#71717a"
            fontSize={11}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            allowDecimals={false}
            stroke="#71717a"
            fontSize={11}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Legend wrapperStyle={{ fontSize: "11px" }} />
          <Bar
            dataKey="successCount"
            stackId="checks"
            name="Successful"
            fill="#22c55e"
            radius={[0, 0, 0, 0]}
          />
          <Bar
            dataKey="failCount"
            stackId="checks"
            name="Failed"
            fill="#ef4444"
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function LatencyHistogramChart({
  data,
  height = "h-56",
}: {
  data: LatencyHistogramBucket[];
  height?: string;
}) {
  const total = data.reduce((sum, d) => sum + d.count, 0);
  if (total === 0) {
    return <EmptyChart message="No latency distribution data yet." height={height} />;
  }

  const barColors = ["#22c55e", "#10b981", "#38bdf8", "#f59e0b", "#ef4444"];

  return (
    <div className={`${height} w-full`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
          <XAxis
            dataKey="range"
            stroke="#71717a"
            fontSize={11}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            allowDecimals={false}
            stroke="#71717a"
            fontSize={11}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Bar dataKey="count" name="Checks" radius={[4, 4, 0, 0]}>
            {data.map((_, idx) => (
              <Cell key={idx} fill={barColors[idx] ?? "#22c55e"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function StatusCodeDistributionChart({
  data,
  height = "h-56",
  layout = "row",
}: {
  data: StatusCodeBucket[];
  height?: string;
  layout?: "row" | "column";
}) {
  if (data.length === 0) {
    return <EmptyChart message="No response codes recorded yet." height={height} />;
  }

  const total = data.reduce((sum, d) => sum + d.count, 0);
  const isColumn = layout === "column";

  return (
    <div
      className={`flex items-center justify-center gap-4 ${
        isColumn ? "flex-col" : `${height} flex-col sm:flex-row`
      }`}
    >
      <div className={isColumn ? "h-36 w-36 shrink-0" : "h-44 w-44 shrink-0"}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="count"
              nameKey="label"
              innerRadius={isColumn ? 40 : 48}
              outerRadius={isColumn ? 60 : 72}
              paddingAngle={2}
              stroke="#09090b"
              strokeWidth={2}
            >
              {data.map((entry) => (
                <Cell
                  key={entry.category}
                  fill={STATUS_COLORS[entry.category] ?? "#71717a"}
                />
              ))}
            </Pie>
            <Tooltip contentStyle={TOOLTIP_STYLE} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div
        className={`w-full space-y-1.5 text-xs ${
          isColumn ? "" : "max-w-[200px]"
        }`}
      >
        {data.map((item) => {
          const pct = total > 0 ? ((item.count / total) * 100).toFixed(1) : "0";
          return (
            <div key={item.category} className="flex items-center justify-between gap-2">
              <span className="flex min-w-0 items-center gap-2 text-muted-foreground">
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: STATUS_COLORS[item.category] ?? "#71717a" }}
                />
                <span className="truncate">{item.label}</span>
              </span>
              <span className="shrink-0 font-mono font-medium tabular-nums text-foreground">
                {item.count.toLocaleString()} ({pct}%)
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function HealthDistributionDonut({
  healthy,
  degraded,
  down,
  unknown = 0,
}: {
  healthy: number;
  degraded: number;
  down: number;
  unknown?: number;
}) {
  const total = healthy + degraded + down + unknown;
  const segments = [
    { key: "healthy", label: "Healthy", value: healthy },
    { key: "degraded", label: "Degraded", value: degraded },
    { key: "down", label: "Down", value: down },
    { key: "unknown", label: "Pending", value: unknown },
  ].filter((s) => s.value > 0);

  if (total === 0) {
    return <EmptyChart message="No monitors configured yet." height="h-52" />;
  }

  return (
    <div className="flex w-full flex-col items-center gap-4">
      <div className="relative h-40 w-40 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={segments}
              dataKey="value"
              nameKey="label"
              innerRadius={52}
              outerRadius={74}
              paddingAngle={2}
              stroke="#09090b"
              strokeWidth={2}
            >
              {segments.map((s) => (
                <Cell key={s.key} fill={HEALTH_COLORS[s.key] ?? "#52525b"} />
              ))}
            </Pie>
            <Tooltip contentStyle={TOOLTIP_STYLE} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold tracking-tight">{total}</span>
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
            Monitors
          </span>
        </div>
      </div>

      <div className="grid w-full grid-cols-2 gap-x-4 gap-y-2 text-xs">
        {[
          { key: "healthy", label: "Healthy", value: healthy },
          { key: "degraded", label: "Degraded", value: degraded },
          { key: "down", label: "Down", value: down },
          { key: "unknown", label: "Pending", value: unknown },
        ].map((item) => (
          <div key={item.key} className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: HEALTH_COLORS[item.key] }}
              />
              {item.label}
            </span>
            <span className="font-mono font-medium">{item.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MonitorTypeDonut({
  website,
  api,
  cron,
  layout = "row",
}: {
  website: number;
  api: number;
  cron: number;
  layout?: "row" | "column";
}) {
  const total = website + api + cron;
  const segments = [
    { key: "website", label: "Website", value: website },
    { key: "api", label: "API", value: api },
    { key: "cron", label: "Cron", value: cron },
  ].filter((s) => s.value > 0);

  if (total === 0) {
    return <EmptyChart message="No monitors configured yet." height="h-48" />;
  }

  const isColumn = layout === "column";

  return (
    <div className={`flex w-full items-center gap-4 ${isColumn ? "flex-col" : ""}`}>
      <div className={`relative shrink-0 ${isColumn ? "h-40 w-40" : "h-36 w-36"}`}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={segments}
              dataKey="value"
              nameKey="label"
              innerRadius={42}
              outerRadius={60}
              paddingAngle={2}
              stroke="#09090b"
              strokeWidth={2}
            >
              {segments.map((s) => (
                <Cell key={s.key} fill={TYPE_COLORS[s.key]} />
              ))}
            </Pie>
            <Tooltip contentStyle={TOOLTIP_STYLE} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-bold">{total}</span>
          <span className="text-[10px] text-muted-foreground">Total</span>
        </div>
      </div>

      <div className={`space-y-2 text-xs ${isColumn ? "w-full" : "flex-1"}`}>
        {[
          { key: "website", label: "Website", value: website },
          { key: "api", label: "API", value: api },
          { key: "cron", label: "Cron Heartbeat", value: cron },
        ].map((item) => {
          const pct = total > 0 ? Math.round((item.value / total) * 100) : 0;
          return (
            <div key={item.key} className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: TYPE_COLORS[item.key] }}
                  />
                  {item.label}
                </span>
                <span className="font-mono font-medium">
                  {item.value} ({pct}%)
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${pct}%`,
                    backgroundColor: TYPE_COLORS[item.key],
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function LivePulseChart({
  data,
  avgLatencyMs,
  p95LatencyMs,
  height = "h-72",
}: {
  data: RecentCheckPoint[];
  avgLatencyMs?: number;
  p95LatencyMs?: number;
  height?: string;
}) {
  if (data.length === 0) {
    return (
      <EmptyChart
        message="Waiting for live checks to populate the real-time graph..."
        height={height}
      />
    );
  }

  const chartData = data.map((chk) => ({
    ...chk,
    latency: chk.responseTimeMs ?? 0,
    isSuccess: chk.status === "success",
  }));

  return (
    <div className={`${height} w-full`}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 12, right: 12, left: -10, bottom: 0 }}>
          <defs>
            <linearGradient id="livePulseGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.38} />
              <stop offset="95%" stopColor="#10b981" stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
          <XAxis
            dataKey="label"
            stroke="#71717a"
            fontSize={10}
            tickLine={false}
            axisLine={false}
            minTickGap={24}
          />
          <YAxis
            stroke="#71717a"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            unit="ms"
          />
          <Tooltip
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const row = payload[0]?.payload as RecentCheckPoint & {
                latency: number;
                isSuccess: boolean;
              };
              return (
                <div className="rounded-lg border border-zinc-800 bg-zinc-950/95 p-3 text-xs shadow-xl backdrop-blur">
                  <div className="mb-1.5 flex items-center justify-between gap-4">
                    <span
                      className={`font-semibold ${
                        row.isSuccess ? "text-emerald-400" : "text-red-400"
                      }`}
                    >
                      {row.status.toUpperCase()}
                      {row.responseCode != null ? ` (${row.responseCode})` : ""}
                    </span>
                    <span className="font-mono text-foreground">{row.latency} ms</span>
                  </div>
                  <p className="text-[11px] text-zinc-400">
                    {new Date(row.checkedAt).toLocaleString()}
                  </p>
                  {row.errorMessage && (
                    <p className="mt-1 max-w-[240px] truncate text-[11px] text-red-400">
                      {row.errorMessage}
                    </p>
                  )}
                </div>
              );
            }}
          />
          {avgLatencyMs != null && avgLatencyMs > 0 && (
            <ReferenceLine
              y={avgLatencyMs}
              stroke="#22c55e"
              strokeDasharray="4 4"
              strokeOpacity={0.55}
              label={{
                value: `Avg ${avgLatencyMs}ms`,
                position: "insideTopRight",
                fill: "#22c55e",
                fontSize: 10,
              }}
            />
          )}
          {p95LatencyMs != null && p95LatencyMs > 0 && (
            <ReferenceLine
              y={p95LatencyMs}
              stroke="#f59e0b"
              strokeDasharray="3 3"
              strokeOpacity={0.65}
              label={{
                value: `P95 ${p95LatencyMs}ms`,
                position: "insideBottomRight",
                fill: "#f59e0b",
                fontSize: 10,
              }}
            />
          )}
          <Area
            type="monotone"
            dataKey="latency"
            stroke="#10b981"
            strokeWidth={2}
            fill="url(#livePulseGrad)"
            isAnimationActive={false}
            dot={(props) => {
              const { cx, cy, payload, index } = props;
              if (cx == null || cy == null) return <g key={index} />;
              const ok = payload?.isSuccess;
              return (
                <circle
                  key={index}
                  cx={cx}
                  cy={cy}
                  r={ok ? 2.5 : 4}
                  fill={ok ? "#10b981" : "#ef4444"}
                  stroke="#09090b"
                  strokeWidth={1}
                />
              );
            }}
            activeDot={{ r: 5, fill: "#34d399", stroke: "#09090b", strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function HeartbeatStrip({
  checks,
  maxBars = 60,
}: {
  checks: RecentCheckPoint[];
  maxBars?: number;
}) {
  const padded = checks.slice(-maxBars);
  const emptySlots = Math.max(0, maxBars - padded.length);

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-[3px]" role="img" aria-label="Recent check status timeline">
        {Array.from({ length: emptySlots }).map((_, i) => (
          <div
            key={`empty-${i}`}
            className="h-8 min-w-[4px] flex-1 rounded-[2px] bg-secondary/40"
            title="No check recorded"
          />
        ))}
        {padded.map((chk, i) => {
          const ok = chk.status === "success";
          const slow = ok && chk.responseTimeMs != null && chk.responseTimeMs >= 1000;
          const colorClass = !ok
            ? "bg-red-500 hover:bg-red-400"
            : slow
              ? "bg-amber-400 hover:bg-amber-300"
              : "bg-emerald-500/90 hover:bg-emerald-400";
          const tooltip = [
            `${chk.status.toUpperCase()}${chk.responseCode != null ? ` (${chk.responseCode})` : ""}`,
            chk.responseTimeMs != null ? `${chk.responseTimeMs}ms` : null,
            new Date(chk.checkedAt).toLocaleString(),
            chk.errorMessage ? chk.errorMessage : null,
          ]
            .filter(Boolean)
            .join(" • ");
          return (
            <div
              key={`${chk.checkedAt}-${i}`}
              title={tooltip}
              className={`h-8 min-w-[4px] flex-1 cursor-pointer rounded-[2px] transition-transform hover:scale-y-110 ${colorClass}`}
            />
          );
        })}
      </div>
      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
        <span>Oldest ({padded.length} recent checks)</span>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-emerald-500" /> Healthy
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-amber-400" /> Slow (&ge;1s)
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-red-500" /> Failed
          </span>
        </div>
        <span>Now</span>
      </div>
    </div>
  );
}

export function MonitorPerformanceTable({
  rows,
}: {
  rows: MonitorPerformanceRow[];
}) {
  if (rows.length === 0) {
    return (
      <div className="py-8 text-center text-sm text-muted-foreground">
        No monitors found for the selected filter.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {rows.map((row) => (
        <div
          key={row.id}
          className="flex flex-wrap items-center justify-between gap-4 rounded-lg border bg-background/40 px-4 py-3 text-xs transition-colors hover:border-primary/40"
        >
          <div className="min-w-[180px] flex-1">
            <div className="flex items-center gap-2">
              <Link
                href={`/monitors/${row.id}`}
                className="font-medium text-foreground hover:text-primary"
              >
                {row.name}
              </Link>
              <Badge variant="outline" className="px-1.5 py-0 text-[10px] uppercase">
                {row.type}
              </Badge>
            </div>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {row.totalChecks} checks in range
            </p>
          </div>

          <div className="w-40 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Uptime</span>
              <span
                className={`font-mono font-medium ${
                  row.uptimePct >= 99
                    ? "text-emerald-400"
                    : row.uptimePct >= 95
                      ? "text-amber-400"
                      : "text-red-400"
                }`}
              >
                {row.uptimePct}%
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
              <div
                className={`h-full rounded-full ${
                  row.uptimePct >= 99
                    ? "bg-emerald-500"
                    : row.uptimePct >= 95
                      ? "bg-amber-400"
                      : "bg-red-500"
                }`}
                style={{ width: `${Math.min(100, Math.max(0, row.uptimePct))}%` }}
              />
            </div>
          </div>

          <div className="w-24 text-right">
            <p className="text-muted-foreground">Avg Latency</p>
            <p className="font-mono font-medium text-foreground">
              {row.avgLatencyMs} ms
            </p>
          </div>

          <Badge
            variant={
              row.healthStatus === "healthy"
                ? "default"
                : row.healthStatus === "down"
                  ? "destructive"
                  : row.healthStatus === "degraded"
                    ? "warning"
                    : "secondary"
            }
            className="w-20 justify-center uppercase"
          >
            {row.healthStatus}
          </Badge>
        </div>
      ))}
    </div>
  );
}
