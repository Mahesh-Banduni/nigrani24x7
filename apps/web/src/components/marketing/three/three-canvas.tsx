"use client";

import { useEffect, useRef, useState } from "react";
import {
  createSceneContext,
  disposeSceneContext,
} from "./engine";
import { buildSceneById, type MonitoringSceneId } from "./scenes";

export function ThreeSceneCanvas({
  sceneId,
  ariaLabel,
  fallbackSrc,
  className = "",
}: {
  sceneId: MonitoringSceneId;
  ariaLabel: string;
  fallbackSrc?: string;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [rebuildKey, setRebuildKey] = useState(0);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const ctx = createSceneContext(container);
    if (!ctx) {
      setWebglFailed(true);
      return;
    }

    const builtWidth = Math.max(container.clientWidth, 1);
    const controller = buildSceneById(sceneId, ctx);

    let isVisible = true;
    let rafId = 0;
    let rebuildTimer: ReturnType<typeof setTimeout> | null = null;
    let lastTime = performance.now();
    let elapsed = 0;

    const onResize = () => {
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      ctx.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 3));
      ctx.camera.aspect = w / h;
      ctx.camera.updateProjectionMatrix();
      ctx.renderer.setSize(w, h, false);

      // Rebuild UI textures if display width changed by more than 25%
      if (Math.abs(w - builtWidth) / builtWidth > 0.25) {
        if (rebuildTimer) clearTimeout(rebuildTimer);
        rebuildTimer = setTimeout(() => {
          setRebuildKey((k) => k + 1);
        }, 180);
      }
    };

    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries.some((entry) => entry.isIntersecting);
      },
      { threshold: 0.05 }
    );
    io.observe(container);

    // Render one frame immediately so it never flashes blank
    controller.update(0, 0.016, 0, 0);
    ctx.renderer.render(ctx.scene, ctx.camera);

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const delta = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (!isVisible) return;
      elapsed += delta;
      controller.update(elapsed, delta, 0, 0);
      ctx.renderer.render(ctx.scene, ctx.camera);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      if (rebuildTimer) clearTimeout(rebuildTimer);
      cancelAnimationFrame(rafId);
      io.disconnect();
      resizeObserver.disconnect();
      controller.dispose?.();
      disposeSceneContext(ctx);
    };
  }, [sceneId, rebuildKey]);

  if (webglFailed && fallbackSrc) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={fallbackSrc}
        alt={ariaLabel}
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={ariaLabel}
      className={`h-full w-full ${className}`}
    />
  );
}
