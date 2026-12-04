"use client";

import { useEffect, useMemo, useState } from "react";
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
  ResponseTimeChart,
  UptimeChart,
  type AnalyticsPoint,
} from "@/components/charts/monitoring-charts";

type MonitorCategory = "all" | "website" | "api" | "cron";

interface MonitorOption {
  id: string;
  name: string;
  type: "website" | "api" | "cron";
}

interface AnalyticsResponse {
  series: AnalyticsPoint[];
  totalChecks24h: number;
  avgLatencyMs: number;
}

const CATEGORY_TABS: Array<{ value: MonitorCategory; label: string }> = [
  { value: "all", label: "All" },
  { value: "website", label: "Website" },
  { value: "api", label: "API" },
  { value: "cron", label: "Cron" },
];

export default function AnalyticsPage() {
  const { org } = useWorkspace();
  const [monitors, setMonitors] = useState<MonitorOption[]>([]);
  const [category, setCategory] = useState<MonitorCategory>("all");
  const [selectedMonitorId, setSelectedMonitorId] = useState<string>("all");
  const [data, setData] = useState<AnalyticsResponse | null>(null);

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

  useEffect(() => {
    if (!org) return;
    const params = new URLSearchParams();
    if (category !== "all") params.set("type", category);
    if (selectedMonitorId !== "all") params.set("monitorId", selectedMonitorId);
    const qs = params.toString();
    apiFetch<AnalyticsResponse>(
      `/api/v1/orgs/${org.id}/analytics${qs ? `?${qs}` : ""}`
    )
      .then(setData)
      .catch(() => {});
  }, [org, category, selectedMonitorId]);

  const activeCategoryLabel =
    CATEGORY_TABS.find((t) => t.value === category)?.label ?? "All";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Analytics</h1>
        <p className="text-sm text-muted-foreground">
          24-hour uptime percentage and average response latency across your
          monitors.
        </p>
      </div>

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

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Checks (24h)</CardDescription>
            <CardTitle className="text-3xl">
              {data?.totalChecks24h ?? 0}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Average Latency (24h)</CardDescription>
            <CardTitle className="text-3xl">
              {data?.avgLatencyMs ?? 0} ms
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Response Time (24h)</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponseTimeChart data={data?.series ?? []} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Uptime History (24h)</CardTitle>
          </CardHeader>
          <CardContent>
            <UptimeChart data={data?.series ?? []} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
