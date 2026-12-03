"use client";

import { useCallback, useEffect, useState } from "react";
import { Pause, Play, Search } from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PaginationBar } from "./pagination-bar";

interface AdminMonitorItem {
  id: string;
  name: string;
  type: "website" | "api" | "cron";
  target: string;
  status: "active" | "paused";
  healthStatus: "healthy" | "degraded" | "down" | "unknown";
  intervalSeconds: number;
  consecutiveFailures: number;
  lastCheckedAt: string | null;
  organizationId: string;
  organizationName: string;
  projectName: string;
}

interface MonitorsResponse {
  items: AdminMonitorItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

function healthVariant(status: string, health: string) {
  if (status === "paused") return "secondary" as const;
  if (health === "healthy") return "default" as const;
  if (health === "degraded") return "warning" as const;
  if (health === "down") return "destructive" as const;
  return "secondary" as const;
}

export function MonitorsPanel() {
  const [data, setData] = useState<MonitorsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [healthStatus, setHealthStatus] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        pageSize: String(pageSize),
        search,
        type,
        healthStatus,
        status,
      });
      const res = await apiFetch<MonitorsResponse>(
        `/api/v1/admin/monitors?${qs.toString()}`
      );
      setData(res);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, search, type, healthStatus, status]);

  useEffect(() => {
    load().catch(() => {});
  }, [load]);

  async function toggleMonitor(id: string) {
    setBusyId(id);
    try {
      await apiFetch(`/api/v1/admin/monitors/${id}/toggle`, { method: "POST" });
      await load();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[240px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search monitors by name, target, or organization..."
            className="pl-9"
          />
        </div>

        <select
          value={type}
          onChange={(e) => {
            setType(e.target.value);
            setPage(1);
          }}
          className="h-9 rounded-md border bg-background px-3 text-xs"
        >
          <option value="all">All Types</option>
          <option value="website">Website</option>
          <option value="api">API</option>
          <option value="cron">Cron</option>
        </select>

        <select
          value={healthStatus}
          onChange={(e) => {
            setHealthStatus(e.target.value);
            setPage(1);
          }}
          className="h-9 rounded-md border bg-background px-3 text-xs"
        >
          <option value="all">All Health</option>
          <option value="healthy">Healthy</option>
          <option value="degraded">Degraded</option>
          <option value="down">Down</option>
          <option value="unknown">Unknown</option>
        </select>

        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="h-9 rounded-md border bg-background px-3 text-xs"
        >
          <option value="all">All Status</option>
          <option value="active">Active</option>
          <option value="paused">Paused</option>
        </select>
      </div>

      <Card className="overflow-hidden">
        {loading && !data ? (
          <div className="p-8 text-center text-sm text-muted-foreground">
            Loading monitors...
          </div>
        ) : !data || data.items.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">
            No monitors match the current filters.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Monitor</TableHead>
                <TableHead>Organization / Project</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Health</TableHead>
                <TableHead>Interval</TableHead>
                <TableHead>Last Checked</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((m) => (
                <TableRow key={m.id}>
                  <TableCell>
                    <div className="font-medium">{m.name}</div>
                    <div className="max-w-xs truncate text-xs text-muted-foreground">
                      {m.target}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-xs font-medium">
                      {m.organizationName}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {m.projectName}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs uppercase text-muted-foreground">
                    {m.type}
                  </TableCell>
                  <TableCell>
                    <Badge variant={healthVariant(m.status, m.healthStatus)}>
                      {m.status === "paused" ? "paused" : m.healthStatus}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {Math.round(m.intervalSeconds / 60)}m
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {m.lastCheckedAt
                      ? new Date(m.lastCheckedAt).toLocaleString()
                      : "Never"}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={busyId === m.id}
                      onClick={() => toggleMonitor(m.id)}
                      className="h-7 px-2 text-xs"
                    >
                      {m.status === "active" ? (
                        <>
                          <Pause className="mr-1 h-3.5 w-3.5" /> Pause
                        </>
                      ) : (
                        <>
                          <Play className="mr-1 h-3.5 w-3.5" /> Resume
                        </>
                      )}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        {data && (
          <PaginationBar
            page={data.page}
            pageSize={data.pageSize}
            total={data.total}
            totalPages={data.totalPages}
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
