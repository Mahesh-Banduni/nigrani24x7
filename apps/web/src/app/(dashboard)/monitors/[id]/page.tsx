"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Pencil } from "lucide-react";
import { apiFetch, getApiBaseUrl } from "@/lib/api-client";
import { useWorkspace } from "@/lib/use-workspace";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { PaginationBar } from "@/components/admin/pagination-bar";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface MonitorDetail {
  id: string;
  name: string;
  type: "website" | "api" | "cron";
  target: string;
  method: string;
  status: string;
  healthStatus: string;
  intervalSeconds: number;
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
}

export default function MonitorDetailPage() {
  const params = useParams<{ id: string }>();
  const { org } = useWorkspace();
  const [monitor, setMonitor] = useState<MonitorDetail | null>(null);
  const [checks, setChecks] = useState<CheckRow[]>([]);
  const [heartbeats, setHeartbeats] = useState<HeartbeatRow[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    if (!org || !params.id) return;
    apiFetch<{ monitor: MonitorDetail }>(
      `/api/v1/orgs/${org.id}/monitors/${params.id}`
    )
      .then((res) => setMonitor(res.monitor))
      .catch(() => { });
  }, [org, params.id]);

  useEffect(() => {
    if (!org || !params.id) return;
    const query = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
    });
    apiFetch<{
      type: string;
      checks?: CheckRow[];
      heartbeats?: HeartbeatRow[];
      total?: number;
      page?: number;
      pageSize?: number;
      totalPages?: number;
    }>(`/api/v1/orgs/${org.id}/monitors/${params.id}/checks?${query.toString()}`)
      .then((res) => {
        setChecks(res.checks ?? []);
        setHeartbeats(res.heartbeats ?? []);
        if (typeof res.total === "number") setTotal(res.total);
        if (typeof res.totalPages === "number") setTotalPages(res.totalPages);
      })
      .catch(() => { });
  }, [org, params.id, page, pageSize]);

  if (!monitor) {
    return (
      <div className="text-sm text-muted-foreground">Loading monitor...</div>
    );
  }

  const heartbeatUrl = `${getApiBaseUrl()}/heartbeat/${monitor.target}`;

  return (
    <div className="space-y-6">
      <Link
        href="/monitors"
        className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Monitors
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{monitor.name}</h1>
          <p className="text-sm text-muted-foreground">
            {monitor.type.toUpperCase()} • Every {monitor.intervalSeconds / 60}m
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge
            variant={
              monitor.healthStatus === "healthy"
                ? "default"
                : monitor.healthStatus === "down"
                  ? "destructive"
                  : "secondary"
            }
            className="uppercase"
          >
            {monitor.healthStatus}
          </Badge>
          <Link
            href={`/monitors/${monitor.id}/edit`}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <Pencil className="h-3.5 w-3.5" />Edit
          </Link>
        </div>
      </div>

      {monitor.type === "cron" && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Heartbeat Integration</CardTitle>
            <CardDescription>
              Ping this URL at the end of your scheduled job:
            </CardDescription>
          </CardHeader>
          <CardContent>
            <pre className="overflow-x-auto rounded-lg border bg-background p-3 font-mono text-xs text-primary">
              {`curl -fsS ${heartbeatUrl}`}
            </pre>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">
            {monitor.type === "cron" ? "Recent Heartbeats" : "Recent Checks"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {monitor.type === "cron" ? (
            heartbeats.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No heartbeats received yet.
              </p>
            ) : (
              <ul className="divide-y text-xs">
                {heartbeats.map((hb) => (
                  <li key={hb.id} className="flex justify-between py-2.5">
                    <Badge>{hb.status}</Badge>
                    <span className="text-muted-foreground">
                      {hb.sourceIp ?? "-"}
                    </span>
                    <span className="text-muted-foreground">
                      {new Date(hb.receivedAt).toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>
            )
          ) : checks.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No checks recorded yet. Scheduled checks run every minute.
            </p>
          ) : (
            <ul className="divide-y text-xs">
              {checks.map((chk) => (
                <li
                  key={chk.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5"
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
                  <span className="max-w-md truncate text-muted-foreground">
                    {chk.errorMessage ?? "OK"}
                  </span>
                  <span className="text-muted-foreground">
                    {new Date(chk.checkedAt).toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>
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
