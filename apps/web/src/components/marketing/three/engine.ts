import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/**
 * Restrained enterprise design tokens aligned with Nigrani24x7 User & Admin panels.
 * Deliberately muted so 3D surfaces read like real matte hardware & OLED dashboards, not neon toys.
 */
export const PANEL_COLORS = {
  bgDeep: 0x07090b,
  bgPanel: 0x09090b,
  bgCard: 0x0d0f12,
  chassis: 0x15171b,
  chassisEdge: 0x262930,
  border: 0x27272a,
  borderMuted: 0x1c1e22,
  emerald: 0x10b981,
  emeraldMuted: 0x059669,
  emeraldBright: 0x34d399,
  green: 0x22c55e,
  sky: 0x38bdf8,
  skyMuted: 0x0284c7,
  purple: 0x9333ea,
  amber: 0xd97706,
  amberBright: 0xf59e0b,
  red: 0xdc2626,
  rose: 0xe11d48,
  zinc: 0x52525b,
  zincLight: 0xa1a1aa,
  white: 0xfafafa,
} as const;

export interface SceneContext {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  root: THREE.Group;
  maxAnisotropy: number;
  getTargetTextureWidth: (widthFraction?: number) => number;
  disposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
    textures: THREE.Texture[];
  };
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  trackTex: <T extends THREE.Texture>(t: T) => T;
}

export interface SceneController {
  context: SceneContext;
  update: (elapsed: number, delta: number, pointerX: number, pointerY: number) => void;
  dispose?: () => void;
}

export type SceneBuilder = (ctx: SceneContext) => SceneController;

export function createSceneContext(
  container: HTMLElement,
  fov = 32
): SceneContext | null {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
      stencil: false,
    });
  } catch {
    return null;
  }

  const width = Math.max(container.clientWidth, 1);
  const height = Math.max(container.clientHeight, 1);

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 3));
  renderer.setSize(width, height, false);
  const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
  const maxTextureSize = renderer.capabilities.maxTextureSize || 4096;
  const getTargetTextureWidth = (widthFraction = 1): number => {
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 3);
    const cssWidth = Math.max(container.clientWidth, 1);
    const physicalWidth = cssWidth * Math.max(0.1, widthFraction) * pixelRatio;
    return Math.min(maxTextureSize, Math.max(512, Math.round(physicalWidth)));
  };
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.96;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  renderer.domElement.style.display = "block";

  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PANEL_COLORS.bgDeep);
  scene.fog = new THREE.Fog(PANEL_COLORS.bgDeep, 11, 26);

  // Subtle, realistic studio reflections — never chrome or blown-out
  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envRT = pmrem.fromScene(roomEnv, 0.06);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.3;
  roomEnv.dispose();
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(fov, width / height, 0.1, 100);
  camera.position.set(0, 1.4, 8.6);

  const root = new THREE.Group();
  scene.add(root);

  const disposables = {
    geometries: [] as THREE.BufferGeometry[],
    materials: [] as THREE.Material[],
    textures: [envRT.texture] as THREE.Texture[],
  };

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    t.anisotropy = maxAnisotropy;
    disposables.textures.push(t);
    return t;
  };

  // Soft neutral architectural studio lighting (no colored neon spotlights)
  const hemi = new THREE.HemisphereLight(0xe4e4e7, 0x09090b, 0.55);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xf4f4f5, 1.45);
  keyLight.position.set(5, 8, 7);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 26;
  keyLight.shadow.camera.left = -7;
  keyLight.shadow.camera.right = 7;
  keyLight.shadow.camera.top = 7;
  keyLight.shadow.camera.bottom = -7;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.radius = 4;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xd4d4d8, 0.65);
  rimLight.position.set(-6, 4, -5);
  scene.add(rimLight);

  const softFill = new THREE.DirectionalLight(0xa1a1aa, 0.35);
  softFill.position.set(4, -2, 5);
  scene.add(softFill);

  return {
    scene,
    camera,
    renderer,
    root,
    maxAnisotropy,
    getTargetTextureWidth,
    disposables,
    trackGeo,
    trackMat,
    trackTex,
  };
}

export function disposeSceneContext(ctx: SceneContext) {
  ctx.disposables.geometries.forEach((g) => g.dispose());
  ctx.disposables.materials.forEach((m) => m.dispose());
  ctx.disposables.textures.forEach((t) => t.dispose());
  ctx.renderer.dispose();
  if (ctx.renderer.domElement.parentNode) {
    ctx.renderer.domElement.parentNode.removeChild(ctx.renderer.domElement);
  }
}

/**
 * Precision-chamfered hardware slab geometry (thin realistic bevels, not chunky toy rounding).
 */
export function createRoundedBoxGeometry(
  width: number,
  height: number,
  depth: number,
  radius = 0.08,
  bevelSize = 0.012
): THREE.ExtrudeGeometry {
  const w = width - bevelSize * 2;
  const h = height - bevelSize * 2;
  const r = Math.min(radius, w / 2, h / 2);
  const shape = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;

  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r);
  shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.008, depth - bevelSize * 2),
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize,
    bevelThickness: bevelSize,
    curveSegments: 12,
  });
  geo.center();
  return geo;
}

/**
 * Clean, matte anodized dark studio surface with whisper-subtle neutral hairline grid.
 */
export function createStudioFloor(ctx: SceneContext, y = -2.1, size = 26) {
  const group = new THREE.Group();
  group.position.y = y;

  const floorGeo = ctx.trackGeo(new THREE.PlaneGeometry(size, size));
  const floorMat = ctx.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x07090b,
      metalness: 0.12,
      roughness: 0.78,
      envMapIntensity: 0.25,
    })
  );
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  const grid = new THREE.GridHelper(size, 32, 0x1e2228, 0x15181d);
  grid.position.y = 0.005;
  const gridMat = grid.material as THREE.Material | THREE.Material[];
  if (Array.isArray(gridMat)) {
    gridMat.forEach((m) => {
      m.transparent = true;
      m.opacity = 0.16;
      ctx.trackMat(m);
    });
  } else {
    gridMat.transparent = true;
    gridMat.opacity = 0.16;
    ctx.trackMat(gridMat);
  }
  ctx.trackGeo(grid.geometry);
  group.add(grid);

  ctx.root.add(group);
  return group;
}

/**
 * Helper to create a crisp hairline 3D edge outline around a box/slab.
 */
export function createEdgeOutline(
  ctx: SceneContext,
  geometry: THREE.BufferGeometry,
  color: number = PANEL_COLORS.chassisEdge,
  opacity = 0.65
): THREE.LineSegments {
  const edges = ctx.trackGeo(new THREE.EdgesGeometry(geometry, 28));
  const mat = ctx.trackMat(
    new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity,
    })
  );
  return new THREE.LineSegments(edges, mat);
}

/**
 * Convert latitude/longitude in degrees to a 3D point on a sphere of given radius.
 */
export function latLonToVector3(
  lat: number,
  lon: number,
  radius: number
): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}
