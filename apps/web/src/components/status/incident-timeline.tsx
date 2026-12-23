import { CheckCircle2, Clock, Info } from "lucide-react";
import type { PublicIncident } from "@/lib/public-site";

export function IncidentTimeline({ incidents }: { incidents: PublicIncident[] }) {
  if (incidents.length === 0) {
    return (
      <div className="surface-card flex items-center gap-3 p-6 text-sm text-zinc-400">
        <Info className="h-5 w-5 text-emerald-400" />
        No incidents have been reported in this period.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {incidents.map((incident) => (
        <article
          key={incident.id}
          className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                  <CheckCircle2 className="h-3 w-3" /> Resolved
                </span>
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[11px] capitalize text-zinc-400">
                  {incident.severity}
                </span>
              </div>
              <h3 className="mt-3 text-base font-semibold text-white">
                {incident.title}
              </h3>
            </div>
            <p className="flex items-center gap-1.5 text-xs text-zinc-500">
              <Clock className="h-3.5 w-3.5" />
              {incident.startedAt} · {incident.duration}
            </p>
          </div>

          <ol className="mt-5 space-y-4 border-l border-white/[0.09] pl-5">
            {incident.updates.map((update) => (
              <li key={update.time} className="relative">
                <span className="absolute -left-[25px] top-1.5 h-2 w-2 rounded-full bg-emerald-400" />
                <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                  {update.time}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-zinc-300">
                  {update.text}
                </p>
              </li>
            ))}
          </ol>
        </article>
      ))}
    </div>
  );
}
