import type { Metadata } from "next";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BellRing,
  Check,
  Clock,
  Globe,
  Radio,
  ShieldCheck,
  Server,
  Sparkles,
} from "lucide-react";
import { PLANS } from "@nigrani24x7/shared";
import { FeatureIllustration } from "@/components/marketing/feature-illustration";
import { SectionHeading } from "@/components/marketing/section-heading";
import { PricingGrid } from "@/components/marketing/pricing-grid";
import { CtaBanner } from "@/components/marketing/cta-banner";
import { JsonLd } from "@/components/seo/json-ld";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site-config";

export const metadata: Metadata = {
  title: {
    absolute: `Website, API & Cron Monitoring for Teams | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  alternates: {
    canonical: "/",
  },
};

const SOFTWARE_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: SITE_NAME,
  applicationCategory: "DeveloperApplication",
  operatingSystem: "Web",
  url: SITE_URL,
  description: SITE_DESCRIPTION,
  offers: Object.values(PLANS).map((plan) => ({
    "@type": "Offer",
    name: plan.name,
    price: String(Math.round(plan.priceInrPaise / 100)),
    priceCurrency: "INR",
    url: `${SITE_URL}/pricing`,
  })),
};

const FEATURES = [
  {
    icon: Globe,
    color: "text-emerald-400",
    title: "Website monitoring",
    description:
      "HTTP/HTTPS checks, status code validation, and response-time tracking with two-strike failure detection to eliminate false alarms.",
  },
  {
    icon: Server,
    color: "text-sky-400",
    title: "API monitoring",
    description:
      "Test GET and POST endpoints with custom headers and JSON payloads while keeping your credentials protected.",
  },
  {
    icon: Clock,
    color: "text-amber-400",
    title: "Cron heartbeats",
    description:
      "Give every scheduled job a unique heartbeat URL and know the moment a run misses its grace period.",
  },
  {
    icon: BellRing,
    color: "text-rose-400",
    title: "Instant incident alerts",
    description:
      "Reliable email and signed notification delivery with automatic retries and recovery notices.",
  },
  {
    icon: Radio,
    color: "text-teal-400",
    title: "Public status pages",
    description:
      "Share a clean, branded status site on your own domain so customers see live uptime and incident updates.",
  },
  {
    icon: ShieldCheck,
    color: "text-violet-400",
    title: "Built-in request protection",
    description:
      "Every check runs with strict safety guardrails so your monitoring stays reliable and isolated.",
  },
];

const METRICS = [
  { value: "24/7", label: "Scheduled checks" },
  { value: "1 min", label: "Fastest check interval" },
  { value: "3-in-1", label: "Sites, APIs & cron jobs" },
  { value: "99.9%", label: "Alert delivery focus" },
];

const STEPS = [
  {
    number: "01",
    title: "Add a monitor",
    description:
      "Paste a URL, configure an API request, or copy a heartbeat token into your cron job. Setup takes under a minute.",
  },
  {
    number: "02",
    title: "Choose your alerts",
    description:
      "Get notified by email or signed webhooks the moment an incident opens — and again when it recovers.",
  },
  {
    number: "03",
    title: "Share your status",
    description:
      "Publish a public status page on your domain so support and customers have a single source of truth.",
  },
];

const QUOTES = [
  {
    quote:
      "We used to learn about outages from support tickets. Now our team sees the incident before the first email arrives.",
    role: "Engineering Lead",
    company: "B2B SaaS platform",
  },
  {
    quote:
      "Heartbeat monitoring caught a stalled nightly job that silent retries had hidden for weeks. Worth it on day one.",
    role: "Platform Engineer",
    company: "Fintech startup",
  },
  {
    quote:
      "The status page looks like part of our own product. Customers stopped asking 'is it just me?' during incidents.",
    role: "Head of Operations",
    company: "Digital agency",
  },
];

export default function HomePage() {
  return (
    <>
      <JsonLd data={SOFTWARE_SCHEMA} />
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-white/[0.06]">
        <div className="pointer-events-none absolute inset-0 soft-grid opacity-60" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[620px] emerald-radial" />
        <div className="marketing-container relative pt-16 pb-20 sm:pt-24 sm:pb-28">
          <div className="mx-auto max-w-3xl text-center">
            <span className="marketing-eyebrow">
              <Sparkles className="h-3.5 w-3.5" />
              Website, API &amp; Cron Monitoring
            </span>
            <h1 className="marketing-h1 mt-7">
              Know before your <span className="gradient-text">customers do.</span>
            </h1>
            <p className="marketing-muted mx-auto mt-6 max-w-2xl">
              One clean dashboard for uptime, API health, and scheduled jobs.
              Catch incidents in seconds, alert the right people, and keep your
              customers informed — without enterprise bloat.
            </p>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
              <Link href="/register" className="btn-primary">
                Start monitoring free <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/features" className="btn-secondary">
                Explore the platform
              </Link>
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-zinc-500">
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-emerald-400" /> 5 free monitors
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-emerald-400" /> No credit card
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-emerald-400" /> Setup in 60 seconds
              </span>
            </div>
          </div>

          {/* Hero visual */}
          <div className="relative mx-auto mt-14 max-w-5xl">
            <div className="pointer-events-none absolute -inset-x-8 -top-8 bottom-8 rounded-[32px] bg-emerald-500/10 blur-3xl" />
            <div className="relative rounded-[22px] border border-white/[0.1] bg-[#0A1015] p-2 shadow-[0_40px_120px_-40px_rgba(16,185,129,0.3)]">
              <FeatureIllustration
                src="/images/hero-dashboard.svg"
                alt="Nigrani24x7 dashboard preview with uptime charts, response times, monitor list and incident feed"
                aspect="aspect-[1200/760]"
                priority
                className="border-0 shadow-none"
              />
            </div>
            <div className="absolute -bottom-5 left-4 hidden items-center gap-2.5 rounded-xl border border-emerald-400/30 bg-[#0C1A16]/95 px-4 py-2.5 text-xs text-emerald-200 shadow-xl backdrop-blur sm:inline-flex">
              <Activity className="h-4 w-4 text-emerald-400" />
              <span className="font-medium">All systems operational</span>
              <span className="text-emerald-400/60">·</span>
              <span className="text-zinc-400">Checked 12s ago</span>
            </div>
          </div>
        </div>
      </section>

      {/* Metrics */}
      <section className="border-b border-white/[0.06] bg-[#090C10]">
        <div className="marketing-container grid grid-cols-2 gap-6 py-10 sm:grid-cols-4">
          {METRICS.map((metric) => (
            <div key={metric.label} className="text-center">
              <p className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                {metric.value}
              </p>
              <p className="mt-1 text-xs text-zinc-500 sm:text-sm">{metric.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Feature bento */}
      <section className="marketing-container py-20 sm:py-28">
        <SectionHeading
          eyebrow="Everything you need"
          title="Monitoring that stays out of your way"
          description="Purpose-built checks, dependable alerting, and security defaults — packaged in a workspace your whole team can read at a glance."
        />
        <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <div key={feature.title} className="surface-card p-6 sm:p-7">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04]">
                  <Icon className={`h-5 w-5 ${feature.color}`} />
                </div>
                <h3 className="mt-5 text-base font-semibold text-white">
                  {feature.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-zinc-400">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Showcase 1 — Global network */}
      <section className="border-y border-white/[0.06] bg-[#090C10]">
        <div className="marketing-container grid items-center gap-12 py-20 lg:grid-cols-2 lg:gap-16 lg:py-28">
          <div>
            <SectionHeading
              eyebrow="Availability"
              title="See every second of uptime, in one timeline"
              description="Track status codes, latency trends, and historical uptime bars for every target. Two-consecutive-failure detection filters out transient blips so your team only responds to real incidents."
              align="left"
            />
            <ul className="mt-8 space-y-3.5">
              {[
                "HTTP/HTTPS checks with status-code validation",
                "Response latency graphs and 30-day uptime history",
                "Incident start, duration, and automatic resolution",
              ].map((point) => (
                <li key={point} className="flex items-start gap-3 text-sm text-zinc-300">
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-400/10 text-emerald-400">
                    <Check className="h-3 w-3" />
                  </span>
                  {point}
                </li>
              ))}
            </ul>
            <Link
              href="/features#websites"
              className="mt-8 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-300 hover:text-emerald-200"
            >
              Explore website monitoring <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <FeatureIllustration
            src="/images/global-network.svg"
            alt="Global monitoring network illustration with glowing regional check points"
            aspect="aspect-[1200/720]"
          />
        </div>
      </section>

      {/* Showcase 2 — Alerts */}
      <section className="marketing-container py-20 lg:py-28">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <FeatureIllustration
            src="/images/incident-alerts.svg"
            alt="Incident email, webhook and recovery notifications illustration"
            aspect="aspect-[1200/720]"
            className="order-2 lg:order-1"
          />
          <div className="order-1 lg:order-2">
            <SectionHeading
              eyebrow="Incident response"
              title="Alerts that actually reach your team"
              description="Every incident triggers reliable, retried alert delivery — so notifications reach your team instead of getting lost."
              align="left"
            />
            <ul className="mt-8 space-y-3.5">
              {[
                "Email alerts with instant recovery notices",
                "Verified notification deliveries for your workflows",
                "Automatic retries on temporary delivery failures",
              ].map((point) => (
                <li key={point} className="flex items-start gap-3 text-sm text-zinc-300">
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-400/10 text-emerald-400">
                    <Check className="h-3 w-3" />
                  </span>
                  {point}
                </li>
              ))}
            </ul>
            <Link
              href="/features#alerts"
              className="mt-8 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-300 hover:text-emerald-200"
            >
              See how alerting works <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Showcase 3 — Heartbeats */}
      <section className="border-y border-white/[0.06] bg-[#090C10]">
        <div className="marketing-container grid items-center gap-12 py-20 lg:grid-cols-2 lg:gap-16 lg:py-28">
          <div>
            <SectionHeading
              eyebrow="Scheduled jobs"
              title="Cron jobs, finally accounted for"
              description="A silent failed cron job can break checkout, billing, or reporting for days. Add one line to your job to ping a unique heartbeat URL and get alerted when a run is missed."
              align="left"
            />
            <ul className="mt-8 space-y-3.5">
              {[
                "High-entropy per-monitor heartbeat endpoints",
                "Configurable interval and grace period",
                "Missed-run detection and recovery tracking",
              ].map((point) => (
                <li key={point} className="flex items-start gap-3 text-sm text-zinc-300">
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-400/10 text-emerald-400">
                    <Check className="h-3 w-3" />
                  </span>
                  {point}
                </li>
              ))}
            </ul>
            <Link
              href="/features#heartbeats"
              className="mt-8 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-300 hover:text-emerald-200"
            >
              Explore cron heartbeats <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <FeatureIllustration
            src="/images/heartbeat-timeline.svg"
            alt="Cron heartbeat waveform and checkpoint timeline illustration"
            aspect="aspect-[1200/720]"
          />
        </div>
      </section>

      {/* How it works */}
      <section className="marketing-container py-20 sm:py-28">
        <SectionHeading
          eyebrow="Get started"
          title="From zero to monitored in three steps"
          description="No agents, no complex setup, no YAML sprawl. Just add a target and let the scheduler do the rest."
        />
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {STEPS.map((step) => (
            <div key={step.number} className="surface-card relative p-7">
              <span className="text-xs font-semibold tracking-[0.2em] text-emerald-400">
                {step.number}
              </span>
              <h3 className="mt-4 text-lg font-semibold text-white">{step.title}</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-zinc-400">
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Role-based quotes */}
      <section className="border-y border-white/[0.06] bg-[#090C10]">
        <div className="marketing-container py-20">
          <SectionHeading
            eyebrow="Why teams switch"
            title="Built for people who get paged"
          />
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {QUOTES.map((item) => (
              <figure key={item.role} className="surface-card flex flex-col p-7">
                <span className="text-2xl leading-none text-emerald-400">“</span>
                <blockquote className="mt-3 flex-1 text-sm leading-relaxed text-zinc-300">
                  {item.quote}
                </blockquote>
                <figcaption className="mt-6 border-t border-white/[0.07] pt-4">
                  <p className="text-sm font-medium text-white">{item.role}</p>
                  <p className="text-xs text-zinc-500">{item.company}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="marketing-container py-20 sm:py-28">
        <SectionHeading
          eyebrow="Pricing"
          title="Simple, predictable pricing"
          description="Start free with 5 monitors. Upgrade only when your infrastructure grows — no hidden per-check fees."
        />
        <div className="mt-12">
          <PricingGrid />
        </div>
        <div className="mt-8 text-center">
          <Link
            href="/pricing"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-300 hover:text-emerald-200"
          >
            Compare all plans and features <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <CtaBanner />
    </>
  );
}
