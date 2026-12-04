"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api-client";
import { useWorkspace } from "@/lib/use-workspace";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const SELECT_CLS =
  "flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

interface MonitorDetail {
  id: string;
  name: string;
  type: "website" | "api" | "cron";
  target: string;
  method: "GET" | "POST";
  intervalSeconds: number;
  timeoutSeconds: number;
  gracePeriodSeconds: number | null;
  expectedStatus: number[];
  configuration?: {
    headers?: Record<string, string>;
    body?: string | null;
  };
}

export default function EditMonitorPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { org } = useWorkspace();

  const [loading, setLoading] = useState(true);
  const [type, setType] = useState<"website" | "api" | "cron">("website");
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  const [method, setMethod] = useState<"GET" | "POST">("GET");
  const [intervalSeconds, setIntervalSeconds] = useState(300);
  const [timeoutSeconds, setTimeoutSeconds] = useState(10);
  const [gracePeriodSeconds, setGracePeriodSeconds] = useState(180);
  const [expectedStatus, setExpectedStatus] = useState("200");
  const [body, setBody] = useState("");
  const [hasSecrets, setHasSecrets] = useState(false);
  const [authType, setAuthType] = useState<
    "keep" | "none" | "bearer" | "api_key"
  >("none");
  const [bearerToken, setBearerToken] = useState("");
  const [apiKeyHeader, setApiKeyHeader] = useState("X-API-Key");
  const [apiKeyValue, setApiKeyValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!org || !params.id) return;
    setLoading(true);
    apiFetch<{ monitor: MonitorDetail; hasSecrets?: boolean }>(
      `/api/v1/orgs/${org.id}/monitors/${params.id}`
    )
      .then((res) => {
        const m = res.monitor;
        setType(m.type);
        setName(m.name);
        setTarget(m.target);
        setMethod(m.method === "POST" ? "POST" : "GET");
        setIntervalSeconds(m.intervalSeconds);
        setTimeoutSeconds(m.timeoutSeconds ?? 10);
        setGracePeriodSeconds(m.gracePeriodSeconds ?? 180);
        setExpectedStatus(
          Array.isArray(m.expectedStatus) && m.expectedStatus.length > 0
            ? m.expectedStatus.join(", ")
            : "200"
        );
        setBody(m.configuration?.body ?? "");
        const secretPresent = Boolean(res.hasSecrets);
        setHasSecrets(secretPresent);
        setAuthType(secretPresent ? "keep" : "none");
      })
      .catch((err) => {
        setError(
          err instanceof ApiError ? err.message : "Failed to load monitor"
        );
      })
      .finally(() => setLoading(false));
  }, [org, params.id]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!org || !params.id) return;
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
          name,
          intervalSeconds,
          gracePeriodSeconds,
        };
      } else if (type === "api") {
        payload = {
          name,
          target,
          method,
          intervalSeconds,
          timeoutSeconds,
          expectedStatus: parsedStatuses.length ? parsedStatuses : [200],
          body: method === "POST" ? body || null : null,
          ...(authType === "keep"
            ? {}
            : authType === "none"
              ? hasSecrets
                ? { secrets: { authType: "none" } }
                : {}
              : authType === "bearer"
                ? { secrets: { authType: "bearer", token: bearerToken } }
                : {
                    secrets: {
                      authType: "api_key",
                      apiKeyHeader,
                      apiKeyValue,
                    },
                  }),
        };
      } else {
        payload = {
          name,
          target,
          intervalSeconds,
          timeoutSeconds,
          expectedStatus: parsedStatuses.length ? parsedStatuses : [200],
        };
      }

      await apiFetch(`/api/v1/orgs/${org.id}/monitors/${params.id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });

      router.push(`/monitors/${params.id}`);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to update monitor"
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="text-sm text-muted-foreground">Loading monitor...</div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link
        href="/monitors"
        className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Monitors
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Edit Monitor</h1>
          <p className="text-sm text-muted-foreground">
            Update configuration for this{" "}
            <span className="uppercase">{type}</span> monitor.
          </p>
        </div>
        <Link
          href={`/monitors/${params.id}`}
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          View Monitor
        </Link>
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
                          e.target.value as
                            | "keep"
                            | "none"
                            | "bearer"
                            | "api_key"
                        )
                      }
                      className={SELECT_CLS}
                    >
                      {hasSecrets && (
                        <option value="keep">Keep existing credentials</option>
                      )}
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

            <div className="flex gap-3">
              <Button type="submit" disabled={submitting} className="flex-1">
                {submitting ? "Saving..." : "Save Changes"}
              </Button>
              <Link
                href={`/monitors/${params.id}`}
                className={buttonVariants({ variant: "outline" })}
              >
                Cancel
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
