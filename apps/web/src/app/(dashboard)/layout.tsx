"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { hasOrgPermission } from "@nigrani24x7/shared";
import {
  Activity,
  LayoutDashboard,
  Radio,
  AlertTriangle,
  Bell,
  BarChart3,
  Users,
  CreditCard,
  Settings,
  LogOut,
  Plus,
} from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import { useWorkspace, clearWorkspaceCache } from "@/lib/use-workspace";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/monitors", label: "Monitors", icon: Radio },
  { href: "/incidents", label: "Incidents", icon: AlertTriangle },
  { href: "/notifications", label: "Notifications", icon: Bell },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/team", label: "Team", icon: Users },
  { href: "/billing", label: "Billing", icon: CreditCard },
  { href: "/settings", label: "Settings", icon: Settings },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { loading, user, org } = useWorkspace();

  useEffect(() => {
    if (!loading && user?.systemRole === "super_admin") {
      router.replace("/admin");
    }
  }, [loading, user, router]);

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
          <Link href="/dashboard" className="flex items-center gap-2 px-2 py-1">
            <Activity className="h-5 w-5 text-primary" />
            <span className="font-semibold tracking-tight">Nigrani24x7</span>
          </Link>

          {org && (
            <div className="mt-4 rounded-lg border bg-background/60 px-3 py-2">
              <p className="truncate text-xs font-medium">{org.name}</p>
              <p className="truncate text-[11px] text-muted-foreground">
                {user?.email}
              </p>
            </div>
          )}

          {hasOrgPermission(org?.role, "monitor:write") && (
            <Link
              href="/monitors/new"
              className={cn(
                buttonVariants({ size: "sm" }),
                "mt-4 w-full justify-center"
              )}
            >
              <Plus className="h-4 w-4" /> New Monitor
            </Link>
          )}

          <nav className="mt-5 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active =
                pathname === item.href ||
                (item.href !== "/dashboard" && pathname.startsWith(item.href));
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
            Loading workspace...
          </div>
        ) : (
          <div className="mx-auto max-w-6xl">{children}</div>
        )}
      </main>
    </div>
  );
}
