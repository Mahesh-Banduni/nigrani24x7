import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";

export function CtaBanner({
  title = "Stop finding out from your customers.",
  description = "Add your first monitor in under a minute. Free forever for up to 5 monitors — no credit card needed.",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <section className="marketing-container py-20">
      <div className="relative overflow-hidden rounded-3xl border border-emerald-500/20 bg-[#0B1512] px-6 py-14 text-center sm:px-12">
        <div className="pointer-events-none absolute inset-0 emerald-radial" />
        <div className="pointer-events-none absolute inset-0 soft-grid opacity-40" />
        <div className="relative mx-auto max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Free to start
          </div>
          <h2 className="mt-5 text-3xl font-semibold tracking-[-0.035em] text-white sm:text-4xl">
            {title}
          </h2>
          <p className="mt-4 text-base text-zinc-400 sm:text-lg">{description}</p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link href="/register" className="btn-primary">
              Create free account <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/features" className="btn-secondary">
              Explore features
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
