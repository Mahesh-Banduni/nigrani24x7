"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { PLANS } from "@nigrani24x7/shared";
import { apiFetch } from "@/lib/api-client";
import { useWorkspace } from "@/lib/use-workspace";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface OrgBillingDetails {
  usage: { monitors: number };
  subscription: {
    planCode: string;
    planName: string;
    maxMonitors: number;
    status: string;
    billingCycle: string;
  } | null;
}

export default function BillingPage() {
  const { org } = useWorkspace();
  const [details, setDetails] = useState<OrgBillingDetails | null>(null);
  const [annual, setAnnual] = useState(false);

  useEffect(() => {
    if (!org) return;
    apiFetch<OrgBillingDetails>(`/api/v1/orgs/${org.id}`)
      .then(setDetails)
      .catch(() => {});
  }, [org]);

  const currentPlanCode = details?.subscription?.planCode ?? "free";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Billing</h1>
          <p className="text-sm text-muted-foreground">
            Manage your Nigrani24x7 subscription and monitor quotas.
          </p>
        </div>

        <div className="inline-flex rounded-lg border bg-card p-1">
          <Button
            size="sm"
            variant={!annual ? "default" : "ghost"}
            onClick={() => setAnnual(false)}
          >
            Monthly
          </Button>
          <Button
            size="sm"
            variant={annual ? "default" : "ghost"}
            onClick={() => setAnnual(true)}
          >
            Annual (20% off)
          </Button>
        </div>
      </div>

      {details?.subscription && (
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <div>
                <CardDescription>Active Subscription</CardDescription>
                <CardTitle className="text-lg">
                  {details.subscription.planName} Plan
                </CardTitle>
              </div>
              <Badge>{details.subscription.status}</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Monitors used: {details.usage.monitors} /{" "}
              {details.subscription.maxMonitors}
            </p>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Object.values(PLANS).map((plan) => {
          const isCurrent = plan.code === currentPlanCode;
          const baseInr = Math.round(plan.priceInrPaise / 100);
          const displayPrice = annual ? Math.round(baseInr * 0.8) : baseInr;

          return (
            <Card
              key={plan.code}
              className={isCurrent ? "border-primary/60" : undefined}
            >
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">{plan.name}</CardTitle>
                  {isCurrent && <Badge>Current</Badge>}
                </div>
                <div className="pt-2">
                  <span className="text-2xl font-bold">
                    ₹{displayPrice.toLocaleString("en-IN")}
                  </span>
                  <span className="text-xs text-muted-foreground">/mo</span>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="space-y-2 text-xs text-muted-foreground">
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-primary" />
                    {plan.maxMonitors} monitors
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-primary" />
                    {plan.minIntervalSeconds / 60}m minimum interval
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-primary" />
                    {plan.historyDays}-day history
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-primary" />
                    {plan.maxMembers} team{" "}
                    {plan.maxMembers === 1 ? "member" : "members"}
                  </li>
                </ul>
                <Button
                  className="w-full"
                  size="sm"
                  variant={isCurrent ? "secondary" : "default"}
                  disabled={isCurrent}
                >
                  {isCurrent ? "Active Plan" : `Upgrade to ${plan.name}`}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
