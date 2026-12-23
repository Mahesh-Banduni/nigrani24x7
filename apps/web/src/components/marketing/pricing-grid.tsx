import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { PLANS, type PlanDefinition } from "@nigrani24x7/shared";

function planBullets(plan: PlanDefinition): string[] {
  const bullets = [
    `${plan.maxMonitors} monitors`,
    `${plan.minIntervalSeconds / 60}-minute check interval`,
    `${plan.historyDays}-day check history`,
    `Up to ${plan.maxMembers} team ${plan.maxMembers === 1 ? "member" : "members"}`,
  ];
  if (plan.features.apiAssertions) bullets.push("API response assertions");
  if (plan.features.webhooks) bullets.push("Signed webhook alerts");
  if (plan.features.statusPages) bullets.push("Public status pages");
  if (plan.features.multiProject) bullets.push("Multi-project workspaces");
  return bullets;
}

export function PricingGrid() {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {Object.values(PLANS).map((plan) => {
        const popular = plan.code === "pro";
        const free = plan.priceInrPaise === 0;
        return (
          <div
            key={plan.code}
            className={`relative flex flex-col rounded-2xl p-6 transition ${
              popular
                ? "border border-emerald-400/40 bg-gradient-to-b from-emerald-500/[0.10] to-[#0C1216] shadow-[0_24px_70px_-30px_rgba(16,185,129,0.45)]"
                : "border border-white/[0.08] bg-white/[0.025] hover:border-white/20"
            }`}
          >
            {popular && (
              <span className="absolute -top-3 left-6 rounded-full bg-emerald-400 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-950">
                Most popular
              </span>
            )}
            <div>
              <h3 className="text-lg font-semibold text-white">{plan.name}</h3>
              <div className="mt-4 flex items-baseline gap-1">
                <span className="text-3xl font-semibold tracking-tight text-white">
                  {free
                    ? "₹0"
                    : `₹${Math.round(plan.priceInrPaise / 100).toLocaleString("en-IN")}`}
                </span>
                <span className="text-sm text-zinc-500">/month</span>
              </div>
              <p className="mt-2 text-xs text-zinc-500">
                {free
                  ? "Everything you need to get started"
                  : "Billed monthly, cancel anytime"}
              </p>
              <ul className="mt-6 space-y-3">
                {planBullets(plan).map((bullet) => (
                  <li
                    key={bullet}
                    className="flex items-start gap-2.5 text-sm text-zinc-300"
                  >
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    {bullet}
                  </li>
                ))}
              </ul>
            </div>
            <Link
              href="/register"
              className={`mt-8 inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-medium transition ${
                popular
                  ? "bg-emerald-400 text-emerald-950 hover:bg-emerald-300"
                  : "border border-white/10 bg-white/[0.03] text-zinc-100 hover:border-white/25 hover:bg-white/[0.07]"
              }`}
            >
              {free ? "Start free" : `Choose ${plan.name}`}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        );
      })}
    </div>
  );
}
