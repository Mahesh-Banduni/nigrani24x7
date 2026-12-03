"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api-client";
import { useWorkspace } from "@/lib/use-workspace";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ResponseTimeChart,
  UptimeChart,
  type AnalyticsPoint,
} from "@/components/charts/monitoring-charts";

interface DashboardResponse {
  summary: {
    totalMonitors: number;
    operationalMonitors: number;
    activeIncidents: number;
    overallUptimePct: number;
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

export default function DashboardPage() {
  const { org } = useWorkspace();
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [series, setSeries] = useState<AnalyticsPoint[]>([]);

  useEffect(() => {
    if (!org) return;
    apiFetch<DashboardResponse>(`/api/v1/orgs/${org.id}/dashboard`)
      .then(setData)
      .catch(() => {});
    apiFetch<{ series: AnalyticsPoint[] }>(
      `/api/v1/orgs/${org.id}/analytics`
    )
      .then((res) => setSeries(res.series))
      .catch(() => {});
  }, [org]);

  const summary = data?.summary ?? {
    totalMonitors: 0,
    operationalMonitors: 0,
    activeIncidents: 0,
    overallUptimePct: 100,
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Live health overview across your websites, APIs, and cron jobs.
          </p>
        </div>
        <Link href="/monitors/new" className={buttonVariants()}>
          Add Monitor
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Total monitors
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{summary.totalMonitors}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Operational
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-primary">
              {summary.operationalMonitors}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Active incidents
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div
              className={`text-3xl font-bold ${
                summary.activeIncidents > 0 ? "text-red-400" : ""
              }`}
            >
              {summary.activeIncidents}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Overall uptime (24h)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{summary.overallUptimePct}%</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Uptime History (24h)</CardTitle>
          </CardHeader>
          <CardContent>
            <UptimeChart data={series} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Response Time (24h)</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponseTimeChart data={series} />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Recent Incidents</CardTitle>
          </CardHeader>
          <CardContent>
            {!data?.recentIncidents.length ? (
              <p className="text-sm text-muted-foreground">
                No incidents recorded. Everything looks good.
              </p>
            ) : (
              <ul className="divide-y">
                {data.recentIncidents.map((inc) => (
                  <li
                    key={inc.id}
                    className="flex items-center justify-between py-3 text-sm"
                  >
                    <span className="font-medium">{inc.title}</span>
                    <Badge
                      variant={
                        inc.status === "resolved" ? "default" : "destructive"
                      }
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
          <CardHeader>
            <CardTitle className="text-sm">Recent Monitoring Checks</CardTitle>
          </CardHeader>
          <CardContent>
            {!data?.recentChecks.length ? (
              <p className="text-sm text-muted-foreground">
                No checks executed yet. Add a monitor to start tracking.
              </p>
            ) : (
              <ul className="divide-y">
                {data.recentChecks.slice(0, 8).map((chk) => (
                  <li
                    key={chk.id}
                    className="flex items-center justify-between py-2.5 text-xs"
                  >
                    <Badge
                      variant={
                        chk.status === "success" ? "default" : "destructive"
                      }
                    >
                      {chk.status.toUpperCase()} ({chk.responseCode ?? "-"})
                    </Badge>
                    <span className="text-muted-foreground">
                      {chk.responseTimeMs != null
                        ? `${chk.responseTimeMs}ms`
                        : "-"}
                    </span>
                    <span className="text-muted-foreground">
                      {new Date(chk.checkedAt).toLocaleTimeString()}
                    </span>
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
