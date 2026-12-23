import Link from "next/link";
import { Activity, ArrowUpRight, ShieldCheck } from "lucide-react";
import { BrandMark } from "@/components/marketing/brand";

export function StatusHeader({
  domain,
  organization,
  active = "overview",
}: {
  domain: string;
  organization: string;
  active?: "overview" | "incidents";
}) {
  const base = `/sites/${domain}`;
  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.07] bg-[#07090C]/85 backdrop-blur-xl">
      <div className="marketing-container flex h-16 items-center justify-between gap-4">
        <Link href={base} className="flex min-w-0 items-center gap-3">
          <BrandMark className="h-8 w-8 shrink-0" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">
              {organization}
            </p>
            <p className="truncate text-[11px] text-zinc-500">Status</p>
          </div>
        </Link>

        <nav className="flex items-center gap-1 text-sm" aria-label="Status navigation">
          <Link
            href={base}
            className={`rounded-lg px-3 py-2 transition ${
              active === "overview"
                ? "bg-white/[0.06] text-white"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            Overview
          </Link>
          <Link
            href={`${base}/incidents`}
            className={`rounded-lg px-3 py-2 transition ${
              active === "incidents"
                ? "bg-white/[0.06] text-white"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            Incident history
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function StatusFooter({ organization }: { organization: string }) {
  return (
    <footer className="border-t border-white/[0.07] bg-[#06080B]">
      <div className="marketing-container flex flex-col gap-3 py-8 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-500" />
          {organization} status · Monitored 24×7 with Nigrani24x7
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-zinc-400 transition hover:text-emerald-300"
        >
          <Activity className="h-3.5 w-3.5 text-emerald-400" />
          Powered by Nigrani24x7 <ArrowUpRight className="h-3 w-3" />
        </Link>
      </div>
    </footer>
  );
}
