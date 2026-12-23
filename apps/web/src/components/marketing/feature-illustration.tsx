import Image from "next/image";
import { ThreeSceneCanvas } from "./three/three-canvas";
import type { MonitoringSceneId } from "./three/scenes";

const SVG_TO_SCENE_MAP: Record<string, MonitoringSceneId> = {
  "/images/global-network.svg": "global-network",
  "/images/incident-alerts.svg": "incident-alerts",
  "/images/heartbeat-timeline.svg": "heartbeat-timeline",
  "/images/hero-dashboard.svg": "hero-dashboard",
  "/images/about-observability.svg": "about-observability",
  "/images/status-uptime.svg": "status-uptime",
};

export function FeatureIllustration({
  src,
  alt,
  scene,
  aspect = "aspect-[16/10]",
  priority = false,
  className = "",
}: {
  src: string;
  alt: string;
  scene?: MonitoringSceneId;
  aspect?: string;
  priority?: boolean;
  className?: string;
}) {
  const resolvedScene = scene ?? SVG_TO_SCENE_MAP[src];

  return (
    <div className={`image-frame ${aspect} ${className}`}>
      {resolvedScene ? (
        <>
          <ThreeSceneCanvas
            sceneId={resolvedScene}
            ariaLabel={alt}
            fallbackSrc={src}
            className="absolute inset-0"
          />
          <div className="pointer-events-none absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-[#07090C]/75 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-emerald-300 backdrop-blur-md">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
            Live
          </div>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#07090C]/35 via-transparent to-white/[0.02]" />
        </>
      ) : (
        <Image
          src={src}
          alt={alt}
          fill
          unoptimized
          priority={priority}
          sizes="(max-width: 768px) 100vw, 50vw"
          className="object-cover"
        />
      )}
      <div className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/[0.05]" />
    </div>
  );
}
