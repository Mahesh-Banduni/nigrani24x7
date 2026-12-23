import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Brand } from "./brand";

const COLUMNS = [
  {
    title: "Product",
    links: [
      { label: "Features", href: "/features" },
      { label: "Pricing", href: "/pricing" },
      { label: "Dashboard", href: "/dashboard" },
      { label: "Public status pages", href: "/features#status-pages" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About", href: "/about" },
      { label: "Contact", href: "/contact" },
      { label: "Sign in", href: "/login" },
      { label: "Create account", href: "/register" },
    ],
  },
  {
    title: "Platform",
    links: [
      { label: "Website monitoring", href: "/features#websites" },
      { label: "API monitoring", href: "/features#apis" },
      { label: "Cron heartbeats", href: "/features#heartbeats" },
      { label: "Incident alerts", href: "/features#alerts" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="relative border-t border-white/[0.07] bg-[#06080B]">
      <div className="marketing-container py-14">
        <div className="grid gap-10 lg:grid-cols-[1.4fr_2fr]">
          <div>
            <Brand />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-zinc-500">
              Know before your customers do. Reliable monitoring for websites,
              APIs, and scheduled jobs — built for teams that ship.
            </p>
            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/5 px-3 py-1.5 text-xs text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              All systems operational
            </div>
          </div>

          <div className="grid gap-8 sm:grid-cols-3">
            {COLUMNS.map((column) => (
              <div key={column.title}>
                <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">
                  {column.title}
                </h3>
                <ul className="mt-4 space-y-2.5">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        href={link.href}
                        className="inline-flex items-center gap-1 text-sm text-zinc-400 transition hover:text-emerald-300"
                      >
                        {link.label}
                        {link.label.startsWith("Public") && (
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-white/[0.07] pt-6 text-xs text-zinc-600 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Nigrani24x7. All rights reserved.</p>
          <p>Monitoring built on Cloudflare Workers, Neon &amp; Drizzle.</p>
        </div>
      </div>
    </footer>
  );
}
