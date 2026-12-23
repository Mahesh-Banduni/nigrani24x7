import Link from "next/link";
import { Activity } from "lucide-react";

export function BrandMark({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400/25 to-teal-500/10 text-emerald-300 ring-1 ring-emerald-400/30 ${className}`}
    >
      <Activity className="h-[18px] w-[18px]" strokeWidth={2.2} />
    </span>
  );
}

export function Brand({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="group inline-flex items-center gap-2.5">
      <BrandMark />
      <span className="text-[17px] font-semibold tracking-[-0.03em] text-white">
        Nigrani<span className="text-emerald-400">24x7</span>
      </span>
    </Link>
  );
}
