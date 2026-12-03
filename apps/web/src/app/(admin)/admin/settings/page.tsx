"use client";

import { useEffect, useState } from "react";
import { KeyRound, ShieldCheck, Trash2 } from "lucide-react";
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
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface SettingsResponse {
  adminUser: {
    id: string;
    name: string;
    email: string;
    systemRole: string;
    createdAt: string;
  } | null;
  diagnostics: {
    databaseConnected: boolean;
    appBaseUrl: string;
    emailFrom: string;
    smtpConfigured: boolean;
    encryptionKeyConfigured: boolean;
    sessionSecretConfigured: boolean;
  };
  apiTokens: Array<{
    id: string;
    name: string;
    lastUsedAt: string | null;
    createdAt: string;
    organizationName: string;
  }>;
}

export default function AdminSettingsPage() {
  const [data, setData] = useState<SettingsResponse | null>(null);
  const [name, setName] = useState("");
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordMsg, setPasswordMsg] = useState<string | null>(null);
  const [passwordErr, setPasswordErr] = useState<string | null>(null);

  async function load() {
    const res = await apiFetch<SettingsResponse>("/api/v1/admin/settings");
    setData(res);
    if (res.adminUser) setName(res.adminUser.name);
  }

  useEffect(() => {
    load().catch(() => {});
  }, []);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileMsg(null);
    await apiFetch("/api/v1/admin/settings/profile", {
      method: "PATCH",
      body: JSON.stringify({ name }),
    });
    setProfileMsg("Profile updated.");
    await load();
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setPasswordMsg(null);
    setPasswordErr(null);
    try {
      await apiFetch("/api/v1/admin/settings/password", {
        method: "POST",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword("");
      setNewPassword("");
      setPasswordMsg("Password changed successfully.");
    } catch (err) {
      setPasswordErr(
        err instanceof Error ? err.message : "Failed to change password"
      );
    }
  }

  async function revokeToken(id: string) {
    await apiFetch(`/api/v1/admin/api-tokens/${id}`, { method: "DELETE" });
    await load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Platform Settings & Security
        </h1>
        <p className="text-sm text-muted-foreground">
          Manage your admin account, review worker environment diagnostics, and
          audit organization API tokens.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Admin Profile</CardTitle>
            <CardDescription>
              {data?.adminUser?.email ?? "Loading..."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={saveProfile} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="admin-name">Display Name</Label>
                <Input
                  id="admin-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <Button type="submit" size="sm">
                Save Profile
              </Button>
              {profileMsg && (
                <p className="text-xs text-emerald-400">{profileMsg}</p>
              )}
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Change Admin Password</CardTitle>
            <CardDescription>
              Minimum 8 characters. Keep your super_admin credentials secure.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={changePassword} className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="curr-pw">Current Password</Label>
                <Input
                  id="curr-pw"
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-pw">New Password</Label>
                <Input
                  id="new-pw"
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
              <Button type="submit" size="sm">
                Update Password
              </Button>
              {passwordMsg && (
                <p className="text-xs text-emerald-400">{passwordMsg}</p>
              )}
              {passwordErr && (
                <p className="text-xs text-red-400">{passwordErr}</p>
              )}
            </form>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <ShieldCheck className="h-4 w-4 text-primary" />
            Platform Environment & Security Diagnostics
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 text-xs sm:grid-cols-3">
          <div className="rounded-md border p-3">
            <p className="text-muted-foreground">Database</p>
            <div className="mt-1">
              <Badge variant="default">
                {data?.diagnostics.databaseConnected ? "Connected" : "Unknown"}
              </Badge>
            </div>
          </div>
          <div className="rounded-md border p-3">
            <p className="text-muted-foreground">SMTP Mailer</p>
            <div className="mt-1">
              <Badge
                variant={
                  data?.diagnostics.smtpConfigured ? "default" : "warning"
                }
              >
                {data?.diagnostics.smtpConfigured
                  ? "Configured"
                  : "Missing Credentials"}
              </Badge>
            </div>
          </div>
          <div className="rounded-md border p-3">
            <p className="text-muted-foreground">Encryption & Session Keys</p>
            <div className="mt-1 flex gap-1.5">
              <Badge
                variant={
                  data?.diagnostics.encryptionKeyConfigured
                    ? "default"
                    : "destructive"
                }
              >
                ENCRYPTION_KEY
              </Badge>
              <Badge
                variant={
                  data?.diagnostics.sessionSecretConfigured
                    ? "default"
                    : "destructive"
                }
              >
                SESSION_SECRET
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <KeyRound className="h-4 w-4 text-muted-foreground" />
            Organization API Tokens
          </CardTitle>
          <CardDescription>
            Audit and revoke API tokens across all organizations.
          </CardDescription>
        </CardHeader>
        {!data || data.apiTokens.length === 0 ? (
          <div className="p-6 text-sm text-muted-foreground">
            No API tokens issued yet.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Token Name</TableHead>
                <TableHead>Organization</TableHead>
                <TableHead>Last Used</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.apiTokens.map((t) => (
                <TableRow key={t.id}>
                  <TableCell className="font-medium">{t.name}</TableCell>
                  <TableCell className="text-xs">
                    {t.organizationName}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {t.lastUsedAt
                      ? new Date(t.lastUsedAt).toLocaleString()
                      : "Never"}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {new Date(t.createdAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => revokeToken(t.id)}
                      className="h-7 px-2 text-xs hover:text-red-400"
                    >
                      <Trash2 className="mr-1 h-3.5 w-3.5" /> Revoke
                    </Button>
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
