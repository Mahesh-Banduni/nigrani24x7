"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  Activity,
  AlertTriangle,
  Bell,
  Building2,
  CreditCard,
  LogOut,
  Radio,
  Server,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import { useWorkspace, clearWorkspaceCache } from "@/lib/use-workspace";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

const ADMIN_NAV_ITEMS = [
  { href: "/admin", label: "Overview & Analytics", icon: Activity },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/organizations", label: "Organizations", icon: Building2 },
  { href: "/admin/monitors", label: "Monitors", icon: Radio },
  { href: "/admin/incidents", label: "Incidents", icon: AlertTriangle },
  { href: "/admin/billing", label: "Billing & Plans", icon: CreditCard },
  { href: "/admin/notifications", label: "Notifications & SMTP", icon: Bell },
  { href: "/admin/system", label: "System & Logs", icon: Server },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { loading, user } = useWorkspace();

  async function handleLogout() {
    clearWorkspaceCache();
    await Promise.allSettled([
      apiFetch("/api/v1/auth/logout", { method: "POST" }),
      signOut({ redirect: false }),
    ]);
    router.push("/login");
  }

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <aside className="flex w-60 flex-col justify-between border-r bg-card/40 p-4">
        <div>
          <Link href="/admin" className="flex items-center gap-2 px-2 py-1">
            <ShieldCheck className="h-5 w-5 text-primary" />
            <span className="font-semibold tracking-tight">Nigrani24x7</span>
          </Link>

          <div className="mt-4 rounded-lg border bg-background/60 px-3 py-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium">Platform Admin</p>
              <Badge variant="default" className="px-1.5 py-0 text-[10px]">
                Super
              </Badge>
            </div>
            {user && (
              <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                {user.email}
              </p>
            )}
          </div>

          <nav className="mt-5 space-y-1">
            {ADMIN_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors",
                    active
                      ? "bg-secondary font-medium text-foreground"
                      : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={handleLogout}
          className="justify-start text-muted-foreground"
        >
          <LogOut className="h-4 w-4" /> Sign out
        </Button>
      </aside>

      <main className="flex-1 overflow-y-auto p-8">
        {loading ? (
          <div className="text-sm text-muted-foreground">
            Loading admin console...
          </div>
        ) : user && user.systemRole !== "super_admin" ? (
          <Card className="mx-auto mt-12 max-w-md">
            <CardHeader>
              <div className="flex items-center gap-2 text-red-400">
                <ShieldAlert className="h-5 w-5" />
                <CardTitle>Super Admin Access Required</CardTitle>
              </div>
              <CardDescription>
                Your account ({user.email}) does not have platform-level
                super_admin privileges.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link
                href="/dashboard"
                className={buttonVariants({ size: "sm" })}
              >
                Return to Organization Dashboard
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="mx-auto max-w-6xl">{children}</div>
        )}
      </main>
    </div>
  );
}
