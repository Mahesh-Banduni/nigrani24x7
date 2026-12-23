import type { Metadata } from "next";
import Link from "next/link";
import { Activity, ArrowRight, Lock, Radar, Zap } from "lucide-react";
import { FeatureIllustration } from "@/components/marketing/feature-illustration";
import { SectionHeading } from "@/components/marketing/section-heading";
import { CtaBanner } from "@/components/marketing/cta-banner";

export const metadata: Metadata = {
  title: "About Nigrani24x7 — Reliable Monitoring Without Bloat",
  description:
    "Why we built Nigrani24x7: dependable website, API, and cron monitoring for engineering teams who would rather ship than babysit dashboards.",
  alternates: {
    canonical: "/about",
  },
};

const VALUES = [
  {
    icon: Radar,
    title: "Signal over noise",
    description:
      "Two-strike failure detection, clear incident timelines, and recovery notices mean fewer meaningless pages and faster responses.",
  },
  {
    icon: Zap,
    title: "Fast to set up",
    description:
      "A URL, an API request, or a heartbeat token. No agents to install, no brittle config files, no week-long rollout.",
  },
  {
    icon: Lock,
    title: "Secure by default",
    description:
      "Protected credentials, safe check execution, and verified alerts are built into the product from day one — not bolted on as extras.",
  },
];

export default function AboutPage() {
  return (
    <>
      <section className="relative overflow-hidden border-b border-white/[0.06]">
        <div className="pointer-events-none absolute inset-0 soft-grid opacity-50" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px] emerald-radial" />
        <div className="marketing-container relative py-20 sm:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <span className="marketing-eyebrow">About Nigrani24x7</span>
            <h1 className="marketing-h1 mt-6">
              Monitoring should be{" "}
              <span className="gradient-text">quiet until it matters.</span>
            </h1>
            <p className="marketing-muted mx-auto mt-5 max-w-2xl">
              We built Nigrani24x7 for teams who want to know about outages
              first — not from a customer support ticket — without inheriting
              the complexity of legacy observability suites.
            </p>
          </div>
          <div className="mx-auto mt-14 max-w-5xl">
            <FeatureIllustration
              src="/images/about-observability.svg"
              alt="Layered observability illustration for websites, APIs and scheduled jobs"
              aspect="aspect-[1200/720]"
              priority
            />
          </div>
        </div>
      </section>

      <section className="marketing-container py-20 sm:py-28">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <div>
            <SectionHeading
              eyebrow="Our approach"
              title="One workspace, all the signals"
              description="Websites, REST APIs, and scheduled jobs fail in different ways, but your team shouldn't need three tools to understand what broke. Nigrani24x7 brings checks, incidents, delivery logs, and public status into a single calm interface."
              align="left"
            />
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/features" className="btn-primary">
                See the features <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/contact" className="btn-secondary">
                Talk to us
              </Link>
            </div>
          </div>
          <FeatureIllustration
            src="/images/status-uptime.svg"
            scene="workspace-overview"
            alt="Interactive 3D unified workspace overview combining websites, APIs, cron heartbeats, and incidents"
            aspect="aspect-[1200/660]"
          />
        </div>
      </section>

      <section className="border-y border-white/[0.06] bg-[#090C10] py-20 sm:py-24">
        <div className="marketing-container">
          <SectionHeading
            eyebrow="What we believe"
            title="Principles behind the product"
          />
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {VALUES.map((value) => {
              const Icon = value.icon;
              return (
                <div key={value.title} className="surface-card p-7">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-400/10 text-emerald-400">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-5 text-lg font-semibold text-white">
                    {value.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-zinc-400">
                    {value.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="marketing-container py-20 text-center">
        <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-400/25 bg-emerald-400/10 text-emerald-400">
          <Activity className="h-6 w-6" />
        </div>
        <p className="mx-auto mt-6 max-w-2xl text-2xl font-medium tracking-[-0.03em] text-white sm:text-3xl">
          “Know before your customers do” isn&apos;t a slogan — it&apos;s the
          entire reason this product exists.
        </p>
      </section>

      <CtaBanner />
    </>
  );
}
