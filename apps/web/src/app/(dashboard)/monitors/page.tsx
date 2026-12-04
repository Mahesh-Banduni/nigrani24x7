"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Activity, Pause, Pencil, Play, Trash2, Plus } from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import { useWorkspace } from "@/lib/use-workspace";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface MonitorItem {
  id: string;
  name: string;
  type: "website" | "api" | "cron";
  target: string;
  status: "active" | "paused";
  healthStatus: "healthy" | "degraded" | "down" | "unknown";
  intervalSeconds: number;
}

function getHealthBadgeVariant(
  status: MonitorItem["status"],
  health: MonitorItem["healthStatus"]
) {
  if (status === "paused") return "secondary" as const;
  if (health === "healthy") return "default" as const;
  if (health === "degraded") return "warning" as const;
  if (health === "down") return "destructive" as const;
  return "secondary" as const;
}

export default function MonitorsPage() {
  const { org } = useWorkspace();
  const [monitors, setMonitors] = useState<MonitorItem[]>([]);
  const [filterType, setFilterType] = useState<string>("all");

  const load = useCallback(async () => {
    if (!org) return;
    const qs = filterType === "all" ? "" : `?type=${filterType}`;
    const res = await apiFetch<{ monitors: MonitorItem[] }>(
      `/api/v1/orgs/${org.id}/monitors${qs}`
    );
    setMonitors(res.monitors);
  }, [org, filterType]);

  useEffect(() => {
    load().catch(() => { });
  }, [load]);

  async function togglePause(m: MonitorItem) {
    if (!org) return;
    const action = m.status === "active" ? "pause" : "resume";
    await apiFetch(`/api/v1/orgs/${org.id}/monitors/${m.id}/${action}`, {
      method: "POST",
    });
    await load();
  }

  async function deleteMonitor(id: string) {
    if (!org) return;
    await apiFetch(`/api/v1/orgs/${org.id}/monitors/${id}`, {
      method: "DELETE",
    });
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Monitors</h1>
          <p className="text-sm text-muted-foreground">
            Manage website, API, and cron heartbeat monitors.
          </p>
        </div>
        <Link href="/monitors/new" className={buttonVariants()}>
          <Plus className="h-4 w-4" /> Create Monitor
        </Link>
      </div>

      <div className="flex gap-2">
        {["all", "website", "api", "cron"].map((t) => (
          <Button
            key={t}
            variant={filterType === t ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setFilterType(t)}
            className="capitalize"
          >
            {t}
          </Button>
        ))}
      </div>

      <Card className="overflow-hidden">
        {monitors.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">
            No monitors yet.{" "}
            <Link href="/monitors/new" className="text-primary underline">
              Create your first monitor
            </Link>
            .
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Health</TableHead>
                <TableHead>Interval</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {monitors.map((m) => (
                <TableRow key={m.id}>
                  <TableCell>
                    <Link
                      href={`/monitors/${m.id}`}
                      className="font-medium hover:text-primary"
                    >
                      {m.name}
                    </Link>
                    <p className="max-w-xs truncate text-xs text-muted-foreground">
                      {m.type === "cron"
                        ? `Heartbeat token: ${m.target}`
                        : m.target}
                    </p>
                  </TableCell>
                  <TableCell className="text-xs uppercase text-muted-foreground">
                    {m.type}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={getHealthBadgeVariant(m.status, m.healthStatus)}
                    >
                      {m.status === "paused" ? "paused" : m.healthStatus}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {m.intervalSeconds / 60}m
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1">
                      <Link
                        href={`/monitors/${m.id}`}
                        className={buttonVariants({
                          variant: "ghost",
                          size: "sm",
                        })}
                        title="Monitor"
                      >
                        <Activity className="h-4 w-4" />
                        {/* <span>Monitor</span> */}
                      </Link>
                      <Link
                        href={`/monitors/${m.id}/edit`}
                        className={buttonVariants({
                          variant: "ghost",
                          size: "sm",
                        })}
                        title="Edit"
                      >
                        <Pencil className="h-4 w-4" />
                        {/* <span>Edit</span> */}
                      </Link>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => togglePause(m)}
                        title={m.status === "active" ? "Pause" : "Resume"}
                      >
                        {m.status === "active" ? (
                          <Pause className="h-4 w-4" />
                        ) : (
                          <Play className="h-4 w-4" />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => deleteMonitor(m.id)}
                        title="Delete"
                        className="hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
