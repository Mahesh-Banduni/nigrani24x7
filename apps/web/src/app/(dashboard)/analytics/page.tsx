"use client";

import { useEffect, useState } from "react";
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

interface AnalyticsResponse {
  series: AnalyticsPoint[];
  totalChecks24h: number;
  avgLatencyMs: number;
}

export default function AnalyticsPage() {
  const { org } = useWorkspace();
  const [data, setData] = useState<AnalyticsResponse | null>(null);

  useEffect(() => {
    if (!org) return;
    apiFetch<AnalyticsResponse>(`/api/v1/orgs/${org.id}/analytics`)
      .then(setData)
      .catch(() => {});
  }, [org]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Analytics</h1>
        <p className="text-sm text-muted-foreground">
          24-hour uptime percentage and average response latency across all
          monitors.
        </p>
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
