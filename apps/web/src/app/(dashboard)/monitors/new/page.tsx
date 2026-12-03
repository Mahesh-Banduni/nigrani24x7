"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, ApiError } from "@/lib/api-client";
import { useWorkspace } from "@/lib/use-workspace";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const SELECT_CLS =
  "flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

export default function NewMonitorPage() {
  const router = useRouter();
  const { org, projects } = useWorkspace();

  const [type, setType] = useState<"website" | "api" | "cron">("website");
  const [name, setName] = useState("");
  const [target, setTarget] = useState("https://");
  const [method, setMethod] = useState<"GET" | "POST">("GET");
  const [intervalSeconds, setIntervalSeconds] = useState(300);
  const [timeoutSeconds, setTimeoutSeconds] = useState(10);
  const [gracePeriodSeconds, setGracePeriodSeconds] = useState(180);
  const [expectedStatus, setExpectedStatus] = useState("200");
  const [body, setBody] = useState("");
  const [authType, setAuthType] = useState<"none" | "bearer" | "api_key">(
    "none"
  );
  const [bearerToken, setBearerToken] = useState("");
  const [apiKeyHeader, setApiKeyHeader] = useState("X-API-Key");
  const [apiKeyValue, setApiKeyValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!org || !projects[0]) return;
    setError(null);
    setSubmitting(true);

    try {
      const parsedStatuses = expectedStatus
        .split(",")
        .map((s) => Number(s.trim()))
        .filter((n) => Number.isInteger(n) && n >= 100 && n <= 599);

      let payload: Record<string, unknown>;
      if (type === "cron") {
        payload = {
          type: "cron",
          projectId: projects[0].id,
          name,
          intervalSeconds,
          gracePeriodSeconds,
        };
      } else if (type === "api") {
        payload = {
          type: "api",
          projectId: projects[0].id,
          name,
          target,
          method,
          intervalSeconds,
          timeoutSeconds,
          expectedStatus: parsedStatuses.length ? parsedStatuses : [200],
          body: method === "POST" && body ? body : undefined,
          secrets:
            authType === "none"
              ? undefined
              : authType === "bearer"
                ? { authType: "bearer", token: bearerToken }
                : { authType: "api_key", apiKeyHeader, apiKeyValue },
        };
      } else {
        payload = {
          type: "website",
          projectId: projects[0].id,
          name,
          target,
          intervalSeconds,
          timeoutSeconds,
          expectedStatus: parsedStatuses.length ? parsedStatuses : [200],
        };
      }

      const res = await apiFetch<{ monitor: { id: string } }>(
        `/api/v1/orgs/${org.id}/monitors`,
        {
          method: "POST",
          body: JSON.stringify(payload),
        }
      );

      router.push(`/monitors/${res.monitor.id}`);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to create monitor"
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Create Monitor</h1>
        <p className="text-sm text-muted-foreground">
          Start monitoring a website, API endpoint, or scheduled cron job.
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2 rounded-lg border bg-card p-1">
        {(["website", "api", "cron"] as const).map((t) => (
          <Button
            key={t}
            type="button"
            size="sm"
            variant={type === t ? "default" : "ghost"}
            onClick={() => setType(t)}
            className="uppercase"
          >
            {t}
          </Button>
        ))}
      </div>

      {error && (
        <div className="rounded-md border border-destructive/50 bg-destructive/10 px-4 py-2.5 text-sm text-red-300">
          {error}
        </div>
      )}

      <Card>
        <CardContent className="pt-6">
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Monitor Name</Label>
              <Input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={
                  type === "cron"
                    ? "Nightly Database Backup"
                    : type === "api"
                      ? "Payment API - Health"
                      : "Marketing Website"
                }
              />
            </div>

            {type !== "cron" && (
              <div className="space-y-1.5">
                <Label>Target URL</Label>
                <Input
                  type="url"
                  required
                  value={target}
                  onChange={(e) => setTarget(e.target.value)}
                />
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Check Interval (seconds)</Label>
                <select
                  value={intervalSeconds}
                  onChange={(e) => setIntervalSeconds(Number(e.target.value))}
                  className={SELECT_CLS}
                >
                  <option value={60}>Every 1 minute (Starter+)</option>
                  <option value={300}>Every 5 minutes</option>
                  <option value={900}>Every 15 minutes</option>
                  <option value={3600}>Every 1 hour</option>
                </select>
              </div>

              {type === "cron" ? (
                <div className="space-y-1.5">
                  <Label>Grace Period (seconds)</Label>
                  <Input
                    type="number"
                    min={30}
                    max={86400}
                    value={gracePeriodSeconds}
                    onChange={(e) =>
                      setGracePeriodSeconds(Number(e.target.value))
                    }
                  />
                </div>
              ) : (
                <div className="space-y-1.5">
                  <Label>Expected HTTP Status</Label>
                  <Input
                    type="text"
                    value={expectedStatus}
                    onChange={(e) => setExpectedStatus(e.target.value)}
                    placeholder="200, 201"
                  />
                </div>
              )}
            </div>

            {type !== "cron" && (
              <div className="space-y-1.5">
                <Label>Request Timeout (seconds)</Label>
                <Input
                  type="number"
                  min={1}
                  max={15}
                  value={timeoutSeconds}
                  onChange={(e) => setTimeoutSeconds(Number(e.target.value))}
                />
              </div>
            )}

            {type === "api" && (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>HTTP Method</Label>
                    <select
                      value={method}
                      onChange={(e) =>
                        setMethod(e.target.value as "GET" | "POST")
                      }
                      className={SELECT_CLS}
                    >
                      <option value="GET">GET</option>
                      <option value="POST">POST</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Authentication (Encrypted)</Label>
                    <select
                      value={authType}
                      onChange={(e) =>
                        setAuthType(
                          e.target.value as "none" | "bearer" | "api_key"
                        )
                      }
                      className={SELECT_CLS}
                    >
                      <option value="none">None</option>
                      <option value="bearer">Bearer Token</option>
                      <option value="api_key">API Key Header</option>
                    </select>
                  </div>
                </div>

                {authType === "bearer" && (
                  <div className="space-y-1.5">
                    <Label>Bearer Token</Label>
                    <Input
                      type="password"
                      value={bearerToken}
                      onChange={(e) => setBearerToken(e.target.value)}
                    />
                  </div>
                )}

                {authType === "api_key" && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label>Header Name</Label>
                      <Input
                        type="text"
                        value={apiKeyHeader}
                        onChange={(e) => setApiKeyHeader(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>API Key Value</Label>
                      <Input
                        type="password"
                        value={apiKeyValue}
                        onChange={(e) => setApiKeyValue(e.target.value)}
                      />
                    </div>
                  </div>
                )}

                {method === "POST" && (
                  <div className="space-y-1.5">
                    <Label>JSON Request Body</Label>
                    <Textarea
                      rows={4}
                      value={body}
                      onChange={(e) => setBody(e.target.value)}
                      placeholder='{"ping": true}'
                      className="font-mono text-xs"
                    />
                  </div>
                )}
              </>
            )}

            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? "Creating..." : "Create Monitor"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
