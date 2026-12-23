"use client";

import type { ReactNode } from "react";
import { CheckCircle2, Mail, ShieldCheck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  HealthDistributionDonut,
  HeartbeatStrip,
  LatencyHistogramChart,
  MonitorPerformanceTable,
  MonitorTypeDonut,
  ResponseTimeChart,
  StatusCodeDistributionChart,
  UptimeChart,
  type AnalyticsPoint,
  type LatencyHistogramBucket,
  type MonitorPerformanceRow,
  type RecentCheckPoint,
  type StatusCodeBucket,
} from "@/components/charts/monitoring-charts";
import { UptimeBar } from "@/components/status/uptime-bar";
import { IncidentTimeline } from "@/components/status/incident-timeline";
import type { ComponentStatus, PublicIncident } from "@/lib/public-site";

export type SectionCardVariant =
  | "hero-dashboard"
  | "api-checks"
  | "alert-outbox"
  | "cron-scheduler"
  | "incident-alerts"
  | "heartbeat-timeline"
  | "about-observability"
  | "workspace-overview"
  | "support-regions"
  | "status-uptime"
  | "auth-login"
  | "auth-register";

const SAMPLE_SERIES: AnalyticsPoint[] = [
  { label: "00:00", avgLatencyMs: 92, uptimePct: 100 },
  { label: "02:00", avgLatencyMs: 88, uptimePct: 100 },
  { label: "04:00", avgLatencyMs: 95, uptimePct: 100 },
  { label: "06:00", avgLatencyMs: 112, uptimePct: 99.8 },
  { label: "08:00", avgLatencyMs: 128, uptimePct: 100 },
  { label: "10:00", avgLatencyMs: 104, uptimePct: 100 },
  { label: "12:00", avgLatencyMs: 98, uptimePct: 100 },
  { label: "14:00", avgLatencyMs: 118, uptimePct: 99.9 },
  { label: "16:00", avgLatencyMs: 109, uptimePct: 100 },
  { label: "18:00", avgLatencyMs: 94, uptimePct: 100 },
  { label: "20:00", avgLatencyMs: 89, uptimePct: 100 },
  { label: "22:00", avgLatencyMs: 86, uptimePct: 100 },
];

const SAMPLE_STATUS_CODES: StatusCodeBucket[] = [
  { category: "2xx", label: "2xx OK", count: 14280 },
  { category: "3xx", label: "3xx Redirect", count: 412 },
  { category: "4xx", label: "4xx Client", count: 94 },
  { category: "5xx", label: "5xx Server", count: 18 },
];

const SAMPLE_LATENCY_HISTOGRAM: LatencyHistogramBucket[] = [
  { range: "<100ms", count: 8420 },
  { range: "100-250ms", count: 4610 },
  { range: "250-500ms", count: 1290 },
  { range: "500ms-1s", count: 380 },
  { range: ">1s", count: 104 },
];

const SAMPLE_CHECKS: RecentCheckPoint[] = Array.from({ length: 48 }, (_, i) => {
  const isSlow = i === 18 || i === 34;
  const isFail = i === 11;
  return {
    status: isFail ? "failed" : "success",
    responseCode: isFail ? 503 : 200,
    responseTimeMs: isFail ? null : isSlow ? 1180 : 88 + ((i * 17) % 90),
    errorMessage: isFail ? "Service Unavailable" : null,
    checkedAt: new Date(Date.UTC(2026, 11, 23, 6, i * 2)).toISOString(),
    label: `${String(i).padStart(2, "0")}`,
  };
});

const SAMPLE_MONITORS: MonitorPerformanceRow[] = [
  {
    id: "web-app",
    name: "nigrani24x7.com",
    type: "website",
    healthStatus: "healthy",
    totalChecks: 1440,
    uptimePct: 100,
    avgLatencyMs: 94,
  },
  {
    id: "core-api",
    name: "api.nigrani24x7.com",
    type: "api",
    healthStatus: "healthy",
    totalChecks: 1440,
    uptimePct: 99.96,
    avgLatencyMs: 118,
  },
  {
    id: "billing-sync",
    name: "billing-nightly-sync",
    type: "cron",
    healthStatus: "healthy",
    totalChecks: 96,
    uptimePct: 100,
    avgLatencyMs: 42,
  },
];

const SAMPLE_UPTIME_30D: ComponentStatus[] = Array.from({ length: 30 }, (_, i) =>
  i === 19 ? "degraded" : "operational"
);

const ALL_OPERATIONAL_30D: ComponentStatus[] = Array.from(
  { length: 30 },
  () => "operational"
);

const SAMPLE_INCIDENTS: PublicIncident[] = [
  {
    id: "inc-demo-1",
    title: "Elevated API response latency",
    severity: "minor",
    status: "resolved",
    startedAt: "Dec 23, 14:02 UTC",
    duration: "1m 42s",
    updates: [
      {
        time: "14:03 UTC",
        text: "Response times returned to baseline (118ms avg). Incident resolved.",
      },
      {
        time: "14:02 UTC",
        text: "Confirmed HTTP 503 on 2nd consecutive check. Alert dispatched.",
      },
    ],
  },
];

type StatusTone = "emerald" | "sky" | "amber";

const TONE_CLASSES: Record<StatusTone, { badge: string; dot: string }> = {
  emerald: {
    badge: "border-emerald-400/25 bg-emerald-400/10 text-emerald-300",
    dot: "bg-emerald-400",
  },
  sky: {
    badge: "border-sky-400/25 bg-sky-400/10 text-sky-300",
    dot: "bg-sky-400",
  },
  amber: {
    badge: "border-amber-400/25 bg-amber-400/10 text-amber-300",
    dot: "bg-amber-400",
  },
};

function PreviewShell({
  title,
  subtitle,
  status,
  tone = "emerald",
  children,
}: {
  title: string;
  subtitle?: string;
  status: string;
  tone?: StatusTone;
  children: ReactNode;
}) {
  const styles = TONE_CLASSES[tone];
  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden rounded-2xl bg-[#0A0C10]">
      {/* Subtle top-edge sheen for shadcn/Linear depth */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-white/[0.035] to-transparent" />

      {/* Consistent window chrome header */}
      <div className="relative flex items-center justify-between gap-3 border-b border-white/[0.07] bg-[#0C0F14]/90 px-4 py-2.5 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex shrink-0 items-center gap-1.5" aria-hidden="true">
            <span className="h-2 w-2 rounded-full bg-white/[0.12]" />
            <span className="h-2 w-2 rounded-full bg-white/[0.08]" />
            <span className="h-2 w-2 rounded-full bg-white/[0.06]" />
          </div>
          <span className="h-3.5 w-px bg-white/[0.08]" aria-hidden="true" />
          <div className="flex min-w-0 items-baseline gap-2">
            <span className="truncate text-xs font-medium tracking-tight text-zinc-100">
              {title}
            </span>
            {subtitle && (
              <span className="hidden truncate font-mono text-[10px] text-zinc-500 sm:inline">
                {subtitle}
              </span>
            )}
          </div>
        </div>
        <span
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-medium tabular-nums ${styles.badge}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${styles.dot}`} />
          {status}
        </span>
      </div>

      {/* Content area */}
      <div className="relative flex flex-1 flex-col gap-3.5 p-4 sm:p-5">
        {children}
      </div>
    </div>
  );
}

function Panel({
  title,
  description,
  action,
  children,
  className = "",
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Card
      className={`overflow-hidden rounded-xl border-white/[0.07] bg-[#0F1218]/90 shadow-none ${className}`}
    >
      {(title || description || action) && (
        <div className="flex items-start justify-between gap-2 border-b border-white/[0.05] px-4 py-2.5">
          <div className="min-w-0">
            {title && (
              <p className="truncate text-xs font-medium text-zinc-100">{title}</p>
            )}
            {description && (
              <p className="truncate text-[11px] text-zinc-500">{description}</p>
            )}
          </div>
          {action}
        </div>
      )}
      <CardContent className="flex-1 p-4">{children}</CardContent>
    </Card>
  );
}

export function SectionCard({
  variant,
  className = "",
}: {
  variant: SectionCardVariant;
  className?: string;
}) {
  return (
    <div className={`w-full ${className}`}>
      {variant === "hero-dashboard" && <HeroDashboardPreview />}
      {variant === "api-checks" && <ApiChecksPreview />}
      {variant === "alert-outbox" && <AlertOutboxPreview />}
      {variant === "cron-scheduler" && <CronSchedulerPreview />}
      {variant === "incident-alerts" && <IncidentAlertsPreview />}
      {variant === "heartbeat-timeline" && <HeartbeatTimelinePreview />}
      {variant === "about-observability" && <AboutObservabilityPreview />}
      {variant === "workspace-overview" && <WorkspaceOverviewPreview />}
      {variant === "support-regions" && <SupportRegionsPreview />}
      {variant === "status-uptime" && <StatusUptimePreview />}
      {variant === "auth-login" && <AuthLoginPreview />}
      {variant === "auth-register" && <AuthRegisterPreview />}
    </div>
  );
}

function HeroDashboardPreview() {
  const kpis = [
    { label: "Active Monitors", value: "24", meta: "18 web · 4 API · 2 cron" },
    { label: "Average Uptime", value: "99.98%", meta: "Last 24 hours", accent: "text-emerald-400" },
    { label: "Avg Response", value: "102 ms", meta: "P95 · 184 ms" },
    { label: "Open Incidents", value: "0", meta: "Last incident 14d ago" },
  ];

  return (
    <PreviewShell
      title="Dashboard"
      subtitle="nigrani24x7.com/dashboard"
      status="All systems operational"
      tone="emerald"
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-white/[0.07] bg-[#0F1218]/90 px-3.5 py-3"
          >
            <p className="text-[11px] font-medium text-zinc-500">{kpi.label}</p>
            <p
              className={`mt-1 font-mono text-xl font-semibold tracking-tight tabular-nums ${kpi.accent ?? "text-white"}`}
            >
              {kpi.value}
            </p>
            <p className="mt-0.5 text-[10px] text-zinc-500">{kpi.meta}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-3.5 lg:grid-cols-[1.65fr_1fr]">
        <Panel title="Response Time (24h)" description="Average latency across active probes">
          <ResponseTimeChart data={SAMPLE_SERIES} height="h-52" />
        </Panel>

        <Panel title="Health Distribution" description="Current status breakdown">
          <div className="flex min-h-[13rem] items-center justify-center">
            <HealthDistributionDonut healthy={22} degraded={1} down={0} unknown={1} />
          </div>
        </Panel>
      </div>

      <Panel title="Hourly Uptime" description="Rolling 24-hour availability">
        <UptimeChart data={SAMPLE_SERIES} height="h-32" />
      </Panel>
    </PreviewShell>
  );
}

function ApiChecksPreview() {
  return (
    <PreviewShell
      title="Request Inspector"
      subtitle="api.acme.dev/v1/health"
      status="200 OK · 84ms"
      tone="emerald"
    >
      <div className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.07] bg-[#0F1218]/90 px-3.5 py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="shrink-0 rounded-md border border-sky-400/25 bg-sky-400/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-sky-300">
            POST
          </span>
          <span className="truncate font-mono text-xs text-zinc-200">
            https://api.acme.dev/v1/health/checkout
          </span>
        </div>
        <span className="hidden shrink-0 items-center gap-1 font-mono text-[10px] text-zinc-500 sm:inline-flex">
          <ShieldCheck className="h-3 w-3 text-emerald-400" /> TLS 1.3
        </span>
      </div>

      <div className="grid flex-1 gap-3.5 sm:grid-cols-2">
        <Panel title="Status Codes (24h)" description="Validated responses" className="flex flex-col">
          <StatusCodeDistributionChart
            data={SAMPLE_STATUS_CODES}
            layout="column"
          />
        </Panel>

        <Panel title="Latency Histogram" description="Response time buckets" className="flex flex-col">
          <div className="flex h-full items-center">
            <LatencyHistogramChart data={SAMPLE_LATENCY_HISTOGRAM} height="h-56" />
          </div>
        </Panel>
      </div>
    </PreviewShell>
  );
}

function AlertOutboxPreview() {
  const deliveries = [
    {
      id: "obx_9f2a18",
      channel: "Email Alert",
      event: "incident.opened",
      attempts: "1/5",
      status: "Delivered",
      tone: "emerald" as StatusTone,
    },
    {
      id: "obx_9f2a19",
      channel: "Webhook",
      event: "incident.opened",
      attempts: "2/5",
      status: "Retry OK",
      tone: "amber" as StatusTone,
    },
    {
      id: "obx_9f2a20",
      channel: "Email Alert",
      event: "incident.resolved",
      attempts: "1/5",
      status: "Delivered",
      tone: "emerald" as StatusTone,
    },
    {
      id: "obx_9f2a21",
      channel: "Webhook",
      event: "cron.recovered",
      attempts: "1/5",
      status: "200 OK",
      tone: "sky" as StatusTone,
    },
  ];

  return (
    <PreviewShell
      title="Alert Outbox"
      subtitle="Retry queue"
      status="0 lost"
      tone="emerald"
    >
      <Card className="overflow-hidden rounded-xl border-white/[0.07] bg-[#0F1218]/90 shadow-none">
        <Table>
          <TableHeader>
            <TableRow className="border-white/[0.06] hover:bg-transparent">
              <TableHead className="h-9 text-[10px] uppercase tracking-wider text-zinc-500">
                Delivery ID
              </TableHead>
              <TableHead className="h-9 text-[10px] uppercase tracking-wider text-zinc-500">
                Channel
              </TableHead>
              <TableHead className="h-9 text-[10px] uppercase tracking-wider text-zinc-500">
                Event
              </TableHead>
              <TableHead className="h-9 text-right text-[10px] uppercase tracking-wider text-zinc-500">
                Status
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {deliveries.map((d) => {
              const t = TONE_CLASSES[d.tone];
              return (
                <TableRow
                  key={d.id}
                  className="border-white/[0.05] hover:bg-white/[0.02]"
                >
                  <TableCell className="py-3 font-mono text-[11px] tabular-nums text-zinc-400">
                    {d.id}
                  </TableCell>
                  <TableCell className="py-3 text-xs font-medium text-zinc-100">
                    {d.channel}
                  </TableCell>
                  <TableCell className="py-3 font-mono text-[11px] text-zinc-400">
                    {d.event}{" "}
                    <span className="text-zinc-600 tabular-nums">({d.attempts})</span>
                  </TableCell>
                  <TableCell className="py-3 text-right">
                    <Badge
                      variant="outline"
                      className={`gap-1.5 rounded-full font-mono text-[10px] font-medium ${t.badge}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${t.dot}`} />
                      {d.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>
    </PreviewShell>
  );
}

function CronSchedulerPreview() {
  const jobs = [
    { name: "billing-nightly-sync", sched: "Every 24h · last ping 4m ago", status: "On time", tone: "emerald" as StatusTone },
    { name: "daily-data-backup", sched: "Every 6h · last ping 22m ago", status: "On time", tone: "emerald" as StatusTone },
    { name: "partner-alert-sync", sched: "Every 1m · last ping 78s ago", status: "Grace", tone: "amber" as StatusTone },
  ];

  return (
    <PreviewShell
      title="Cron Heartbeats"
      subtitle="4 active jobs"
      status="3 on time"
      tone="emerald"
    >
      <Panel title="Recent Check-ins" description="Last 36 scheduled heartbeats">
        <HeartbeatStrip checks={SAMPLE_CHECKS} maxBars={36} />
      </Panel>

      <div className="divide-y divide-white/[0.06] overflow-hidden rounded-xl border border-white/[0.07] bg-[#0F1218]/90">
        {jobs.map((job) => {
          const t = TONE_CLASSES[job.tone];
          return (
            <div
              key={job.name}
              className="flex items-center justify-between gap-3 px-4 py-2.5"
            >
              <div className="min-w-0">
                <p className="truncate font-mono text-xs font-medium text-zinc-100">
                  {job.name}
                </p>
                <p className="truncate text-[11px] text-zinc-500">{job.sched}</p>
              </div>
              <span
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-medium ${t.badge}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${t.dot}`} />
                {job.status}
              </span>
            </div>
          );
        })}
      </div>
    </PreviewShell>
  );
}

function IncidentAlertsPreview() {
  return (
    <PreviewShell
      title="Incident Timeline"
      subtitle="Two-strike detection"
      status="Resolved"
      tone="emerald"
    >
      <IncidentTimeline incidents={SAMPLE_INCIDENTS} />
    </PreviewShell>
  );
}

function HeartbeatTimelinePreview() {
  return (
    <PreviewShell
      title="Heartbeat Timeline"
      subtitle="Live stream"
      status="Healthy"
      tone="emerald"
    >
      <Panel title="Recent Check History" description="Last 48 automated probes">
        <HeartbeatStrip checks={SAMPLE_CHECKS} maxBars={48} />
      </Panel>

      <Panel
        title="Core API Gateway"
        description="30-day rolling uptime history"
        action={
          <span className="font-mono text-xs font-semibold tabular-nums text-emerald-400">
            99.96%
          </span>
        }
      >
        <UptimeBar history={SAMPLE_UPTIME_30D} label="Core API Gateway" />
      </Panel>
    </PreviewShell>
  );
}

function AboutObservabilityPreview() {
  return (
    <PreviewShell
      title="Platform Overview"
      subtitle="24 active monitors"
      status="99.98% uptime"
      tone="emerald"
    >
      <div className="grid gap-3.5 md:grid-cols-2">
        <Panel title="Health Distribution" description="Active endpoints" className="flex flex-col">
          <div className="flex flex-1 items-center">
            <HealthDistributionDonut healthy={22} degraded={1} down={0} unknown={1} />
          </div>
        </Panel>
        <Panel title="Monitor Coverage" description="Websites, APIs & cron" className="flex flex-col">
          <div className="flex flex-1 items-center">
            <MonitorTypeDonut website={14} api={6} cron={4} layout="column" />
          </div>
        </Panel>
      </div>

      <Panel title="Monitor Performance" description="Live metrics across all monitor types">
        <MonitorPerformanceTable rows={SAMPLE_MONITORS} />
      </Panel>
    </PreviewShell>
  );
}

function WorkspaceOverviewPreview() {
  const groups = [
    {
      name: "Websites & Pages",
      detail: "14 active · 94ms avg",
      pct: "100%",
      hist: ALL_OPERATIONAL_30D,
      status: "Healthy",
      tone: "emerald" as StatusTone,
    },
    {
      name: "REST APIs",
      detail: "6 active · 118ms avg",
      pct: "99.96%",
      hist: SAMPLE_UPTIME_30D,
      status: "Healthy",
      tone: "emerald" as StatusTone,
    },
    {
      name: "Cron Heartbeats",
      detail: "4 active · last ping 4m ago",
      pct: "100%",
      hist: ALL_OPERATIONAL_30D,
      status: "On time",
      tone: "sky" as StatusTone,
    },
  ];

  return (
    <PreviewShell
      title="Unified Workspace"
      subtitle="All signals in one view"
      status="0 incidents"
      tone="emerald"
    >
      <div className="divide-y divide-white/[0.06] overflow-hidden rounded-xl border border-white/[0.07] bg-[#0F1218]/90">
        {groups.map((g) => {
          const t = TONE_CLASSES[g.tone];
          return (
            <div key={g.name} className="space-y-2 px-4 py-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-zinc-100">{g.name}</p>
                  <p className="truncate text-[11px] text-zinc-500">{g.detail}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2.5">
                  <span className="font-mono text-[11px] font-medium tabular-nums text-emerald-400">
                    {g.pct}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium ${t.badge}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${t.dot}`} />
                    {g.status}
                  </span>
                </div>
              </div>
              <UptimeBar history={g.hist} label={g.name} />
            </div>
          );
        })}
      </div>
    </PreviewShell>
  );
}

function SupportRegionsPreview() {
  return (
    <PreviewShell
      title="Engineering Support"
      subtitle="hello@nigrani24x7.com"
      status="Online"
      tone="emerald"
    >
      <div className="grid grid-cols-3 gap-2.5">
        {[
          { label: "Avg Reply", val: "< 1 day" },
          { label: "Platform", val: "Operational" },
          { label: "Migration", val: "Assisted" },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-white/[0.07] bg-[#0F1218]/90 p-3"
          >
            <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
              {stat.label}
            </p>
            <p className="mt-1 font-mono text-xs font-semibold tabular-nums text-white">
              {stat.val}
            </p>
          </div>
        ))}
      </div>

      <Panel
        title="Global Availability"
        description="30-day platform uptime"
        action={
          <span className="inline-flex items-center gap-1 font-mono text-[10px] text-zinc-400">
            <Mail className="h-3 w-3 text-emerald-400" /> Direct team reply
          </span>
        }
      >
        <UptimeBar history={SAMPLE_UPTIME_30D} label="Platform Availability" />
      </Panel>
    </PreviewShell>
  );
}

function StatusUptimePreview() {
  const services = [
    { name: "Primary Web App", pct: "100%", hist: ALL_OPERATIONAL_30D },
    { name: "Core API Gateway", pct: "99.96%", hist: SAMPLE_UPTIME_30D },
    { name: "Cron Heartbeat Ingest", pct: "100%", hist: ALL_OPERATIONAL_30D },
  ];

  return (
    <PreviewShell
      title="Public Status Page"
      subtitle="status.nigrani24x7.com"
      status="99.98% uptime"
      tone="emerald"
    >
      <div className="flex items-center gap-2.5 rounded-xl border border-emerald-400/20 bg-emerald-400/[0.06] px-4 py-2.5">
        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
        <span className="text-xs font-medium text-emerald-100">
          All systems operational
        </span>
      </div>

      <div className="space-y-3 rounded-xl border border-white/[0.07] bg-[#0F1218]/90 p-4">
        {services.map((svc) => (
          <div key={svc.name} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-zinc-200">{svc.name}</span>
              <span className="font-mono text-[11px] font-medium tabular-nums text-emerald-400">
                {svc.pct}
              </span>
            </div>
            <UptimeBar history={svc.hist} label={svc.name} />
          </div>
        ))}
      </div>
    </PreviewShell>
  );
}

function AuthLoginPreview() {
  const stats = [
    { label: "Workspace Uptime", value: "99.98%", accent: "text-emerald-400" },
    { label: "Active Monitors", value: "24", accent: "text-white" },
    { label: "Open Incidents", value: "0", accent: "text-white" },
  ];

  return (
    <PreviewShell
      title="Command Console"
      subtitle="nigrani24x7.com/dashboard"
      status="Live"
      tone="emerald"
    >
      <div className="grid grid-cols-3 gap-2.5">
        {stats.map((s) => (
          <div
            key={s.label}
            className="rounded-xl border border-white/[0.07] bg-[#0F1218]/90 px-3.5 py-3"
          >
            <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
              {s.label}
            </p>
            <p className={`mt-1 font-mono text-lg font-semibold tabular-nums ${s.accent}`}>
              {s.value}
            </p>
          </div>
        ))}
      </div>

      <Panel title="Response Time (24h)" description="Average latency across active probes">
        <ResponseTimeChart data={SAMPLE_SERIES} height="h-44" />
      </Panel>

      <Panel
        title="Recent Check-ins"
        description="Last 36 automated probes"
        action={
          <span className="inline-flex items-center gap-1 font-mono text-[10px] text-zinc-400">
            <ShieldCheck className="h-3 w-3 text-emerald-400" /> Protected
          </span>
        }
      >
        <HeartbeatStrip checks={SAMPLE_CHECKS} maxBars={36} />
      </Panel>
    </PreviewShell>
  );
}

function AuthRegisterPreview() {
  const steps = [
    {
      step: "01",
      title: "Add your first endpoint",
      desc: "Paste any website URL, API route, or create a cron heartbeat.",
      status: "Ready",
      tone: "emerald" as StatusTone,
    },
    {
      step: "02",
      title: "Automatic health checks",
      desc: "Two-strike failure verification filters out transient blips.",
      status: "60s interval",
      tone: "sky" as StatusTone,
    },
    {
      step: "03",
      title: "Instant incident alerts",
      desc: "Reliable email and webhook notifications with retry delivery.",
      status: "Zero lost",
      tone: "amber" as StatusTone,
    },
  ];

  return (
    <PreviewShell
      title="Quickstart Setup"
      subtitle="60-second onboarding"
      status="Free plan"
      tone="emerald"
    >
      <div className="divide-y divide-white/[0.06] overflow-hidden rounded-xl border border-white/[0.07] bg-[#0F1218]/90">
        {steps.map((item) => {
          const t = TONE_CLASSES[item.tone];
          return (
            <div key={item.step} className="flex items-start justify-between gap-3 px-4 py-3.5">
              <div className="flex min-w-0 items-start gap-3">
                <span className="mt-0.5 shrink-0 font-mono text-[11px] font-semibold text-zinc-500">
                  {item.step}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-zinc-100">{item.title}</p>
                  <p className="mt-0.5 text-[11px] text-zinc-500">{item.desc}</p>
                </div>
              </div>
              <span
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-medium ${t.badge}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${t.dot}`} />
                {item.status}
              </span>
            </div>
          );
        })}
      </div>

      <Panel
        title="Sample Status Page"
        description="Included free with every workspace"
        action={
          <span className="font-mono text-[11px] font-medium tabular-nums text-emerald-400">
            99.98%
          </span>
        }
      >
        <UptimeBar history={SAMPLE_UPTIME_30D} label="Sample Status Page" />
      </Panel>
    </PreviewShell>
  );
}
