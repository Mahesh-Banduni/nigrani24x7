"use client";

import { useCallback, useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api-client";
import { useWorkspace } from "@/lib/use-workspace";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface ChannelRow {
  id: string;
  channelType: "email" | "webhook";
  name: string;
  configuration: { emails?: string[]; url?: string };
  isActive: boolean;
}

export default function NotificationsPage() {
  const { org } = useWorkspace();
  const [channels, setChannels] = useState<ChannelRow[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!org) return;
    const res = await apiFetch<{ channels: ChannelRow[] }>(
      `/api/v1/orgs/${org.id}/notification-channels`
    );
    setChannels(res.channels);
  }, [org]);

  useEffect(() => {
    load().catch(() => {});
  }, [load]);

  async function addEmailChannel(e: React.FormEvent) {
    e.preventDefault();
    if (!org) return;
    setError(null);
    try {
      await apiFetch(`/api/v1/orgs/${org.id}/notification-channels`, {
        method: "POST",
        body: JSON.stringify({
          channelType: "email",
          name,
          emails: [email],
          isActive: true,
        }),
      });
      setName("");
      setEmail("");
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to add channel");
    }
  }

  async function removeChannel(id: string) {
    if (!org) return;
    await apiFetch(`/api/v1/orgs/${org.id}/notification-channels/${id}`, {
      method: "DELETE",
    });
    await load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Notifications</h1>
        <p className="text-sm text-muted-foreground">
          Configure where downtime and recovery alerts are delivered.
        </p>
      </div>

      <Card>
        <CardContent className="pt-6">
          <form
            onSubmit={addEmailChannel}
            className="flex flex-wrap items-end gap-3"
          >
            <div className="min-w-[180px] flex-1 space-y-1.5">
              <Label>Channel Name</Label>
              <Input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="On-call Email"
              />
            </div>
            <div className="min-w-[220px] flex-1 space-y-1.5">
              <Label>Alert Email</Label>
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alerts@company.com"
              />
            </div>
            <Button type="submit">Add Email Channel</Button>
          </form>
        </CardContent>
      </Card>

      {error && (
        <div className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-red-300">
          {error}
        </div>
      )}

      <Card className="divide-y">
        {channels.map((ch) => (
          <div key={ch.id} className="flex items-center justify-between p-4">
            <div>
              <p className="text-sm font-medium">{ch.name}</p>
              <p className="text-xs text-muted-foreground">
                {ch.channelType.toUpperCase()} •{" "}
                {ch.channelType === "email"
                  ? ch.configuration.emails?.join(", ")
                  : ch.configuration.url}
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => removeChannel(ch.id)}
              className="hover:text-red-400"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </Card>
    </div>
  );
}
