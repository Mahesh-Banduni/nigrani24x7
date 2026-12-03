"use client";

import { useCallback, useEffect, useState } from "react";
import { Mail, RefreshCw, Search, Send } from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PaginationBar } from "@/components/admin/pagination-bar";

interface NotificationsResponse {
  smtp: {
    configured: boolean;
    host: string | null;
    port: number;
    secure: boolean;
    from: string;
  };
  channels: {
    items: Array<{
      id: string;
      name: string;
      channelType: string;
      isActive: boolean;
      configuration: { emails?: string[]; url?: string };
      createdAt: string;
      organizationName: string;
    }>;
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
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
}

export default function AdminNotificationsPage() {
  const [data, setData] = useState<NotificationsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [channelType, setChannelType] = useState("all");
  const [outboxStatus, setOutboxStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  const [testEmail, setTestEmail] = useState("");
  const [testStatus, setTestStatus] = useState<string | null>(null);
  const [testError, setTestError] = useState<string | null>(null);
  const [sendingTest, setSendingTest] = useState(false);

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
        channelType,
        outboxStatus,
      });
      const res = await apiFetch<NotificationsResponse>(
        `/api/v1/admin/notifications?${qs.toString()}`
      );
      setData(res);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, search, channelType, outboxStatus]);

  useEffect(() => {
    load().catch(() => {});
  }, [load]);

  async function handleTestSmtp(e: React.FormEvent) {
    e.preventDefault();
    setSendingTest(true);
    setTestStatus(null);
    setTestError(null);
    try {
      const res = await apiFetch<{ ok: boolean; messageId?: string }>(
        "/api/v1/admin/notifications/test-smtp",
        {
          method: "POST",
          body: JSON.stringify({ to: testEmail }),
        }
      );
      setTestStatus(
        `Test email sent successfully${res.messageId ? ` (ID: ${res.messageId})` : ""}.`
      );
    } catch (err) {
      setTestError(
        err instanceof Error ? err.message : "Failed to send test email"
      );
    } finally {
      setSendingTest(false);
    }
  }

  async function retryOutbox(id: string) {
    await apiFetch(`/api/v1/admin/notifications/outbox/${id}/retry`, {
      method: "POST",
    });
    await load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Notifications & SMTP
        </h1>
        <p className="text-sm text-muted-foreground">
          Verify SMTP mail delivery, inspect global notification channels, and
          retry failed outbox alerts.
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Mail className="h-4 w-4 text-primary" />
                SMTP Mail Server Configuration
              </CardTitle>
              <CardDescription>
                Configured via worker environment secrets (`SMTP_HOST`,
                `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`).
              </CardDescription>
            </div>
            <Badge variant={data?.smtp.configured ? "default" : "warning"}>
              {data?.smtp.configured ? "Configured" : "Not Configured"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 text-xs sm:grid-cols-4">
            <div className="rounded-md border p-3">
              <p className="text-muted-foreground">Host</p>
              <p className="mt-1 font-mono font-medium">
                {data?.smtp.host ?? "—"}
              </p>
            </div>
            <div className="rounded-md border p-3">
              <p className="text-muted-foreground">Port / TLS</p>
              <p className="mt-1 font-mono font-medium">
                {data?.smtp.port ?? 587}{" "}
                {data?.smtp.secure ? "(TLS)" : "(STARTTLS)"}
              </p>
            </div>
            <div className="rounded-md border p-3 sm:col-span-2">
              <p className="text-muted-foreground">Sender (EMAIL_FROM)</p>
              <p className="mt-1 font-mono font-medium">
                {data?.smtp.from ?? "alerts@nigrani24x7.com"}
              </p>
            </div>
          </div>

          <form
            onSubmit={handleTestSmtp}
            className="flex flex-wrap items-center gap-3 pt-1"
          >
            <Input
              type="email"
              required
              value={testEmail}
              onChange={(e) => setTestEmail(e.target.value)}
              placeholder="recipient@example.com"
              className="max-w-xs"
            />
            <Button type="submit" size="sm" disabled={sendingTest}>
              <Send className="mr-1.5 h-3.5 w-3.5" />
              {sendingTest ? "Sending..." : "Send Test SMTP Email"}
            </Button>
          </form>

          {testStatus && (
            <p className="text-xs text-emerald-400">{testStatus}</p>
          )}
          {testError && <p className="text-xs text-red-400">{testError}</p>}
        </CardContent>
      </Card>

      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search channels by name or organization..."
              className="pl-9"
            />
          </div>

          <select
            value={channelType}
            onChange={(e) => {
              setChannelType(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-md border bg-background px-3 text-xs"
          >
            <option value="all">All Channel Types</option>
            <option value="email">Email</option>
            <option value="webhook">Webhook</option>
          </select>
        </div>

        <Card className="overflow-hidden">
          <CardHeader>
            <CardTitle className="text-sm">
              Global Notification Channels
            </CardTitle>
          </CardHeader>
          {loading && !data ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              Loading channels...
            </div>
          ) : !data || data.channels.items.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              No notification channels match the current filters.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Channel</TableHead>
                  <TableHead>Organization</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Target</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.channels.items.map((ch) => (
                  <TableRow key={ch.id}>
                    <TableCell className="font-medium">{ch.name}</TableCell>
                    <TableCell className="text-xs">
                      {ch.organizationName}
                    </TableCell>
                    <TableCell className="text-xs uppercase text-muted-foreground">
                      {ch.channelType}
                    </TableCell>
                    <TableCell className="max-w-xs truncate text-xs text-muted-foreground">
                      {ch.channelType === "email"
                        ? (ch.configuration?.emails ?? []).join(", ")
                        : ch.configuration?.url ?? "—"}
                    </TableCell>
                    <TableCell>
                      <Badge variant={ch.isActive ? "default" : "secondary"}>
                        {ch.isActive ? "active" : "disabled"}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {data && (
            <PaginationBar
              page={data.channels.page}
              pageSize={data.channels.pageSize}
              total={data.channels.total}
              totalPages={data.channels.totalPages}
              onPageChange={setPage}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setPage(1);
              }}
            />
          )}
        </Card>
      </div>

      <Card className="overflow-hidden">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-sm">Outbox Delivery Queue</CardTitle>
            <CardDescription>
              Retry failed alert deliveries immediately.
            </CardDescription>
          </div>
          <select
            value={outboxStatus}
            onChange={(e) => setOutboxStatus(e.target.value)}
            className="h-8 rounded-md border bg-background px-2.5 text-xs"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="sent">Sent</option>
            <option value="failed">Failed</option>
          </select>
        </CardHeader>
        {!data || data.outbox.length === 0 ? (
          <div className="p-6 text-sm text-muted-foreground">
            No outbox items found.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Event</TableHead>
                <TableHead>Organization</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Attempts</TableHead>
                <TableHead>Last Error</TableHead>
                <TableHead className="text-right">Action</TableHead>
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
                  <TableCell className="text-right">
                    {o.status === "failed" && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => retryOutbox(o.id)}
                        className="h-7 px-2 text-xs"
                      >
                        <RefreshCw className="mr-1 h-3 w-3" /> Retry
                      </Button>
                    )}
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
