"use client";

import Link from "next/link";
import { ArrowLeft, Check, ShieldCheck } from "lucide-react";
import { Brand } from "@/components/marketing/brand";
import { ThreeSceneCanvas } from "@/components/marketing/three/three-canvas";
import type { MonitoringSceneId } from "@/components/marketing/three/scenes";

export function AuthShell({
  sceneId,
  sceneAlt,
  eyebrow,
  panelTitle,
  panelDescription,
  highlights,
  children,
}: {
  sceneId: MonitoringSceneId;
  sceneAlt: string;
  eyebrow: string;
  panelTitle: string;
  panelDescription: string;
  highlights: string[];
  children: React.ReactNode;
}) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#07090C] text-zinc-100">
      <div className="pointer-events-none absolute inset-0 soft-grid opacity-45" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px] emerald-radial" />

      <div className="relative mx-auto grid min-h-screen max-w-[1440px] lg:grid-cols-[minmax(0,480px)_1fr]">
        {/* Left: Branded Auth Form Column */}
        <div className="flex flex-col justify-between px-6 py-8 sm:px-10 lg:border-r lg:border-white/[0.06] lg:px-12">
          <div className="flex items-center justify-between gap-4">
            <Brand href="/" />
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 transition hover:text-zinc-100"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to site
            </Link>
          </div>

          <div className="mx-auto my-10 w-full max-w-[380px]">{children}</div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-5 text-[11px] text-zinc-500">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
              Private &amp; protected workspace
            </span>
            <span>© {new Date().getFullYear()} Nigrani24x7</span>
          </div>
        </div>

        {/* Right: Branded Front-Facing Visual Showcase */}
        <div className="relative hidden flex-col justify-center bg-[#090C10]/60 px-10 py-12 lg:flex xl:px-16">
          <div className="mx-auto w-full max-w-[720px]">
            <span className="marketing-eyebrow">{eyebrow}</span>
            <h2 className="mt-5 text-3xl font-semibold tracking-[-0.035em] text-white xl:text-[2.25rem] xl:leading-[1.12]">
              {panelTitle}
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-zinc-400">
              {panelDescription}
            </p>

            <div className="image-frame mt-8 aspect-[1280/920] w-full">
              <ThreeSceneCanvas
                sceneId={sceneId}
                ariaLabel={sceneAlt}
                className="absolute inset-0"
              />
              <div className="pointer-events-none absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-[#07090C]/75 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-emerald-300 backdrop-blur-md">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                Live
              </div>
              <div className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/[0.05]" />
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs text-zinc-300">
              {highlights.map((item) => (
                <span key={item} className="inline-flex items-center gap-2">
                  <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-emerald-400/10 text-emerald-400">
                    <Check className="h-2.5 w-2.5" />
                  </span>
                  {item}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
