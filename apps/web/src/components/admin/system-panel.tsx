"use client";

import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface SystemResponse {
  schedulerRuns: Array<{
    id: string;
    startedAt: string;
    completedAt: string | null;
    monitorsSelected: number;
    checksCompleted: number;
    checksFailed: number;
    checksDeferred: number;
    outboxProcessed: number;
    errorSummary: string | null;
  }>;
  outbox: Array<{
    id: string;
    eventType: string;
    status: string;
    attempts: number;
    maxAttempts: number;
    lastError: string | null;
    createdAt: string;
    organizationName: string;
  }>;
  auditLogs: Array<{
    id: string;
    action: string;
    resourceType: string;
    metadata: Record<string, unknown>;
    createdAt: string;
    organizationName: string;
    userEmail: string | null;
  }>;
}

export function SystemPanel() {
  const [data, setData] = useState<SystemResponse | null>(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const res = await apiFetch<SystemResponse>("/api/v1/admin/system");
      setData(res);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load().catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button
          variant="outline"
          size="sm"
          onClick={() => load()}
          disabled={loading}
        >
          <RefreshCw className="mr-1.5 h-3.5 w-3.5" /> Refresh Telemetry
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Recent Scheduler Runs</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {!data || data.schedulerRuns.length === 0 ? (
            <p className="p-6 text-sm text-muted-foreground">
              No scheduler runs recorded yet.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Started</TableHead>
                  <TableHead>Selected</TableHead>
                  <TableHead>Completed</TableHead>
                  <TableHead>Failed</TableHead>
                  <TableHead>Deferred</TableHead>
                  <TableHead>Outbox</TableHead>
                  <TableHead>Errors</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.schedulerRuns.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="text-xs">
                      {new Date(r.startedAt).toLocaleString()}
                    </TableCell>
                    <TableCell className="text-xs">{r.monitorsSelected}</TableCell>
                    <TableCell className="text-xs text-emerald-400">
                      {r.checksCompleted}
                    </TableCell>
                    <TableCell className="text-xs text-red-400">
                      {r.checksFailed}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {r.checksDeferred}
                    </TableCell>
                    <TableCell className="text-xs">{r.outboxProcessed}</TableCell>
                    <TableCell className="max-w-xs truncate text-xs text-muted-foreground">
                      {r.errorSummary ?? "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Notification Outbox Queue</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {!data || data.outbox.length === 0 ? (
            <p className="p-6 text-sm text-muted-foreground">
              Notification outbox is empty.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Event</TableHead>
                  <TableHead>Organization</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Attempts</TableHead>
                  <TableHead>Last Error</TableHead>
                  <TableHead>Created</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.outbox.map((o) => (
                  <TableRow key={o.id}>
                    <TableCell className="text-xs font-medium">
                      {o.eventType}
                    </TableCell>
                    <TableCell className="text-xs">
                      {o.organizationName}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          o.status === "sent"
                            ? "default"
                            : o.status === "failed"
                              ? "destructive"
                              : "warning"
                        }
                      >
                        {o.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {o.attempts} / {o.maxAttempts}
                    </TableCell>
                    <TableCell className="max-w-xs truncate text-xs text-red-400">
                      {o.lastError ?? "—"}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(o.createdAt).toLocaleString()}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Platform Audit Logs</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {!data || data.auditLogs.length === 0 ? (
            <p className="p-6 text-sm text-muted-foreground">
              No audit events recorded yet.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Time</TableHead>
                  <TableHead>Actor</TableHead>
                  <TableHead>Organization</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Resource</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.auditLogs.map((l) => (
                  <TableRow key={l.id}>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(l.createdAt).toLocaleString()}
                    </TableCell>
                    <TableCell className="text-xs">
                      {l.userEmail ?? "system"}
                    </TableCell>
                    <TableCell className="text-xs">
                      {l.organizationName}
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {l.action}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {l.resourceType}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
