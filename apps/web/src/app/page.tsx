import Link from "next/link";
import { Activity, Globe, Server, Clock, Check, ArrowRight } from "lucide-react";
import { PLANS } from "@nigrani24x7/shared";

export default function LandingPage() {
  const plansList = Object.values(PLANS);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50">
      <header className="border-b border-zinc-800/80 bg-zinc-950/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2 font-semibold">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
              <Activity className="h-4 w-4" />
            </span>
            <span className="text-lg tracking-tight">Nigrani24x7</span>
          </Link>
          <nav className="flex items-center gap-4 text-sm">
            <a href="#features" className="text-zinc-400 hover:text-zinc-100">
              Features
            </a>
            <a href="#pricing" className="text-zinc-400 hover:text-zinc-100">
              Pricing
            </a>
            <Link
              href="/login"
              className="rounded-md px-3 py-1.5 text-zinc-300 hover:text-white"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="rounded-md bg-emerald-500 px-3.5 py-1.5 font-medium text-zinc-950 hover:bg-emerald-400"
            >
              Start free
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-5xl px-6 py-20 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
            Website, API & Cron Monitoring
          </div>
          <h1 className="mt-6 text-4xl font-bold tracking-tight sm:text-6xl">
            Know before your customers do.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-zinc-400">
            Monitor websites, REST APIs, and scheduled cron jobs from one clean
            dashboard. Get instant downtime and recovery alerts without
            enterprise bloat.
          </p>
          <div className="mt-8 flex items-center justify-center gap-4">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-emerald-400"
            >
              Add your first monitor <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/login"
              className="rounded-lg border border-zinc-800 px-5 py-2.5 text-sm font-medium text-zinc-200 hover:border-zinc-700 hover:bg-zinc-900"
            >
              Open dashboard
            </Link>
          </div>
        </section>

        <section
          id="features"
          className="mx-auto grid max-w-6xl gap-6 px-6 py-12 md:grid-cols-3"
        >
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6">
            <Globe className="h-6 w-6 text-emerald-400" />
            <h2 className="mt-4 text-lg font-semibold">Website Monitoring</h2>
            <p className="mt-2 text-sm text-zinc-400">
              HTTP/HTTPS availability checks, status codes, response latency,
              and two-strike failure detection to eliminate false positives.
            </p>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6">
            <Server className="h-6 w-6 text-sky-400" />
            <h2 className="mt-4 text-lg font-semibold">API Monitoring</h2>
            <p className="mt-2 text-sm text-zinc-400">
              Test GET and POST endpoints with custom headers, JSON payloads,
              and AES-GCM encrypted Bearer tokens or API keys.
            </p>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6">
            <Clock className="h-6 w-6 text-amber-400" />
            <h2 className="mt-4 text-lg font-semibold">Cron Heartbeats</h2>
            <p className="mt-2 text-sm text-zinc-400">
              Generate a unique heartbeat URL for any scheduled job and get
              alerted automatically if a run misses its grace period.
            </p>
          </div>
        </section>

        <section id="pricing" className="mx-auto max-w-6xl px-6 py-16">
          <h2 className="text-center text-3xl font-bold tracking-tight">
            Simple, predictable pricing
          </h2>
          <p className="mt-2 text-center text-sm text-zinc-400">
            Start free with 5 monitors. Upgrade as your infrastructure grows.
          </p>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {plansList.map((plan) => (
              <div
                key={plan.code}
                className="flex flex-col justify-between rounded-xl border border-zinc-800 bg-zinc-900/60 p-6"
              >
                <div>
                  <h3 className="text-lg font-semibold">{plan.name}</h3>
                  <div className="mt-3 flex items-baseline gap-1">
                    <span className="text-3xl font-bold">
                      ₹{Math.round(plan.priceInrPaise / 100).toLocaleString("en-IN")}
                    </span>
                    <span className="text-xs text-zinc-400">/month</span>
                  </div>
                  <ul className="mt-6 space-y-2.5 text-sm text-zinc-300">
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-emerald-400" />
                      {plan.maxMonitors} monitors
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-emerald-400" />
                      {plan.minIntervalSeconds / 60}-minute check interval
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-emerald-400" />
                      {plan.historyDays}-day check history
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-emerald-400" />
                      Up to {plan.maxMembers} team{" "}
                      {plan.maxMembers === 1 ? "member" : "members"}
                    </li>
                  </ul>
                </div>
                <Link
                  href="/register"
                  className="mt-6 block rounded-lg border border-zinc-700 py-2 text-center text-sm font-medium hover:bg-zinc-800"
                >
                  Get started
                </Link>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
