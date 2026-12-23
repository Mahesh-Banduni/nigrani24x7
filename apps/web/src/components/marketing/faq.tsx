import { ChevronDown } from "lucide-react";

export const FAQS = [
  {
    q: "What can I monitor with Nigrani24x7?",
    a: "Websites (availability, status codes, and latency), APIs (with custom headers, payloads, and protected credentials), and scheduled cron jobs through unique heartbeat URLs.",
  },
  {
    q: "How do you avoid false downtime alerts?",
    a: "Website checks use two-consecutive-failure incident detection, so a single transient timeout never wakes your team. Recovery is recorded only after a successful check.",
  },
  {
    q: "How fast will I know when something breaks?",
    a: "Alerts are delivered promptly via email and verified notifications, with automatic retries whenever a temporary delivery delay occurs.",
  },
  {
    q: "Are my credentials safe?",
    a: "Yes. Your tokens and access keys are kept private and protected at all times, and check execution runs with strict safety guardrails.",
  },
  {
    q: "Can I share a public status page with my customers?",
    a: "Public status pages are included on Pro and Business plans. Point a custom domain at your status site to show live monitor health and incident updates under your own brand.",
  },
  {
    q: "Is there a free plan?",
    a: "Yes. The Free plan includes 5 monitors, 5-minute check intervals, and 7 days of check history — no credit card required.",
  },
];

export function Faq() {
  return (
    <div className="mx-auto max-w-3xl divide-y divide-white/[0.08] rounded-2xl border border-white/[0.08] bg-white/[0.02]">
      {FAQS.map((item) => (
        <details key={item.q} className="group px-6 py-5">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium text-white sm:text-base">
            {item.q}
            <ChevronDown className="h-4 w-4 shrink-0 text-zinc-500 transition-transform group-open:rotate-180" />
          </summary>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-zinc-400">
            {item.a}
          </p>
        </details>
      ))}
    </div>
  );
}
