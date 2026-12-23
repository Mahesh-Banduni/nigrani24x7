import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Gauge, ShieldCheck, Timer } from "lucide-react";
import { getPublicSite } from "@/lib/public-site";
import { StatusHeader, StatusFooter } from "@/components/status/status-header";
import { UptimeBar } from "@/components/status/uptime-bar";
import { IncidentTimeline } from "@/components/status/incident-timeline";
import { SubscribeForm } from "@/components/status/subscribe-form";
import { FeatureIllustration } from "@/components/marketing/feature-illustration";

type PageParams = { params: Promise<{ domain: string }> };

export async function generateMetadata({ params }: PageParams): Promise<Metadata> {
  const { domain } = await params;
  const decoded = decodeURIComponent(domain);
  const site = getPublicSite(decoded);
  return {
    title: `${site.organization} Status`,
    description: `Live availability, uptime history, and incident updates for ${site.domain}.`,
    alternates: {
      canonical: `https://${site.domain}`,
    },
    robots: site.isDemo
      ? { index: false, follow: true }
      : { index: true, follow: true },
  };
}

export default async function PublicSiteOverviewPage({ params }: PageParams) {
  const { domain: rawDomain } = await params;
  const domain = decodeURIComponent(rawDomain);
  const site = getPublicSite(domain);

  return (
    <>
      <StatusHeader domain={domain} organization={site.organization} />

      <main className="flex-1">
        <section className="relative overflow-hidden border-b border-white/[0.06]">
          <div className="pointer-events-none absolute inset-0 soft-grid opacity-40" />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[480px] emerald-radial" />
          <div className="marketing-container relative py-16 sm:py-20">
            <div className="mx-auto max-w-3xl text-center">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs text-zinc-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                {site.domain}
              </div>
              <h1 className="mt-5 text-3xl font-semibold tracking-[-0.035em] text-white sm:text-5xl">
                {site.organization} <span className="gradient-text">Status</span>
              </h1>
              <p className="mt-3 text-base text-zinc-400">{site.tagline}</p>

              <div className="mt-9 rounded-2xl border border-emerald-400/30 bg-[#0C1A15] px-6 py-5 shadow-[0_20px_70px_-30px_rgba(16,185,129,0.45)]">
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <CheckCircle2 className="h-6 w-6 text-emerald-400" />
                  <span className="text-lg font-semibold text-emerald-100 sm:text-xl">
                    All Systems Operational
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-emerald-300/70">
                  {site.checkedLabel}
                </p>
              </div>

              {site.isDemo && (
                <p className="mt-4 text-xs text-zinc-600">
                  Preview status page · sample data shown until live monitoring is connected
                </p>
              )}
            </div>

            <div className="mx-auto mt-12 grid max-w-3xl grid-cols-2 gap-4 sm:grid-cols-4">
              {[
                {
                  icon: ShieldCheck,
                  label: "Overall uptime",
                  value: site.overallUptime,
                },
                {
                  icon: Timer,
                  label: "Avg. response",
                  value: `${site.avgLatencyMs} ms`,
                },
                {
                  icon: Gauge,
                  label: "Monitors",
                  value: String(site.monitors.length),
                },
                {
                  icon: CheckCircle2,
                  label: "Active incidents",
                  value: "0",
                },
              ].map((metric) => {
                const Icon = metric.icon;
                return (
                  <div
                    key={metric.label}
                    className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-4 text-center"
                  >
                    <Icon className="mx-auto h-4 w-4 text-emerald-400" />
                    <p className="mt-2.5 text-xl font-semibold text-white">
                      {metric.value}
                    </p>
                    <p className="mt-0.5 text-[11px] text-zinc-500">
                      {metric.label}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="marketing-container py-16">
          <div className="grid items-center gap-10 lg:grid-cols-[1fr_1.1fr]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-400">
                Component health
              </p>
              <h2 className="mt-3 text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl">
                {site.daysTracked}-day uptime at a glance
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-zinc-400">
                Each bar represents a day of scheduled checks. Green means every
                check passed; amber marks a degraded period with an associated
                incident update.
              </p>
              <div className="mt-6 flex items-center gap-5 text-xs text-zinc-500">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-emerald-400/85" /> Operational
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" /> Degraded
                </span>
              </div>
            </div>
            <FeatureIllustration
              src="/images/status-uptime.svg"
              alt="Status overview showing all systems operational and uptime bars"
              aspect="aspect-[1200/560]"
            />
          </div>

          <div className="mt-12 divide-y divide-white/[0.07] rounded-2xl border border-white/[0.08] bg-white/[0.02]">
            {site.monitors.map((monitor) => (
              <div
                key={monitor.id}
                className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"
              >
                <div className="min-w-[220px]">
                  <div className="flex items-center gap-2.5">
                    <span className="h-2 w-2 rounded-full bg-emerald-400" />
                    <h3 className="text-sm font-medium text-white">
                      {monitor.name}
                    </h3>
                  </div>
                  <p className="mt-1 pl-[18px] text-xs text-zinc-500">
                    {monitor.kind} · {monitor.uptimePercent}% uptime
                    {monitor.avgLatencyMs > 0 && ` · ${monitor.avgLatencyMs} ms avg`}
                  </p>
                </div>
                <div className="w-full sm:max-w-md">
                  <UptimeBar history={monitor.history} label={monitor.name} />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="border-y border-white/[0.06] bg-[#090C10] py-16">
          <div className="marketing-container">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-400">
                  Incident history
                </p>
                <h2 className="mt-3 text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl">
                  Recent updates
                </h2>
              </div>
              <Link
                href={`/sites/${domain}/incidents`}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-300 hover:text-emerald-200"
              >
                Full incident history <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="mt-8">
              <IncidentTimeline incidents={site.incidents.slice(0, 2)} />
            </div>
          </div>
        </section>

        <section className="marketing-container py-16">
          <SubscribeForm domain={domain} />
        </section>
      </main>

      <StatusFooter organization={site.organization} />
    </>
  );
}
