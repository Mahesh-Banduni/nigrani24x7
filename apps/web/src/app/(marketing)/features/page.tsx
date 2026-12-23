import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  Check,
  Clock,
  Globe,
  Radio,
  Server,
  ShieldCheck,
} from "lucide-react";
import { FeatureIllustration } from "@/components/marketing/feature-illustration";
import { SectionHeading } from "@/components/marketing/section-heading";
import { CtaBanner } from "@/components/marketing/cta-banner";

export const metadata: Metadata = {
  title: "Features: Uptime, API, Cron Heartbeats & Status Pages",
  description:
    "Explore HTTP/HTTPS website checks, authenticated REST API monitoring, cron heartbeat URLs, signed webhook alerts, and branded public status pages.",
  alternates: {
    canonical: "/features",
  },
};

const CAPABILITIES: Array<[string, boolean, boolean, boolean]> = [
  ["HTTP/HTTPS availability & status codes", true, true, true],
  ["Response-time tracking & uptime bars", true, true, true],
  ["GET / POST API checks with JSON payloads", true, true, true],
  ["Protected Bearer tokens & access keys", false, true, true],
  ["Cron heartbeat URLs & grace periods", true, true, true],
  ["Email incident & recovery alerts", true, true, true],
  ["Verified alert notifications", false, false, true],
  ["Public status pages on custom domains", false, false, true],
  ["Multi-project workspaces & team roles", false, false, true],
];

export default function FeaturesPage() {
  return (
    <>
      <section className="relative overflow-hidden border-b border-white/[0.06]">
        <div className="pointer-events-none absolute inset-0 soft-grid opacity-50" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px] emerald-radial" />
        <div className="marketing-container relative py-20 sm:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <span className="marketing-eyebrow">Platform capabilities</span>
            <h1 className="marketing-h1 mt-6">
              Every signal you need to{" "}
              <span className="gradient-text">stay ahead of downtime.</span>
            </h1>
            <p className="marketing-muted mx-auto mt-5 max-w-2xl">
              From a single public endpoint to a fleet of internal APIs and
              scheduled jobs, Nigrani24x7 gives you one dependable source of
              truth for operational health.
            </p>
          </div>
          <div className="mx-auto mt-14 max-w-5xl">
            <FeatureIllustration
              src="/images/hero-dashboard.svg"
              alt="Nigrani24x7 monitoring dashboard showing live uptime and incident panels"
              aspect="aspect-[1200/760]"
              priority
            />
          </div>
        </div>
      </section>

      {/* Websites & APIs */}
      <section id="websites" className="marketing-container py-20 lg:py-24">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <div>
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-400/10 text-emerald-400">
              <Globe className="h-5 w-5" />
            </span>
            <h2 className="mt-6 text-3xl font-semibold tracking-[-0.035em] text-white">
              Website &amp; API checks
            </h2>
            <p className="mt-4 text-base leading-relaxed text-zinc-400">
              Scheduled HTTP/HTTPS probes validate status codes, follow safe
              redirects, and record latency on every run. Two consecutive
              failures are required before an incident opens, keeping alert
              fatigue low.
            </p>
            <ul className="mt-7 grid gap-3 sm:grid-cols-2">
              {[
                "Configurable check intervals",
                "Custom headers & JSON bodies",
                "Two-strike incident detection",
                "Fast, lightweight response checks",
              ].map((item) => (
                <li key={item} className="flex items-center gap-2 text-sm text-zinc-300">
                  <Check className="h-4 w-4 shrink-0 text-emerald-400" /> {item}
                </li>
              ))}
            </ul>
          </div>
          <FeatureIllustration
            src="/images/global-network.svg"
            scene="api-checks"
            alt="Interactive 3D request inspector showing protected headers and status code distribution"
            aspect="aspect-[1200/720]"
          />
        </div>

        <div id="apis" className="mt-16 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-3">
            <Server className="h-5 w-5 text-sky-400" />
            <h3 className="text-lg font-semibold text-white">Protected credentials</h3>
          </div>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-zinc-400">
            Access tokens and keys are kept private and protected at all times,
            used solely when checking the endpoints you configure. Built-in
            safety guardrails help ensure every check runs reliably.
          </p>
        </div>
      </section>

      {/* Alerts */}
      <section
        id="alerts"
        className="border-y border-white/[0.06] bg-[#090C10]"
      >
        <div className="marketing-container grid items-center gap-12 py-20 lg:grid-cols-2 lg:gap-16 lg:py-24">
          <FeatureIllustration
            src="/images/incident-alerts.svg"
            scene="alert-outbox"
            alt="Interactive 3D alert delivery log showing email and notification retries"
            aspect="aspect-[1200/720]"
          />
          <div>
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-amber-400/20 bg-amber-400/10 text-amber-400">
              <BellRing className="h-5 w-5" />
            </span>
            <h2 className="mt-6 text-3xl font-semibold tracking-[-0.035em] text-white">
              Incident &amp; alert delivery
            </h2>
            <p className="mt-4 text-base leading-relaxed text-zinc-400">
              Every incident triggers reliable, retried notifications so your
              team stays informed even during temporary delivery delays.
            </p>
            <ul className="mt-7 space-y-3">
              {[
                "Instant email notifications",
                "Verified notification deliveries for your workflows",
                "Automatic resolution & recovery messages",
              ].map((item) => (
                <li key={item} className="flex items-center gap-2 text-sm text-zinc-300">
                  <Check className="h-4 w-4 shrink-0 text-emerald-400" /> {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Cron heartbeats */}
      <section id="heartbeats" className="marketing-container py-20 lg:py-24">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <div>
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-amber-400/20 bg-amber-400/10 text-amber-400">
              <Clock className="h-5 w-5" />
            </span>
            <h2 className="mt-6 text-3xl font-semibold tracking-[-0.035em] text-white">
              Cron heartbeat monitoring
            </h2>
            <p className="mt-4 text-base leading-relaxed text-zinc-400">
              Each cron monitor gets a unique high-entropy URL. Ping it at the
              end of your scheduled job; if no ping arrives within the expected
              interval plus grace period, Nigrani24x7 opens a missed-job
              incident automatically.
            </p>
            <div className="mt-7 rounded-xl border border-white/[0.08] bg-[#0A0F14] p-4 font-mono text-xs text-emerald-300">
              curl -fsS https://nigrani24x7.com/heartbeat/&lt;your-token&gt;
            </div>
          </div>
          <FeatureIllustration
            src="/images/heartbeat-timeline.svg"
            scene="cron-scheduler"
            alt="Interactive 3D scheduled job heartbeat matrix showing on-time and grace-period jobs"
            aspect="aspect-[1200/720]"
          />
        </div>
      </section>

      {/* Status pages & security */}
      <section className="border-y border-white/[0.06] bg-[#090C10]">
        <div className="marketing-container grid items-center gap-12 py-20 lg:grid-cols-2 lg:gap-16 lg:py-24">
          <FeatureIllustration
            src="/images/status-uptime.svg"
            alt="Public status page showing all systems operational and uptime history"
            aspect="aspect-[1200/560]"
          />
          <div>
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-teal-400/20 bg-teal-400/10 text-teal-400">
              <Radio className="h-5 w-5" />
            </span>
            <h2 id="status-pages" className="mt-6 text-3xl font-semibold tracking-[-0.035em] text-white">
              Public status pages
            </h2>
            <p className="mt-4 text-base leading-relaxed text-zinc-400">
              Publish a fast, readable status site on your own domain. Show
              component-level uptime bars, active incidents, and a resolved
              incident timeline — so customers never have to guess.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/sites/status.nigrani24x7.com" className="btn-secondary">
                View a sample status page <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Capability matrix */}
      <section className="marketing-container py-20 lg:py-24">
        <SectionHeading
          eyebrow="Plan comparison"
          title="Pick the right level of coverage"
          description="Every plan includes reliable check scheduling and incident history. Advanced delivery and status pages unlock as you grow."
        />
        <div className="mt-12 overflow-x-auto rounded-2xl border border-white/[0.08] bg-white/[0.02]">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-white/[0.08] text-xs uppercase tracking-[0.12em] text-zinc-500">
                <th className="px-6 py-4 font-medium">Capability</th>
                <th className="px-6 py-4 font-medium">Free</th>
                <th className="px-6 py-4 font-medium">Starter</th>
                <th className="px-6 py-4 font-medium">Pro &amp; Business</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {CAPABILITIES.map(([label, free, starter, advanced]) => (
                <tr key={label}>
                  <td className="px-6 py-4 text-zinc-200">{label}</td>
                  <td className="px-6 py-4">
                    {free ? (
                      <Check className="h-4 w-4 text-emerald-400" />
                    ) : (
                      <span className="text-zinc-600">—</span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    {starter ? (
                      <Check className="h-4 w-4 text-emerald-400" />
                    ) : (
                      <span className="text-zinc-600">—</span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    {advanced ? (
                      <Check className="h-4 w-4 text-emerald-400" />
                    ) : (
                      <span className="text-zinc-600">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-5 flex items-center gap-2 text-xs text-zinc-500">
          <ShieldCheck className="h-4 w-4 text-emerald-500" />
          Built-in privacy and credential protection on all plans.
        </p>
      </section>

      <CtaBanner />
    </>
  );
}
