"use client";

import { useCallback, useEffect, useState } from "react";
import { Search } from "lucide-react";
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

interface AdminIncidentItem {
  id: string;
  title: string;
  severity: "minor" | "major" | "critical";
  status: "open" | "acknowledged" | "resolved";
  startedAt: string;
  resolvedAt: string | null;
  organizationName: string;
  monitorName: string;
}

interface IncidentsResponse {
  items: AdminIncidentItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export function IncidentsPanel() {
  const [data, setData] = useState<IncidentsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [severity, setSeverity] = useState("all");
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
        status,
        severity,
      });
      const res = await apiFetch<IncidentsResponse>(
        `/api/v1/admin/incidents?${qs.toString()}`
      );
      setData(res);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, search, status, severity]);

  useEffect(() => {
    load().catch(() => {});
  }, [load]);

  async function updateStatus(
    id: string,
    nextStatus: "open" | "acknowledged" | "resolved"
  ) {
    setBusyId(id);
    try {
      await apiFetch(`/api/v1/admin/incidents/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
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
            placeholder="Search incidents by title, monitor, or organization..."
            className="pl-9"
          />
        </div>

        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="h-9 rounded-md border bg-background px-3 text-xs"
        >
          <option value="all">All Status</option>
          <option value="open">Open</option>
          <option value="acknowledged">Acknowledged</option>
          <option value="resolved">Resolved</option>
        </select>

        <select
          value={severity}
          onChange={(e) => {
            setSeverity(e.target.value);
            setPage(1);
          }}
          className="h-9 rounded-md border bg-background px-3 text-xs"
        >
          <option value="all">All Severities</option>
          <option value="critical">Critical</option>
          <option value="major">Major</option>
          <option value="minor">Minor</option>
        </select>
      </div>

      <Card className="overflow-hidden">
        {loading && !data ? (
          <div className="p-8 text-center text-sm text-muted-foreground">
            Loading incidents...
          </div>
        ) : !data || data.items.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">
            No incidents match the current filters.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Incident</TableHead>
                <TableHead>Organization</TableHead>
                <TableHead>Severity</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Started</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((inc) => (
                <TableRow key={inc.id}>
                  <TableCell>
                    <div className="font-medium">{inc.title}</div>
                    <div className="text-xs text-muted-foreground">
                      Monitor: {inc.monitorName}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs">
                    {inc.organizationName}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        inc.severity === "critical"
                          ? "destructive"
                          : inc.severity === "major"
                            ? "warning"
                            : "secondary"
                      }
                    >
                      {inc.severity}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        inc.status === "resolved"
                          ? "default"
                          : inc.status === "acknowledged"
                            ? "warning"
                            : "destructive"
                      }
                    >
                      {inc.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {new Date(inc.startedAt).toLocaleString()}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex gap-1">
                      {inc.status === "open" && (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={busyId === inc.id}
                          onClick={() => updateStatus(inc.id, "acknowledged")}
                          className="h-7 px-2 text-xs"
                        >
                          Acknowledge
                        </Button>
                      )}
                      {inc.status !== "resolved" && (
                        <Button
                          size="sm"
                          disabled={busyId === inc.id}
                          onClick={() => updateStatus(inc.id, "resolved")}
                          className="h-7 px-2 text-xs"
                        >
                          Resolve
                        </Button>
                      )}
                    </div>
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
