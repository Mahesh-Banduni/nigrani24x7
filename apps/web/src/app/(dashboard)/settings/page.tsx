"use client";

import { useEffect, useState } from "react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface OrgDetailsResponse {
  organization: {
    id: string;
    name: string;
    timezone: string;
  };
  usage: {
    monitors: number;
  };
  subscription: {
    planCode: string;
    planName: string;
    maxMonitors: number;
    minIntervalSeconds: number;
    historyDays: number;
  } | null;
}

export default function SettingsPage() {
  const { org } = useWorkspace();
  const [details, setDetails] = useState<OrgDetailsResponse | null>(null);
  const [name, setName] = useState("");
  const [timezone, setTimezone] = useState("UTC");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!org) return;
    apiFetch<OrgDetailsResponse>(`/api/v1/orgs/${org.id}`)
      .then((res) => {
        setDetails(res);
        setName(res.organization.name);
        setTimezone(res.organization.timezone);
      })
      .catch(() => {});
  }, [org]);

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    if (!org) return;
    setSaved(false);
    await apiFetch(`/api/v1/orgs/${org.id}`, {
      method: "PATCH",
      body: JSON.stringify({ name, timezone }),
    });
    setSaved(true);
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Workspace preferences and current plan usage.
        </p>
      </div>

      {details?.subscription && (
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Current Plan</CardDescription>
            <CardTitle className="text-lg">
              {details.subscription.planName}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Monitors used: {details.usage.monitors} /{" "}
              {details.subscription.maxMonitors} • Min interval:{" "}
              {details.subscription.minIntervalSeconds / 60}m • History:{" "}
              {details.subscription.historyDays} days
            </p>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="pt-6">
          <form onSubmit={onSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Organization Name</Label>
              <Input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Display Timezone</Label>
              <Input
                type="text"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                placeholder="Asia/Kolkata"
              />
            </div>
            <div className="flex items-center gap-3">
              <Button type="submit">Save Settings</Button>
              {saved && <span className="text-xs text-primary">Saved!</span>}
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
