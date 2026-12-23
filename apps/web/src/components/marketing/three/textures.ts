import * as THREE from "three";

function createUiCanvas(
  w: number,
  h: number,
  targetWidthPx?: number
): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  // Never downscale below 1x; scale up on large/HiDPI displays to match physical width
  const desiredWidth = targetWidthPx ?? w * 2;
  const rawScale = desiredWidth / w;
  const scale = Math.min(3, Math.max(1, Math.ceil(rawScale * 2) / 2));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.scale(scale, scale);
  return { canvas, ctx };
}

function createUiCanvasTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

/**
 * High-res matte slate-graphite world map for the enterprise network globe.
 * Understated, crisp cartographic look (no neon sci-fi glow).
 */
export function createEarthTextures(): {
  albedo: THREE.CanvasTexture;
  emissive: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const w = 1536;
  const h = 768;

  const albedoCanvas = document.createElement("canvas");
  albedoCanvas.width = w;
  albedoCanvas.height = h;
  const actx = albedoCanvas.getContext("2d")!;

  const emissiveCanvas = document.createElement("canvas");
  emissiveCanvas.width = w;
  emissiveCanvas.height = h;
  const ectx = emissiveCanvas.getContext("2d")!;

  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rctx = roughCanvas.getContext("2d")!;

  // Matte obsidian-zinc ocean
  actx.fillStyle = "#090b0e";
  actx.fillRect(0, 0, w, h);

  ectx.fillStyle = "#000000";
  ectx.fillRect(0, 0, w, h);

  // Subtle satin ocean vs matte land
  rctx.fillStyle = "#7a7a7a";
  rctx.fillRect(0, 0, w, h);

  // Hairline cartographic graticule
  actx.strokeStyle = "rgba(161, 161, 170, 0.065)";
  actx.lineWidth = 1;
  for (let x = 0; x <= w; x += w / 24) {
    actx.beginPath();
    actx.moveTo(x, 0);
    actx.lineTo(x, h);
    actx.stroke();
  }
  for (let y = 0; y <= h; y += h / 12) {
    actx.beginPath();
    actx.moveTo(0, y);
    actx.lineTo(w, y);
    actx.stroke();
  }

  const continents: Array<Array<[number, number]>> = [
    [[-168, 66], [-145, 70], [-115, 68], [-90, 63], [-75, 55], [-60, 46], [-70, 41], [-80, 26], [-85, 29], [-97, 25], [-105, 19], [-112, 31], [-124, 38], [-126, 50], [-140, 59], [-162, 57]],
    [[-52, 60], [-20, 70], [-25, 81], [-58, 79], [-55, 68]],
    [[-80, 10], [-60, 8], [-50, 0], [-35, -8], [-40, -22], [-52, -33], [-65, -45], [-69, -54], [-74, -46], [-72, -18], [-81, -4]],
    [[-10, 36], [2, 43], [-4, 48], [6, 54], [12, 62], [24, 68], [40, 66], [48, 56], [42, 46], [28, 41], [16, 40], [10, 44], [0, 38]],
    [[-17, 15], [-8, 34], [12, 36], [32, 31], [43, 12], [51, 10], [41, -10], [34, -25], [20, -35], [14, -22], [11, 2], [-5, 5], [-16, 12]],
    [[35, 36], [48, 58], [65, 68], [105, 72], [145, 70], [172, 64], [148, 48], [134, 40], [122, 32], [110, 20], [102, 4], [95, 16], [88, 22], [77, 8], [72, 22], [60, 25], [48, 29], [36, 30]],
    [[130, 31], [141, 36], [145, 44], [139, 41], [131, 34]],
    [[114, -22], [128, -14], [143, -12], [153, -27], [149, -37], [135, -35], [116, -34]],
    [[-6, 50], [2, 51], [1, 56], [-4, 58], [-6, 54]],
    [[44, -25], [49, -13], [50, -16], [47, -25]],
  ];

  const toXY = (lon: number, lat: number): [number, number] => [
    ((lon + 180) / 360) * w,
    ((90 - lat) / 180) * h,
  ];

  const maskCanvas = document.createElement("canvas");
  maskCanvas.width = w;
  maskCanvas.height = h;
  const mctx = maskCanvas.getContext("2d")!;
  mctx.fillStyle = "#000";
  mctx.fillRect(0, 0, w, h);
  mctx.fillStyle = "#fff";

  for (const poly of continents) {
    mctx.beginPath();
    actx.beginPath();
    rctx.beginPath();
    poly.forEach(([lon, lat], i) => {
      const [x, y] = toXY(lon, lat);
      if (i === 0) {
        mctx.moveTo(x, y);
        actx.moveTo(x, y);
        rctx.moveTo(x, y);
      } else {
        mctx.lineTo(x, y);
        actx.lineTo(x, y);
        rctx.lineTo(x, y);
      }
    });
    mctx.closePath();
    mctx.fill();

    // Subtle charcoal landmass with thin zinc coastline
    actx.closePath();
    actx.fillStyle = "#16191f";
    actx.fill();
    actx.strokeStyle = "rgba(113, 113, 122, 0.38)";
    actx.lineWidth = 1.2;
    actx.stroke();

    // Matte land
    rctx.closePath();
    rctx.fillStyle = "#dcdcdc";
    rctx.fill();
  }

  // Fine architectural dot grid across continents
  const maskData = mctx.getImageData(0, 0, w, h).data;
  const step = 10;
  for (let y = 12; y < h - 12; y += step) {
    for (let x = 12; x < w - 12; x += step) {
      const idx = (y * w + x) * 4;
      if ((maskData[idx] ?? 0) > 128) {
        actx.fillStyle = "rgba(161, 161, 170, 0.24)";
        actx.beginPath();
        actx.arc(x, y, 1.35, 0, Math.PI * 2);
        actx.fill();

        const rand = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
        const frac = rand - Math.floor(rand);
        if (frac > 0.945) {
          ectx.fillStyle = "#10b981";
          ectx.beginPath();
          ectx.arc(x, y, 1.5, 0, Math.PI * 2);
          ectx.fill();
        }
      }
    }
  }

  const albedo = new THREE.CanvasTexture(albedoCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.anisotropy = 8;

  const emissive = new THREE.CanvasTexture(emissiveCanvas);
  emissive.colorSpace = THREE.SRGBColorSpace;
  emissive.anisotropy = 8;

  const roughness = new THREE.CanvasTexture(roughCanvas);
  roughness.anisotropy = 8;

  return { albedo, emissive, roughness };
}

/**
 * Crisp dark-mode enterprise notification card texture matching Nigrani24x7's real Alert UI.
 */
export function createAlertCardTexture(
  opts: {
    badge: string;
    badgeColor: string;
    title: string;
    subtitle: string;
    meta: string;
    payload: string;
    time: string;
  },
  targetWidthPx?: number
): THREE.CanvasTexture {
  const w = 768;
  const h = 420;
  const { canvas, ctx } = createUiCanvas(w, h, targetWidthPx);

  ctx.fillStyle = "#09090b";
  ctx.fillRect(0, 0, w, h);

  // Inner subtle border matching shadcn/ui Card
  ctx.strokeStyle = "#27272a";
  ctx.lineWidth = 2;
  roundRect(ctx, 1, 1, w - 2, h - 2, 16);
  ctx.stroke();

  // Status badge pill
  ctx.fillStyle = `${opts.badgeColor}18`;
  roundRect(ctx, 36, 36, 210, 38, 19);
  ctx.fill();
  ctx.strokeStyle = `${opts.badgeColor}55`;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = opts.badgeColor;
  ctx.beginPath();
  ctx.arc(58, 55, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = "600 16px ui-sans-serif, system-ui, sans-serif";
  ctx.fillStyle = opts.badgeColor;
  ctx.fillText(opts.badge, 74, 61);

  // Timestamp right
  ctx.font = "400 16px ui-monospace, SFMono-Regular, monospace";
  ctx.fillStyle = "#71717a";
  ctx.textAlign = "right";
  ctx.fillText(opts.time, w - 36, 61);
  ctx.textAlign = "left";

  // Title & subtitle
  ctx.font = "600 32px ui-sans-serif, system-ui, sans-serif";
  ctx.fillStyle = "#fafafa";
  ctx.fillText(opts.title, 36, 128);

  ctx.font = "400 20px ui-sans-serif, system-ui, sans-serif";
  ctx.fillStyle = "#a1a1aa";
  ctx.fillText(opts.subtitle, 36, 166);

  // Embedded JSON/log terminal block
  ctx.fillStyle = "#0e1013";
  roundRect(ctx, 36, 204, w - 72, 118, 10);
  ctx.fill();
  ctx.strokeStyle = "#1f2228";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.font = "400 17px ui-monospace, SFMono-Regular, monospace";
  ctx.fillStyle = "#a1a1aa";
  opts.payload.split("\n").forEach((line, idx) => {
    ctx.fillText(line, 56, 240 + idx * 30);
  });

  // Footer divider & channel metadata
  ctx.strokeStyle = "#1f2228";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(36, 352);
  ctx.lineTo(w - 36, 352);
  ctx.stroke();

  ctx.font = "500 16px ui-monospace, SFMono-Regular, monospace";
  ctx.fillStyle = "#71717a";
  ctx.fillText(opts.meta, 36, 388);

  return createUiCanvasTexture(canvas);
}

/**
 * Retina 2048x1280 faithful replica of the actual Nigrani24x7 User & Admin Dashboard.
 */
export function createDashboardScreenTexture(targetWidthPx?: number): THREE.CanvasTexture {
  const w = 1536;
  const h = 960;
  const { canvas, ctx } = createUiCanvas(w, h, targetWidthPx);

  ctx.fillStyle = "#09090b";
  ctx.fillRect(0, 0, w, h);

  // Sidebar matching dashboard/layout.tsx
  ctx.fillStyle = "#0b0c0f";
  ctx.fillRect(0, 0, 250, h);
  ctx.strokeStyle = "#27272a";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(250, 0);
  ctx.lineTo(250, h);
  ctx.stroke();

  // Brand mark
  ctx.fillStyle = "#10b981";
  ctx.beginPath();
  ctx.arc(42, 46, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = "600 22px ui-sans-serif, system-ui, sans-serif";
  ctx.fillStyle = "#fafafa";
  ctx.fillText("Nigrani24x7", 62, 54);

  // Org switcher card
  ctx.fillStyle = "#0f1014";
  roundRect(ctx, 22, 86, 206, 62, 10);
  ctx.fill();
  ctx.strokeStyle = "#27272a";
  ctx.stroke();
  ctx.font = "500 15px ui-sans-serif, system-ui, sans-serif";
  ctx.fillStyle = "#fafafa";
  ctx.fillText("Acme Production", 38, 114);
  ctx.font = "400 13px ui-sans-serif, system-ui, sans-serif";
  ctx.fillStyle = "#71717a";
  ctx.fillText("ops@acme.dev", 38, 134);

  // New Monitor primary button
  ctx.fillStyle = "#10b981";
  roundRect(ctx, 22, 168, 206, 40, 8);
  ctx.fill();
  ctx.font = "600 15px ui-sans-serif, system-ui, sans-serif";
  ctx.fillStyle = "#09090b";
  ctx.fillText("+  New Monitor", 68, 194);

  // Nav items
  const nav = ["Dashboard", "Monitors", "Incidents", "Notifications", "Analytics", "Team", "Billing", "Settings"];
  nav.forEach((label, i) => {
    const y = 252 + i * 48;
    if (i === 0) {
      ctx.fillStyle = "#18181b";
      roundRect(ctx, 18, y - 25, 214, 38, 8);
      ctx.fill();
      ctx.fillStyle = "#fafafa";
    } else {
      ctx.fillStyle = "#a1a1aa";
    }
    ctx.font = "500 16px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText(label, 42, y);
  });

  // Main Header
  ctx.font = "700 32px ui-sans-serif, system-ui, sans-serif";
  ctx.fillStyle = "#fafafa";
  ctx.fillText("Dashboard", 294, 62);

  // Status pill
  ctx.fillStyle = "rgba(16,185,129,0.1)";
  roundRect(ctx, 478, 34, 240, 36, 18);
  ctx.fill();
  ctx.strokeStyle = "rgba(16,185,129,0.35)";
  ctx.stroke();
  ctx.fillStyle = "#10b981";
  ctx.beginPath();
  ctx.arc(498, 52, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = "500 15px ui-sans-serif, system-ui, sans-serif";
  ctx.fillStyle = "#34d399";
  ctx.fillText("All Systems Operational", 514, 57);

  ctx.font = "400 16px ui-sans-serif, system-ui, sans-serif";
  ctx.fillStyle = "#71717a";
  ctx.fillText("Live health overview across your websites, APIs, and cron jobs.", 294, 92);

  // 4 KPI Cards
  const kpis = [
    { label: "Total Monitors", value: "24", sub: "12 web · 8 api · 4 cron", color: "#fafafa" },
    { label: "Operational", value: "24", sub: "0 degraded · 0 down", color: "#34d399" },
    { label: "Active Incidents", value: "0", sub: "View incident timeline →", color: "#fafafa" },
    { label: "Overall Uptime (24h)", value: "99.98%", sub: "14,280 checks · avg 142 ms", color: "#fafafa" },
  ];
  kpis.forEach((k, i) => {
    const x = 294 + i * 304;
    ctx.fillStyle = "#0c0e11";
    roundRect(ctx, x, 122, 286, 132, 12);
    ctx.fill();
    ctx.strokeStyle = "#27272a";
    ctx.stroke();

    ctx.font = "500 15px ui-sans-serif, system-ui, sans-serif";
    ctx.fillStyle = "#a1a1aa";
    ctx.fillText(k.label, x + 22, 156);

    ctx.font = "700 40px ui-sans-serif, system-ui, sans-serif";
    ctx.fillStyle = k.color;
    ctx.fillText(k.value, x + 22, 208);

    ctx.font = "400 14px ui-sans-serif, system-ui, sans-serif";
    ctx.fillStyle = "#71717a";
    ctx.fillText(k.sub, x + 22, 236);
  });

  // Latency Chart Card
  ctx.fillStyle = "#0c0e11";
  roundRect(ctx, 294, 278, 796, 356, 12);
  ctx.fill();
  ctx.strokeStyle = "#27272a";
  ctx.stroke();
  ctx.font = "600 18px ui-sans-serif, system-ui, sans-serif";
  ctx.fillStyle = "#fafafa";
  ctx.fillText("Response Latency (24h)", 320, 316);
  ctx.font = "400 14px ui-sans-serif, system-ui, sans-serif";
  ctx.fillStyle = "#71717a";
  ctx.fillText("Average, P95, and peak latency across all monitors.", 320, 340);

  // Subtle horizontal gridlines
  ctx.strokeStyle = "#1d2025";
  ctx.lineWidth = 1;
  for (let i = 0; i < 5; i++) {
    const gy = 382 + i * 52;
    ctx.beginPath();
    ctx.moveTo(320, gy);
    ctx.lineTo(1062, gy);
    ctx.stroke();
    ctx.font = "400 12px ui-monospace, SFMono-Regular, monospace";
    ctx.fillStyle = "#52525b";
    ctx.fillText(`${400 - i * 80}ms`, 320, gy - 6);
  }

  // Avg latency line with subtle area fill
  const areaGrad = ctx.createLinearGradient(0, 420, 0, 595);
  areaGrad.addColorStop(0, "rgba(16,185,129,0.22)");
  areaGrad.addColorStop(1, "rgba(16,185,129,0.01)");
  ctx.beginPath();
  for (let i = 0; i <= 32; i++) {
    const px = 370 + (i / 32) * 690;
    const py = 515 + Math.sin(i * 0.45) * 20 + Math.cos(i * 0.9) * 10;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.lineTo(1060, 595);
  ctx.lineTo(370, 595);
  ctx.closePath();
  ctx.fillStyle = areaGrad;
  ctx.fill();

  ctx.strokeStyle = "#22c55e";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let i = 0; i <= 32; i++) {
    const px = 370 + (i / 32) * 690;
    const py = 515 + Math.sin(i * 0.45) * 20 + Math.cos(i * 0.9) * 10;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // P95 line
  ctx.strokeStyle = "#d97706";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i <= 32; i++) {
    const px = 370 + (i / 32) * 690;
    const py = 445 + Math.sin(i * 0.4 + 1.2) * 24 + Math.cos(i * 0.8) * 12;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // Health Distribution Card
  ctx.fillStyle = "#0c0e11";
  roundRect(ctx, 1114, 278, 378, 356, 12);
  ctx.fill();
  ctx.strokeStyle = "#27272a";
  ctx.stroke();
  ctx.font = "600 18px ui-sans-serif, system-ui, sans-serif";
  ctx.fillStyle = "#fafafa";
  ctx.fillText("Monitor Health Distribution", 1140, 316);
  ctx.font = "400 14px ui-sans-serif, system-ui, sans-serif";
  ctx.fillStyle = "#71717a";
  ctx.fillText("Live status breakdown.", 1140, 340);

  // Donut legend
  const legend = [
    ["Healthy", "21", "#22c55e"],
    ["Degraded", "2", "#d97706"],
    ["Pending", "1", "#52525b"],
    ["Down", "0", "#e11d48"],
  ];
  legend.forEach(([l, v, c], i) => {
    const lx = 1148 + (i % 2) * 172;
    const ly = 562 + Math.floor(i / 2) * 32;
    ctx.fillStyle = c!;
    ctx.beginPath();
    ctx.arc(lx, ly - 5, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = "400 14px ui-sans-serif, system-ui, sans-serif";
    ctx.fillStyle = "#a1a1aa";
    ctx.fillText(l!, lx + 14, ly);
    ctx.font = "600 14px ui-monospace, SFMono-Regular, monospace";
    ctx.fillStyle = "#fafafa";
    ctx.fillText(v!, lx + 104, ly);
  });

  // Bottom Uptime Bar Chart Card
  ctx.fillStyle = "#0c0e11";
  roundRect(ctx, 294, 658, 594, 266, 12);
  ctx.fill();
  ctx.strokeStyle = "#27272a";
  ctx.stroke();
  ctx.font = "600 18px ui-sans-serif, system-ui, sans-serif";
  ctx.fillStyle = "#fafafa";
  ctx.fillText("Uptime History (24h)", 320, 696);
  ctx.font = "400 14px ui-sans-serif, system-ui, sans-serif";
  ctx.fillStyle = "#71717a";
  ctx.fillText("Hourly uptime percentage · 99.9% SLA", 320, 720);

  // Bottom Check Log Card
  ctx.fillStyle = "#0c0e11";
  roundRect(ctx, 912, 658, 580, 266, 12);
  ctx.fill();
  ctx.strokeStyle = "#27272a";
  ctx.stroke();
  ctx.font = "600 18px ui-sans-serif, system-ui, sans-serif";
  ctx.fillStyle = "#fafafa";
  ctx.fillText("Recent Monitoring Checks", 938, 696);

  const checks = [
    ["SUCCESS (200)", "api.nigrani24x7.com", "118 ms", "12s ago", "#10b981"],
    ["SUCCESS (200)", "app.nigrani24x7.com", "142 ms", "24s ago", "#10b981"],
    ["SUCCESS (200)", "cron/billing-sync", "96 ms", "41s ago", "#10b981"],
    ["SLOW (200)", "webhooks.nigrani.io", "824 ms", "58s ago", "#d97706"],
  ];
  checks.forEach(([status, host, ms, ago, col], i) => {
    const ry = 746 + i * 44;
    ctx.strokeStyle = "#1c1f24";
    ctx.beginPath();
    ctx.moveTo(938, ry + 14);
    ctx.lineTo(1466, ry + 14);
    ctx.stroke();

    ctx.fillStyle = `${col}20`;
    roundRect(ctx, 938, ry - 18, 128, 24, 6);
    ctx.fill();
    ctx.font = "600 12px ui-monospace, SFMono-Regular, monospace";
    ctx.fillStyle = col!;
    ctx.fillText(status!, 948, ry - 2);

    ctx.font = "400 14px ui-monospace, SFMono-Regular, monospace";
    ctx.fillStyle = "#e4e4e7";
    ctx.fillText(host!, 1084, ry - 1);

    ctx.fillStyle = col!;
    ctx.fillText(ms!, 1310, ry - 1);

    ctx.fillStyle = "#71717a";
    ctx.fillText(ago!, 1404, ry - 1);
  });

  return createUiCanvasTexture(canvas);
}

/**
 * Crisp Public Status Page OLED texture matching sites/[domain]/page.tsx.
 */
export function createStatusHeaderTexture(targetWidthPx?: number): THREE.CanvasTexture {
  const w = 1536;
  const h = 640;
  const { canvas, ctx } = createUiCanvas(w, h, targetWidthPx);

  ctx.fillStyle = "#09090b";
  ctx.fillRect(0, 0, w, h);

  // Operational header bar
  ctx.fillStyle = "rgba(16,185,129,0.08)";
  roundRect(ctx, 64, 54, w - 128, 118, 14);
  ctx.fill();
  ctx.strokeStyle = "rgba(16,185,129,0.32)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#10b981";
  ctx.beginPath();
  ctx.arc(118, 113, 12, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = "600 34px ui-sans-serif, system-ui, sans-serif";
  ctx.fillStyle = "#fafafa";
  ctx.fillText("All Systems Operational", 154, 124);

  ctx.font = "500 22px ui-monospace, SFMono-Regular, monospace";
  ctx.fillStyle = "#34d399";
  ctx.textAlign = "right";
  ctx.fillText("99.98% uptime · 30d", w - 104, 122);
  ctx.textAlign = "left";

  // Service rows
  const rows = [
    { name: "Public Website", sub: "https://nigrani24x7.com", pct: "100.00%", status: "Operational", color: "#10b981", y: 268 },
    { name: "Service Endpoints", sub: "https://api.nigrani24x7.com", pct: "99.94%", status: "Operational", color: "#10b981", y: 398 },
    { name: "Cron Heartbeat Monitor", sub: "Continuous · 24/7", pct: "99.99%", status: "Operational", color: "#10b981", y: 528 },
  ];

  rows.forEach((r) => {
    ctx.fillStyle = "#0e1014";
    roundRect(ctx, 64, r.y - 54, w - 128, 108, 12);
    ctx.fill();
    ctx.strokeStyle = "#27272a";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = r.color;
    ctx.beginPath();
    ctx.arc(104, r.y - 8, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = "600 24px ui-sans-serif, system-ui, sans-serif";
    ctx.fillStyle = "#fafafa";
    ctx.fillText(r.name, 128, r.y - 4);

    ctx.font = "400 18px ui-monospace, SFMono-Regular, monospace";
    ctx.fillStyle = "#71717a";
    ctx.fillText(r.sub, 128, r.y + 28);

    ctx.textAlign = "right";
    ctx.font = "500 20px ui-monospace, SFMono-Regular, monospace";
    ctx.fillStyle = "#34d399";
    ctx.fillText(r.pct, w - 280, r.y + 4);

    ctx.font = "500 18px ui-sans-serif, system-ui, sans-serif";
    ctx.fillStyle = "#a1a1aa";
    ctx.fillText(r.status, w - 104, r.y + 4);
    ctx.textAlign = "left";
  });

  return createUiCanvasTexture(canvas);
}

/**
 * Generates crisp minimalist OLED layer plates for the About Architecture stack.
 */
export function createLayerPlateTexture(
  opts: {
    layer: string;
    title: string;
    subtitle: string;
    accent: string;
    metrics: string;
  },
  targetWidthPx?: number
): THREE.CanvasTexture {
  const w = 1024;
  const h = 1024;
  const { canvas, ctx } = createUiCanvas(w, h, targetWidthPx);

  ctx.fillStyle = "#0b0d10";
  ctx.fillRect(0, 0, w, h);

  // Subtle circuit/grid pattern
  ctx.strokeStyle = "rgba(255,255,255,0.035)";
  ctx.lineWidth = 1.5;
  for (let i = 64; i < w; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, h);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(w, i);
    ctx.stroke();
  }

  // Border frame
  ctx.strokeStyle = "#27272a";
  ctx.lineWidth = 4;
  roundRect(ctx, 24, 24, w - 48, h - 48, 32);
  ctx.stroke();

  // Accent top bar
  ctx.fillStyle = opts.accent;
  roundRect(ctx, 76, 84, 96, 12, 6);
  ctx.fill();

  ctx.font = "600 28px ui-monospace, SFMono-Regular, monospace";
  ctx.fillStyle = opts.accent;
  ctx.fillText(opts.layer, 76, 162);

  ctx.font = "700 68px ui-sans-serif, system-ui, sans-serif";
  ctx.fillStyle = "#fafafa";
  ctx.fillText(opts.title, 76, 260);

  ctx.font = "400 32px ui-sans-serif, system-ui, sans-serif";
  ctx.fillStyle = "#a1a1aa";
  ctx.fillText(opts.subtitle, 76, 324);

  // Bottom readout bar
  ctx.fillStyle = "#111419";
  roundRect(ctx, 76, h - 180, w - 152, 102, 16);
  ctx.fill();
  ctx.strokeStyle = "#27272a";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.font = "500 28px ui-monospace, SFMono-Regular, monospace";
  ctx.fillStyle = "#d4d4d8";
  ctx.fillText(opts.metrics, 114, h - 118);

  return createUiCanvasTexture(canvas);
}

/**
 * Generates the dark telemetry background plate for the Cron Heartbeat oscilloscope monitor.
 */
export function createHeartbeatBackdropTexture(targetWidthPx?: number): THREE.CanvasTexture {
  const w = 1536;
  const h = 640;
  const { canvas, ctx } = createUiCanvas(w, h, targetWidthPx);

  ctx.fillStyle = "#09090b";
  ctx.fillRect(0, 0, w, h);

  // Header
  ctx.font = "600 28px ui-sans-serif, system-ui, sans-serif";
  ctx.fillStyle = "#fafafa";
  ctx.fillText("Cron Heartbeat Timeline", 56, 70);

  ctx.font = "400 20px ui-monospace, SFMono-Regular, monospace";
  ctx.fillStyle = "#71717a";
  ctx.fillText("billing-nightly-sync  ·  interval 60s  ·  grace 15s", 56, 108);

  ctx.fillStyle = "rgba(16,185,129,0.12)";
  roundRect(ctx, w - 266, 42, 210, 44, 22);
  ctx.fill();
  ctx.strokeStyle = "rgba(16,185,129,0.38)";
  ctx.stroke();
  ctx.font = "600 18px ui-monospace, SFMono-Regular, monospace";
  ctx.fillStyle = "#34d399";
  ctx.fillText("PING OK · 2m ago", w - 238, 70);

  // Subtle oscilloscope gridlines
  ctx.strokeStyle = "#191c21";
  ctx.lineWidth = 1.5;
  for (let y = 160; y <= 500; y += 68) {
    ctx.beginPath();
    ctx.moveTo(56, y);
    ctx.lineTo(w - 56, y);
    ctx.stroke();
  }
  for (let x = 56; x <= w - 56; x += 118) {
    ctx.beginPath();
    ctx.moveTo(x, 160);
    ctx.lineTo(x, 500);
    ctx.stroke();
  }

  ctx.font = "400 16px ui-monospace, SFMono-Regular, monospace";
  ctx.fillStyle = "#52525b";
  ctx.fillText("60 checks ago", 56, 592);
  ctx.textAlign = "right";
  ctx.fillText("Now · Live", w - 56, 592);
  ctx.textAlign = "left";

  return createUiCanvasTexture(canvas);
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * Texture for Features -> Website & API checks (HTTP/HTTPS & encrypted Bearer auth inspector).
 */
export function createApiInspectorTexture(targetWidthPx?: number): THREE.CanvasTexture {
  const w = 1536;
  const h = 920;
  const { canvas, ctx } = createUiCanvas(w, h, targetWidthPx);

  ctx.fillStyle = "#09090b";
  ctx.fillRect(0, 0, w, h);

  // Top request bar (bold, high-contrast for ~550px desktop cards)
  ctx.fillStyle = "#0e1014";
  roundRect(ctx, 48, 44, w - 96, 96, 16);
  ctx.fill();
  ctx.strokeStyle = "#2f333a";
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = "rgba(56,189,248,0.16)";
  roundRect(ctx, 72, 64, 128, 56, 12);
  ctx.fill();
  ctx.font = "700 28px ui-monospace, SFMono-Regular, monospace";
  ctx.fillStyle = "#38bdf8";
  ctx.fillText("POST", 102, 102);

  ctx.font = "600 32px ui-monospace, SFMono-Regular, monospace";
  ctx.fillStyle = "#fafafa";
  ctx.fillText("api.acme.dev/v1/health", 228, 103);

  ctx.fillStyle = "rgba(16,185,129,0.16)";
  roundRect(ctx, w - 332, 64, 260, 56, 28);
  ctx.fill();
  ctx.strokeStyle = "rgba(16,185,129,0.4)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.font = "700 26px ui-monospace, SFMono-Regular, monospace";
  ctx.fillStyle = "#34d399";
  ctx.fillText("200 OK · 84ms", w - 302, 101);

  // Left card: Encrypted headers & SSRF guard (fewer, bolder rows)
  ctx.fillStyle = "#0c0e11";
  roundRect(ctx, 48, 168, 708, 404, 16);
  ctx.fill();
  ctx.strokeStyle = "#2f333a";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.font = "700 32px ui-sans-serif, system-ui, sans-serif";
  ctx.fillStyle = "#fafafa";
  ctx.fillText("Request Headers", 82, 232);
  ctx.font = "700 20px ui-monospace, SFMono-Regular, monospace";
  ctx.fillStyle = "#f59e0b";
  ctx.fillText("ENCRYPTED", 588, 228);

  const lines = [
    ["Auth", "Bearer ••••••", false],
    ["Safety", "PASSED · OK", true],
    ["Redirects", "Max 5 · Verified", false],
  ] as const;
  lines.forEach(([k, v, ok], i) => {
    const y = 324 + i * 96;
    if (i < lines.length - 1) {
      ctx.strokeStyle = "#1f2329";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(82, y + 32);
      ctx.lineTo(722, y + 32);
      ctx.stroke();
    }
    ctx.font = "600 28px ui-monospace, SFMono-Regular, monospace";
    ctx.fillStyle = "#9ca3af";
    ctx.fillText(k, 82, y);
    ctx.font = "600 28px ui-monospace, SFMono-Regular, monospace";
    ctx.fillStyle = ok ? "#34d399" : "#f4f4f5";
    ctx.fillText(v, 286, y);
  });

  // Right card: Status code distribution frame (3D bars sit here)
  ctx.fillStyle = "#0c0e11";
  roundRect(ctx, 788, 168, 700, 404, 16);
  ctx.fill();
  ctx.strokeStyle = "#2f333a";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.font = "700 32px ui-sans-serif, system-ui, sans-serif";
  ctx.fillStyle = "#fafafa";
  ctx.fillText("HTTP Status (24h)", 824, 232);
  ctx.font = "500 24px ui-sans-serif, system-ui, sans-serif";
  ctx.fillStyle = "#9ca3af";
  ctx.fillText("2xx  ·  3xx  ·  4xx  ·  5xx", 824, 272);

  // Bottom bar: Timing breakdown (3 spacious bold rows)
  ctx.fillStyle = "#0c0e11";
  roundRect(ctx, 48, 600, w - 96, 276, 16);
  ctx.fill();
  ctx.strokeStyle = "#2f333a";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.font = "700 32px ui-sans-serif, system-ui, sans-serif";
  ctx.fillStyle = "#fafafa";
  ctx.fillText("Response Timing", 82, 662);

  const phases = [
    ["DNS / TCP", "30 ms", 0.24, 0, "#38bdf8"],
    ["TLS", "24 ms", 0.22, 0.24, "#a855f7"],
    ["TTFB", "30 ms", 0.34, 0.46, "#10b981"],
  ] as const;

  phases.forEach(([label, ms, frac, offset, color], i) => {
    const py = 728 + i * 56;
    ctx.font = "600 26px ui-sans-serif, system-ui, sans-serif";
    ctx.fillStyle = "#d4d4d8";
    ctx.fillText(label, 82, py);
    ctx.font = "700 26px ui-monospace, SFMono-Regular, monospace";
    ctx.fillStyle = "#fafafa";
    ctx.fillText(ms, 286, py);

    const bx = 420;
    const bw = 1020;
    ctx.fillStyle = "#181b22";
    roundRect(ctx, bx, py - 22, bw, 28, 8);
    ctx.fill();
    ctx.fillStyle = color;
    roundRect(ctx, bx + bw * offset, py - 22, bw * frac, 28, 8);
    ctx.fill();
  });

  return createUiCanvasTexture(canvas);
}

/**
 * Texture for Features -> Incident & alert outbox (transactional queue ledger).
 */
export function createOutboxQueueTexture(targetWidthPx?: number): THREE.CanvasTexture {
  const w = 1536;
  const h = 920;
  const { canvas, ctx } = createUiCanvas(w, h, targetWidthPx);

  ctx.fillStyle = "#09090b";
  ctx.fillRect(0, 0, w, h);

  ctx.font = "700 44px ui-sans-serif, system-ui, sans-serif";
  ctx.fillStyle = "#fafafa";
  ctx.fillText("Alert Delivery Log", 56, 86);
  ctx.font = "500 24px ui-sans-serif, system-ui, sans-serif";
  ctx.fillStyle = "#9ca3af";
  ctx.fillText("Automatic retry delivery · zero lost alerts", 56, 128);

  // Header status badge
  ctx.fillStyle = "rgba(16,185,129,0.14)";
  roundRect(ctx, w - 310, 52, 254, 56, 28);
  ctx.fill();
  ctx.strokeStyle = "rgba(16,185,129,0.4)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.font = "700 24px ui-monospace, SFMono-Regular, monospace";
  ctx.fillStyle = "#34d399";
  ctx.fillText("QUEUE · 0 LOST", w - 282, 88);

  // Table card (4 bold, spacious rows)
  ctx.fillStyle = "#0c0e11";
  roundRect(ctx, 56, 168, w - 112, 700, 16);
  ctx.fill();
  ctx.strokeStyle = "#2f333a";
  ctx.lineWidth = 2;
  ctx.stroke();

  const cols = [96, 470, 900, 1185];
  ctx.font = "700 22px ui-monospace, SFMono-Regular, monospace";
  ctx.fillStyle = "#9ca3af";
  ["CHANNEL", "EVENT", "TRIES", "STATUS"].forEach((hText, i) => {
    ctx.fillText(hText, cols[i]!, 232);
  });

  const rows = [
    ["Email Alert", "incident.opened", "1 / 5", "DELIVERED", "#10b981"],
    ["Webhook", "incident.opened", "2 / 5", "RETRY OK", "#f59e0b"],
    ["Email Alert", "incident.resolved", "1 / 5", "DELIVERED", "#10b981"],
    ["Webhook", "cron.recovered", "1 / 5", "200 OK", "#38bdf8"],
  ] as const;

  rows.forEach(([ch, ev, att, st, col], idx) => {
    const ry = 352 + idx * 144;
    ctx.strokeStyle = "#1f2329";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(88, ry - 70);
    ctx.lineTo(w - 88, ry - 70);
    ctx.stroke();

    ctx.font = "700 32px ui-sans-serif, system-ui, sans-serif";
    ctx.fillStyle = "#fafafa";
    ctx.fillText(ch, cols[0]!, ry);

    ctx.font = "600 28px ui-monospace, SFMono-Regular, monospace";
    ctx.fillStyle = "#d4d4d8";
    ctx.fillText(ev, cols[1]!, ry);

    ctx.font = "600 28px ui-monospace, SFMono-Regular, monospace";
    ctx.fillStyle = "#9ca3af";
    ctx.fillText(att, cols[2]!, ry);

    ctx.fillStyle = `${col}22`;
    roundRect(ctx, cols[3]! - 24, ry - 38, 250, 56, 12);
    ctx.fill();
    ctx.strokeStyle = `${col}66`;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = "700 24px ui-monospace, SFMono-Regular, monospace";
    ctx.fillStyle = col;
    ctx.fillText(st, cols[3]! + 12, ry - 1);
  });

  return createUiCanvasTexture(canvas);
}

/**
 * Texture for Features -> Cron heartbeat monitoring (multi-job scheduler matrix).
 */
export function createCronSchedulerTexture(targetWidthPx?: number): THREE.CanvasTexture {
  const w = 1536;
  const h = 920;
  const { canvas, ctx } = createUiCanvas(w, h, targetWidthPx);

  ctx.fillStyle = "#09090b";
  ctx.fillRect(0, 0, w, h);

  ctx.font = "700 44px ui-sans-serif, system-ui, sans-serif";
  ctx.fillStyle = "#fafafa";
  ctx.fillText("Scheduled Job Heartbeats", 56, 82);

  // Command snippet bar (large bold monospace)
  ctx.fillStyle = "#0e1014";
  roundRect(ctx, 56, 114, w - 112, 78, 12);
  ctx.fill();
  ctx.strokeStyle = "#2f333a";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.font = "600 28px ui-monospace, SFMono-Regular, monospace";
  ctx.fillStyle = "#34d399";
  ctx.fillText("$ curl -fsS nigrani24x7.com/hb/9e4f...c81a", 92, 163);

  const jobs = [
    ["billing-nightly-sync", "Every 24h · 4m ago", "ON TIME", "#10b981"],
    ["daily-data-backup", "Every 6h · 22m ago", "ON TIME", "#10b981"],
    ["invoice-pdf-job", "Every 5m · 41s ago", "ON TIME", "#10b981"],
    ["partner-alert-sync", "Every 1m · 78s ago", "GRACE", "#f59e0b"],
  ] as const;

  jobs.forEach(([name, sched, badge, col], i) => {
    const jy = 228 + i * 160;
    ctx.fillStyle = "#0c0e11";
    roundRect(ctx, 56, jy, w - 112, 136, 14);
    ctx.fill();
    ctx.strokeStyle = "#2f333a";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.font = "700 34px ui-monospace, SFMono-Regular, monospace";
    ctx.fillStyle = "#fafafa";
    ctx.fillText(name, 92, jy + 58);

    ctx.font = "500 26px ui-sans-serif, system-ui, sans-serif";
    ctx.fillStyle = "#9ca3af";
    ctx.fillText(sched, 92, jy + 102);

    ctx.fillStyle = `${col}22`;
    roundRect(ctx, w - 274, jy + 40, 192, 54, 27);
    ctx.fill();
    ctx.strokeStyle = `${col}66`;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = "700 24px ui-monospace, SFMono-Regular, monospace";
    ctx.fillStyle = col;
    ctx.fillText(badge, w - 232, jy + 75);
  });

  return createUiCanvasTexture(canvas);
}

/**
 * Texture for About -> Our approach (unified calm workspace screen).
 */
export function createWorkspaceOverviewTexture(targetWidthPx?: number): THREE.CanvasTexture {
  const w = 1536;
  const h = 840;
  const { canvas, ctx } = createUiCanvas(w, h, targetWidthPx);

  ctx.fillStyle = "#09090b";
  ctx.fillRect(0, 0, w, h);

  // Top bar
  ctx.fillStyle = "#0d0f13";
  ctx.fillRect(0, 0, w, 92);
  ctx.strokeStyle = "#2f333a";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 92);
  ctx.lineTo(w, 92);
  ctx.stroke();

  ctx.fillStyle = "#10b981";
  ctx.beginPath();
  ctx.arc(52, 46, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = "700 32px ui-sans-serif, system-ui, sans-serif";
  ctx.fillStyle = "#fafafa";
  ctx.fillText("Nigrani24x7  /  Workspace", 80, 56);

  // 3 clean unified signal columns with bold readable labels
  const cols = [
    {
      title: "Websites",
      stat: "18 / 18 UP",
      color: "#10b981",
      items: ["web · 94ms", "api · 118ms", "auth · 132ms"],
    },
    {
      title: "Cron Jobs",
      stat: "6 ON TIME",
      color: "#a855f7",
      items: ["billing · 4m", "backup · 22m", "rollup · 12m"],
    },
    {
      title: "Incidents",
      stat: "0 ACTIVE",
      color: "#38bdf8",
      items: ["Status: OK", "Email: Active", "Last: 14d ago"],
    },
  ];

  cols.forEach((c, i) => {
    const cx = 48 + i * 488;
    ctx.fillStyle = "#0c0e11";
    roundRect(ctx, cx, 134, 464, 656, 16);
    ctx.fill();
    ctx.strokeStyle = "#2f333a";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = c.color;
    roundRect(ctx, cx + 36, 174, 72, 8, 4);
    ctx.fill();

    ctx.font = "700 34px ui-sans-serif, system-ui, sans-serif";
    ctx.fillStyle = "#fafafa";
    ctx.fillText(c.title, cx + 36, 240);

    ctx.font = "700 42px ui-monospace, SFMono-Regular, monospace";
    ctx.fillStyle = c.color;
    ctx.fillText(c.stat, cx + 36, 304);

    c.items.forEach((it, j) => {
      const iy = 408 + j * 124;
      ctx.fillStyle = "#111419";
      roundRect(ctx, cx + 32, iy - 46, 400, 92, 12);
      ctx.fill();
      ctx.strokeStyle = "#23272f";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = c.color;
      ctx.beginPath();
      ctx.arc(cx + 64, iy, 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = "600 30px ui-monospace, SFMono-Regular, monospace";
      ctx.fillStyle = "#f4f4f5";
      ctx.fillText(it, cx + 92, iy + 10);
    });
  });

  return createUiCanvasTexture(canvas);
}

/**
 * Texture for Contact -> Support & SLA availability panel.
 */
export function createSupportPanelTexture(targetWidthPx?: number): THREE.CanvasTexture {
  const w = 1280;
  const h = 768;
  const { canvas, ctx } = createUiCanvas(w, h, targetWidthPx);

  ctx.fillStyle = "#09090b";
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = "#27272a";
  ctx.lineWidth = 2;
  roundRect(ctx, 24, 24, w - 48, h - 48, 18);
  ctx.stroke();

  ctx.fillStyle = "rgba(16,185,129,0.14)";
  roundRect(ctx, 64, 64, 340, 56, 28);
  ctx.fill();
  ctx.strokeStyle = "rgba(16,185,129,0.4)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#10b981";
  ctx.beginPath();
  ctx.arc(98, 92, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = "700 24px ui-sans-serif, system-ui, sans-serif";
  ctx.fillStyle = "#34d399";
  ctx.fillText("Support Online", 122, 100);

  ctx.font = "700 54px ui-sans-serif, system-ui, sans-serif";
  ctx.fillStyle = "#fafafa";
  ctx.fillText("hello@nigrani24x7.com", 64, 200);

  ctx.font = "500 28px ui-sans-serif, system-ui, sans-serif";
  ctx.fillStyle = "#9ca3af";
  ctx.fillText("Direct answers from the engineering team.", 64, 250);

  const metrics = [
    ["AVG REPLY", "< 1 day", "#10b981"],
    ["STATUS", "Online", "#34d399"],
    ["MIGRATION", "Assisted", "#38bdf8"],
  ];
  metrics.forEach(([label, val, col], i) => {
    const mx = 64 + i * 392;
    ctx.fillStyle = "#0e1014";
    roundRect(ctx, mx, 312, 368, 172, 14);
    ctx.fill();
    ctx.strokeStyle = "#2f333a";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.font = "700 22px ui-monospace, SFMono-Regular, monospace";
    ctx.fillStyle = "#9ca3af";
    ctx.fillText(label!, mx + 30, 366);

    ctx.font = "700 46px ui-sans-serif, system-ui, sans-serif";
    ctx.fillStyle = col!;
    ctx.fillText(val!, mx + 30, 438);
  });

  // Coverage strip
  ctx.font = "700 22px ui-monospace, SFMono-Regular, monospace";
  ctx.fillStyle = "#9ca3af";
  ctx.fillText("GLOBAL COVERAGE  ·  APAC  ·  EU  ·  US", 64, 558);

  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = i === 10 ? "#f59e0b" : "#10b981";
    roundRect(ctx, 64 + i * 72, 588, 56, 88, 8);
    ctx.fill();
  }

  return createUiCanvasTexture(canvas);
}

/**
 * Texture for Login page — Live Command Access & Security Summary (front-facing).
 */
export function createAuthLoginTexture(targetWidthPx?: number): THREE.CanvasTexture {
  const w = 1280;
  const h = 920;
  const { canvas, ctx } = createUiCanvas(w, h, targetWidthPx);

  ctx.fillStyle = "#09090b";
  ctx.fillRect(0, 0, w, h);

  // Subtle top bar
  ctx.fillStyle = "#0d0f13";
  ctx.fillRect(0, 0, w, 78);
  ctx.strokeStyle = "#27272a";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, 78);
  ctx.lineTo(w, 78);
  ctx.stroke();

  ctx.fillStyle = "#10b981";
  ctx.beginPath();
  ctx.arc(46, 39, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = "600 20px ui-sans-serif, system-ui, sans-serif";
  ctx.fillStyle = "#fafafa";
  ctx.fillText("Nigrani24x7  /  Command Console", 68, 46);

  ctx.font = "500 15px ui-monospace, SFMono-Regular, monospace";
  ctx.fillStyle = "#34d399";
  ctx.textAlign = "right";
  ctx.fillText("ALL SYSTEMS OPERATIONAL", w - 42, 44);
  ctx.textAlign = "left";

  // 3 KPI summary blocks
  const kpis = [
    ["UPTIME (30D)", "99.98%", "#34d399"],
    ["ACTIVE MONITORS", "24", "#fafafa"],
    ["AVG LATENCY", "118 ms", "#38bdf8"],
  ];
  kpis.forEach(([label, val, col], i) => {
    const x = 48 + i * 400;
    ctx.fillStyle = "#0c0e11";
    roundRect(ctx, x, 118, 376, 148, 12);
    ctx.fill();
    ctx.strokeStyle = "#27272a";
    ctx.stroke();

    ctx.font = "500 15px ui-monospace, SFMono-Regular, monospace";
    ctx.fillStyle = "#71717a";
    ctx.fillText(label!, x + 28, 166);

    ctx.font = "700 44px ui-sans-serif, system-ui, sans-serif";
    ctx.fillStyle = col!;
    ctx.fillText(val!, x + 28, 228);
  });

  // Live probe activity panel
  ctx.fillStyle = "#0c0e11";
  roundRect(ctx, 48, 304, w - 96, 344, 12);
  ctx.fill();
  ctx.strokeStyle = "#27272a";
  ctx.stroke();

  ctx.font = "600 22px ui-sans-serif, system-ui, sans-serif";
  ctx.fillStyle = "#fafafa";
  ctx.fillText("Live Monitor Status", 82, 356);
  ctx.font = "400 16px ui-monospace, SFMono-Regular, monospace";
  ctx.fillStyle = "#71717a";
  ctx.fillText("Checked continuously around the clock", 82, 386);

  const monitors = [
    ["Website · nigrani24x7.com", "200 OK", "92 ms", "#10b981"],
    ["API · api.nigrani24x7.com/v1", "200 OK", "118 ms", "#38bdf8"],
    ["Cron · billing-nightly-sync", "ON TIME", "4m ago", "#a855f7"],
    ["Status · status.nigrani24x7.com", "200 OK", "46 ms", "#10b981"],
  ];
  monitors.forEach(([name, st, ms, col], i) => {
    const ry = 446 + i * 48;
    ctx.fillStyle = col!;
    ctx.beginPath();
    ctx.arc(92, ry - 6, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = "500 19px ui-monospace, SFMono-Regular, monospace";
    ctx.fillStyle = "#e4e4e7";
    ctx.fillText(name!, 114, ry);

    ctx.font = "600 16px ui-monospace, SFMono-Regular, monospace";
    ctx.fillStyle = col!;
    ctx.fillText(st!, 890, ry);

    ctx.font = "400 17px ui-monospace, SFMono-Regular, monospace";
    ctx.fillStyle = "#a1a1aa";
    ctx.textAlign = "right";
    ctx.fillText(ms!, w - 82, ry);
    ctx.textAlign = "left";
  });

  // Security & auth compliance strip
  ctx.fillStyle = "#0c0e11";
  roundRect(ctx, 48, 684, w - 96, 184, 12);
  ctx.fill();
  ctx.strokeStyle = "#27272a";
  ctx.stroke();

  ctx.font = "600 20px ui-sans-serif, system-ui, sans-serif";
  ctx.fillStyle = "#fafafa";
  ctx.fillText("Security & Access Controls", 82, 738);

  const controls = [
    ["Private", "Protected in transit"],
    ["Vaulted", "Safeguarded keys"],
    ["Roles", "Workspace access"],
    ["Isolated", "Safe check execution"],
  ];
  controls.forEach(([title, desc], i) => {
    const cx = 82 + i * 288;
    ctx.fillStyle = "#111419";
    roundRect(ctx, cx, 766, 266, 72, 10);
    ctx.fill();
    ctx.strokeStyle = "#1f2228";
    ctx.stroke();

    ctx.font = "600 18px ui-monospace, SFMono-Regular, monospace";
    ctx.fillStyle = "#34d399";
    ctx.fillText(title!, cx + 18, 796);
    ctx.font = "400 14px ui-sans-serif, system-ui, sans-serif";
    ctx.fillStyle = "#71717a";
    ctx.fillText(desc!, cx + 18, 822);
  });

  return createUiCanvasTexture(canvas);
}

/**
 * Texture for Register page — 60-Second Onboarding Preview (front-facing).
 */
export function createAuthRegisterTexture(targetWidthPx?: number): THREE.CanvasTexture {
  const w = 1280;
  const h = 920;
  const { canvas, ctx } = createUiCanvas(w, h, targetWidthPx);

  ctx.fillStyle = "#09090b";
  ctx.fillRect(0, 0, w, h);

  ctx.font = "600 16px ui-monospace, SFMono-Regular, monospace";
  ctx.fillStyle = "#34d399";
  ctx.fillText("QUICKSTART WORKSPACE", 56, 76);

  ctx.font = "700 42px ui-sans-serif, system-ui, sans-serif";
  ctx.fillStyle = "#fafafa";
  ctx.fillText("From zero to monitored in 60s", 56, 130);

  ctx.font = "400 20px ui-sans-serif, system-ui, sans-serif";
  ctx.fillStyle = "#a1a1aa";
  ctx.fillText("No agents to install. No YAML config. Start free with 5 monitors.", 56, 168);

  const steps = [
    {
      num: "01",
      title: "Add your first monitor",
      desc: "Website URL, API endpoint with protected headers, or cron heartbeat token.",
      badge: "SITES / APIS / CRON",
      color: "#10b981",
    },
    {
      num: "02",
      title: "Connect alert channels",
      desc: "Receive instant email alerts and verified notifications on every incident & recovery.",
      badge: "EMAIL + ALERTS",
      color: "#38bdf8",
    },
    {
      num: "03",
      title: "Share your public status page",
      desc: "Publish live uptime bars and incident timelines on your own branded domain.",
      badge: "CUSTOM DOMAIN",
      color: "#a855f7",
    },
  ];

  steps.forEach((s, i) => {
    const sy = 224 + i * 184;
    ctx.fillStyle = "#0c0e11";
    roundRect(ctx, 56, sy, w - 112, 154, 14);
    ctx.fill();
    ctx.strokeStyle = "#27272a";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Left accent strip
    ctx.fillStyle = s.color;
    roundRect(ctx, 56, sy + 24, 6, 106, 3);
    ctx.fill();

    ctx.font = "700 26px ui-monospace, SFMono-Regular, monospace";
    ctx.fillStyle = s.color;
    ctx.fillText(s.num, 96, sy + 64);

    ctx.font = "600 26px ui-sans-serif, system-ui, sans-serif";
    ctx.fillStyle = "#fafafa";
    ctx.fillText(s.title, 154, sy + 64);

    ctx.font = "400 18px ui-sans-serif, system-ui, sans-serif";
    ctx.fillStyle = "#a1a1aa";
    ctx.fillText(s.desc, 154, sy + 106);

    ctx.fillStyle = `${s.color}1a`;
    roundRect(ctx, w - 306, sy + 42, 214, 38, 19);
    ctx.fill();
    ctx.strokeStyle = `${s.color}55`;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.font = "600 14px ui-monospace, SFMono-Regular, monospace";
    ctx.fillStyle = s.color;
    ctx.textAlign = "center";
    ctx.fillText(s.badge, w - 199, sy + 66);
    ctx.textAlign = "left";
  });

  // Free plan footer bar
  ctx.fillStyle = "#0c0e11";
  roundRect(ctx, 56, 782, w - 112, 86, 12);
  ctx.fill();
  ctx.strokeStyle = "rgba(16,185,129,0.32)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const perks = ["✓  5 free monitors", "✓  No credit card required", "✓  Cancel or upgrade anytime"];
  perks.forEach((p, i) => {
    ctx.font = "500 19px ui-sans-serif, system-ui, sans-serif";
    ctx.fillStyle = "#d4d4d8";
    ctx.fillText(p, 96 + i * 384, 832);
  });

  return createUiCanvasTexture(canvas);
}
