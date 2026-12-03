"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-client";
import { useWorkspace } from "@/lib/use-workspace";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface IncidentRow {
  id: string;
  title: string;
  description: string | null;
  status: "open" | "acknowledged" | "resolved";
  startedAt: string;
  resolvedAt: string | null;
}

export default function IncidentsPage() {
  const { org } = useWorkspace();
  const [incidents, setIncidents] = useState<IncidentRow[]>([]);

  const load = useCallback(async () => {
    if (!org) return;
    const res = await apiFetch<{ incidents: IncidentRow[] }>(
      `/api/v1/orgs/${org.id}/incidents`
    );
    setIncidents(res.incidents);
  }, [org]);

  useEffect(() => {
    load().catch(() => {});
  }, [load]);

  async function act(id: string, action: "acknowledge" | "resolve") {
    if (!org) return;
    await apiFetch(`/api/v1/orgs/${org.id}/incidents/${id}/${action}`, {
      method: "POST",
    });
    await load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Incidents</h1>
        <p className="text-sm text-muted-foreground">
          Track, acknowledge, and resolve downtime incidents.
        </p>
      </div>

      <div className="space-y-3">
        {incidents.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center text-sm text-muted-foreground">
              No incidents recorded.
            </CardContent>
          </Card>
        ) : (
          incidents.map((inc) => (
            <Card key={inc.id}>
              <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-semibold">{inc.title}</h2>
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
                  </div>
                  {inc.description && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      {inc.description}
                    </p>
                  )}
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Started {new Date(inc.startedAt).toLocaleString()}
                  </p>
                </div>

                {inc.status !== "resolved" && (
                  <div className="flex gap-2">
                    {inc.status === "open" && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => act(inc.id, "acknowledge")}
                      >
                        Acknowledge
                      </Button>
                    )}
                    <Button
                      size="sm"
                      onClick={() => act(inc.id, "resolve")}
                    >
                      Resolve
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
