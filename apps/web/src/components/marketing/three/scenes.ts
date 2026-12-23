import * as THREE from "three";
import {
  PANEL_COLORS,
  createEdgeOutline,
  createRoundedBoxGeometry,
  createStudioFloor,
  latLonToVector3,
  type SceneContext,
  type SceneController,
} from "./engine";
import {
  createAlertCardTexture,
  createApiInspectorTexture,
  createAuthLoginTexture,
  createAuthRegisterTexture,
  createCronSchedulerTexture,
  createDashboardScreenTexture,
  createEarthTextures,
  createHeartbeatBackdropTexture,
  createLayerPlateTexture,
  createOutboxQueueTexture,
  createStatusHeaderTexture,
  createSupportPanelTexture,
  createWorkspaceOverviewTexture,
} from "./textures";

export type MonitoringSceneId =
  | "global-network"
  | "incident-alerts"
  | "heartbeat-timeline"
  | "hero-dashboard"
  | "about-observability"
  | "status-uptime"
  | "api-checks"
  | "alert-outbox"
  | "cron-scheduler"
  | "workspace-overview"
  | "support-regions"
  | "auth-login"
  | "auth-register";

/**
 * 1. Global Network Monitoring — Matte architectural graphite Earth globe
 * with restrained atmospheric rim, precision brushed-aluminum rings,
 * crisp regional probe markers, and thin latency arcs.
 */
export function buildGlobalNetworkScene(ctx: SceneContext): SceneController {
  ctx.camera.position.set(0, 0, 6.8);
  ctx.camera.lookAt(0, 0, 0);

  createStudioFloor(ctx, -2.55, 24);

  const globeGroup = new THREE.Group();
  ctx.root.add(globeGroup);

  const { albedo, emissive, roughness } = createEarthTextures();
  ctx.trackTex(albedo);
  ctx.trackTex(emissive);
  ctx.trackTex(roughness);

  const globeRadius = 1.85;
  const globeGeo = ctx.trackGeo(new THREE.SphereGeometry(globeRadius, 80, 80));
  const globeMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      map: albedo,
      emissiveMap: emissive,
      emissive: new THREE.Color(PANEL_COLORS.emerald),
      emissiveIntensity: 0.65,
      roughnessMap: roughness,
      roughness: 0.85,
      metalness: 0.14,
      envMapIntensity: 0.35,
    })
  );
  const globe = new THREE.Mesh(globeGeo, globeMat);
  globe.castShadow = true;
  globeGroup.add(globe);

  // Very subtle architectural rim haze (not a neon halo)
  const atmoGeo = ctx.trackGeo(new THREE.SphereGeometry(globeRadius * 1.032, 64, 64));
  const atmoMat = ctx.trackMat(
    new THREE.ShaderMaterial({
      uniforms: {
        rimColor: { value: new THREE.Color(0x52525b) },
        accentColor: { value: new THREE.Color(PANEL_COLORS.emeraldMuted) },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 rimColor;
        uniform vec3 accentColor;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          float fresnel = pow(max(0.0, 0.72 - dot(vNormal, vViewDir)), 4.0);
          vec3 col = mix(rimColor, accentColor, 0.32);
          gl_FragColor = vec4(col, clamp(fresnel * 0.42, 0.0, 0.36));
        }
      `,
      blending: THREE.NormalBlending,
      side: THREE.FrontSide,
      transparent: true,
      depthWrite: false,
    })
  );
  globeGroup.add(new THREE.Mesh(atmoGeo, atmoMat));

  // Thin precision latitude/longitude gimbal rings (matte dark anodized aluminum)
  const ringMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x272a30,
      metalness: 0.55,
      roughness: 0.58,
      envMapIntensity: 0.45,
    })
  );
  const ring1 = new THREE.Mesh(
    ctx.trackGeo(new THREE.TorusGeometry(2.26, 0.008, 12, 128)),
    ringMat
  );
  ring1.rotation.x = Math.PI * 0.46;
  globeGroup.add(ring1);

  const ring2 = new THREE.Mesh(
    ctx.trackGeo(new THREE.TorusGeometry(2.46, 0.006, 12, 128)),
    ctx.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1e2228,
        metalness: 0.45,
        roughness: 0.65,
      })
    )
  );
  ring2.rotation.x = -Math.PI * 0.34;
  ring2.rotation.y = Math.PI * 0.16;
  globeGroup.add(ring2);

  // Regional monitoring edge probe nodes
  const nodes: Array<{ lat: number; lon: number; color: number }> = [
    { lat: 40.7, lon: -74.0, color: PANEL_COLORS.emerald }, // New York
    { lat: 37.7, lon: -122.4, color: PANEL_COLORS.sky }, // San Francisco
    { lat: 51.5, lon: -0.1, color: PANEL_COLORS.emerald }, // London
    { lat: 50.1, lon: 8.7, color: PANEL_COLORS.emerald }, // Frankfurt
    { lat: 19.0, lon: 72.8, color: PANEL_COLORS.emerald }, // Mumbai
    { lat: 1.3, lon: 103.8, color: PANEL_COLORS.emerald }, // Singapore
    { lat: 35.7, lon: 139.7, color: PANEL_COLORS.sky }, // Tokyo
    { lat: -33.9, lon: 151.2, color: PANEL_COLORS.emerald }, // Sydney
    { lat: -23.5, lon: -46.6, color: PANEL_COLORS.amberBright }, // Sao Paulo
  ];

  const beacons: Array<{ ring: THREE.Mesh; phase: number }> = [];
  const nodeGeo = ctx.trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.04, 16));
  const pulseGeo = ctx.trackGeo(new THREE.RingGeometry(0.048, 0.068, 28));

  const vectors = nodes.map((n, idx) => {
    const pos = latLonToVector3(n.lat, n.lon, globeRadius + 0.008);
    const marker = new THREE.Mesh(
      nodeGeo,
      ctx.trackMat(
        new THREE.MeshBasicMaterial({
          color: n.color,
        })
      )
    );
    marker.position.copy(pos);
    marker.lookAt(pos.clone().multiplyScalar(2));
    marker.rotateX(Math.PI / 2);
    globeGroup.add(marker);

    const pulseRing = new THREE.Mesh(
      pulseGeo,
      ctx.trackMat(
        new THREE.MeshBasicMaterial({
          color: n.color,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.45,
        })
      )
    );
    pulseRing.position.copy(pos.clone().multiplyScalar(1.006));
    pulseRing.lookAt(pos.clone().multiplyScalar(2));
    globeGroup.add(pulseRing);
    beacons.push({ ring: pulseRing, phase: idx * 0.65 });
    return pos;
  });

  // Thin crisp monitoring route arcs
  const routePairs: Array<[number, number]> = [
    [0, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 1], [1, 0], [0, 8], [5, 7],
  ];
  const packets: Array<{
    curve: THREE.QuadraticBezierCurve3;
    mesh: THREE.Mesh;
    speed: number;
    offset: number;
  }> = [];
  const packetGeo = ctx.trackGeo(new THREE.SphereGeometry(0.024, 10, 10));

  routePairs.forEach(([a, b], i) => {
    const p1 = vectors[a];
    const p2 = vectors[b];
    if (!p1 || !p2) return;
    const mid = p1.clone().add(p2).multiplyScalar(0.5);
    const dist = p1.distanceTo(p2);
    mid.normalize().multiplyScalar(globeRadius + 0.24 + dist * 0.18);

    const curve = new THREE.QuadraticBezierCurve3(p1, mid, p2);
    const tubeGeo = ctx.trackGeo(new THREE.TubeGeometry(curve, 40, 0.0045, 6, false));
    const color = i % 3 === 0 ? PANEL_COLORS.skyMuted : PANEL_COLORS.emeraldMuted;
    const tubeMat = ctx.trackMat(
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.52,
      })
    );
    globeGroup.add(new THREE.Mesh(tubeGeo, tubeMat));

    const packet = new THREE.Mesh(
      packetGeo,
      ctx.trackMat(
        new THREE.MeshBasicMaterial({
          color: i % 3 === 0 ? PANEL_COLORS.sky : PANEL_COLORS.emeraldBright,
        })
      )
    );
    globeGroup.add(packet);
    packets.push({ curve, mesh: packet, speed: 0.22 + (i % 3) * 0.06, offset: i * 0.17 });
  });

  globeGroup.rotation.y = -2.25;
  globeGroup.rotation.x = 0.2;

  return {
    context: ctx,
    update(elapsed, delta) {
      globeGroup.rotation.y += delta * 0.08;

      for (const b of beacons) {
        const phase = (elapsed * 0.75 + b.phase) % 1.6;
        const s = 1 + phase * 1.4;
        b.ring.scale.set(s, s, 1);
        (b.ring.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.45 * (1 - phase / 1.6));
      }

      for (const p of packets) {
        const t = (elapsed * p.speed + p.offset) % 1;
        p.mesh.position.copy(p.curve.getPointAt(t));
      }
    },
  };
}

/**
 * 2. Incident & Alert Outbox — Layered matte-black UI notification cards
 * stepped in clean architectural 3D perspective showing the real transactional
 * delivery lifecycle: Incident Open -> Signed Webhook -> Service Recovered.
 */
export function buildIncidentAlertsScene(ctx: SceneContext): SceneController {
  ctx.camera.position.set(0, 0, 7.6);
  ctx.camera.lookAt(0, 0, 0);

  createStudioFloor(ctx, -2.25, 24);

  const stackGroup = new THREE.Group();
  ctx.root.add(stackGroup);

  const cardDefs = [
    {
      pos: new THREE.Vector3(-1.35, 1.05, 0),
      badge: "INCIDENT OPEN",
      badgeColor: "#f43f5e",
      title: "api.nigrani24x7.com",
      subtitle: "HTTP 503 · Confirmed on 2nd consecutive check",
      meta: "EMAIL ALERT  ·  DELIVERY QUEUED",
      payload: '{\n  "event": "incident.opened",\n  "statusCode": 503, "attempt": 2\n}',
      time: "14:02:11 UTC",
      lineColor: PANEL_COLORS.rose,
    },
    {
      pos: new THREE.Vector3(0.0, 0.0, 0.02),
      badge: "VERIFIED ALERT",
      badgeColor: "#38bdf8",
      title: "Notification Dispatch",
      subtitle: "Delivered with verified signature",
      meta: "NOTIFICATION  ·  200 OK (84ms)",
      payload: '{\n  "event": "alert.dispatched",\n  "status": "verified"\n}',
      time: "14:02:12 UTC",
      lineColor: PANEL_COLORS.sky,
    },
    {
      pos: new THREE.Vector3(1.35, -1.05, 0.04),
      badge: "RESOLVED",
      badgeColor: "#10b981",
      title: "Service Recovered",
      subtitle: "Endpoint healthy · Downtime duration 1m 42s",
      meta: "STATUS 200  ·  AVG LATENCY 118ms",
      payload: '{\n  "event": "incident.resolved",\n  "durationSec": 102, "statusCode": 200\n}',
      time: "14:03:53 UTC",
      lineColor: PANEL_COLORS.emerald,
    },
  ];

  const cardGeo = ctx.trackGeo(createRoundedBoxGeometry(3.45, 1.88, 0.075, 0.08, 0.01));
  const chassisMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      color: PANEL_COLORS.chassis,
      metalness: 0.32,
      roughness: 0.62,
      envMapIntensity: 0.35,
    })
  );

  const cards: Array<{ group: THREE.Group; baseY: number; phase: number }> = [];
  const packets: Array<{
    curve: THREE.LineCurve3;
    mesh: THREE.Mesh;
    offset: number;
  }> = [];
  const packetGeo = ctx.trackGeo(new THREE.SphereGeometry(0.032, 10, 10));

  cardDefs.forEach((def, idx) => {
    const cg = new THREE.Group();
    cg.position.copy(def.pos);

    const slab = new THREE.Mesh(cardGeo, chassisMat);
    slab.castShadow = true;
    slab.receiveShadow = true;
    cg.add(slab);

    cg.add(createEdgeOutline(ctx, cardGeo, PANEL_COLORS.border, 0.85));

    const tex = createAlertCardTexture(def, ctx.getTargetTextureWidth(0.55));
    ctx.trackTex(tex);
    const face = new THREE.Mesh(
      ctx.trackGeo(new THREE.PlaneGeometry(3.38, 1.82)),
      ctx.trackMat(
        new THREE.MeshBasicMaterial({
          map: tex,
          toneMapped: false,
        })
      )
    );
    face.position.z = 0.04;
    cg.add(face);

    stackGroup.add(cg);
    cards.push({ group: cg, baseY: def.pos.y, phase: idx * 1.1 });

    // Subtle hairline connector linking each stage in the outbox sequence
    if (idx < cardDefs.length - 1) {
      const nextDef = cardDefs[idx + 1]!;
      const start = def.pos.clone().add(new THREE.Vector3(0.95, -0.5, 0.06));
      const end = nextDef.pos.clone().add(new THREE.Vector3(-0.95, 0.5, -0.06));
      const curve = new THREE.LineCurve3(start, end);

      const lineGeo = ctx.trackGeo(new THREE.BufferGeometry().setFromPoints([start, end]));
      const lineMat = ctx.trackMat(
        new THREE.LineBasicMaterial({
          color: 0x3f3f46,
          transparent: true,
          opacity: 0.9,
        })
      );
      stackGroup.add(new THREE.Line(lineGeo, lineMat));

      const pkt = new THREE.Mesh(
        packetGeo,
        ctx.trackMat(new THREE.MeshBasicMaterial({ color: nextDef.lineColor }))
      );
      stackGroup.add(pkt);
      packets.push({ curve, mesh: pkt, offset: idx * 0.45 });
    }
  });

  return {
    context: ctx,
    update(elapsed) {
      for (const c of cards) {
        c.group.position.y = c.baseY;
      }
      for (const p of packets) {
        const t = (elapsed * 0.55 + p.offset) % 1;
        p.mesh.position.copy(p.curve.getPointAt(t));
      }
    },
  };
}

/**
 * 3. Cron Heartbeat Timeline — Framed OLED telemetry monitor with real
 * matte-extruded 3D HeartbeatStrip bars and a crisp latency pulse trace.
 */
export function buildHeartbeatTimelineScene(ctx: SceneContext): SceneController {
  ctx.camera.position.set(0, 0, 7.2);
  ctx.camera.lookAt(0, 0, 0);

  createStudioFloor(ctx, -1.95, 24);

  const stage = new THREE.Group();
  ctx.root.add(stage);

  // Clean anodized aluminum display panel
  const frameGeo = ctx.trackGeo(createRoundedBoxGeometry(6.8, 2.95, 0.12, 0.1, 0.012));
  const frameMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      color: PANEL_COLORS.chassis,
      metalness: 0.3,
      roughness: 0.65,
    })
  );
  const frame = new THREE.Mesh(frameGeo, frameMat);
  frame.castShadow = true;
  stage.add(frame);
  stage.add(createEdgeOutline(ctx, frameGeo, PANEL_COLORS.border, 0.8));

  const bgTex = createHeartbeatBackdropTexture(ctx.getTargetTextureWidth(0.95));
  ctx.trackTex(bgTex);
  const screen = new THREE.Mesh(
    ctx.trackGeo(new THREE.PlaneGeometry(6.62, 2.78)),
    ctx.trackMat(new THREE.MeshBasicMaterial({ map: bgTex, toneMapped: false }))
  );
  screen.position.z = 0.062;
  stage.add(screen);

  // 36 crisp matte 3D HeartbeatStrip bars matching monitoring-charts.tsx
  const bars: Array<{ mesh: THREE.Mesh; baseScale: number; phase: number }> = [];
  const barGeo = ctx.trackGeo(createRoundedBoxGeometry(0.11, 0.62, 0.16, 0.015, 0.006));

  for (let i = 0; i < 36; i++) {
    const x = -2.92 + i * 0.167;
    const isCron = i % 9 === 4;
    const isSlow = i === 22;
    const color = isCron
      ? PANEL_COLORS.purple
      : isSlow
        ? PANEL_COLORS.amberBright
        : PANEL_COLORS.emerald;

    const bar = new THREE.Mesh(
      barGeo,
      ctx.trackMat(
        new THREE.MeshStandardMaterial({
          color,
          metalness: 0.1,
          roughness: 0.55,
          envMapIntensity: 0.3,
        })
      )
    );
    bar.position.set(x, -0.58, 0.15);
    stage.add(bar);
    bars.push({
      mesh: bar,
      baseScale: isCron ? 1.15 : isSlow ? 0.62 : 0.92,
      phase: i * 0.25,
    });
  }

  // Crisp 3D oscilloscope heartbeat curve hovering cleanly in front of the grid
  const pts: THREE.Vector3[] = [];
  const samples = 112;
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const x = -2.96 + t * 5.92;
    const cycle = (t * 4.0) % 1;
    let y = 0;
    if (cycle > 0.39 && cycle < 0.43) y = 0.14;
    else if (cycle >= 0.43 && cycle < 0.47) y = -0.22;
    else if (cycle >= 0.47 && cycle < 0.505) y = 0.72;
    else if (cycle >= 0.505 && cycle < 0.545) y = -0.34;
    else if (cycle >= 0.545 && cycle < 0.6) y = 0.16;
    pts.push(new THREE.Vector3(x, 0.16 + y, 0.2));
  }
  const waveCurve = new THREE.CatmullRomCurve3(pts);
  stage.add(
    new THREE.Mesh(
      ctx.trackGeo(new THREE.TubeGeometry(waveCurve, 180, 0.016, 8, false)),
      ctx.trackMat(new THREE.MeshBasicMaterial({ color: PANEL_COLORS.emeraldBright }))
    )
  );

  // Subtle moving scan indicator dot
  const tracer = new THREE.Mesh(
    ctx.trackGeo(new THREE.SphereGeometry(0.048, 14, 14)),
    ctx.trackMat(new THREE.MeshBasicMaterial({ color: 0xecfdf5 }))
  );
  stage.add(tracer);

  return {
    context: ctx,
    update(elapsed) {
      tracer.position.copy(waveCurve.getPointAt((elapsed * 0.22) % 1));

      for (const b of bars) {
        const s = b.baseScale + Math.sin(elapsed * 1.4 - b.phase) * 0.045;
        b.mesh.scale.y = s;
        b.mesh.position.y = -0.88 + (0.62 * s) / 2;
      }
    },
  };
}

/**
 * 4. Hero Dashboard — Faithful 3D architectural hardware frame of the actual
 * Nigrani24x7 Dashboard with crisp retina UI and subtle raised 3D chart layers.
 */
export function buildHeroDashboardScene(ctx: SceneContext): SceneController {
  ctx.camera.position.set(0, 0, 7.85);
  ctx.camera.lookAt(0, 0, 0);

  createStudioFloor(ctx, -2.35, 26);

  const stage = new THREE.Group();
  ctx.root.add(stage);

  // Precision matte anodized display enclosure
  const bezelGeo = ctx.trackGeo(createRoundedBoxGeometry(7.0, 4.38, 0.12, 0.12, 0.015));
  const bezelMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      color: PANEL_COLORS.chassis,
      metalness: 0.35,
      roughness: 0.58,
      envMapIntensity: 0.38,
    })
  );
  const bezel = new THREE.Mesh(bezelGeo, bezelMat);
  bezel.castShadow = true;
  stage.add(bezel);
  stage.add(createEdgeOutline(ctx, bezelGeo, PANEL_COLORS.border, 0.85));

  // Retina UI Dashboard Screen (MeshBasicMaterial keeps exact real dashboard colors)
  const dashTex = createDashboardScreenTexture(ctx.getTargetTextureWidth(0.95));
  ctx.trackTex(dashTex);
  const screen = new THREE.Mesh(
    ctx.trackGeo(new THREE.PlaneGeometry(6.82, 4.24)),
    ctx.trackMat(
      new THREE.MeshBasicMaterial({
        map: dashTex,
        toneMapped: false,
      })
    )
  );
  screen.position.z = 0.064;
  stage.add(screen);

  // Subtle physically raised Uptime Bars (bottom-left card region)
  const bars: Array<{ mesh: THREE.Mesh; base: number; phase: number }> = [];
  const barGeo = ctx.trackGeo(createRoundedBoxGeometry(0.115, 0.62, 0.08, 0.014, 0.006));
  for (let i = 0; i < 14; i++) {
    const hScale = 0.68 + Math.sin(i * 0.55) * 0.18 + (i === 9 ? -0.22 : 0.08);
    const bar = new THREE.Mesh(
      barGeo,
      ctx.trackMat(
        new THREE.MeshStandardMaterial({
          color: i === 9 ? PANEL_COLORS.amberBright : PANEL_COLORS.emerald,
          metalness: 0.08,
          roughness: 0.52,
          envMapIntensity: 0.25,
        })
      )
    );
    bar.position.set(-1.82 + i * 0.165, -1.48, 0.11);
    stage.add(bar);
    bars.push({ mesh: bar, base: hScale, phase: i * 0.35 });
  }

  // Subtle physically raised Health Distribution Donut (middle-right card region)
  const donutGroup = new THREE.Group();
  donutGroup.position.set(2.48, 0.14, 0.13);
  stage.add(donutGroup);

  const segDefs = [
    { arc: Math.PI * 1.54, color: PANEL_COLORS.green },
    { arc: Math.PI * 0.24, color: PANEL_COLORS.amberBright },
    { arc: Math.PI * 0.14, color: PANEL_COLORS.zinc },
  ];
  let rot = 0.4;
  for (const s of segDefs) {
    const seg = new THREE.Mesh(
      ctx.trackGeo(new THREE.TorusGeometry(0.38, 0.072, 16, 48, s.arc)),
      ctx.trackMat(
        new THREE.MeshStandardMaterial({
          color: s.color,
          metalness: 0.1,
          roughness: 0.5,
          envMapIntensity: 0.25,
        })
      )
    );
    seg.rotation.z = rot;
    donutGroup.add(seg);
    rot += s.arc + 0.04;
  }

  return {
    context: ctx,
    update(elapsed, delta) {
      donutGroup.rotation.z += delta * 0.12;

      for (const b of bars) {
        const s = b.base + Math.sin(elapsed * 1.2 + b.phase) * 0.04;
        b.mesh.scale.y = s;
        b.mesh.position.y = -1.78 + (0.62 * s) / 2;
      }
    },
  };
}

/**
 * 5. About Observability — Clean architectural exploded isometric stack of
 * the 4 real Nigrani24x7 platform layers with sharp OLED plates.
 */
export function buildAboutObservabilityScene(ctx: SceneContext): SceneController {
  ctx.camera.position.set(0, 0, 7.6);
  ctx.camera.lookAt(0, 0, 0);

  createStudioFloor(ctx, -2.35, 24);

  const stack = new THREE.Group();
  ctx.root.add(stack);

  const layers = [
    {
      y: 0.92,
      x: -1.75,
      layer: "LAYER 04",
      title: "Status Pages",
      subtitle: "Public uptime on your domain",
      accent: "#10b981",
      metrics: "30D HISTORY · INCIDENT TIMELINE",
    },
    {
      y: 0.92,
      x: 1.75,
      layer: "LAYER 03",
      title: "Alert Delivery",
      subtitle: "Email & verified notifications",
      accent: "#38bdf8",
      metrics: "RETRY QUEUE · RELIABLE",
    },
    {
      y: -0.92,
      x: -1.75,
      layer: "LAYER 02",
      title: "Check Engine",
      subtitle: "HTTP, API & cron heartbeats",
      accent: "#a855f7",
      metrics: "TWO-STRIKE · <60S INTERVAL",
    },
    {
      y: -0.92,
      x: 1.75,
      layer: "LAYER 01",
      title: "Safety & Privacy",
      subtitle: "Protected credentials & checks",
      accent: "#d97706",
      metrics: "PRIVATE · ALWAYS ON",
    },
  ];

  const plateGeo = ctx.trackGeo(createRoundedBoxGeometry(3.15, 1.62, 0.08, 0.08, 0.01));
  const chassisMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      color: PANEL_COLORS.chassis,
      metalness: 0.35,
      roughness: 0.62,
    })
  );

  layers.forEach((l) => {
    const pg = new THREE.Group();
    pg.position.set(l.x, l.y, 0);

    const slab = new THREE.Mesh(plateGeo, chassisMat);
    slab.castShadow = true;
    slab.receiveShadow = true;
    pg.add(slab);
    pg.add(createEdgeOutline(ctx, plateGeo, PANEL_COLORS.border, 0.85));

    const tex = createLayerPlateTexture(l, ctx.getTargetTextureWidth(0.55));
    ctx.trackTex(tex);
    const face = new THREE.Mesh(
      ctx.trackGeo(new THREE.PlaneGeometry(3.06, 1.54)),
      ctx.trackMat(new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }))
    );
    face.position.z = 0.044;
    pg.add(face);

    stack.add(pg);
  });

  // Subtle horizontal & vertical pulse indicator dot crossing the center
  const pulseDot = new THREE.Mesh(
    ctx.trackGeo(new THREE.SphereGeometry(0.055, 14, 14)),
    ctx.trackMat(new THREE.MeshBasicMaterial({ color: PANEL_COLORS.emeraldBright }))
  );
  pulseDot.position.set(0, 0, 0.08);
  stack.add(pulseDot);

  return {
    context: ctx,
    update(elapsed) {
      const s = 1 + Math.sin(elapsed * 2.2) * 0.28;
      pulseDot.scale.set(s, s, 1);
    },
  };
}

/**
 * 6. Status Uptime — Faithful Public Status Page display paired with
 * a crisp 30-day matte-extruded UptimeBar array matching uptime-bar.tsx.
 */
export function buildStatusUptimeScene(ctx: SceneContext): SceneController {
  ctx.camera.position.set(0, 0, 7.2);
  ctx.camera.lookAt(0, 0, 0);

  createStudioFloor(ctx, -2.05, 24);

  const group = new THREE.Group();
  ctx.root.add(group);

  // Clean anodized status board frame
  const slabGeo = ctx.trackGeo(createRoundedBoxGeometry(6.35, 2.65, 0.1, 0.1, 0.012));
  const slabMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      color: PANEL_COLORS.chassis,
      metalness: 0.32,
      roughness: 0.62,
    })
  );
  const slab = new THREE.Mesh(slabGeo, slabMat);
  slab.position.set(0, 0.55, -0.2);
  slab.castShadow = true;
  group.add(slab);

  const outline = createEdgeOutline(ctx, slabGeo, PANEL_COLORS.border, 0.85);
  outline.position.copy(slab.position);
  group.add(outline);

  const headerTex = createStatusHeaderTexture(ctx.getTargetTextureWidth(0.95));
  ctx.trackTex(headerTex);
  const screen = new THREE.Mesh(
    ctx.trackGeo(new THREE.PlaneGeometry(6.18, 2.52)),
    ctx.trackMat(new THREE.MeshBasicMaterial({ map: headerTex, toneMapped: false }))
  );
  screen.position.set(0, 0.55, -0.145);
  group.add(screen);

  // Base tray for the 30-day UptimeBar
  const trayGeo = ctx.trackGeo(createRoundedBoxGeometry(6.35, 0.14, 0.72, 0.06, 0.01));
  const tray = new THREE.Mesh(trayGeo, slabMat);
  tray.position.set(0, -1.25, 0.36);
  tray.receiveShadow = true;
  group.add(tray);

  const prisms: Array<{ mesh: THREE.Mesh; baseH: number; phase: number }> = [];
  const prismGeo = ctx.trackGeo(createRoundedBoxGeometry(0.145, 0.58, 0.28, 0.016, 0.006));

  for (let i = 0; i < 30; i++) {
    const x = -2.9 + i * 0.2;
    const isDegraded = i === 12;
    const isOutage = i === 21;
    const color = isOutage
      ? PANEL_COLORS.rose
      : isDegraded
        ? PANEL_COLORS.amberBright
        : PANEL_COLORS.emerald;

    const prism = new THREE.Mesh(
      prismGeo,
      ctx.trackMat(
        new THREE.MeshStandardMaterial({
          color,
          metalness: 0.08,
          roughness: 0.52,
          envMapIntensity: 0.25,
        })
      )
    );
    prism.position.set(x, -0.88, 0.36);
    prism.castShadow = true;
    group.add(prism);
    prisms.push({
      mesh: prism,
      baseH: isOutage ? 0.5 : isDegraded ? 0.72 : 1.0,
      phase: i * 0.18,
    });
  }

  return {
    context: ctx,
    update(elapsed) {
      for (const p of prisms) {
        const s = p.baseH + Math.sin(elapsed * 1.3 - p.phase) * 0.04;
        p.mesh.scale.y = s;
        p.mesh.position.y = -1.18 + (0.58 * s) / 2;
      }
    },
  };
}

/**
 * 7. API Checks Inspector — Matte OLED HTTP/API probe monitor with raised
 * 3D HTTP status code distribution bars matching monitoring-charts.tsx colors.
 */
export function buildApiChecksScene(ctx: SceneContext): SceneController {
  ctx.camera.position.set(0, 0, 7.55);
  ctx.camera.lookAt(0, 0, 0);

  createStudioFloor(ctx, -2.25, 24);

  const stage = new THREE.Group();
  ctx.root.add(stage);

  const frameGeo = ctx.trackGeo(createRoundedBoxGeometry(6.9, 4.15, 0.12, 0.1, 0.012));
  const frameMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      color: PANEL_COLORS.chassis,
      metalness: 0.34,
      roughness: 0.6,
    })
  );
  const frame = new THREE.Mesh(frameGeo, frameMat);
  frame.castShadow = true;
  stage.add(frame);
  stage.add(createEdgeOutline(ctx, frameGeo, PANEL_COLORS.border, 0.85));

  const tex = createApiInspectorTexture(ctx.getTargetTextureWidth(0.95));
  ctx.trackTex(tex);
  const screen = new THREE.Mesh(
    ctx.trackGeo(new THREE.PlaneGeometry(6.72, 3.98)),
    ctx.trackMat(new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }))
  );
  screen.position.z = 0.064;
  stage.add(screen);

  // Raised 3D HTTP status distribution bars inside the right card panel
  const statusDefs = [
    { color: PANEL_COLORS.green, h: 1.05 }, // 2xx
    { color: PANEL_COLORS.sky, h: 0.38 }, // 3xx
    { color: PANEL_COLORS.amberBright, h: 0.24 }, // 4xx
    { color: PANEL_COLORS.rose, h: 0.14 }, // 5xx
  ];
  const barGeo = ctx.trackGeo(createRoundedBoxGeometry(0.42, 0.95, 0.16, 0.025, 0.008));
  const bars: Array<{ mesh: THREE.Mesh; baseH: number; phase: number }> = [];

  statusDefs.forEach((s, i) => {
    const bar = new THREE.Mesh(
      barGeo,
      ctx.trackMat(
        new THREE.MeshStandardMaterial({
          color: s.color,
          metalness: 0.08,
          roughness: 0.5,
          envMapIntensity: 0.25,
        })
      )
    );
    bar.position.set(0.85 + i * 0.66, 0.22, 0.15);
    stage.add(bar);
    bars.push({ mesh: bar, baseH: s.h, phase: i * 0.8 });
  });

  return {
    context: ctx,
    update(elapsed) {
      for (const b of bars) {
        const s = b.baseH + Math.sin(elapsed * 1.4 + b.phase) * 0.05;
        b.mesh.scale.y = s;
        b.mesh.position.y = -0.16 + (0.95 * s) / 2;
      }
    },
  };
}

/**
 * 8. Alert Outbox Ledger — Precision matte 3D transactional queue board
 * with animated delivery status indicator pulses.
 */
export function buildAlertOutboxScene(ctx: SceneContext): SceneController {
  ctx.camera.position.set(0, 0, 7.55);
  ctx.camera.lookAt(0, 0, 0);

  createStudioFloor(ctx, -2.25, 24);

  const stage = new THREE.Group();
  ctx.root.add(stage);

  const frameGeo = ctx.trackGeo(createRoundedBoxGeometry(6.9, 4.15, 0.12, 0.1, 0.012));
  const frameMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      color: PANEL_COLORS.chassis,
      metalness: 0.34,
      roughness: 0.6,
    })
  );
  const frame = new THREE.Mesh(frameGeo, frameMat);
  frame.castShadow = true;
  stage.add(frame);
  stage.add(createEdgeOutline(ctx, frameGeo, PANEL_COLORS.border, 0.85));

  const tex = createOutboxQueueTexture(ctx.getTargetTextureWidth(0.95));
  ctx.trackTex(tex);
  const screen = new THREE.Mesh(
    ctx.trackGeo(new THREE.PlaneGeometry(6.72, 3.98)),
    ctx.trackMat(new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }))
  );
  screen.position.z = 0.064;
  stage.add(screen);

  // Thin moving scan line indicating active outbox dispatcher
  const scanner = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(6.3, 0.018, 0.04)),
    ctx.trackMat(
      new THREE.MeshBasicMaterial({
        color: PANEL_COLORS.emerald,
        transparent: true,
        opacity: 0.55,
      })
    )
  );
  scanner.position.z = 0.11;
  stage.add(scanner);

  return {
    context: ctx,
    update(elapsed) {
      const t = (elapsed * 0.25) % 1;
      scanner.position.y = 0.9 - t * 2.25;
    },
  };
}

/**
 * 9. Cron Scheduler Matrix — Matte multi-job heartbeat board with raised
 * status indicator chips along each job row.
 */
export function buildCronSchedulerScene(ctx: SceneContext): SceneController {
  ctx.camera.position.set(0, 0, 7.55);
  ctx.camera.lookAt(0, 0, 0);

  createStudioFloor(ctx, -2.25, 24);

  const stage = new THREE.Group();
  ctx.root.add(stage);

  const frameGeo = ctx.trackGeo(createRoundedBoxGeometry(6.9, 4.15, 0.12, 0.1, 0.012));
  const frameMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      color: PANEL_COLORS.chassis,
      metalness: 0.34,
      roughness: 0.6,
    })
  );
  const frame = new THREE.Mesh(frameGeo, frameMat);
  frame.castShadow = true;
  stage.add(frame);
  stage.add(createEdgeOutline(ctx, frameGeo, PANEL_COLORS.border, 0.85));

  const tex = createCronSchedulerTexture(ctx.getTargetTextureWidth(0.95));
  ctx.trackTex(tex);
  const screen = new THREE.Mesh(
    ctx.trackGeo(new THREE.PlaneGeometry(6.72, 3.98)),
    ctx.trackMat(new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }))
  );
  screen.position.z = 0.064;
  stage.add(screen);

  // Raised 3D heartbeat tick blocks for the 4 cron jobs
  const chipGeo = ctx.trackGeo(createRoundedBoxGeometry(0.14, 0.18, 0.1, 0.02, 0.006));
  const chips: Array<{ mesh: THREE.Mesh; row: number; col: number }> = [];
  for (let r = 0; r < 4; r++) {
    const isGrace = r === 3;
    for (let c = 0; c < 6; c++) {
      const chip = new THREE.Mesh(
        chipGeo,
        ctx.trackMat(
          new THREE.MeshStandardMaterial({
            color: isGrace && c === 5 ? PANEL_COLORS.amberBright : PANEL_COLORS.emerald,
            metalness: 0.1,
            roughness: 0.5,
          })
        )
      );
      chip.position.set(0.65 + c * 0.21, 0.64 - r * 0.69, 0.11);
      stage.add(chip);
      chips.push({ mesh: chip, row: r, col: c });
    }
  }

  return {
    context: ctx,
    update(elapsed) {
      for (const ch of chips) {
        const pulse = Math.sin(elapsed * 2.2 - ch.col * 0.55 - ch.row * 0.4);
        ch.mesh.position.z = 0.1 + Math.max(0, pulse) * 0.035;
      }
    },
  };
}

/**
 * 10. Workspace Overview — Clean calm 3-column architectural monitor uniting
 * Websites/APIs, Cron Heartbeats, and Incidents/Status side by side.
 */
export function buildWorkspaceOverviewScene(ctx: SceneContext): SceneController {
  ctx.camera.position.set(0, 0, 7.25);
  ctx.camera.lookAt(0, 0, 0);

  createStudioFloor(ctx, -2.15, 24);

  const stage = new THREE.Group();
  ctx.root.add(stage);

  const frameGeo = ctx.trackGeo(createRoundedBoxGeometry(7.0, 3.85, 0.12, 0.1, 0.012));
  const frameMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      color: PANEL_COLORS.chassis,
      metalness: 0.34,
      roughness: 0.6,
    })
  );
  const frame = new THREE.Mesh(frameGeo, frameMat);
  frame.castShadow = true;
  stage.add(frame);
  stage.add(createEdgeOutline(ctx, frameGeo, PANEL_COLORS.border, 0.85));

  const tex = createWorkspaceOverviewTexture(ctx.getTargetTextureWidth(0.95));
  ctx.trackTex(tex);
  const screen = new THREE.Mesh(
    ctx.trackGeo(new THREE.PlaneGeometry(6.82, 3.68)),
    ctx.trackMat(new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }))
  );
  screen.position.z = 0.064;
  stage.add(screen);

  // Subtle floating status accent strip beneath the monitor
  const accentStrip = new THREE.Mesh(
    ctx.trackGeo(createRoundedBoxGeometry(4.4, 0.06, 0.14, 0.02, 0.006)),
    ctx.trackMat(
      new THREE.MeshStandardMaterial({
        color: PANEL_COLORS.emerald,
        metalness: 0.1,
        roughness: 0.5,
      })
    )
  );
  accentStrip.position.set(0, -1.96, 0.12);
  stage.add(accentStrip);

  return {
    context: ctx,
    update(elapsed) {
      accentStrip.scale.x = 0.96 + Math.sin(elapsed * 1.4) * 0.04;
    },
  };
}

/**
 * 11. Support & Regional Desk — Matte architectural contact/SLA display card
 * for the Contact page sidebar.
 */
export function buildSupportRegionsScene(ctx: SceneContext): SceneController {
  ctx.camera.position.set(0, 0, 6.2);
  ctx.camera.lookAt(0, 0, 0);

  createStudioFloor(ctx, -2.0, 22);

  const stage = new THREE.Group();
  ctx.root.add(stage);

  const frameGeo = ctx.trackGeo(createRoundedBoxGeometry(5.65, 3.4, 0.12, 0.1, 0.012));
  const frameMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      color: PANEL_COLORS.chassis,
      metalness: 0.34,
      roughness: 0.6,
    })
  );
  const frame = new THREE.Mesh(frameGeo, frameMat);
  frame.castShadow = true;
  stage.add(frame);
  stage.add(createEdgeOutline(ctx, frameGeo, PANEL_COLORS.border, 0.85));

  const tex = createSupportPanelTexture(ctx.getTargetTextureWidth(0.95));
  ctx.trackTex(tex);
  const screen = new THREE.Mesh(
    ctx.trackGeo(new THREE.PlaneGeometry(5.48, 3.24)),
    ctx.trackMat(new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }))
  );
  screen.position.z = 0.064;
  stage.add(screen);

  return {
    context: ctx,
    update() {
      // Static crisp front-facing panel
    },
  };
}

/**
 * 12. Auth Login — Front-facing Command Console & Security Controls panel.
 */
export function buildAuthLoginScene(ctx: SceneContext): SceneController {
  ctx.camera.position.set(0, 0, 7.6);
  ctx.camera.lookAt(0, 0, 0);

  createStudioFloor(ctx, -2.55, 24);

  const stage = new THREE.Group();
  ctx.root.add(stage);

  const frameGeo = ctx.trackGeo(createRoundedBoxGeometry(6.2, 4.45, 0.1, 0.1, 0.012));
  const frameMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      color: PANEL_COLORS.chassis,
      metalness: 0.32,
      roughness: 0.62,
    })
  );
  const frame = new THREE.Mesh(frameGeo, frameMat);
  frame.castShadow = true;
  stage.add(frame);
  stage.add(createEdgeOutline(ctx, frameGeo, PANEL_COLORS.border, 0.85));

  const tex = createAuthLoginTexture(ctx.getTargetTextureWidth(0.95));
  ctx.trackTex(tex);
  const screen = new THREE.Mesh(
    ctx.trackGeo(new THREE.PlaneGeometry(6.04, 4.32)),
    ctx.trackMat(new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }))
  );
  screen.position.z = 0.055;
  stage.add(screen);

  // Subtle ambient operational heartbeat dot
  const dot = new THREE.Mesh(
    ctx.trackGeo(new THREE.CircleGeometry(0.045, 20)),
    ctx.trackMat(new THREE.MeshBasicMaterial({ color: PANEL_COLORS.emeraldBright }))
  );
  dot.position.set(2.58, 1.98, 0.07);
  stage.add(dot);

  return {
    context: ctx,
    update(elapsed) {
      const s = 0.88 + Math.sin(elapsed * 2.4) * 0.22;
      dot.scale.set(s, s, 1);
    },
  };
}

/**
 * 13. Auth Register — Front-facing 60-Second Onboarding Quickstart panel.
 */
export function buildAuthRegisterScene(ctx: SceneContext): SceneController {
  ctx.camera.position.set(0, 0, 7.6);
  ctx.camera.lookAt(0, 0, 0);

  createStudioFloor(ctx, -2.55, 24);

  const stage = new THREE.Group();
  ctx.root.add(stage);

  const frameGeo = ctx.trackGeo(createRoundedBoxGeometry(6.2, 4.45, 0.1, 0.1, 0.012));
  const frameMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      color: PANEL_COLORS.chassis,
      metalness: 0.32,
      roughness: 0.62,
    })
  );
  const frame = new THREE.Mesh(frameGeo, frameMat);
  frame.castShadow = true;
  stage.add(frame);
  stage.add(createEdgeOutline(ctx, frameGeo, PANEL_COLORS.border, 0.85));

  const tex = createAuthRegisterTexture(ctx.getTargetTextureWidth(0.95));
  ctx.trackTex(tex);
  const screen = new THREE.Mesh(
    ctx.trackGeo(new THREE.PlaneGeometry(6.04, 4.32)),
    ctx.trackMat(new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }))
  );
  screen.position.z = 0.055;
  stage.add(screen);

  // Thin moving progress strip on the bottom free-plan card
  const bar = new THREE.Mesh(
    ctx.trackGeo(new THREE.BoxGeometry(1.6, 0.025, 0.02)),
    ctx.trackMat(new THREE.MeshBasicMaterial({ color: PANEL_COLORS.emerald }))
  );
  bar.position.set(0, -1.91, 0.07);
  stage.add(bar);

  return {
    context: ctx,
    update(elapsed) {
      bar.position.x = -1.6 + Math.sin(elapsed * 0.9) * 1.4;
    },
  };
}

export function buildSceneById(
  id: MonitoringSceneId,
  ctx: SceneContext
): SceneController {
  switch (id) {
    case "global-network":
      return buildGlobalNetworkScene(ctx);
    case "incident-alerts":
      return buildIncidentAlertsScene(ctx);
    case "heartbeat-timeline":
      return buildHeartbeatTimelineScene(ctx);
    case "hero-dashboard":
      return buildHeroDashboardScene(ctx);
    case "about-observability":
      return buildAboutObservabilityScene(ctx);
    case "status-uptime":
      return buildStatusUptimeScene(ctx);
    case "api-checks":
      return buildApiChecksScene(ctx);
    case "alert-outbox":
      return buildAlertOutboxScene(ctx);
    case "cron-scheduler":
      return buildCronSchedulerScene(ctx);
    case "workspace-overview":
      return buildWorkspaceOverviewScene(ctx);
    case "support-regions":
      return buildSupportRegionsScene(ctx);
    case "auth-login":
      return buildAuthLoginScene(ctx);
    case "auth-register":
      return buildAuthRegisterScene(ctx);
  }
}
