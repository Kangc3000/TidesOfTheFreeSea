import * as THREE from 'three';
import type {
  ChestState,
  EscortKind,
  FleetFormation,
  LangCode,
  PortDef,
  SeaWonderDef,
  SectSkillId,
  SerializedPortFort,
  SerializedShip,
  ShipClassId,
  ShipKind,
  TreasureRarity,
  WeatherKind,
  WhirlpoolDef,
  WorldEvent,
  WorldSnapshot,
} from '../shared/types';
import {
  FANTATOPIA_REEF_CELLS,
  MAP_CELL_SIZE,
  MAP_COLS,
  MAP_HALF_X,
  MAP_HALF_Z,
  MAP_ROWS,
  MAP_WORLD_HEIGHT,
  MAP_WORLD_WIDTH,
  gridToWorldX,
  gridToWorldZ,
  isLandCell,
} from '../shared/fantatopiaMap';
import { CAPTAIN_TITLE_BY_ID, PORTS, SEA_WONDERS } from '../shared/worldData';
import { loc } from '../shared/i18n';
import type { NavalAudio } from './audio';
import { createSceneTextures, type SceneTexturePack } from './sceneTextures';
import { buildDetailedPort } from './portBuilder';

export type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';

export interface OceanSceneCallbacks {
  onCallout?: (text: string, kind: string) => void;
  onLightning?: () => void;
}

interface ShipRig {
  root: THREE.Group;
  hullPivot: THREE.Group;
  sailMeshes: THREE.Mesh[];
  sailYards: THREE.Group[];
  pennantMesh: THREE.Mesh | null;
  pennantAngle: number;
  flagMat: THREE.MeshStandardMaterial;
  hullTrimMat: THREE.MeshStandardMaterial;
  braceRing: THREE.Mesh;
  windAuraGroup: THREE.Group;
  windRibbons: THREE.Mesh[];
  demonAuraRing: THREE.Mesh | null;
  wantedAuraRing: THREE.Mesh | null;
  figureheadGroup: THREE.Group;
  lastFigureheadId: string | null;
  figureheadGlowMat: THREE.SpriteMaterial | null;
  lanternHalos: { mesh: THREE.Object3D; mat: THREE.SpriteMaterial | THREE.MeshBasicMaterial; baseScale: number }[];
  escortLanternHalos: { mesh: THREE.Object3D; mat: THREE.SpriteMaterial | THREE.MeshBasicMaterial; baseScale: number }[];
  smokestacks: THREE.Vector3[];
  smokeTimer: number;
  sternWakeOffset: number;
  bowWakeOffset: number;
  halfBeam: number;
  sternLanternY: number;
  sternLanternZ: number;
  escortSignature: string;
  escortMeshes: THREE.Group[];
  formation: FleetFormation;
  hpBarCanvas: HTMLCanvasElement;
  hpBarCtx: CanvasRenderingContext2D;
  hpBarTex: THREE.CanvasTexture;
  hpSprite: THREE.Sprite;
  lastName: string;
  lastHpRatio: number;
  lastColor: string;
  lastShipClass: ShipClassId;
  lastKind: ShipKind;
  lastIsBoss: boolean;
  lastWantedBountyId: string | null;
  lastActiveTitleId: string | null;
  isSeaSerpent: boolean;
  serpentSegments: THREE.Object3D[];
  serpentBaseZ: number[];
  serpentBaseY: number[];
  serpentSplashTimer: number;
  lastSpeed: number;
  lastLang: LangCode;
  targetPos: THREE.Vector3;
  targetHeading: number;
  targetHeel: number;
  sailLevel: 0 | 1 | 2;
  windMult: number;
  windBuffTimer: number;
  wakeTimer: number;
  damageSmokeTimer: number;
  burnVfxTimer: number;
  crippleVfxTimer: number;
}

interface PortBannerRecord {
  port: PortDef;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
  sprite: THREE.Sprite;
  occupiedByName: string | null;
  occupiedByColor: string | null;
}

interface AnimatedFlame {
  mesh: THREE.Mesh;
  baseScale: number;
  phase: number;
  worldPos: THREE.Vector3;
  emberTimer: number;
}

interface SwordQiOrbit {
  group: THREE.Group;
  speed: number;
}

interface WhirlpoolVisual {
  def: WhirlpoolDef;
  group: THREE.Group;
  outerDisc: THREE.Mesh;
  midDisc: THREE.Mesh;
  innerFunnel: THREE.Mesh;
  foamMotes: { mesh: THREE.Mesh; angle: number; radiusRatio: number; speed: number }[];
}

interface WonderVisual {
  def: SeaWonderDef;
  root: THREE.Group;
  ringMesh: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  ringBaseOpacity: number;
  glowSprite: THREE.Sprite;
  glowMat: THREE.SpriteMaterial;
  glowBaseScale: number;
  orbitGroup: THREE.Object3D | null;
  orbitSpeed: number;
  bobTargets: { obj: THREE.Object3D; baseY: number; amp: number; speed: number; phase: number }[];
  phase: number;
}

interface SeagullRig {
  root: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  centerX: number;
  centerZ: number;
  orbitRadius: number;
  altitude: number;
  angle: number;
  orbitSpeed: number;
  flapPhase: number;
}

interface Particle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scaleStart: number;
  scaleEnd: number;
  gravity: number;
}

interface SpriteParticle {
  sprite: THREE.Sprite;
  mat: THREE.SpriteMaterial;
  active: boolean;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scaleStart: number;
  scaleEnd: number;
  opacityStart: number;
  gravity: number;
  rotSpeed: number;
  drag: number;
}

type TacticalAmmoKind = 'round' | 'chain' | 'fire';

interface ProjectileVisual {
  group: THREE.Group;
  ball: THREE.Mesh;
  glow: THREE.Sprite;
  tail: THREE.Mesh;
  ammoType: TacticalAmmoKind;
  emberTimer: number;
  isHighArc: boolean;
}

interface WakeRing {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

interface TransientFx {
  obj: THREE.Object3D;
  mat: THREE.MeshBasicMaterial;
  baseOpacity: number;
  life: number;
  maxLife: number;
  mode: 'ring_expand' | 'pillar_fade' | 'sphere_expand' | 'crescent_sweep';
  speedX: number;
  speedZ: number;
  expandScale: number;
  disposableGeo?: THREE.BufferGeometry;
}

const SHIP_CLASS_BADGE: Record<ShipClassId, Record<LangCode, string>> = {
  skiff: { 'zh-TW': '輕帆', 'zh-CN': '轻帆', en: 'Skiff' },
  sloop: { 'zh-TW': '三角帆', 'zh-CN': '三角帆', en: 'Sloop' },
  caravel: { 'zh-TW': '探險船', 'zh-CN': '探险船', en: 'Caravel' },
  brigantine: { 'zh-TW': '雙桅艦', 'zh-CN': '双桅舰', en: 'Brigantine' },
  junk: { 'zh-TW': '福船', 'zh-CN': '福船', en: 'Junk' },
  ironclad: { 'zh-TW': '鐵殼', 'zh-CN': '铁壳', en: 'Ironclad' },
  merchant_galleon: { 'zh-TW': '萬商巨輪', 'zh-CN': '万商巨轮', en: 'Galleon' },
  crimson_frigate: { 'zh-TW': '赤焰砲艦', 'zh-CN': '赤焰炮舰', en: 'Frigate' },
  treasure: { 'zh-TW': '寶船', 'zh-CN': '宝船', en: 'Treasure' },
  dragon_dreadnought: { 'zh-TW': '龍王旗艦', 'zh-CN': '龙王旗舰', en: 'Dreadnought' },
};

function sampleWaveHeight(x: number, z: number, t: number, amp = 1): number {
  return (
    (Math.sin(x * 0.028 + t * 1.12) * 0.58 +
      Math.cos(z * 0.024 + t * 0.9) * 0.5 +
      Math.sin((x + z) * 0.048 - t * 1.38) * 0.25) *
    amp
  );
}

const WEATHER_PARTICLE_COUNT = 500;
const STAR_COUNT = 280;

interface AtmosphereKeyframe {
  t: number;
  bg: number;
  fog: number;
  skyTint: number;
  sunColor: number;
  sunInt: number;
  hemiSky: number;
  hemiGround: number;
  hemiInt: number;
  oceanEmissive: number;
  oceanTint: number;
  cloudTint: number;
  nightFactor: number;
}

const ATMOSPHERE_KEYS: AtmosphereKeyframe[] = [
  {
    t: 0.0,
    bg: 0x3b3556,
    fog: 0x5c4766,
    skyTint: 0x7c6082,
    sunColor: 0xffa06b,
    sunInt: 1.45,
    hemiSky: 0x9e82a8,
    hemiGround: 0x18253d,
    hemiInt: 0.82,
    oceanEmissive: 0x0b152a,
    oceanTint: 0x9aa4c2,
    cloudTint: 0xb88b98,
    nightFactor: 0.72,
  },
  {
    t: 0.07,
    bg: 0xf0a68c,
    fog: 0xf4bfa4,
    skyTint: 0xffc6a8,
    sunColor: 0xffba7a,
    sunInt: 2.15,
    hemiSky: 0xffd8be,
    hemiGround: 0x26445e,
    hemiInt: 1.08,
    oceanEmissive: 0x161c2e,
    oceanTint: 0xdec8c4,
    cloudTint: 0xffd6bc,
    nightFactor: 0.36,
  },
  {
    t: 0.16,
    bg: 0x74c6e6,
    fog: 0x9ad7ea,
    skyTint: 0xffffff,
    sunColor: 0xfff0d0,
    sunInt: 2.82,
    hemiSky: 0xdcf3ff,
    hemiGround: 0x155674,
    hemiInt: 1.22,
    oceanEmissive: 0x032030,
    oceanTint: 0xffffff,
    cloudTint: 0xffffff,
    nightFactor: 0.0,
  },
  {
    t: 0.5,
    bg: 0x6ec0e2,
    fog: 0xa6d8e8,
    skyTint: 0xfcf8ee,
    sunColor: 0xffe8b8,
    sunInt: 2.72,
    hemiSky: 0xd8f0ff,
    hemiGround: 0x17526e,
    hemiInt: 1.18,
    oceanEmissive: 0x042030,
    oceanTint: 0xfff8ee,
    cloudTint: 0xfff5e4,
    nightFactor: 0.0,
  },
  {
    t: 0.63,
    bg: 0xa63c32,
    fog: 0xc4583c,
    skyTint: 0xe6724e,
    sunColor: 0xff6e32,
    sunInt: 2.38,
    hemiSky: 0xff945c,
    hemiGround: 0x1c1e36,
    hemiInt: 0.68,
    oceanEmissive: 0x180e1c,
    oceanTint: 0xc88c7a,
    cloudTint: 0xf58458,
    nightFactor: 0.56,
  },
  {
    t: 0.75,
    bg: 0x071024,
    fog: 0x0b1630,
    skyTint: 0x16264d,
    sunColor: 0x9ec8ff,
    sunInt: 0.52,
    hemiSky: 0x2a4578,
    hemiGround: 0x050b18,
    hemiInt: 0.28,
    oceanEmissive: 0x020814,
    oceanTint: 0x3b5882,
    cloudTint: 0x1d2b47,
    nightFactor: 1.0,
  },
  {
    t: 0.92,
    bg: 0x071024,
    fog: 0x0b1630,
    skyTint: 0x16264d,
    sunColor: 0x9ec8ff,
    sunInt: 0.52,
    hemiSky: 0x2a4578,
    hemiGround: 0x050b18,
    hemiInt: 0.28,
    oceanEmissive: 0x020814,
    oceanTint: 0x3b5882,
    cloudTint: 0x1d2b47,
    nightFactor: 1.0,
  },
];

function createLateenSailGeometry(width: number, height: number): THREE.BufferGeometry {
  const segU = 8;
  const segV = 8;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // Right-angled / sweeping triangular lateen sail billowed along +Z
  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV; // 0 bottom -> 1 top peak
    const rowWidth = width * (1 - v * 0.88);
    const y = (v - 0.45) * height;
    const xCenterOffset = -v * width * 0.22;
    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU; // 0..1 across chord
      const x = xCenterOffset + (u - 0.5) * rowWidth;
      const belly = Math.sin(u * Math.PI) * Math.sin((1 - v * 0.65) * Math.PI * 0.85) * 2.35;
      positions.push(x, y, belly);
      uvs.push(u, v);
    }
  }

  const stride = segU + 1;
  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createBillowedSailGeometry(width: number, height: number, camber = 1.9): THREE.PlaneGeometry {
  const sailGeo = new THREE.PlaneGeometry(width, height, 6, 5);
  const sp = sailGeo.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    const u = sp.getX(i) / (width * 0.5);
    const v = sp.getY(i) / (height * 0.5);
    sp.setZ(i, (1 - v * v * 0.68) * (1 - u * u * 0.34) * camber);
  }
  sailGeo.computeVertexNormals();
  return sailGeo;
}

function createPennantGeometry(length: number, height: number): THREE.BufferGeometry {
  // Tapered masthead kingdom pennant in the YZ plane: hoist at z = 0, fluttering tip at z = +length
  const halfH = height * 0.5;
  const positions = new Float32Array([
    0, halfH, 0,
    0, -halfH, 0,
    0, halfH * 0.42, length * 0.55,
    0, -halfH * 0.42, length * 0.55,
    0, 0, length,
  ]);
  const uvs = new Float32Array([
    0, 1,
    0, 0,
    0.55, 0.72,
    0.55, 0.28,
    1, 0.5,
  ]);
  const indices = [0, 1, 2, 1, 3, 2, 2, 3, 4];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createVortexCanvasTexture(primaryHex: string, secondaryHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const cx = 128;
  const cy = 128;

  const bgGrad = ctx.createRadialGradient(cx, cy, 6, cx, cy, 124);
  bgGrad.addColorStop(0.0, 'rgba(3, 18, 32, 0.92)');
  bgGrad.addColorStop(0.32, 'rgba(10, 66, 94, 0.68)');
  bgGrad.addColorStop(0.76, 'rgba(34, 146, 178, 0.32)');
  bgGrad.addColorStop(1.0, 'rgba(200, 245, 255, 0.0)');
  ctx.fillStyle = bgGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 124, 0, Math.PI * 2);
  ctx.fill();

  // Spiral foam arms
  for (let arm = 0; arm < 5; arm++) {
    const baseAngle = (arm / 5) * Math.PI * 2;
    ctx.beginPath();
    for (let step = 0; step <= 70; step++) {
      const t = step / 70;
      const r = 10 + t * 110;
      const a = baseAngle + t * Math.PI * 2.55;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (step === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = arm % 2 === 0 ? primaryHex : secondaryHex;
    ctx.lineWidth = 5.5 - (arm % 2) * 1.5;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a 100% seamless tileable tangent-space normal map from 8 periodic directional
 * wave octaves (integer spatial frequencies guarantee zero tiling seams).
 */
function createWaterNormalTexture(size = 512): THREE.DataTexture {
  const heights = new Float32Array(size * size);
  // [kx, ky, amplitude, phase] - integer frequencies ensure exact periodic wrapping
  const waves: readonly [number, number, number, number][] = [
    [2, 1, 0.28, 0.3],
    [-1, 3, 0.24, 1.7],
    [3, -2, 0.2, 2.9],
    [4, 3, 0.16, 0.8],
    [-5, 2, 0.13, 4.1],
    [3, 6, 0.11, 5.2],
    [-6, -5, 0.085, 2.1],
    [8, -7, 0.065, 3.6],
    [13, 11, 0.032, 1.4],
    [-15, 9, 0.026, 4.1],
  ];
  const twoPi = Math.PI * 2;
  const invSize = 1 / size;

  for (let y = 0; y < size; y++) {
    const v = y * invSize;
    const rowOff = y * size;
    for (let x = 0; x < size; x++) {
      const u = x * invSize;
      let h = 0;
      for (let w = 0; w < waves.length; w++) {
        const [kx, ky, amp, phase] = waves[w];
        h += Math.sin(twoPi * (kx * u + ky * v) + phase) * amp;
      }
      heights[rowOff + x] = h;
    }
  }

  const data = new Uint8Array(size * size * 4);
  const strength = 13.5 * (size / 256);
  for (let y = 0; y < size; y++) {
    const yPrev = (y - 1 + size) % size;
    const yNext = (y + 1) % size;
    const row = y * size;
    const rowPrev = yPrev * size;
    const rowNext = yNext * size;
    for (let x = 0; x < size; x++) {
      const xPrev = (x - 1 + size) % size;
      const xNext = (x + 1) % size;
      const dhdu = (heights[row + xNext] - heights[row + xPrev]) * 0.5;
      const dhdv = (heights[rowNext + x] - heights[rowPrev + x]) * 0.5;

      let nx = -dhdu * strength;
      let ny = -dhdv * strength;
      let nz = 1.0;
      const invLen = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const idx = (row + x) * 4;
      data[idx] = Math.max(0, Math.min(255, Math.round((nx * 0.5 + 0.5) * 255)));
      data[idx + 1] = Math.max(0, Math.min(255, Math.round((ny * 0.5 + 0.5) * 255)));
      data[idx + 2] = Math.max(0, Math.min(255, Math.round((nz * 0.5 + 0.5) * 255)));
      data[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a seamless tileable subtle luminance micro-grain texture (225..255)
 * so close-up beaches, hills, and cliffs look richly textured while preserving vertex color vibrancy.
 */
function createTerrainDetailTexture(size = 512): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  const twoPi = Math.PI * 2;
  const invSize = 1 / size;

  for (let y = 0; y < size; y++) {
    const v = y * invSize;
    const row = y * size;
    for (let x = 0; x < size; x++) {
      const u = x * invSize;
      // Seamless multi-frequency organic rock/soil/grass grain
      const macro =
        Math.sin(twoPi * (3 * u + 2 * v) + 0.5) * 0.35 +
        Math.cos(twoPi * (-4 * u + 5 * v) + 1.9) * 0.28 +
        Math.sin(twoPi * (9 * u - 7 * v) + 3.1) * 0.22 +
        Math.cos(twoPi * (14 * u + 13 * v) + 0.8) * 0.15;
      // Deterministic fine per-texel mineral speckle (wraps cleanly at tile edges)
      const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
      const speckle = (h - Math.floor(h)) * 2 - 1;

      const lum = Math.max(222, Math.min(255, Math.round(240 + macro * 9.5 + speckle * 6.5)));
      const idx = (row + x) * 4;
      data[idx] = lum;
      data[idx + 1] = Math.min(255, lum);
      data[idx + 2] = Math.max(220, lum - 2);
      data[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(90, 75);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function hash2D(ix: number, iz: number): number {
  const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise2D(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2D(ix, iz);
  const b = hash2D(ix + 1, iz);
  const c = hash2D(ix, iz + 1);
  const d = hash2D(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function fbm2D(x: number, z: number): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1.0;
  for (let o = 0; o < 4; o++) {
    sum += valueNoise2D(x * freq, z * freq) * amp;
    freq *= 2.03;
    amp *= 0.5;
  }
  return sum;
}

export class OceanScene {
  public readonly renderer: THREE.WebGLRenderer;
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;

  private readonly timer = new THREE.Timer();
  private graphicsQuality: GraphicsQuality = 'high';
  private envRenderTarget: THREE.WebGLRenderTarget | null = null;
  private pmremGenerator: THREE.PMREMGenerator | null = null;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly sunLight: THREE.DirectionalLight;
  private readonly playerDeckLight: THREE.PointLight;
  private readonly harborBeaconLight: THREE.PointLight;
  private readonly combatFlashLight: THREE.PointLight;
  private readonly nearbyThreatLight: THREE.PointLight;
  private readonly sunDisc: THREE.Mesh;
  private readonly sunDiscMat: THREE.MeshBasicMaterial;
  private readonly sunHaloSprite: THREE.Sprite;
  private readonly sunHaloMat: THREE.SpriteMaterial;
  private readonly skyDome: THREE.Mesh;
  private readonly skyDomeMat: THREE.MeshBasicMaterial;
  private readonly starfield: THREE.Points;
  private readonly starMat: THREE.PointsMaterial;
  private readonly fog: THREE.FogExp2;
  private readonly oceanGeo: THREE.PlaneGeometry;
  private readonly oceanBasePos: Float32Array;
  private readonly oceanColorAttr: THREE.BufferAttribute;
  private readonly oceanNormalTex: THREE.DataTexture;
  private readonly oceanNormalTex2: THREE.DataTexture;
  private readonly oceanMat: THREE.MeshPhysicalMaterial;
  private readonly oceanMesh: THREE.Mesh;
  private readonly shimmerTex: THREE.CanvasTexture;
  private readonly shimmerMat: THREE.MeshStandardMaterial;
  private readonly shimmerGrid: THREE.Mesh;
  private readonly waterGlintGeo: THREE.PlaneGeometry;
  private readonly waterGlintMat: THREE.MeshBasicMaterial;
  private readonly waterGlintMesh: THREE.Mesh;
  private readonly seabed: THREE.Mesh;
  private readonly texPack: SceneTexturePack;
  private continentMesh: THREE.Mesh | null = null;
  private terrainDetailTex: THREE.DataTexture | null = null;
  private shoreFoamMesh: THREE.Mesh | null = null;
  private shoreFoamMat: THREE.MeshBasicMaterial | null = null;
  private reefFoamInstanced: THREE.InstancedMesh | null = null;
  private reefFoamMat: THREE.MeshBasicMaterial | null = null;
  private reefFoamData: Float32Array | null = null;
  private readonly scratchDummy = new THREE.Object3D();
  private readonly terrainMeshes: THREE.InstancedMesh[] = [];
  private oceanDriftU = 0;
  private oceanDriftV = 0;
  private oceanDriftU2 = 0;
  private oceanDriftV2 = 0;
  private readonly cloudGroup: THREE.Group;
  private readonly cloudMat: THREE.MeshStandardMaterial;

  // Pooled weather particles (rain / snow-frost)
  private readonly weatherPoints: THREE.Points;
  private readonly weatherGeo: THREE.BufferGeometry;
  private readonly weatherPositions: Float32Array;
  private readonly weatherSeeds: Float32Array;
  private readonly weatherMat: THREE.PointsMaterial;

  // 3D Auto-Sail Waypoint Beacon
  private readonly waypointGroup: THREE.Group;
  private readonly waypointBeamMat: THREE.MeshBasicMaterial;
  private readonly waypointCoreMat: THREE.MeshBasicMaterial;
  private readonly waypointRing: THREE.Group;
  private readonly waypointDiamond: THREE.Mesh;

  // Market Boom Golden Harbor Halo (reusable pulsing ring around booming port)
  private readonly marketBoomRing: THREE.Mesh;
  private readonly marketBoomRingMat: THREE.MeshBasicMaterial;
  private marketBoomPortId: string | null = null;
  private marketBoomBaseRadius = 110;

  // 3D Port Occupation Conquest Halo (reusable golden-crimson dual ring tracking nearest occupied port)
  private readonly conquestRingGroup: THREE.Group;
  private readonly conquestOuterRing: THREE.Mesh;
  private readonly conquestOuterRingMat: THREE.MeshBasicMaterial;
  private readonly conquestInnerRing: THREE.Mesh;
  private readonly conquestInnerRingMat: THREE.MeshBasicMaterial;
  private conquestPortId: string | null = null;
  private conquestBaseRadius = 115;
  private readonly conquestColorGold = new THREE.Color(0xffd85a);
  private readonly conquestColorCrimson = new THREE.Color(0xff4a36);

  // 3D Sea Encounter Signal Flare Beacon (reusable pulsing ring + 180u sky flare pillar)
  private readonly encounterBeaconGroup: THREE.Group;
  private readonly encounterRing: THREE.Mesh;
  private readonly encounterRingMat: THREE.MeshBasicMaterial;
  private readonly encounterBeam: THREE.Mesh;
  private readonly encounterBeamMat: THREE.MeshBasicMaterial;
  private readonly encounterCore: THREE.Mesh;
  private readonly encounterCoreMat: THREE.MeshBasicMaterial;

  // 3D Sunken Treasure Beacon (reusable gilded coffer on raft, twin compass rings, rarity light spire & night glow)
  private readonly treasureBeaconGroup: THREE.Group;
  private readonly treasureCofferGroup: THREE.Group;
  private readonly treasureHaloMat: THREE.MeshBasicMaterial;
  private readonly treasureInnerRing: THREE.Mesh;
  private readonly treasureInnerRingMat: THREE.MeshBasicMaterial;
  private readonly treasureOuterRing: THREE.Mesh;
  private readonly treasureOuterRingMat: THREE.MeshBasicMaterial;
  private readonly treasureSpire: THREE.Mesh;
  private readonly treasureSpireMat: THREE.MeshBasicMaterial;
  private readonly treasureGlowSprite: THREE.Sprite;
  private readonly treasureGlowMat: THREE.SpriteMaterial;
  private lastTreasureRarity: TreasureRarity | null = null;

  // Dynamic 3D Port & Starboard Broadside Firing Arcs (reusable ocean-surface sectors)
  private readonly broadsideArcGroup: THREE.Group;
  private readonly portArcMesh: THREE.Mesh;
  private readonly portArcMat: THREE.MeshBasicMaterial;
  private readonly starboardArcMesh: THREE.Mesh;
  private readonly starboardArcMat: THREE.MeshBasicMaterial;

  private readonly worldGeoGroup = new THREE.Group();
  private readonly wonderGroup = new THREE.Group();
  private readonly wonderVisuals: WonderVisual[] = [];
  private ports: PortDef[] = [];
  private whirlpools: WhirlpoolDef[] = [];
  private lang: LangCode = 'zh-TW';

  private readonly portBanners: PortBannerRecord[] = [];
  private readonly harborRingMats: { mat: THREE.MeshBasicMaterial; baseOpacity: number; phase: number }[] = [];
  private readonly lighthouseBeacons: THREE.Group[] = [];
  private readonly portLighthouseBeams: { pivot: THREE.Object3D; mat: THREE.MeshBasicMaterial; speed: number }[] = [];
  private readonly portWindowMats: THREE.MeshStandardMaterial[] = [];
  private readonly portLanterns: {
    halo: THREE.Object3D;
    mat: THREE.SpriteMaterial | THREE.MeshBasicMaterial;
    baseScale: number;
    phase: number;
  }[] = [];
  private mooredBoats: THREE.Object3D[] = [];
  private readonly rotatingCoins: THREE.Object3D[] = [];
  private readonly animatedFlames: AnimatedFlame[] = [];
  private readonly swordQiOrbits: SwordQiOrbit[] = [];
  private readonly whirlpoolVisuals: WhirlpoolVisual[] = [];
  private readonly seagulls: SeagullRig[] = [];

  private readonly shipRigs = new Map<string, ShipRig>();
  private readonly projectileMeshes = new Map<number, ProjectileVisual>();
  private readonly chestMeshes = new Map<number, THREE.Group>();
  private readonly particles: Particle[] = [];
  private readonly spriteParticlePool: SpriteParticle[] = [];
  private spriteParticleCursor = 0;
  private readonly wakes: WakeRing[] = [];
  private readonly transientFxs: TransientFx[] = [];

  // Shared reusable particle & projectile assets
  private readonly ballGeo = new THREE.SphereGeometry(0.95, 10, 8);
  private readonly ballMat = new THREE.MeshStandardMaterial({ color: 0x1d2329, roughness: 0.38, metalness: 0.72 });
  private readonly chainBallMat = new THREE.MeshStandardMaterial({
    color: 0xa8f2ff,
    emissive: 0x3ec8ff,
    emissiveIntensity: 0.75,
    roughness: 0.24,
    metalness: 0.86,
  });
  private readonly fireBallMat = new THREE.MeshStandardMaterial({
    color: 0xff5a1a,
    emissive: 0xff4d1a,
    emissiveIntensity: 1.5,
    roughness: 0.42,
    metalness: 0.12,
  });
  private readonly projGlowMat: THREE.SpriteMaterial;
  private readonly projChainGlowMat: THREE.SpriteMaterial;
  private readonly projFireGlowMat: THREE.SpriteMaterial;
  private readonly projTailGeo: THREE.ConeGeometry;
  private readonly projTailMat: THREE.MeshBasicMaterial;
  private readonly projChainTailMat: THREE.MeshBasicMaterial;
  private readonly projFireTailMat: THREE.MeshBasicMaterial;
  private readonly unitZ = new THREE.Vector3(0, 0, 1);
  private readonly particleGeo = new THREE.DodecahedronGeometry(0.9, 0);
  private readonly wakeGeo = new THREE.RingGeometry(1.4, 2.6, 20);
  private readonly smokeMat = new THREE.MeshBasicMaterial({ color: 0xeef3f6, transparent: true, opacity: 0.72 });
  private readonly darkSmokeMat = new THREE.MeshBasicMaterial({ color: 0x454d56, transparent: true, opacity: 0.62 });
  private readonly splashMat = new THREE.MeshBasicMaterial({ color: 0xdff6ff, transparent: true, opacity: 0.86 });
  private readonly woodMat = new THREE.MeshBasicMaterial({ color: 0x9b6434, transparent: true, opacity: 0.95 });
  private readonly emberMat = new THREE.MeshBasicMaterial({ color: 0xff8c2b, transparent: true, opacity: 0.95 });
  private readonly goldBurstMat = new THREE.MeshBasicMaterial({ color: 0xffd147, transparent: true, opacity: 0.95 });
  private readonly cyanBurstMat = new THREE.MeshBasicMaterial({ color: 0x67f3ff, transparent: true, opacity: 0.95 });
  private readonly jadeBurstMat = new THREE.MeshBasicMaterial({ color: 0x3ef0a5, transparent: true, opacity: 0.92 });
  private readonly violetBurstMat = new THREE.MeshBasicMaterial({ color: 0xc074ff, transparent: true, opacity: 0.94 });
  private readonly crimsonBurstMat = new THREE.MeshBasicMaterial({ color: 0xe1384b, transparent: true, opacity: 0.94 });

  private vortexTexOuter: THREE.CanvasTexture | null = null;
  private vortexTexInner: THREE.CanvasTexture | null = null;

  private localPlayerId: string | null = null;
  private latestSnapshot: WorldSnapshot | null = null;
  private previewPort: PortDef | null = null;
  private simTime = 0;
  private windAngle = Math.PI * 0.25;

  // Dynamic Day/Night & Weather state
  private timeOverride: 'auto' | 'day' | 'dusk' | 'night' = 'auto';
  private currentTimeOfDay = 0.18;
  private targetTimeOfDay = 0.18;
  private currentWeather: WeatherKind = 'clear';
  private currentWaveAmp = 1.0;
  private currentNightFactor = 0.0;
  private currentNightStormFactor = 0.0;
  private lightningTimer = 8.5;
  private lightningFlash = 0.0;

  // Reusable scratch objects to avoid per-frame allocations
  private readonly scratchBg = new THREE.Color();
  private readonly scratchFog = new THREE.Color();
  private readonly scratchSky = new THREE.Color();
  private readonly scratchSun = new THREE.Color();
  private readonly scratchHemiSky = new THREE.Color();
  private readonly scratchHemiGround = new THREE.Color();
  private readonly scratchOceanEmissive = new THREE.Color();
  private readonly scratchOceanTint = new THREE.Color();
  private readonly scratchCloud = new THREE.Color();
  private readonly scratchTmpColor = new THREE.Color();
  private readonly scratchVecA = new THREE.Vector3();
  private readonly scratchVecB = new THREE.Vector3();
  private readonly scratchSunDir = new THREE.Vector3(160, 240, 135);
  private readonly projScratch = new THREE.Vector3();

  // Camera orbit & trauma-squared shake
  private camYawOffset = 0;
  private camPitch = 0.38;
  private camDist = 72;
  private isDragging = false;
  private lastPtrX = 0;
  private lastPtrY = 0;
  private readonly activePointers = new Map<number, { x: number; y: number }>();
  private lastPinchDist = 0;
  private camFocus = new THREE.Vector3(-180, 14, 120);
  private camPosCurrent = new THREE.Vector3(-180, 78, 330);
  private trauma = 0;
  private shakeTime = 0;
  private shakeStrength = 0.8;
  private reduceFlash = false;
  private flashOverlayEl: HTMLElement | null = null;

  private audio: NavalAudio | null = null;
  private callbacks: OceanSceneCallbacks;
  private handleResizeBound: () => void;
  private handlePtrDownBound: (e: PointerEvent) => void;
  private handlePtrMoveBound: (e: PointerEvent) => void;
  private handlePtrUpBound: (e: PointerEvent) => void;
  private handleWheelBound: (e: WheelEvent) => void;

  constructor(
    canvas: HTMLCanvasElement,
    portsOrCallbacks: PortDef[] | OceanSceneCallbacks = [],
    whirlpools: WhirlpoolDef[] = [],
    callbacks: OceanSceneCallbacks = {}
  ) {
    let initialPorts: PortDef[] = [];
    let initialWhirlpools: WhirlpoolDef[] = [];
    if (Array.isArray(portsOrCallbacks)) {
      initialPorts = portsOrCallbacks;
      initialWhirlpools = whirlpools;
      this.callbacks = callbacks;
    } else {
      this.callbacks = portsOrCallbacks;
    }

    this.flashOverlayEl = document.getElementById('flash-overlay');

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.getDprCap(this.graphicsQuality)));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.texPack = createSceneTextures(this.renderer.capabilities.getMaxAnisotropy());

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x74c6e6);
    // Warm golden-cerulean horizon mist calibrated for 6x Fantatopia world (21,600 x 18,000)
    this.fog = new THREE.FogExp2(0x9ad7ea, 0.00022);
    this.scene.fog = this.fog;

    this.camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 1.0, 5600);
    this.camera.updateProjectionMatrix();
    this.camera.position.copy(this.camPosCurrent);

    // Three-point maritime daylight: sky/sea hemisphere fill + directional golden key sunlight
    const hemi = new THREE.HemisphereLight(0xdcf3ff, 0x155674, 1.22);
    this.scene.add(hemi);
    this.hemiLight = hemi;

    const sun = new THREE.DirectionalLight(0xfff0d0, 2.82);
    sun.position.set(160, 240, 135);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 25;
    sun.shadow.camera.far = 620;
    sun.shadow.camera.left = -190;
    sun.shadow.camera.right = 190;
    sun.shadow.camera.top = 190;
    sun.shadow.camera.bottom = -190;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.035;
    this.scene.add(sun);
    this.scene.add(sun.target);
    this.sunLight = sun;

    // Physically tuned dynamic 3D PointLights (deck lantern, nearest harbor beacon, combat muzzle/explosion flash)
    this.playerDeckLight = new THREE.PointLight(0xffb85c, 0, 110, 1.35);
    this.scene.add(this.playerDeckLight);

    this.harborBeaconLight = new THREE.PointLight(0xffc466, 0, 290, 1.45);
    this.scene.add(this.harborBeaconLight);

    this.combatFlashLight = new THREE.PointLight(0xff8c32, 0, 220, 1.5);
    this.scene.add(this.combatFlashLight);

    this.nearbyThreatLight = new THREE.PointLight(0x46e8ff, 0, 220, 1.45);
    this.scene.add(this.nearbyThreatLight);

    // Celestial Sun / Moon disc arcing across the sky + soft atmospheric golden-hour/moonlight halo
    this.sunDiscMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4, fog: false });
    this.sunDisc = new THREE.Mesh(new THREE.SphereGeometry(68, 18, 14), this.sunDiscMat);
    this.sunDisc.position.set(1250, 880, 1080);
    this.scene.add(this.sunDisc);

    this.sunHaloMat = new THREE.SpriteMaterial({
      map: this.texPack.softGlowMap,
      color: 0xfff2cc,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      fog: false,
      depthWrite: false,
    });
    this.sunHaloSprite = new THREE.Sprite(this.sunHaloMat);
    this.sunHaloSprite.scale.setScalar(360);
    this.sunHaloSprite.position.copy(this.sunDisc.position);
    this.scene.add(this.sunHaloSprite);

    // Reusable glowing cannonball tracer sprites & elongated tail materials (round / chain / fire)
    this.projGlowMat = new THREE.SpriteMaterial({
      map: this.texPack.softGlowMap,
      color: 0xffc864,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.projChainGlowMat = new THREE.SpriteMaterial({
      map: this.texPack.softGlowMap,
      color: 0x7ce8ff,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.projFireGlowMat = new THREE.SpriteMaterial({
      map: this.texPack.softGlowMap,
      color: 0xff4d1a,
      transparent: true,
      opacity: 0.98,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.projTailGeo = new THREE.ConeGeometry(0.55, 6.4, 7, 1, true);
    this.projTailGeo.rotateX(-Math.PI / 2);
    this.projTailGeo.translate(0, 0, -3.2);
    this.projTailMat = new THREE.MeshBasicMaterial({
      color: 0xffc864,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.projChainTailMat = new THREE.MeshBasicMaterial({
      color: 0x7ce8ff,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.projFireTailMat = new THREE.MeshBasicMaterial({
      color: 0xff4d1a,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    // Pre-allocate pooled soft-puff billboard particles (zero per-frame allocations for bow waves, smoke & geysers)
    for (let i = 0; i < 220; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.texPack.softPuffMap,
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      this.scene.add(sprite);
      this.spriteParticlePool.push({
        sprite,
        mat,
        active: false,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        scaleStart: 1,
        scaleEnd: 1,
        opacityStart: 0.6,
        gravity: 0,
        rotSpeed: 0,
        drag: 0,
      });
    }

    // Expanded stylized sky dome gradient tinted dynamically across Dawn/Day/Dusk/Night
    const skyCanvas = document.createElement('canvas');
    skyCanvas.width = 4;
    skyCanvas.height = 128;
    const sctx = skyCanvas.getContext('2d')!;
    const grad = sctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0.0, '#2a6bb0');
    grad.addColorStop(0.32, '#5cb2e0');
    grad.addColorStop(0.56, '#b0e0f2');
    grad.addColorStop(0.73, '#faf0d8');
    grad.addColorStop(0.84, '#dceef5');
    grad.addColorStop(1.0, '#1c5f7d');
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, 4, 128);
    const skyTex = new THREE.CanvasTexture(skyCanvas);
    skyTex.colorSpace = THREE.SRGBColorSpace;
    this.skyDomeMat = new THREE.MeshBasicMaterial({
      map: skyTex,
      color: 0xffffff,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
    });
    this.skyDome = new THREE.Mesh(new THREE.SphereGeometry(5100, 28, 18), this.skyDomeMat);
    this.scene.add(this.skyDome);

    // Lightweight Starfield (~280 stars) that fades in smoothly during dusk and night
    const starGeo = new THREE.BufferGeometry();
    const starPositions = new Float32Array(STAR_COUNT * 3);
    const starColors = new Float32Array(STAR_COUNT * 3);
    const starPalette = [
      new THREE.Color(0xffffff),
      new THREE.Color(0xcce4ff),
      new THREE.Color(0xffe8ba),
    ];
    for (let i = 0; i < STAR_COUNT; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(0.12 + Math.random() * 0.88); // upper hemisphere
      const r = 4550 + Math.random() * 250;
      starPositions[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
      starPositions[i * 3 + 1] = Math.cos(phi) * r;
      starPositions[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
      const col = starPalette[i % starPalette.length];
      const bright = 0.65 + Math.random() * 0.35;
      starColors[i * 3] = col.r * bright;
      starColors[i * 3 + 1] = col.g * bright;
      starColors[i * 3 + 2] = col.b * bright;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    this.starMat = new THREE.PointsMaterial({
      map: this.texPack.softGlowMap,
      size: 34,
      sizeAttenuation: true,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      alphaTest: 0.01,
      fog: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.starfield = new THREE.Points(starGeo, this.starMat);
    this.starfield.visible = false;
    this.scene.add(this.starfield);

    // Dynamic-centered 萬洋 Ocean Plane (7200 x 7200 @ 96x96 = 75u cell, snapped on 300u grid across 21,600 x 18,000 world)
    this.oceanGeo = new THREE.PlaneGeometry(7200, 7200, 96, 96);
    this.oceanGeo.rotateX(-Math.PI / 2);
    this.oceanBasePos = new Float32Array(this.oceanGeo.attributes.position.array);
    const vertCount = this.oceanGeo.attributes.position.count;
    const colorArr = new Float32Array(vertCount * 3);
    this.oceanColorAttr = new THREE.BufferAttribute(colorArr, 3);
    this.oceanGeo.setAttribute('color', this.oceanColorAttr);

    this.oceanNormalTex = createWaterNormalTexture(512);
    this.oceanNormalTex.repeat.set(36, 36); // 7200 / 36 = 200 world units per normal tile

    this.oceanMat = new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      color: 0xffffff,
      emissive: 0x032030,
      normalMap: this.oceanNormalTex,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.14,
      metalness: 0.06,
      clearcoat: 0.92,
      clearcoatRoughness: 0.14,
      reflectivity: 0.92,
      envMapIntensity: 1.25,
      flatShading: false,
    });
    this.oceanMesh = new THREE.Mesh(this.oceanGeo, this.oceanMat);
    this.oceanMesh.receiveShadow = true;
    this.scene.add(this.oceanMesh);

    // Secondary counter-drifting specular glint & soft sea-foam overlay (zero z-fighting, organic cross-rippling)
    const shimmerCanvas = document.createElement('canvas');
    shimmerCanvas.width = 128;
    shimmerCanvas.height = 128;
    const shCtx = shimmerCanvas.getContext('2d')!;
    shCtx.clearRect(0, 0, 128, 128);
    // Soft organic foam wisps & specular sparkle motes
    for (let i = 0; i < 42; i++) {
      const sx = ((i * 73 + 19) % 128);
      const sy = ((i * 41 + 37) % 128);
      const sr = 6 + (i % 5) * 3.5;
      const g = shCtx.createRadialGradient(sx, sy, 0, sx, sy, sr);
      g.addColorStop(0.0, 'rgba(232, 250, 255, 0.22)');
      g.addColorStop(0.5, 'rgba(195, 240, 255, 0.08)');
      g.addColorStop(1.0, 'rgba(195, 240, 255, 0.0)');
      shCtx.fillStyle = g;
      shCtx.beginPath();
      shCtx.arc(sx, sy, sr, 0, Math.PI * 2);
      shCtx.fill();
    }
    this.shimmerTex = new THREE.CanvasTexture(shimmerCanvas);
    this.shimmerTex.colorSpace = THREE.SRGBColorSpace;
    this.shimmerTex.wrapS = THREE.RepeatWrapping;
    this.shimmerTex.wrapT = THREE.RepeatWrapping;
    this.shimmerTex.repeat.set(54, 54);

    this.oceanNormalTex2 = createWaterNormalTexture(512);
    this.oceanNormalTex2.repeat.set(54, 54);

    const shimmerGeo = new THREE.PlaneGeometry(7200, 7200);
    shimmerGeo.rotateX(-Math.PI / 2);
    this.shimmerMat = new THREE.MeshStandardMaterial({
      map: this.shimmerTex,
      normalMap: this.oceanNormalTex2,
      normalScale: new THREE.Vector2(0.42, 0.42),
      color: 0xdff6ff,
      roughness: 0.12,
      metalness: 0.08,
      envMapIntensity: 1.15,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    this.shimmerGrid = new THREE.Mesh(shimmerGeo, this.shimmerMat);
    this.shimmerGrid.position.y = 0.28;
    this.scene.add(this.shimmerGrid);

    // Shimmering Sun / Moon Specular Water Path across the ocean surface
    this.waterGlintGeo = new THREE.PlaneGeometry(180, 1600);
    this.waterGlintGeo.rotateX(-Math.PI / 2);
    this.waterGlintMat = new THREE.MeshBasicMaterial({
      map: this.texPack.softGlowMap,
      color: 0xffe4aa,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: true,
    });
    this.waterGlintMesh = new THREE.Mesh(this.waterGlintGeo, this.waterGlintMat);
    this.waterGlintMesh.position.y = 0.35;
    this.waterGlintMesh.renderOrder = 2;
    this.scene.add(this.waterGlintMesh);

    // Deep seabed plane so distant water depth stays rich
    this.seabed = new THREE.Mesh(
      new THREE.PlaneGeometry(7600, 7600),
      new THREE.MeshBasicMaterial({ color: 0x042f46 })
    );
    this.seabed.rotation.x = -Math.PI / 2;
    this.seabed.position.y = -10;
    this.scene.add(this.seabed);

    // Real 3D Fantatopia Continents, Inland Mountain Ranges & Reef Sea-Stacks (3 draw calls total)
    this.buildFantatopiaTerrain();

    // 8 Luminous 3D Open-Sea Wonder Landmarks (persistent alongside terrain)
    this.scene.add(this.wonderGroup);
    this.buildSeaWonders();

    // World geography container (ports, whirlpools, seagulls)
    this.scene.add(this.worldGeoGroup);
    if (initialPorts.length > 0 || initialWhirlpools.length > 0) {
      this.setWorldGeography(initialPorts, initialWhirlpools);
    }

    // Drifting maritime cloud banks across the expanded sky
    this.cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1.0, metalness: 0 });
    this.cloudGroup = this.buildClouds();
    this.scene.add(this.cloudGroup);

    // Pooled weather particle system (~500 rain drops / frost motes anchored around player)
    this.weatherPositions = new Float32Array(WEATHER_PARTICLE_COUNT * 3);
    this.weatherSeeds = new Float32Array(WEATHER_PARTICLE_COUNT);
    for (let i = 0; i < WEATHER_PARTICLE_COUNT; i++) {
      this.weatherPositions[i * 3] = (Math.random() - 0.5) * 360;
      this.weatherPositions[i * 3 + 1] = Math.random() * 140;
      this.weatherPositions[i * 3 + 2] = (Math.random() - 0.5) * 360;
      this.weatherSeeds[i] = Math.random() * Math.PI * 2;
    }
    this.weatherGeo = new THREE.BufferGeometry();
    this.weatherGeo.setAttribute('position', new THREE.BufferAttribute(this.weatherPositions, 3));
    this.weatherMat = new THREE.PointsMaterial({
      map: this.texPack.softGlowMap,
      color: 0xcce8ff,
      size: 3.2,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.62,
      alphaTest: 0.01,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.weatherPoints = new THREE.Points(this.weatherGeo, this.weatherMat);
    this.weatherPoints.visible = false;
    this.weatherPoints.frustumCulled = false;
    this.scene.add(this.weatherPoints);

    // 3D Auto-Sail Waypoint Beacon (hidden until setWaypoint is called)
    this.waypointGroup = new THREE.Group();
    this.waypointGroup.visible = false;
    this.waypointBeamMat = new THREE.MeshBasicMaterial({
      color: 0xffd24c,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const wpBeam = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 4.4, 130, 16, 1, true), this.waypointBeamMat);
    wpBeam.position.y = 65;
    this.waypointGroup.add(wpBeam);

    this.waypointCoreMat = new THREE.MeshBasicMaterial({
      color: 0xfff3b0,
      transparent: true,
      opacity: 0.56,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const wpCore = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 1.2, 130, 10, 1, true), this.waypointCoreMat);
    wpCore.position.y = 65;
    this.waypointGroup.add(wpCore);

    this.waypointRing = new THREE.Group();
    this.waypointRing.position.y = 1.5;
    const wpRingGeo = new THREE.RingGeometry(7.2, 10.2, 32);
    wpRingGeo.rotateX(-Math.PI / 2);
    const wpRingMesh = new THREE.Mesh(
      wpRingGeo,
      new THREE.MeshBasicMaterial({
        color: 0xffd966,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.waypointRing.add(wpRingMesh);
    const wpTickMat = new THREE.MeshBasicMaterial({ color: 0xfff0a8, side: THREE.DoubleSide });
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2;
      const tick = new THREE.Mesh(new THREE.ConeGeometry(1.4, 4.2, 4), wpTickMat);
      tick.rotation.x = Math.PI / 2;
      tick.rotation.z = -a;
      tick.position.set(Math.sin(a) * 11.8, 0.2, Math.cos(a) * 11.8);
      this.waypointRing.add(tick);
    }
    this.waypointGroup.add(this.waypointRing);

    this.waypointDiamond = new THREE.Mesh(
      new THREE.OctahedronGeometry(3.2, 0),
      new THREE.MeshBasicMaterial({
        color: 0xffe47a,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.waypointDiamond.position.y = 22;
    this.waypointGroup.add(this.waypointDiamond);
    this.scene.add(this.waypointGroup);

    // Market Boom Golden Harbor Halo (single reusable torus scaled to booming port's harborRadius)
    const boomRingGeo = new THREE.TorusGeometry(1, 0.032, 12, 64);
    boomRingGeo.rotateX(-Math.PI / 2);
    this.marketBoomRingMat = new THREE.MeshBasicMaterial({
      color: 0xffd25a,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.marketBoomRing = new THREE.Mesh(boomRingGeo, this.marketBoomRingMat);
    this.marketBoomRing.visible = false;
    this.scene.add(this.marketBoomRing);

    // 3D Port Occupation Conquest Halo (single reusable golden-crimson dual torus, zero per-frame allocations)
    this.conquestRingGroup = new THREE.Group();
    this.conquestRingGroup.visible = false;
    const conquestOuterGeo = new THREE.TorusGeometry(1, 0.036, 12, 64);
    conquestOuterGeo.rotateX(-Math.PI / 2);
    this.conquestOuterRingMat = new THREE.MeshBasicMaterial({
      color: 0xffd85a,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.conquestOuterRing = new THREE.Mesh(conquestOuterGeo, this.conquestOuterRingMat);
    this.conquestRingGroup.add(this.conquestOuterRing);

    const conquestInnerGeo = new THREE.TorusGeometry(0.84, 0.022, 10, 56);
    conquestInnerGeo.rotateX(-Math.PI / 2);
    this.conquestInnerRingMat = new THREE.MeshBasicMaterial({
      color: 0xff4a36,
      transparent: true,
      opacity: 0.66,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.conquestInnerRing = new THREE.Mesh(conquestInnerGeo, this.conquestInnerRingMat);
    this.conquestInnerRing.position.y = 0.6;
    this.conquestRingGroup.add(this.conquestInnerRing);
    this.scene.add(this.conquestRingGroup);

    // 3D Sea Encounter Signal Flare Beacon (reusable crimson-gold water ring + 180u sky flare pillar)
    this.encounterBeaconGroup = new THREE.Group();
    this.encounterBeaconGroup.visible = false;

    const encRingGeo = new THREE.TorusGeometry(75, 2.2, 12, 64);
    encRingGeo.rotateX(-Math.PI / 2);
    this.encounterRingMat = new THREE.MeshBasicMaterial({
      color: 0xff5a36,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.encounterRing = new THREE.Mesh(encRingGeo, this.encounterRingMat);
    this.encounterRing.position.y = 2.2;
    this.encounterBeaconGroup.add(this.encounterRing);

    this.encounterBeamMat = new THREE.MeshBasicMaterial({
      color: 0xff4b2b,
      transparent: true,
      opacity: 0.44,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.encounterBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(3.6, 10.5, 180, 16, 1, true),
      this.encounterBeamMat
    );
    this.encounterBeam.position.y = 90;
    this.encounterBeaconGroup.add(this.encounterBeam);

    this.encounterCoreMat = new THREE.MeshBasicMaterial({
      color: 0xffc857,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.encounterCore = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 3.2, 180, 12, 1, true),
      this.encounterCoreMat
    );
    this.encounterCore.position.y = 90;
    this.encounterBeaconGroup.add(this.encounterCore);

    this.scene.add(this.encounterBeaconGroup);

    // 3D Sunken Treasure Beacon (hidden until local player has an activeTreasureMap)
    this.treasureBeaconGroup = new THREE.Group();
    this.treasureBeaconGroup.visible = false;

    this.treasureCofferGroup = new THREE.Group();
    const raftWoodMat = new THREE.MeshStandardMaterial({
      color: 0x5c3c20,
      roughness: 0.86,
      metalness: 0.06,
    });
    const raftDeck = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.85, 8.2), raftWoodMat);
    raftDeck.position.y = -0.35;
    this.treasureCofferGroup.add(raftDeck);
    for (const beamZ of [-2.8, 2.8]) {
      const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.55, 1.05), raftWoodMat);
      crossBeam.position.set(0, -0.8, beamZ);
      this.treasureCofferGroup.add(crossBeam);
    }

    const treasureHaloGeo = new THREE.RingGeometry(5.6, 12.4, 32);
    treasureHaloGeo.rotateX(-Math.PI / 2);
    this.treasureHaloMat = new THREE.MeshBasicMaterial({
      color: 0xffd25a,
      transparent: true,
      opacity: 0.52,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const treasureHalo = new THREE.Mesh(treasureHaloGeo, this.treasureHaloMat);
    treasureHalo.position.y = -0.15;
    this.treasureCofferGroup.add(treasureHalo);

    const cofferTeakMat = new THREE.MeshStandardMaterial({
      color: 0x452612,
      roughness: 0.7,
      metalness: 0.14,
    });
    const cofferBrassMat = new THREE.MeshStandardMaterial({
      color: 0xf0be42,
      emissive: 0x422800,
      emissiveIntensity: 0.4,
      roughness: 0.28,
      metalness: 0.86,
    });

    const cofferBody = new THREE.Mesh(new THREE.BoxGeometry(8, 5, 5.5), cofferTeakMat);
    cofferBody.position.y = 2.6;
    this.treasureCofferGroup.add(cofferBody);

    // Curved arched lid spanning X in [-4, 4], Z in [-2.75, 2.75], arching +2.75 above top of box
    const cofferLidGeo = new THREE.CylinderGeometry(2.75, 2.75, 8, 12, 1, false, 0, Math.PI);
    const cofferLid = new THREE.Mesh(cofferLidGeo, cofferTeakMat);
    cofferLid.rotation.z = Math.PI / 2;
    cofferLid.position.y = 5.1;
    this.treasureCofferGroup.add(cofferLid);

    // Gold brass reinforcement straps on body & curved lid + front lockplate
    const brassBandGeo = new THREE.BoxGeometry(0.76, 5.18, 5.74);
    const brassArchGeo = new THREE.TorusGeometry(2.8, 0.24, 6, 14, Math.PI);
    for (const bx of [-2.4, 2.4]) {
      const band = new THREE.Mesh(brassBandGeo, cofferBrassMat);
      band.position.set(bx, 2.6, 0);
      this.treasureCofferGroup.add(band);

      const arch = new THREE.Mesh(brassArchGeo, cofferBrassMat);
      arch.rotation.y = Math.PI / 2;
      arch.position.set(bx, 5.1, 0);
      this.treasureCofferGroup.add(arch);
    }
    const brassRim = new THREE.Mesh(new THREE.BoxGeometry(8.22, 0.42, 5.78), cofferBrassMat);
    brassRim.position.y = 5.05;
    this.treasureCofferGroup.add(brassRim);

    const brassClasp = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.55, 0.48), cofferBrassMat);
    brassClasp.position.set(0, 4.65, 2.86);
    this.treasureCofferGroup.add(brassClasp);

    this.treasureCofferGroup.position.y = 1.2;
    this.treasureBeaconGroup.add(this.treasureCofferGroup);

    // Twin counter-rotating golden sea-surface compass rings
    const treasureInnerRingGeo = new THREE.RingGeometry(24, 29, 32);
    treasureInnerRingGeo.rotateX(-Math.PI / 2);
    this.treasureInnerRingMat = new THREE.MeshBasicMaterial({
      color: 0xffd25a,
      transparent: true,
      opacity: 0.68,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.treasureInnerRing = new THREE.Mesh(treasureInnerRingGeo, this.treasureInnerRingMat);
    this.treasureInnerRing.position.y = 1.6;
    this.treasureBeaconGroup.add(this.treasureInnerRing);

    const treasureOuterRingGeo = new THREE.RingGeometry(36, 39, 32);
    treasureOuterRingGeo.rotateX(-Math.PI / 2);
    this.treasureOuterRingMat = new THREE.MeshBasicMaterial({
      color: 0xffd25a,
      transparent: true,
      opacity: 0.48,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.treasureOuterRing = new THREE.Mesh(treasureOuterRingGeo, this.treasureOuterRingMat);
    this.treasureOuterRing.position.y = 1.4;
    this.treasureBeaconGroup.add(this.treasureOuterRing);

    // Tall translucent rising light spire tinted by map rarity
    this.treasureSpireMat = new THREE.MeshBasicMaterial({
      color: 0xffd25a,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.treasureSpire = new THREE.Mesh(
      new THREE.CylinderGeometry(4, 14, 110, 16, 1, true),
      this.treasureSpireMat
    );
    this.treasureSpire.position.y = 55;
    this.treasureBeaconGroup.add(this.treasureSpire);

    // Silky softGlowMap beacon sprite that shines dramatically at dusk/night
    this.treasureGlowMat = new THREE.SpriteMaterial({
      map: this.texPack.softGlowMap,
      color: 0xffd25a,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.treasureGlowSprite = new THREE.Sprite(this.treasureGlowMat);
    this.treasureGlowSprite.position.y = 18;
    this.treasureGlowSprite.scale.setScalar(44);
    this.treasureBeaconGroup.add(this.treasureGlowSprite);

    this.scene.add(this.treasureBeaconGroup);

    // Dynamic 3D Port & Starboard Broadside Firing Arcs (reusable water-surface sectors)
    // In sim.ts: forward = (sin h, cos h), port = (+cos h, -sin h) -> local +X; starboard = (-cos h, +sin h) -> local -X.
    // RingGeometry after rotateX(-PI/2) maps theta=0 to local +X (port) and theta=PI to local -X (starboard).
    this.broadsideArcGroup = new THREE.Group();
    this.broadsideArcGroup.visible = false;
    const broadsideHalfCone = 0.6; // +/-34.4 deg
    const portArcGeo = new THREE.RingGeometry(18, 175, 24, 1, -broadsideHalfCone, broadsideHalfCone * 2);
    portArcGeo.rotateX(-Math.PI / 2);
    this.portArcMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.15,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.portArcMesh = new THREE.Mesh(portArcGeo, this.portArcMat);
    this.portArcMesh.position.y = 0.85;
    this.portArcMesh.renderOrder = 2;
    this.broadsideArcGroup.add(this.portArcMesh);

    const starboardArcGeo = new THREE.RingGeometry(
      18,
      175,
      24,
      1,
      Math.PI - broadsideHalfCone,
      broadsideHalfCone * 2
    );
    starboardArcGeo.rotateX(-Math.PI / 2);
    this.starboardArcMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.15,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.starboardArcMesh = new THREE.Mesh(starboardArcGeo, this.starboardArcMat);
    this.starboardArcMesh.position.y = 0.85;
    this.starboardArcMesh.renderOrder = 2;
    this.broadsideArcGroup.add(this.starboardArcMesh);
    this.scene.add(this.broadsideArcGroup);

    // Build procedural Sky/Ocean PMREM environment map and apply default 'high' graphics quality
    this.buildProceduralEnvMap();
    this.applyGraphicsQuality('high');

    // Expose debug handle for automated Three.js smoke check
    Object.assign(window, { renderer: this.renderer, scene: this.scene });

    // Input listeners for camera orbit & zoom
    this.handleResizeBound = () => this.onResize();
    this.handlePtrDownBound = (e) => {
      if (e.target !== canvas) return;
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.activePointers.size === 1) {
        this.isDragging = true;
        this.lastPtrX = e.clientX;
        this.lastPtrY = e.clientY;
        this.lastPinchDist = 0;
      } else if (this.activePointers.size === 2) {
        const iter = this.activePointers.values();
        const p1 = iter.next().value!;
        const p2 = iter.next().value!;
        this.lastPinchDist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
        this.isDragging = false;
      } else {
        this.isDragging = false;
        this.lastPinchDist = 0;
      }
    };
    this.handlePtrMoveBound = (e) => {
      if (!this.activePointers.has(e.pointerId)) return;
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.activePointers.size === 2) {
        const iter = this.activePointers.values();
        const p1 = iter.next().value!;
        const p2 = iter.next().value!;
        const d = Math.hypot(p2.x - p1.x, p2.y - p1.y);
        if (this.lastPinchDist > 0) {
          this.camDist = Math.max(38, Math.min(165, this.camDist - (d - this.lastPinchDist) * 0.25));
        }
        this.lastPinchDist = d;
      } else if (this.activePointers.size === 1 && this.isDragging) {
        const dx = e.clientX - this.lastPtrX;
        const dy = e.clientY - this.lastPtrY;
        this.lastPtrX = e.clientX;
        this.lastPtrY = e.clientY;
        this.camYawOffset -= dx * 0.006;
        this.camPitch = Math.max(0.18, Math.min(1.08, this.camPitch + dy * 0.005));
      }
    };
    this.handlePtrUpBound = (e) => {
      this.activePointers.delete(e.pointerId);
      this.lastPinchDist = 0;
      if (this.activePointers.size === 1) {
        const remaining = this.activePointers.values().next().value;
        if (remaining) {
          this.lastPtrX = remaining.x;
          this.lastPtrY = remaining.y;
          this.isDragging = true;
        }
      } else if (this.activePointers.size === 0) {
        this.isDragging = false;
      }
    };
    this.handleWheelBound = (e) => {
      this.camDist = Math.max(38, Math.min(155, this.camDist + e.deltaY * 0.055));
    };

    window.addEventListener('resize', this.handleResizeBound);
    canvas.addEventListener('pointerdown', this.handlePtrDownBound);
    window.addEventListener('pointermove', this.handlePtrMoveBound);
    window.addEventListener('pointerup', this.handlePtrUpBound);
    window.addEventListener('pointercancel', this.handlePtrUpBound);
    canvas.addEventListener('wheel', this.handleWheelBound, { passive: true });

    this.timer.connect(document);
    this.renderer.setAnimationLoop(() => this.renderFrame());
  }

  public setWorldGeography(ports: PortDef[], whirlpools: WhirlpoolDef[]): void {
    this.ports = ports;
    this.whirlpools = whirlpools;
    this.clearWorldGeography();
    this.buildPorts(ports);
    this.buildWhirlpools(whirlpools);
    this.buildSeagulls(ports);
    this.updateMarketBoomRingTarget();
  }

  private updateMarketBoomRingTarget(): void {
    if (!this.marketBoomRing) return;
    const port = this.marketBoomPortId ? this.ports.find((p) => p.id === this.marketBoomPortId) : undefined;
    if (port) {
      this.marketBoomBaseRadius = port.harborRadius * 1.02;
      this.marketBoomRing.position.set(port.x, 2.0, port.z);
      this.marketBoomRing.scale.set(
        this.marketBoomBaseRadius,
        this.marketBoomBaseRadius * 0.42,
        this.marketBoomBaseRadius
      );
      this.marketBoomRing.visible = true;
    } else {
      this.marketBoomRing.visible = false;
    }
  }

  private updatePortOccupationVisuals(snap: WorldSnapshot): void {
    const forts = snap.portForts;
    if (!forts || forts.length === 0) {
      if (this.conquestRingGroup.visible) {
        this.conquestRingGroup.visible = false;
        this.conquestPortId = null;
      }
      return;
    }

    // Update 3D floating port banners when occupation status changes
    for (let i = 0; i < this.portBanners.length; i++) {
      const record = this.portBanners[i];
      let fort: SerializedPortFort | undefined;
      for (let j = 0; j < forts.length; j++) {
        if (forts[j].portId === record.port.id) {
          fort = forts[j];
          break;
        }
      }
      let nextName: string | null = null;
      let nextColor: string | null = null;
      if (fort && fort.occupiedByShipId !== null) {
        nextName = fort.occupiedByName ?? null;
        const occupier = snap.ships.find((s) => s.id === fort!.occupiedByShipId);
        if (!nextName) nextName = occupier?.name ?? null;
        nextColor = occupier?.color ?? null;
      }
      if (record.occupiedByName !== nextName || record.occupiedByColor !== nextColor) {
        record.occupiedByName = nextName;
        record.occupiedByColor = nextColor;
        this.drawPortBanner(record);
      }
    }

    // Track the nearest occupied port to the local ship with the reusable conquest halo (zero allocations)
    const localRig = this.localPlayerId ? this.shipRigs.get(this.localPlayerId) : null;
    const refX = localRig ? localRig.root.position.x : 0;
    const refZ = localRig ? localRig.root.position.z : 0;

    let bestPort: PortDef | null = null;
    let bestDistSq = Infinity;
    for (let i = 0; i < forts.length; i++) {
      const fort = forts[i];
      if (fort.occupiedByShipId === null) continue;
      const port = this.ports.find((p) => p.id === fort.portId);
      if (!port) continue;
      const dx = port.x - refX;
      const dz = port.z - refZ;
      const dSq = dx * dx + dz * dz;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestPort = port;
      }
    }

    if (bestPort) {
      if (this.conquestPortId !== bestPort.id || !this.conquestRingGroup.visible) {
        this.conquestPortId = bestPort.id;
        this.conquestBaseRadius = bestPort.harborRadius * 1.08;
        this.conquestRingGroup.position.set(bestPort.x, 2.4, bestPort.z);
        this.conquestRingGroup.scale.set(
          this.conquestBaseRadius,
          this.conquestBaseRadius * 0.42,
          this.conquestBaseRadius
        );
        this.conquestRingGroup.visible = true;
      }
    } else if (this.conquestRingGroup.visible) {
      this.conquestRingGroup.visible = false;
      this.conquestPortId = null;
    }
  }

  private clearWorldGeography(): void {
    for (const b of this.portBanners) {
      b.tex.dispose();
      (b.sprite.material as THREE.Material).dispose();
    }
    this.portBanners.length = 0;
    this.harborRingMats.length = 0;
    this.lighthouseBeacons.length = 0;
    this.portLighthouseBeams.length = 0;
    this.portWindowMats.length = 0;
    this.portLanterns.length = 0;
    this.mooredBoats.length = 0;
    this.rotatingCoins.length = 0;
    this.animatedFlames.length = 0;
    this.swordQiOrbits.length = 0;
    this.whirlpoolVisuals.length = 0;
    this.seagulls.length = 0;

    while (this.worldGeoGroup.children.length > 0) {
      this.worldGeoGroup.remove(this.worldGeoGroup.children[0]);
    }
  }

  public setAudio(audio: NavalAudio): void {
    this.audio = audio;
  }

  public setLocalPlayerId(id: string | null): void {
    this.localPlayerId = id;
  }

  public setLanguage(lang: LangCode): void {
    if (this.lang === lang) return;
    this.lang = lang;
    for (const banner of this.portBanners) {
      this.drawPortBanner(banner);
    }
    for (const rig of this.shipRigs.values()) {
      this.redrawNameplate(
        rig,
        rig.lastName,
        rig.lastHpRatio,
        rig.lastKind,
        rig.lastShipClass,
        rig.lastIsBoss,
        Boolean(rig.lastWantedBountyId),
        rig.lastActiveTitleId
      );
    }
  }

  public setShakeStrength(v: number): void {
    this.shakeStrength = Math.max(0, Math.min(1, v));
  }

  public setReduceFlash(v: boolean): void {
    this.reduceFlash = v;
  }

  public setAccessibility(opts: { shakeStrength?: number; reduceFlash?: boolean }): void {
    if (opts.shakeStrength !== undefined) this.setShakeStrength(opts.shakeStrength);
    if (opts.reduceFlash !== undefined) this.setReduceFlash(opts.reduceFlash);
  }

  public setGraphicsQuality(quality: GraphicsQuality): void {
    this.applyGraphicsQuality(quality);
  }

  public setTimeOverride(mode: 'auto' | 'day' | 'dusk' | 'night'): void {
    this.timeOverride = mode;
    if (mode === 'day') {
      this.targetTimeOfDay = 0.28;
    } else if (mode === 'dusk') {
      this.targetTimeOfDay = 0.625;
    } else if (mode === 'night') {
      this.targetTimeOfDay = 0.82;
    } else if (
      this.latestSnapshot &&
      typeof this.latestSnapshot.timeOfDay === 'number' &&
      Number.isFinite(this.latestSnapshot.timeOfDay)
    ) {
      this.targetTimeOfDay = ((this.latestSnapshot.timeOfDay % 1) + 1) % 1;
    }
  }

  public getTimeOverride(): 'auto' | 'day' | 'dusk' | 'night' {
    return this.timeOverride;
  }

  public getDarknessFactor(): number {
    return this.currentNightStormFactor;
  }

  public nudgeCamera(yawDelta: number, zoomDelta: number): void {
    if (Number.isFinite(yawDelta) && yawDelta !== 0) {
      this.camYawOffset -= yawDelta;
    }
    if (Number.isFinite(zoomDelta) && zoomDelta !== 0) {
      this.camDist = Math.max(38, Math.min(165, this.camDist + zoomDelta));
    }
  }

  private triggerCombatFlash(x: number, y: number, z: number, colorHex: number, peakIntensity: number): void {
    if (this.graphicsQuality === 'low') return;
    const effectivePeak = this.reduceFlash ? peakIntensity * 0.35 : peakIntensity;
    if (effectivePeak < this.combatFlashLight.intensity * 0.65) return;
    this.combatFlashLight.position.set(x, y, z);
    this.combatFlashLight.color.setHex(colorHex);
    this.combatFlashLight.intensity = effectivePeak;
  }

  private getDprCap(quality: GraphicsQuality): number {
    switch (quality) {
      case 'low':
        return 1.25;
      case 'medium':
        return 1.75;
      case 'ultra':
        return 3.0;
      case 'high':
      default:
        return 2.5;
    }
  }

  private buildProceduralEnvMap(): void {
    try {
      this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
      const envScene = new THREE.Scene();

      const envCanvas = document.createElement('canvas');
      envCanvas.width = 16;
      envCanvas.height = 512;
      const ectx = envCanvas.getContext('2d')!;
      const envGrad = ectx.createLinearGradient(0, 0, 0, 512);
      envGrad.addColorStop(0.0, '#2b7ed4');
      envGrad.addColorStop(0.24, '#58b4ec');
      envGrad.addColorStop(0.42, '#9ce2ee');
      envGrad.addColorStop(0.485, '#ffe0b6');
      envGrad.addColorStop(0.515, '#fff0d2');
      envGrad.addColorStop(0.56, '#2f8ba8');
      envGrad.addColorStop(0.78, '#145c7a');
      envGrad.addColorStop(1.0, '#09344a');
      ectx.fillStyle = envGrad;
      ectx.fillRect(0, 0, 16, 512);

      const envTex = new THREE.CanvasTexture(envCanvas);
      envTex.colorSpace = THREE.SRGBColorSpace;
      const envSphereGeo = new THREE.SphereGeometry(20, 32, 24);
      const envSphereMat = new THREE.MeshBasicMaterial({ map: envTex, side: THREE.BackSide });
      envScene.add(new THREE.Mesh(envSphereGeo, envSphereMat));

      const sunPos = new THREE.Vector3(9.5, 11.5, 7.5);
      const envSunGeo = new THREE.SphereGeometry(2.1, 20, 16);
      const envSunMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb });
      const envSunMesh = new THREE.Mesh(envSunGeo, envSunMat);
      envSunMesh.position.copy(sunPos);
      envScene.add(envSunMesh);

      const envSunHaloGeo = new THREE.SphereGeometry(4.4, 20, 16);
      const envSunHaloMat = new THREE.MeshBasicMaterial({
        color: 0xffd592,
        transparent: true,
        opacity: 0.36,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const envSunHaloMesh = new THREE.Mesh(envSunHaloGeo, envSunHaloMat);
      envSunHaloMesh.position.copy(sunPos);
      envScene.add(envSunHaloMesh);

      this.envRenderTarget = this.pmremGenerator.fromScene(envScene, 0.035);
      this.scene.environment = this.envRenderTarget.texture;
      this.scene.environmentIntensity = 0.72;

      envSphereGeo.dispose();
      envSphereMat.dispose();
      envTex.dispose();
      envSunGeo.dispose();
      envSunMat.dispose();
      envSunHaloGeo.dispose();
      envSunHaloMat.dispose();
    } catch {
      this.envRenderTarget?.dispose();
      this.envRenderTarget = null;
      this.pmremGenerator?.dispose();
      this.pmremGenerator = null;
      this.scene.environment = null;
    }
  }

  private applyTextureAnisotropy(aniso: number): void {
    const textures: (THREE.Texture | null | undefined)[] = [
      this.oceanNormalTex,
      this.oceanNormalTex2,
      this.terrainDetailTex,
      this.texPack.woodPlankMap,
      this.texPack.woodPlankBump,
      this.texPack.ironPlateMap,
      this.texPack.ironPlateBump,
      this.texPack.junkSailMap,
      this.texPack.canvasSailMap,
      this.texPack.shoreFoamMap,
      this.texPack.softGlowMap,
      this.texPack.softPuffMap,
    ];
    for (const tex of textures) {
      if (!tex) continue;
      if (tex.anisotropy !== aniso) {
        tex.anisotropy = aniso;
        tex.needsUpdate = true;
      }
    }
  }

  private applyGraphicsQuality(quality: GraphicsQuality): void {
    this.graphicsQuality = quality;
    const dprCap = this.getDprCap(quality);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
    this.renderer.setSize(window.innerWidth, window.innerHeight);

    const maxAniso = Math.max(1, this.renderer.capabilities.getMaxAnisotropy() || 1);

    if (quality === 'low') {
      this.sunLight.castShadow = false;
      this.renderer.shadowMap.enabled = false;
      this.scene.environment = null;
      this.weatherGeo.setDrawRange(0, 180);
      this.oceanMat.clearcoat = 0.3;
      this.oceanMat.clearcoatRoughness = 0.18;
      this.oceanMat.envMapIntensity = 0.85;
      this.oceanMat.normalScale.set(0.35, 0.35);
      this.applyTextureAnisotropy(1);
      this.shimmerGrid.visible = false;
    } else {
      const maxTexSize = this.renderer.capabilities.maxTextureSize || 4096;
      const targetShadowSize =
        quality === 'medium'
          ? 1024
          : quality === 'ultra'
            ? Math.min(4096, maxTexSize)
            : Math.min(2048, maxTexSize);
      this.sunLight.castShadow = true;
      this.renderer.shadowMap.enabled = true;
      this.sunLight.shadow.bias = -0.0004;
      this.sunLight.shadow.normalBias = 0.035;
      if (
        this.sunLight.shadow.mapSize.x !== targetShadowSize ||
        this.sunLight.shadow.mapSize.y !== targetShadowSize
      ) {
        this.sunLight.shadow.mapSize.set(targetShadowSize, targetShadowSize);
        this.sunLight.shadow.map?.dispose();
        this.sunLight.shadow.map = null;
      }
      this.sunLight.shadow.needsUpdate = true;
      this.scene.environment = this.envRenderTarget?.texture ?? null;
      this.weatherGeo.setDrawRange(0, quality === 'medium' ? 320 : 500);
      const aniso =
        quality === 'medium'
          ? Math.min(maxAniso, 4)
          : quality === 'ultra'
            ? Math.min(maxAniso, 16)
            : Math.min(maxAniso, 8);
      if (quality === 'high' || quality === 'ultra') {
        this.oceanMat.clearcoat = 0.92;
        this.oceanMat.clearcoatRoughness = 0.14;
        this.oceanMat.envMapIntensity = 1.25;
        this.oceanMat.normalScale.set(0.55, 0.55);
      } else {
        this.oceanMat.clearcoat = 0.85;
        this.oceanMat.clearcoatRoughness = 0.14;
        this.oceanMat.envMapIntensity = 1.1;
        this.oceanMat.normalScale.set(0.5, 0.5);
      }
      this.applyTextureAnisotropy(aniso);
      this.shimmerGrid.visible = true;
    }
  }

  public focusPortPreview(port: PortDef | null): void {
    this.previewPort = port;
  }

  public addTrauma(amount: number): void {
    this.trauma = Math.min(1, this.trauma + Math.max(0, amount));
  }

  private flashScreen(color = 'rgba(255, 224, 150, 0.22)'): void {
    if (this.reduceFlash || !this.flashOverlayEl) return;
    this.flashOverlayEl.style.background = color;
    this.flashOverlayEl.style.opacity = '1';
    window.setTimeout(() => {
      if (this.flashOverlayEl) this.flashOverlayEl.style.opacity = '0';
    }, 95);
  }

  public setWaypoint(x: number, z: number): void {
    this.waypointGroup.position.set(x, 0, z);
    this.waypointGroup.visible = true;
  }

  public clearWaypoint(): void {
    this.waypointGroup.visible = false;
  }

  public projectToScreen(x: number, y: number, z: number): { x: number; y: number; visible: boolean } {
    this.projScratch.set(x, y, z).project(this.camera);
    const visible = this.projScratch.z >= -1 && this.projScratch.z <= 1;
    const rect = this.renderer.domElement.getBoundingClientRect();
    const width = rect.width || window.innerWidth;
    const height = rect.height || window.innerHeight;
    return {
      x: (this.projScratch.x * 0.5 + 0.5) * width,
      y: (-this.projScratch.y * 0.5 + 0.5) * height,
      visible,
    };
  }

  public applySnapshot(snap: WorldSnapshot): void {
    this.ingestSnapshot(snap);
  }

  public syncSnapshot(snap: WorldSnapshot): void {
    this.ingestSnapshot(snap);
  }

  public ingestSnapshot(snap: WorldSnapshot): void {
    this.latestSnapshot = snap;
    this.windAngle = snap.windAngle;
    if (this.timeOverride === 'auto' && typeof snap.timeOfDay === 'number' && Number.isFinite(snap.timeOfDay)) {
      this.targetTimeOfDay = ((snap.timeOfDay % 1) + 1) % 1;
    }
    if (snap.weather) {
      this.currentWeather = snap.weather;
    }

    const boomPortId = snap.marketEvent?.portId ?? null;
    if (boomPortId !== this.marketBoomPortId || (boomPortId !== null && !this.marketBoomRing.visible)) {
      this.marketBoomPortId = boomPortId;
      this.updateMarketBoomRingTarget();
    }

    this.updatePortOccupationVisuals(snap);

    if (this.encounterBeaconGroup) {
      const enc = snap.seaEncounter;
      if (enc) {
        this.encounterBeaconGroup.position.set(enc.x, 0, enc.z);
        this.encounterBeaconGroup.visible = true;
      } else {
        this.encounterBeaconGroup.visible = false;
      }
    }

    const seenShips = new Set<string>();
    for (const s of snap.ships) {
      seenShips.add(s.id);
      let rig = this.shipRigs.get(s.id);
      if (!rig) {
        rig = this.createShipRig(s);
        this.shipRigs.set(s.id, rig);
        this.scene.add(rig.root);
      } else if (
        rig.lastShipClass !== s.shipClass ||
        rig.lastKind !== s.kind ||
        rig.lastIsBoss !== Boolean(s.isBoss) ||
        rig.isSeaSerpent !== Boolean(s.isSeaSerpent)
      ) {
        this.rebuildShipRigGeometry(rig, s);
      }

      rig.root.visible = s.alive;
      rig.targetPos.set(s.x, 0, s.z);
      rig.targetHeading = s.heading;
      rig.targetHeel = s.heel;
      rig.sailLevel = s.sailLevel;
      rig.windMult = typeof s.windMult === 'number' && Number.isFinite(s.windMult) ? s.windMult : 1;
      rig.lastSpeed = s.speed;
      rig.windBuffTimer = s.windBuffTimer;
      rig.braceRing.visible = s.braceTimer > 0;
      rig.windAuraGroup.visible = s.windBuffTimer > 0;

      if (rig.lastColor !== s.color && s.kind !== 'demon') {
        rig.flagMat.color.set(s.color);
        rig.hullTrimMat.color.set(s.color);
        rig.lastColor = s.color;
      }

      rig.formation = s.formation ?? 'line';

      const escorts = s.escorts ?? [];
      const escortSig = escorts.join(',');
      if (rig.escortSignature !== escortSig) {
        this.rebuildShipEscorts(rig, escorts);
      }

      const activeFigId =
        (s as SerializedShip & { activeFigureheadId?: string | null }).activeFigureheadId ?? null;
      if (rig.lastFigureheadId !== activeFigId) {
        this.rebuildShipFigurehead(rig, activeFigId);
      }

      const wantedBountyId = s.wantedBountyId ?? null;
      const wantedChanged = rig.lastWantedBountyId !== wantedBountyId;
      if (wantedChanged) {
        this.syncWantedAuraRing(rig, wantedBountyId);
      }

      const activeTitleId =
        (s as SerializedShip & { activeTitleId?: string | null }).activeTitleId ?? null;
      const titleChanged = rig.lastActiveTitleId !== activeTitleId;

      const ratio = s.maxHp > 0 ? s.hp / s.maxHp : 0;
      if (
        rig.lastName !== s.name ||
        Math.abs(rig.lastHpRatio - ratio) > 0.01 ||
        rig.lastLang !== this.lang ||
        wantedChanged ||
        titleChanged
      ) {
        this.redrawNameplate(
          rig,
          s.name,
          ratio,
          s.kind,
          s.shipClass,
          Boolean(s.isBoss),
          Boolean(wantedBountyId),
          activeTitleId
        );
      }
    }

    for (const [id, rig] of this.shipRigs.entries()) {
      if (!seenShips.has(id)) {
        this.rebuildShipFigurehead(rig, null);
        this.disposeWantedAuraRing(rig);
        this.scene.remove(rig.root);
        rig.hpBarTex.dispose();
        (rig.hpSprite.material as THREE.Material).dispose();
        for (const lh of rig.lanternHalos) lh.mat.dispose();
        for (const elh of rig.escortLanternHalos) elh.mat.dispose();
        this.shipRigs.delete(id);
      }
    }

    // Projectiles (dark iron cannonball + glowing ember-gold sprite + elongated amber tracer tail)
    this.syncProjectiles(snap.projectiles);

    // Treasure Chests, Drift Relics & Northern Demon Cores (寒北妖核)
    const seenChests = new Set<number>();
    for (const c of snap.chests) {
      seenChests.add(c.id);
      const existing = this.chestMeshes.get(c.id);
      const existingIsCore = Boolean(existing?.userData?.isDemonCore);
      const existingIsRelic = Boolean(existing?.userData?.isRelic);
      if (
        !existing ||
        existingIsCore !== Boolean(c.isDemonCore) ||
        existingIsRelic !== Boolean(c.isRelic)
      ) {
        if (existing) this.scene.remove(existing);
        const g = this.createChestMesh(c);
        this.chestMeshes.set(c.id, g);
        this.scene.add(g);
      } else {
        existing.userData.chest = c;
      }
    }
    for (const [id, mesh] of this.chestMeshes.entries()) {
      if (!seenChests.has(id)) {
        this.scene.remove(mesh);
        this.chestMeshes.delete(id);
      }
    }

    // World Events -> 3D VFX, Audio, Trauma Shake & Callouts
    const localRig = this.localPlayerId ? this.shipRigs.get(this.localPlayerId) : null;
    for (const evt of snap.events) {
      this.handleWorldEvent(evt, localRig);
    }
  }

  private resolveEventText(evt: WorldEvent): string | undefined {
    if (evt.textI18n) {
      return evt.textI18n[this.lang] || evt.textI18n['zh-TW'];
    }
    return evt.text;
  }

  private handleWorldEvent(evt: WorldEvent, localRig: ShipRig | null | undefined): void {
    const dist = localRig ? Math.hypot(evt.x - localRig.root.position.x, evt.z - localRig.root.position.z) : 140;
    const falloff = Math.max(0.08, 1 - dist / 540);
    const isMe = evt.shipId === this.localPlayerId;
    const hitMe = evt.targetId === this.localPlayerId;
    const msg = this.resolveEventText(evt);

    switch (evt.type) {
      case 'fire': {
        const ammoType = (evt as WorldEvent & { ammoType?: TacticalAmmoKind }).ammoType ?? 'round';
        const muzzleColor = ammoType === 'chain' ? 0x7ce8ff : ammoType === 'fire' ? 0xff4d1a : 0xffcc66;
        const flashColor = ammoType === 'chain' ? 0x6ce2ff : ammoType === 'fire' ? 0xff4818 : 0xff9a3c;
        const sparkMat = ammoType === 'chain' ? this.cyanBurstMat : this.emberMat;
        // Color-coded muzzle flash + 5 billowing wind-drifting cannon smoke puffs + sparks
        this.spawnSoftPuff(
          evt.x,
          evt.y,
          evt.z,
          0,
          1.2,
          0,
          ammoType === 'fire' ? 0.26 : 0.2,
          ammoType === 'fire' ? 5.4 : 4.6,
          1.4,
          0.95,
          muzzleColor,
          0,
          0,
          0,
          true
        );
        const windDx = Math.sin(this.windAngle) * 5.8;
        const windDz = Math.cos(this.windAngle) * 5.8;
        for (let s = 0; s < 5; s++) {
          const a = Math.random() * Math.PI * 2;
          const spread = 2.2 + Math.random() * 5.2;
          this.spawnSoftPuff(
            evt.x + Math.cos(a) * 1.1,
            evt.y + (Math.random() - 0.3) * 1.0,
            evt.z + Math.sin(a) * 1.1,
            Math.cos(a) * spread + windDx,
            3.2 + Math.random() * 3.8,
            Math.sin(a) * spread + windDz,
            1.05 + Math.random() * 0.45,
            2.5 + Math.random() * 0.8,
            8.6 + Math.random() * 1.8,
            0.66,
            s % 2 === 0 ? 0xe4e9ee : 0xd2dae2,
            -1.4,
            (Math.random() - 0.5) * 1.2,
            0.9,
            false
          );
        }
        this.spawnBurst(evt.x, evt.y, evt.z, ammoType === 'fire' ? 8 : 5, sparkMat, 17, 0.7, 0.1, 10);
        this.triggerCombatFlash(evt.x, evt.y + 2.5, evt.z, flashColor, ammoType === 'fire' ? 42 : 36);
        this.audio?.playCannon(isMe ? 1.0 : falloff);
        if (isMe) this.addTrauma(0.3);
        break;
      }
      case 'hit': {
        const ammoType = (evt as WorldEvent & { ammoType?: TacticalAmmoKind }).ammoType ?? 'round';
        this.spawnBurst(evt.x, evt.y, evt.z, 12, this.woodMat, 22, 0.95, 0.2, 24);
        if (ammoType === 'chain') {
          this.spawnBurst(evt.x, evt.y, evt.z, 9, this.cyanBurstMat, 21, 0.85, 0.12, 12);
          this.spawnSoftPuff(evt.x, evt.y + 1.2, evt.z, 0, 2.2, 0, 0.35, 2.2, 5.8, 0.85, 0x8beeff, 0, 2.2, 0.5, true);
          this.triggerCombatFlash(evt.x, evt.y + 2.0, evt.z, 0x7ce8ff, 38);
        } else if (ammoType === 'fire') {
          this.spawnBurst(evt.x, evt.y, evt.z, 11, this.emberMat, 22, 0.95, 0.12, 12);
          this.spawnSoftPuff(evt.x, evt.y + 1.0, evt.z, 0, 3.6, 0, 0.45, 2.8, 6.8, 0.95, 0xff5a1f, -1.2, 1.4, 0.4, true);
          this.spawnSoftPuff(evt.x, evt.y + 1.6, evt.z, 0, 5.0, 0, 0.35, 1.6, 4.2, 0.95, 0xffb84d, -1.6, -1.8, 0.4, true);
          this.triggerCombatFlash(evt.x, evt.y + 2.2, evt.z, 0xff4d1a, 44);
        } else {
          this.spawnBurst(evt.x, evt.y, evt.z, 7, this.emberMat, 19, 0.85, 0.1, 14);
          this.triggerCombatFlash(evt.x, evt.y + 2.0, evt.z, 0xff7a28, 34);
        }
        this.audio?.playHit(isMe || hitMe ? 1.0 : falloff);
        if (hitMe) {
          this.addTrauma(0.45);
          this.flashScreen('rgba(217, 72, 59, 0.25)');
        } else if (isMe) {
          this.addTrauma(0.18);
        }
        break;
      }
      case 'splash': {
        // Tall frothy white vertical water geyser (4 stacked rising spray puffs) + expanding white foam ring
        for (let g = 0; g < 4; g++) {
          const a = Math.random() * Math.PI * 2;
          const hSpread = 0.8 + Math.random() * 2.1;
          this.spawnSoftPuff(
            evt.x + Math.cos(a) * 0.8,
            0.65 + g * 0.65,
            evt.z + Math.sin(a) * 0.8,
            Math.cos(a) * hSpread,
            18 + g * 4.8 + Math.random() * 3.0,
            Math.sin(a) * hSpread,
            0.78 + g * 0.1,
            2.1 + g * 0.35,
            6.2 + g * 0.9,
            0.84,
            0xf0fbff,
            32,
            (Math.random() - 0.5) * 1.8,
            0.35,
            false
          );
        }
        this.spawnTransientRing(evt.x, 0.72, evt.z, 0xe8faff, 2.4, 15.5, 0.88);
        this.audio?.playSplash(falloff * 0.72);
        break;
      }
      case 'sink': {
        this.spawnBurst(evt.x, 4, evt.z, 26, this.woodMat, 30, 1.45, 0.4, 22);
        const windDx = Math.sin(this.windAngle) * 4.5;
        const windDz = Math.cos(this.windAngle) * 4.5;
        for (let s = 0; s < 10; s++) {
          const a = Math.random() * Math.PI * 2;
          const spd = 4 + Math.random() * 9;
          this.spawnSoftPuff(
            evt.x + Math.cos(a) * 2.5,
            3.5 + Math.random() * 2.5,
            evt.z + Math.sin(a) * 2.5,
            Math.cos(a) * spd + windDx,
            5 + Math.random() * 6,
            Math.sin(a) * spd + windDz,
            1.3 + Math.random() * 0.6,
            3.6,
            11.5,
            0.7,
            s % 2 === 0 ? 0xd8dfe6 : 0x565e68,
            -2.0,
            (Math.random() - 0.5) * 1.4,
            0.7,
            false
          );
        }
        this.spawnBurst(evt.x, 4, evt.z, 15, this.emberMat, 28, 1.4, 0.2, 16);
        this.triggerCombatFlash(evt.x, 6.5, evt.z, 0xff7a28, 55);
        this.audio?.playSink();
        if (hitMe || isMe) {
          this.addTrauma(0.84);
          this.flashScreen('rgba(255, 168, 52, 0.32)');
        }
        if (msg) this.callbacks.onCallout?.(msg, 'sink');
        break;
      }
      case 'pickup': {
        this.spawnBurst(evt.x, 2.5, evt.z, 14, this.goldBurstMat, 17, 0.85, 0.12, 13);
        if (isMe) {
          this.audio?.playPickup();
          this.addTrauma(0.12);
          if (msg) this.callbacks.onCallout?.(msg, 'pickup');
        }
        break;
      }
      case 'bank': {
        this.spawnBurst(evt.x, 5, evt.z, 18, this.goldBurstMat, 15, 1.05, 0.2, -3.5);
        if (isMe) {
          this.audio?.playBank();
          if (msg) this.callbacks.onCallout?.(msg, 'bank');
        }
        break;
      }
      case 'brace': {
        this.spawnBurst(evt.x, 3.2, evt.z, 10, this.jadeBurstMat, 11, 0.75, 0.15, -2);
        if (isMe && msg) {
          this.callbacks.onCallout?.(msg, 'info');
        }
        break;
      }
      case 'upgrade': {
        this.spawnBurst(evt.x, 5, evt.z, 20, this.goldBurstMat, 18, 1.0, 0.2, -3);
        this.spawnTransientRing(evt.x, 2.4, evt.z, 0xffd147, 5, 22, 0.7);
        if (isMe) {
          this.audio?.playBank();
          if (msg) this.callbacks.onCallout?.(msg, 'upgrade');
        }
        break;
      }
      case 'sect_skill': {
        this.spawnSectSkillVfx(evt, isMe, hitMe, falloff);
        if ((isMe || hitMe) && msg) {
          this.callbacks.onCallout?.(msg, 'skill');
        }
        break;
      }
      case 'discovery': {
        this.spawnDiscoveryVfx(evt.x, evt.z);
        if (isMe) {
          this.audio?.playBank();
          this.addTrauma(0.18);
          this.flashScreen('rgba(120, 248, 255, 0.22)');
          if (msg) this.callbacks.onCallout?.(msg, 'discovery');
        }
        break;
      }
      case 'wonder_discovered': {
        // Celebratory golden-jade landmark discovery burst + luminous flash
        this.spawnLightPillar(evt.x, evt.z, 0xffd86b, 6.5, 14, 215, 2.4, 0.78, 2.05);
        this.spawnLightPillar(evt.x, evt.z, 0x3ef0a5, 3.8, 8.5, 195, 2.0, 0.72, 1.8);
        this.spawnTransientRing(evt.x, 2.4, evt.z, 0xffd86b, 10, 92, 1.55);
        this.spawnTransientRing(evt.x, 2.9, evt.z, 0x3ef0a5, 8, 70, 1.35);
        this.spawnBurst(evt.x, 18, evt.z, 30, this.goldBurstMat, 30, 1.4, 0.25, -5);
        this.spawnBurst(evt.x, 18, evt.z, 24, this.jadeBurstMat, 26, 1.25, 0.22, -6);
        for (let i = 0; i < 14; i++) {
          const ang = (i / 14) * Math.PI * 2 + Math.random() * 0.28;
          const spd = 8 + Math.random() * 14;
          const isGold = i % 2 === 0;
          this.spawnSoftPuff(
            evt.x + Math.cos(ang) * 3.5,
            18 + (Math.random() - 0.5) * 4,
            evt.z + Math.sin(ang) * 3.5,
            Math.cos(ang) * spd,
            6 + Math.random() * 10,
            Math.sin(ang) * spd,
            1.15 + Math.random() * 0.55,
            3.4,
            9.5,
            0.88,
            isGold ? 0xffd86b : 0x3ef0a5,
            -2.5,
            (Math.random() - 0.5) * 1.8,
            1.1,
            true
          );
        }
        this.triggerCombatFlash(evt.x, 22, evt.z, 0xffd86b, 58);
        if (isMe) {
          this.audio?.playBank();
          this.audio?.playRelicChime();
          this.addTrauma(0.24);
          this.flashScreen('rgba(255, 224, 120, 0.24)');
          if (msg) this.callbacks.onCallout?.(msg, 'discovery');
        }
        break;
      }
      case 'boss_pulse': {
        // Huge expanding frost-cyan shockwave ring on the ocean surface (radius 10 -> 165)
        this.spawnTransientRing(evt.x, 1.9, evt.z, 0x56f6ff, 10, 165, 1.35);
        this.spawnTransientRing(evt.x, 2.8, evt.z, 0xdffbff, 10, 138, 1.15);
        this.spawnBurst(evt.x, 5.0, evt.z, 26, this.cyanBurstMat, 36, 1.35, 0.2, 12);
        this.triggerCombatFlash(evt.x, 8.0, evt.z, 0x4ef5d8, 50);
        this.audio?.playCannon(Math.max(falloff, dist < 240 ? 0.85 : 0.2));
        if (dist < 220) {
          this.addTrauma(0.58 * (1 - dist / 260));
        }
        if (dist < 175) {
          this.flashScreen('rgba(104, 244, 255, 0.28)');
        }
        break;
      }
      case 'boss_spawn': {
        // Dramatic frost-cyan vertical light pillar burst announcing the Northern Dreadnought
        this.spawnLightPillar(evt.x, evt.z, 0x52f2ff, 8, 16, 240, 2.4, 0.78, 2.0);
        this.spawnTransientRing(evt.x, 2.2, evt.z, 0x7b5cff, 10, 95, 1.45);
        this.spawnBurst(evt.x, 8.0, evt.z, 28, this.cyanBurstMat, 28, 1.35, 0.25, -6);
        this.spawnBurst(evt.x, 6.0, evt.z, 18, this.violetBurstMat, 24, 1.15, 0.2, -4);
        this.triggerCombatFlash(evt.x, 14.0, evt.z, 0x4ef5d8, 52);
        this.audio?.playCannon(Math.max(falloff, 0.45));
        if (dist < 320) this.addTrauma(0.42);
        if (msg) this.callbacks.onCallout?.(msg, 'boss');
        break;
      }
      case 'boss_defeat': {
        // Dramatic gold + cyan twin vertical light pillar victory burst
        this.spawnLightPillar(evt.x, evt.z, 0xffd54f, 9, 18, 250, 2.8, 0.82, 2.2);
        this.spawnLightPillar(evt.x, evt.z, 0x67f3ff, 5, 10, 230, 2.2, 0.72, 1.8);
        this.spawnTransientRing(evt.x, 2.4, evt.z, 0xffd54f, 10, 128, 1.65);
        this.spawnBurst(evt.x, 7.0, evt.z, 32, this.goldBurstMat, 34, 1.45, 0.25, -5);
        this.spawnBurst(evt.x, 6.0, evt.z, 24, this.cyanBurstMat, 28, 1.25, 0.2, -7);
        this.triggerCombatFlash(evt.x, 12.0, evt.z, 0xffaa44, 58);
        this.audio?.playSink();
        this.addTrauma(0.62);
        this.flashScreen('rgba(255, 224, 120, 0.28)');
        if (msg) this.callbacks.onCallout?.(msg, 'boss');
        break;
      }
      case 'weather_change': {
        if (msg) this.callbacks.onCallout?.(msg, 'info');
        break;
      }
      case 'market_boom': {
        // Brief warm golden vertical chime burst announcing a Trade Boom at the port
        this.spawnLightPillar(evt.x, evt.z, 0xffd25a, 7, 14, 195, 2.0, 0.72, 1.9);
        this.spawnTransientRing(evt.x, 2.5, evt.z, 0xffd25a, 12, 118, 1.45);
        this.spawnBurst(evt.x, 8.0, evt.z, 26, this.goldBurstMat, 26, 1.3, 0.22, -6);
        this.audio?.playBank();
        if (msg) this.callbacks.onCallout?.(msg, 'bank');
        break;
      }
      case 'sea_encounter': {
        // Crimson-gold signal flare burst announcing a sea distress / bounty encounter
        this.spawnLightPillar(evt.x, evt.z, 0xff4b2b, 5, 11, 210, 2.2, 0.76, 1.9);
        this.spawnLightPillar(evt.x, evt.z, 0xffd25a, 2.5, 6, 195, 1.8, 0.7, 1.6);
        this.spawnTransientRing(evt.x, 2.5, evt.z, 0xff5a36, 10, 96, 1.45);
        this.spawnBurst(evt.x, 8.0, evt.z, 24, this.crimsonBurstMat, 28, 1.3, 0.22, -6);
        this.spawnBurst(evt.x, 8.0, evt.z, 18, this.goldBurstMat, 24, 1.15, 0.2, -5);
        this.audio?.playCannon(Math.max(falloff, 0.35));
        if (dist < 260) this.addTrauma(0.28);
        if (msg) this.callbacks.onCallout?.(msg, 'boss');
        break;
      }
      case 'encounter_clear': {
        // Golden victory pillar + chime announcing encounter rescue / bounty completion
        this.spawnLightPillar(evt.x, evt.z, 0xffd54f, 7, 15, 225, 2.4, 0.82, 2.0);
        this.spawnTransientRing(evt.x, 2.5, evt.z, 0xffd54f, 10, 112, 1.55);
        this.spawnBurst(evt.x, 7.5, evt.z, 28, this.goldBurstMat, 30, 1.35, 0.22, -6);
        this.audio?.playBank();
        this.audio?.playRelicChime();
        if (dist < 260) this.addTrauma(0.24);
        if (msg) this.callbacks.onCallout?.(msg, 'bank');
        break;
      }
      case 'treasure_found': {
        // Dramatic sunken treasure salvage fountain: golden coin/sparkle burst, soft puffs, expanding gold ring & flash
        this.spawnLightPillar(evt.x, evt.z, 0xffd24c, 6, 14, 195, 2.2, 0.8, 1.95);
        this.spawnTransientRing(evt.x, 2.5, evt.z, 0xffd24c, 10, 118, 1.6);
        this.spawnTransientRing(evt.x, 3.0, evt.z, 0xfff0a8, 7, 82, 1.3);
        this.spawnBurst(evt.x, 12, evt.z, 36, this.goldBurstMat, 34, 1.45, 0.28, 12);
        this.spawnBurst(evt.x, 12, evt.z, 20, this.cyanBurstMat, 26, 1.25, 0.22, -4);
        for (let i = 0; i < 16; i++) {
          const ang = (i / 16) * Math.PI * 2 + Math.random() * 0.25;
          const spd = 7 + Math.random() * 14;
          const isWarm = i % 3 !== 0;
          this.spawnSoftPuff(
            evt.x + Math.cos(ang) * 3.0,
            12 + (Math.random() - 0.35) * 4,
            evt.z + Math.sin(ang) * 3.0,
            Math.cos(ang) * spd,
            9 + Math.random() * 12,
            Math.sin(ang) * spd,
            1.1 + Math.random() * 0.55,
            3.2,
            9.2,
            0.9,
            isWarm ? 0xffd24c : 0xfff2a6,
            4.5,
            (Math.random() - 0.5) * 2.0,
            1.05,
            true
          );
        }
        this.triggerCombatFlash(evt.x, 18, evt.z, 0xffd24c, 55);
        if (isMe) {
          this.audio?.playBank();
          this.audio?.playRelicChime();
          this.addTrauma(0.3);
          this.flashScreen('rgba(255, 214, 86, 0.28)');
          if (msg) this.callbacks.onCallout?.(msg, 'discovery');
        }
        break;
      }
      case 'callout': {
        if (msg) this.callbacks.onCallout?.(msg, 'info');
        break;
      }
      case 'boarding_clash': {
        const tx = evt.targetX ?? evt.x;
        const tz = evt.targetZ ?? evt.z;
        const mx = (evt.x + tx) * 0.5;
        const mz = (evt.z + tz) * 0.5;
        // Dramatic volley of steel-cyan & golden sword-clash sparks between grappling ships
        this.spawnBurst(mx, 5.5, mz, 22, this.cyanBurstMat, 30, 0.95, 0.14, 14);
        this.spawnBurst(mx, 6.0, mz, 20, this.goldBurstMat, 26, 0.9, 0.14, 12);
        for (let i = 0; i < 12; i++) {
          const ang = (i / 12) * Math.PI * 2 + Math.random() * 0.28;
          const spd = 10 + Math.random() * 14;
          const isSteel = i % 2 === 0;
          this.spawnSoftPuff(
            mx + Math.cos(ang) * 1.4,
            5.2 + (Math.random() - 0.4) * 2.4,
            mz + Math.sin(ang) * 1.4,
            Math.cos(ang) * spd,
            6 + Math.random() * 10,
            Math.sin(ang) * spd,
            0.42 + Math.random() * 0.24,
            1.8,
            4.8,
            0.95,
            isSteel ? 0x9ee8ff : 0xffd86b,
            12,
            (Math.random() - 0.5) * 4.5,
            0.9,
            true
          );
        }
        this.spawnTransientRing(mx, 4.2, mz, 0x9ee8ff, 3.0, 26, 0.55);
        this.triggerCombatFlash(mx, 7.0, mz, 0xffd86b, 48);
        this.audio?.playHit(isMe || hitMe ? 1.0 : falloff);
        if (isMe || hitMe) {
          this.addTrauma(0.46);
          this.flashScreen('rgba(158, 232, 255, 0.24)');
        }
        if (msg) this.callbacks.onCallout?.(msg, isMe || hitMe ? 'combat' : 'info');
        break;
      }
      case 'port_bombard': {
        // Big fiery explosion & dark smoke plume on port fortifications
        this.spawnBurst(evt.x, 14, evt.z, 26, this.emberMat, 34, 1.35, 0.24, 16);
        this.spawnBurst(evt.x, 15, evt.z, 18, this.crimsonBurstMat, 28, 1.2, 0.22, 14);
        this.spawnBurst(evt.x, 13, evt.z, 14, this.woodMat, 26, 1.25, 0.35, 22);
        const windDx = Math.sin(this.windAngle) * 4.0;
        const windDz = Math.cos(this.windAngle) * 4.0;
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2 + Math.random() * 0.4;
          const spd = 6 + Math.random() * 10;
          this.spawnSoftPuff(
            evt.x + Math.cos(ang) * 2.5,
            14 + Math.random() * 3.5,
            evt.z + Math.sin(ang) * 2.5,
            Math.cos(ang) * spd,
            8 + Math.random() * 9,
            Math.sin(ang) * spd,
            0.75 + Math.random() * 0.35,
            4.2,
            11.5,
            0.94,
            i % 2 === 0 ? 0xff6e2e : 0xffb84d,
            -2.4,
            (Math.random() - 0.5) * 2.2,
            0.65,
            true
          );
        }
        for (let s = 0; s < 8; s++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 3.5 + Math.random() * 7.5;
          this.spawnSoftPuff(
            evt.x + Math.cos(ang) * 3.2,
            16 + Math.random() * 4.0,
            evt.z + Math.sin(ang) * 3.2,
            Math.cos(ang) * spd + windDx,
            7 + Math.random() * 7,
            Math.sin(ang) * spd + windDz,
            1.45 + Math.random() * 0.65,
            4.6,
            14.5,
            0.72,
            s % 2 === 0 ? 0x3a3e46 : 0x6b727d,
            -2.8,
            (Math.random() - 0.5) * 1.4,
            0.72,
            false
          );
        }
        this.spawnTransientRing(evt.x, 12.0, evt.z, 0xff6e2e, 6, 48, 0.85);
        this.triggerCombatFlash(evt.x, 18, evt.z, 0xff6e2e, 48);
        this.audio?.playCannon(Math.max(falloff, 0.32));
        if (isMe || dist < 260) {
          this.addTrauma(isMe ? 0.42 : 0.28 * falloff);
        }
        if (msg) this.callbacks.onCallout?.(msg, 'combat');
        break;
      }
      case 'fort_salvo': {
        // Bright crimson-gold muzzle flash cloud at the port's shore battery
        this.spawnBurst(evt.x, 16, evt.z, 18, this.crimsonBurstMat, 24, 0.95, 0.18, 10);
        this.spawnBurst(evt.x, 16.5, evt.z, 14, this.goldBurstMat, 20, 0.85, 0.16, 8);
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2 + Math.random() * 0.35;
          const spd = 5 + Math.random() * 9;
          this.spawnSoftPuff(
            evt.x + Math.cos(ang) * 2.0,
            16 + (Math.random() - 0.3) * 2.5,
            evt.z + Math.sin(ang) * 2.0,
            Math.cos(ang) * spd,
            4 + Math.random() * 6,
            Math.sin(ang) * spd,
            0.48 + Math.random() * 0.22,
            3.2,
            8.4,
            0.94,
            i % 2 === 0 ? 0xff522b : 0xffc84a,
            -1.6,
            (Math.random() - 0.5) * 2.4,
            0.7,
            true
          );
        }
        for (let s = 0; s < 5; s++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 3 + Math.random() * 5;
          this.spawnSoftPuff(
            evt.x + Math.cos(ang) * 2.4,
            16.5 + Math.random() * 2.0,
            evt.z + Math.sin(ang) * 2.4,
            Math.cos(ang) * spd,
            5 + Math.random() * 4,
            Math.sin(ang) * spd,
            0.95 + Math.random() * 0.4,
            3.4,
            9.5,
            0.62,
            0xd8dde4,
            -1.8,
            (Math.random() - 0.5) * 1.2,
            0.75,
            false
          );
        }
        this.spawnTransientRing(evt.x, 15.5, evt.z, 0xff7a36, 4, 34, 0.6);
        this.triggerCombatFlash(evt.x, 16, evt.z, 0xff6b2b, 46);
        this.audio?.playCannon(Math.max(falloff, 0.35));
        if (hitMe || dist < 260) {
          this.addTrauma(hitMe ? 0.36 : 0.22 * falloff);
        }
        break;
      }
      case 'port_captured': {
        // Triumphant golden pillar of light + expanding gold shockwave ring + fireworks burst over conquered port
        this.spawnLightPillar(evt.x, evt.z, 0xffd85a, 10, 22, 260, 2.8, 0.88, 2.2);
        this.spawnLightPillar(evt.x, evt.z, 0xff5a36, 5, 11, 230, 2.2, 0.72, 1.85);
        this.spawnTransientRing(evt.x, 3.0, evt.z, 0xffd85a, 14, 155, 1.85);
        this.spawnTransientRing(evt.x, 4.5, evt.z, 0xff6b3d, 10, 115, 1.45);
        this.spawnBurst(evt.x, 42, evt.z, 36, this.goldBurstMat, 42, 1.55, 0.26, 12);
        this.spawnBurst(evt.x + 18, 52, evt.z - 14, 24, this.crimsonBurstMat, 36, 1.4, 0.22, 12);
        this.spawnBurst(evt.x - 16, 48, evt.z + 16, 24, this.cyanBurstMat, 34, 1.4, 0.22, 12);
        for (let i = 0; i < 18; i++) {
          const ang = (i / 18) * Math.PI * 2 + Math.random() * 0.2;
          const spd = 10 + Math.random() * 18;
          const color = i % 3 === 0 ? 0xffd85a : i % 3 === 1 ? 0xff5a36 : 0xfff0a8;
          this.spawnSoftPuff(
            evt.x + Math.cos(ang) * 4.5,
            44 + (Math.random() - 0.5) * 12,
            evt.z + Math.sin(ang) * 4.5,
            Math.cos(ang) * spd,
            8 + Math.random() * 14,
            Math.sin(ang) * spd,
            1.15 + Math.random() * 0.55,
            3.6,
            10.2,
            0.94,
            color,
            6.5,
            (Math.random() - 0.5) * 2.5,
            0.95,
            true
          );
        }
        this.triggerCombatFlash(evt.x, 28, evt.z, 0xffd85a, 65);
        this.audio?.playBank();
        this.audio?.playRelicChime();
        if (isMe || dist < 380) {
          this.addTrauma(isMe ? 0.52 : 0.3);
          if (isMe) this.flashScreen('rgba(255, 216, 90, 0.32)');
        }
        if (msg) this.callbacks.onCallout?.(msg, 'bank');
        break;
      }
      case 'bounty_claimed': {
        // Dramatic crimson-gold victory pillar + twin expanding gold/crimson rings + fireworks sparks burst
        this.spawnLightPillar(evt.x, evt.z, 0xffc84a, 9.5, 20, 250, 2.6, 0.86, 2.15);
        this.spawnLightPillar(evt.x, evt.z, 0xff3b3b, 4.8, 10.5, 225, 2.15, 0.78, 1.85);
        this.spawnTransientRing(evt.x, 3.0, evt.z, 0xffc84a, 14, 150, 1.75);
        this.spawnTransientRing(evt.x, 4.6, evt.z, 0xff3b3b, 10, 112, 1.4);
        this.spawnBurst(evt.x, 38, evt.z, 34, this.goldBurstMat, 40, 1.5, 0.25, 12);
        this.spawnBurst(evt.x + 16, 48, evt.z - 14, 26, this.crimsonBurstMat, 36, 1.4, 0.22, 12);
        this.spawnBurst(evt.x - 15, 44, evt.z + 15, 22, this.goldBurstMat, 34, 1.35, 0.22, 12);
        for (let i = 0; i < 16; i++) {
          const ang = (i / 16) * Math.PI * 2 + Math.random() * 0.22;
          const spd = 11 + Math.random() * 18;
          const color = i % 3 === 0 ? 0xffc84a : i % 3 === 1 ? 0xff3b3b : 0xfff0a8;
          this.spawnSoftPuff(
            evt.x + Math.cos(ang) * 4.2,
            40 + (Math.random() - 0.5) * 12,
            evt.z + Math.sin(ang) * 4.2,
            Math.cos(ang) * spd,
            9 + Math.random() * 14,
            Math.sin(ang) * spd,
            1.1 + Math.random() * 0.5,
            3.4,
            9.8,
            0.94,
            color,
            6.5,
            (Math.random() - 0.5) * 2.4,
            0.95,
            true
          );
        }
        this.triggerCombatFlash(evt.x, 22, evt.z, 0xffc84a, 62);
        this.audio?.playBank();
        this.audio?.playRelicChime();
        if (isMe || dist < 380) {
          this.addTrauma(isMe ? 0.48 : 0.26);
          if (isMe) this.flashScreen('rgba(255, 200, 74, 0.30)');
        }
        if (msg) this.callbacks.onCallout?.(msg, 'bank');
        break;
      }
    }
  }

  private spawnLightPillar(
    x: number,
    z: number,
    colorHex: number,
    topR: number,
    bottomR: number,
    height: number,
    duration: number,
    baseOpacity = 0.72,
    expandScale = 1.85
  ): void {
    const pillarGeo = new THREE.CylinderGeometry(topR, bottomR, height, 16, 1, true);
    const pillarMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: baseOpacity,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const pillar = new THREE.Mesh(pillarGeo, pillarMat);
    pillar.position.set(x, height * 0.5, z);
    this.scene.add(pillar);
    this.transientFxs.push({
      obj: pillar,
      mat: pillarMat,
      baseOpacity,
      life: 0,
      maxLife: duration,
      mode: 'pillar_fade',
      speedX: 0,
      speedZ: 0,
      expandScale,
      disposableGeo: pillarGeo,
    });
  }

  private spawnSectSkillVfx(evt: WorldEvent, isMe: boolean, hitMe: boolean, falloff: number): void {
    const skill: SectSkillId = evt.skillId ?? 'shushan_thunder';
    const casterRig = evt.shipId ? this.shipRigs.get(evt.shipId) : undefined;
    const heading = casterRig ? casterRig.root.rotation.y : 0;

    switch (skill) {
      case 'shushan_thunder': {
        // Vertical cyan-white lightning bolt pillar from sky + electric burst particles
        const boltGeo = new THREE.CylinderGeometry(1.1, 2.8, 150, 8, 5, true);
        const pos = boltGeo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const y = pos.getY(i);
          if (Math.abs(y) < 70) {
            const jag = Math.sin(y * 0.22) * 2.4;
            pos.setX(i, pos.getX(i) + jag);
            pos.setZ(i, pos.getZ(i) - jag * 0.7);
          }
        }
        boltGeo.computeVertexNormals();
        const boltMat = new THREE.MeshBasicMaterial({
          color: 0xb6f9ff,
          transparent: true,
          opacity: 0.94,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const boltMesh = new THREE.Mesh(boltGeo, boltMat);
        boltMesh.position.set(evt.x, 75, evt.z);
        this.scene.add(boltMesh);
        this.transientFxs.push({
          obj: boltMesh,
          mat: boltMat,
          baseOpacity: 0.94,
          life: 0,
          maxLife: 0.45,
          mode: 'pillar_fade',
          speedX: 0,
          speedZ: 0,
          expandScale: 1.5,
          disposableGeo: boltGeo,
        });

        this.spawnTransientRing(evt.x, 1.8, evt.z, 0x67f3ff, 4, 28, 0.55);
        this.spawnBurst(evt.x, 3.5, evt.z, 24, this.cyanBurstMat, 28, 1.15, 0.15, 16);
        this.triggerCombatFlash(evt.x, 12.0, evt.z, 0x4ef5d8, 45);
        this.audio?.playCannon(isMe || hitMe ? 1.0 : falloff);
        if (isMe || hitMe) {
          this.addTrauma(0.55);
          this.flashScreen('rgba(145, 245, 255, 0.30)');
        }
        break;
      }

      case 'tiangong_volley': {
        // Rapid golden-orange muzzle streaks & spark shower
        this.spawnBurst(evt.x, evt.y + 2.5, evt.z, 24, this.goldBurstMat, 32, 1.1, 0.15, 14);
        this.spawnBurst(evt.x, evt.y + 2.5, evt.z, 16, this.emberMat, 26, 0.95, 0.1, 12);
        this.spawnBurst(evt.x, evt.y + 3.0, evt.z, 12, this.smokeMat, 14, 1.6, 5.2, -3);
        this.spawnTransientRing(evt.x, 3.0, evt.z, 0xffae34, 4, 24, 0.48);
        this.triggerCombatFlash(evt.x, evt.y + 4.0, evt.z, 0xffaa44, 45);
        this.audio?.playCannon(isMe ? 1.0 : falloff);
        if (isMe) this.addTrauma(0.42);
        break;
      }

      case 'qimen_wind': {
        // Expanding jade wind cyclone ring + rising emerald motes
        this.spawnTransientRing(evt.x, 2.2, evt.z, 0x3ef0a5, 5, 34, 0.78);
        this.spawnTransientRing(evt.x, 6.5, evt.z, 0x8effd4, 3.5, 26, 0.68);
        this.spawnBurst(evt.x, 2.5, evt.z, 20, this.jadeBurstMat, 18, 1.0, 0.2, -9);
        this.triggerCombatFlash(evt.x, 6.0, evt.z, 0x4ef5d8, 45);
        if (isMe) {
          this.audio?.playPickup();
          this.addTrauma(0.18);
        }
        break;
      }

      case 'kagemoon_slash': {
        // Sweeping violet crescent blade arc mesh that expands forward and fades
        const arcGeo = new THREE.RingGeometry(7.5, 13.5, 24, 1, -Math.PI * 0.42, Math.PI * 0.84);
        arcGeo.rotateX(-Math.PI / 2);
        arcGeo.rotateY(-Math.PI / 2);
        const arcMat = new THREE.MeshBasicMaterial({
          color: 0xc56bff,
          transparent: true,
          opacity: 0.92,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const arcMesh = new THREE.Mesh(arcGeo, arcMat);
        arcMesh.position.set(evt.x, 4.2, evt.z);
        arcMesh.rotation.y = heading;
        this.scene.add(arcMesh);
        this.transientFxs.push({
          obj: arcMesh,
          mat: arcMat,
          baseOpacity: 0.92,
          life: 0,
          maxLife: 0.65,
          mode: 'crescent_sweep',
          speedX: Math.sin(heading) * 62,
          speedZ: Math.cos(heading) * 62,
          expandScale: 2.35,
          disposableGeo: arcGeo,
        });
        this.spawnBurst(evt.x, 4.0, evt.z, 18, this.violetBurstMat, 24, 0.95, 0.15, 6);
        this.triggerCombatFlash(evt.x, 6.0, evt.z, 0xc56bff, 45);
        this.audio?.playHit(isMe || hitMe ? 1.0 : falloff);
        if (isMe || hitMe) this.addTrauma(0.36);
        break;
      }

      case 'thunderbolt_blast': {
        // Fiery crimson-orange shockwave sphere + embers around ship
        const sphereGeo = new THREE.SphereGeometry(5.5, 18, 14);
        const sphereMat = new THREE.MeshBasicMaterial({
          color: 0xff5a26,
          transparent: true,
          opacity: 0.78,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const sphereMesh = new THREE.Mesh(sphereGeo, sphereMat);
        sphereMesh.position.set(evt.x, 3.5, evt.z);
        this.scene.add(sphereMesh);
        this.transientFxs.push({
          obj: sphereMesh,
          mat: sphereMat,
          baseOpacity: 0.78,
          life: 0,
          maxLife: 0.58,
          mode: 'sphere_expand',
          speedX: 0,
          speedZ: 0,
          expandScale: 5.4,
          disposableGeo: sphereGeo,
        });
        this.spawnTransientRing(evt.x, 2.0, evt.z, 0xff7730, 6, 38, 0.62);
        this.spawnBurst(evt.x, 4.0, evt.z, 28, this.emberMat, 34, 1.3, 0.2, 16);
        this.spawnBurst(evt.x, 4.0, evt.z, 16, this.crimsonBurstMat, 28, 1.1, 0.15, 12);
        this.triggerCombatFlash(evt.x, 6.5, evt.z, 0xff7a28, 55);
        this.audio?.playCannon(isMe || hitMe ? 1.0 : falloff);
        if (isMe || hitMe) {
          this.addTrauma(0.62);
          this.flashScreen('rgba(255, 108, 46, 0.30)');
        }
        break;
      }

      case 'blacktide_fury': {
        // Dark-crimson shockwave ring + gold reload sparks
        this.spawnTransientRing(evt.x, 2.3, evt.z, 0xd41c38, 5, 32, 0.65);
        this.spawnBurst(evt.x, 4.0, evt.z, 18, this.crimsonBurstMat, 22, 1.05, 0.18, 8);
        this.spawnBurst(evt.x, 4.5, evt.z, 16, this.goldBurstMat, 20, 0.9, 0.12, 10);
        this.triggerCombatFlash(evt.x, 6.0, evt.z, 0xffaa44, 45);
        this.audio?.playHit(isMe ? 0.95 : falloff);
        if (isMe) this.addTrauma(0.28);
        break;
      }

      case 'wealth_aura': {
        this.spawnTransientRing(evt.x, 2.2, evt.z, 0xffcf40, 4.5, 24, 0.65);
        this.spawnBurst(evt.x, 4.0, evt.z, 16, this.goldBurstMat, 16, 0.95, 0.15, -4);
        this.triggerCombatFlash(evt.x, 6.0, evt.z, 0xffaa44, 42);
        break;
      }
    }
  }

  private spawnDiscoveryVfx(x: number, z: number): void {
    const pillarGeo = new THREE.CylinderGeometry(5.5, 9.5, 175, 16, 1, true);
    const pillarMat = new THREE.MeshBasicMaterial({
      color: 0x7ef9ff,
      transparent: true,
      opacity: 0.68,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const pillar = new THREE.Mesh(pillarGeo, pillarMat);
    pillar.position.set(x, 87, z);
    this.scene.add(pillar);
    this.transientFxs.push({
      obj: pillar,
      mat: pillarMat,
      baseOpacity: 0.68,
      life: 0,
      maxLife: 1.85,
      mode: 'pillar_fade',
      speedX: 0,
      speedZ: 0,
      expandScale: 1.75,
      disposableGeo: pillarGeo,
    });

    this.spawnTransientRing(x, 2.0, z, 0xffd54f, 8, 52, 1.35);
    this.spawnBurst(x, 4.0, z, 26, this.goldBurstMat, 22, 1.25, 0.25, -8);
    this.spawnBurst(x, 6.0, z, 20, this.cyanBurstMat, 18, 1.1, 0.2, -10);
  }

  private spawnTransientRing(
    x: number,
    y: number,
    z: number,
    colorHex: number,
    innerR: number,
    outerTargetScale: number,
    duration: number
  ): void {
    const ringGeo = new THREE.RingGeometry(innerR * 0.72, innerR, 28);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.86,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(ringGeo, ringMat);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    this.transientFxs.push({
      obj: mesh,
      mat: ringMat,
      baseOpacity: 0.86,
      life: 0,
      maxLife: duration,
      mode: 'ring_expand',
      speedX: 0,
      speedZ: 0,
      expandScale: outerTargetScale / Math.max(1, innerR),
      disposableGeo: ringGeo,
    });
  }

  private spawnBurst(
    x: number,
    y: number,
    z: number,
    count: number,
    mat: THREE.Material,
    speed: number,
    scaleStart: number,
    scaleEnd: number,
    gravity: number
  ): void {
    if (this.particles.length > 380) return;
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.particleGeo, mat);
      m.position.set(x, y, z);
      m.scale.setScalar(scaleStart);
      this.scene.add(m);
      const a = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.65) * speed;
      this.particles.push({
        mesh: m,
        vx: Math.cos(a) * spd,
        vy: Math.random() * speed * 0.75 + 2.5,
        vz: Math.sin(a) * spd,
        life: 0,
        maxLife: 0.48 + Math.random() * 0.58,
        scaleStart,
        scaleEnd,
        gravity,
      });
    }
  }

  private applyProjectileAmmoStyle(vis: ProjectileVisual, ammoType: TacticalAmmoKind): void {
    vis.ammoType = ammoType;
    if (ammoType === 'chain') {
      vis.ball.material = this.chainBallMat;
      vis.glow.material = this.projChainGlowMat;
      vis.tail.material = this.projChainTailMat;
      vis.group.scale.set(1.35, 0.9, 1.35);
      vis.glow.scale.setScalar(4.6);
    } else if (ammoType === 'fire') {
      vis.ball.material = this.fireBallMat;
      vis.glow.material = this.projFireGlowMat;
      vis.tail.material = this.projFireTailMat;
      vis.group.scale.set(1.25, 1.25, 1.55);
      vis.glow.scale.setScalar(5.4);
    } else {
      vis.ball.material = this.ballMat;
      vis.glow.material = this.projGlowMat;
      vis.tail.material = this.projTailMat;
      vis.group.scale.set(1, 1, 1);
      vis.glow.scale.setScalar(4.2);
    }
  }

  private syncProjectiles(projectiles: WorldSnapshot['projectiles']): void {
    const seenProj = new Set<number>();
    for (let i = 0; i < projectiles.length; i++) {
      const p = projectiles[i];
      const ammoType: TacticalAmmoKind = p.ammoType ?? 'round';
      const isHighArc = Boolean(p.isHighArc);
      seenProj.add(p.id);
      let vis = this.projectileMeshes.get(p.id);
      if (!vis) {
        const group = new THREE.Group();
        const ball = new THREE.Mesh(this.ballGeo, this.ballMat);
        ball.castShadow = true;
        group.add(ball);

        const glow = new THREE.Sprite(this.projGlowMat);
        glow.scale.setScalar(4.2);
        group.add(glow);

        const tail = new THREE.Mesh(this.projTailGeo, this.projTailMat);
        group.add(tail);

        vis = { group, ball, glow, tail, ammoType, emberTimer: 0, isHighArc };
        this.applyProjectileAmmoStyle(vis, ammoType);
        this.projectileMeshes.set(p.id, vis);
        this.scene.add(group);
      } else if (vis.ammoType !== ammoType) {
        this.applyProjectileAmmoStyle(vis, ammoType);
      }
      vis.isHighArc = isHighArc;

      if (isHighArc) {
        const arcProgress = Math.min(1, Math.max(0, p.arcProgress ?? 0.5));
        const arcY = 4 + Math.sin(arcProgress * Math.PI) * 58;
        vis.group.position.set(p.x, arcY, p.z);
        vis.glow.scale.setScalar(5.8);
        vis.group.scale.set(1.32, 1.32, 1.48);

        // Orient comet tail along the 3D parabolic tangent
        const tangentVy = Math.cos(arcProgress * Math.PI) * 68;
        this.scratchVecA.set(p.vx, tangentVy, p.vz);
        const lenSq = this.scratchVecA.lengthSq();
        if (lenSq > 0.01) {
          this.scratchVecA.multiplyScalar(1 / Math.sqrt(lenSq));
          vis.tail.quaternion.setFromUnitVectors(this.unitZ, this.scratchVecA);
        }

        // Leave a bright glowing amber-crimson comet trail high through the sky
        this.spawnSoftPuff(
          p.x + (Math.random() - 0.5) * 0.8,
          arcY + (Math.random() - 0.5) * 0.8,
          p.z + (Math.random() - 0.5) * 0.8,
          -p.vx * 0.04 + (Math.random() - 0.5) * 2.2,
          1.2 + Math.random() * 1.8,
          -p.vz * 0.04 + (Math.random() - 0.5) * 2.2,
          0.42 + Math.random() * 0.22,
          2.0,
          4.4,
          0.92,
          Math.random() < 0.72 ? 0xff9a3c : 0xff4d28,
          -0.8,
          (Math.random() - 0.5) * 2.8,
          0.6,
          true
        );
      } else {
        vis.group.position.set(p.x, p.y, p.z);
        this.scratchVecA.set(p.vx, p.vy, p.vz);
        const lenSq = this.scratchVecA.lengthSq();
        if (lenSq > 0.01) {
          this.scratchVecA.multiplyScalar(1 / Math.sqrt(lenSq));
          vis.tail.quaternion.setFromUnitVectors(this.unitZ, this.scratchVecA);
        }
      }
    }
    for (const [id, vis] of this.projectileMeshes.entries()) {
      if (!seenProj.has(id)) {
        this.scene.remove(vis.group);
        this.projectileMeshes.delete(id);
      }
    }
  }

  private spawnSoftPuff(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    maxLife: number,
    scaleStart: number,
    scaleEnd: number,
    opacityStart: number,
    colorHex: number,
    gravity: number,
    rotSpeed: number,
    drag: number,
    useGlow: boolean
  ): void {
    const pool = this.spriteParticlePool;
    const poolLen = pool.length;
    if (poolLen === 0) return;
    // Find an inactive slot or recycle oldest at cursor (zero allocations)
    let slot: SpriteParticle | null = null;
    const maxSlots = this.graphicsQuality === 'low' ? Math.min(120, poolLen) : poolLen;
    for (let i = 0; i < maxSlots; i++) {
      const idx = (this.spriteParticleCursor + i) % maxSlots;
      if (!pool[idx].active) {
        slot = pool[idx];
        this.spriteParticleCursor = (idx + 1) % maxSlots;
        break;
      }
    }
    if (!slot) {
      slot = pool[this.spriteParticleCursor % maxSlots];
      this.spriteParticleCursor = (this.spriteParticleCursor + 1) % maxSlots;
    }

    slot.active = true;
    slot.life = 0;
    slot.maxLife = maxLife;
    slot.vx = vx;
    slot.vy = vy;
    slot.vz = vz;
    slot.scaleStart = scaleStart;
    slot.scaleEnd = scaleEnd;
    slot.opacityStart = opacityStart;
    slot.gravity = gravity;
    slot.rotSpeed = rotSpeed;
    slot.drag = drag;

    const targetMap = useGlow ? this.texPack.softGlowMap : this.texPack.softPuffMap;
    const targetBlend = useGlow ? THREE.AdditiveBlending : THREE.NormalBlending;
    if (slot.mat.map !== targetMap || slot.mat.blending !== targetBlend) {
      slot.mat.map = targetMap;
      slot.mat.blending = targetBlend;
      slot.mat.needsUpdate = true;
    }
    slot.mat.color.setHex(colorHex);
    slot.mat.opacity = opacityStart;
    slot.mat.rotation = Math.random() * Math.PI * 2;

    slot.sprite.position.set(x, y, z);
    slot.sprite.scale.setScalar(scaleStart);
    slot.sprite.visible = true;
  }

  private spawnWake(x: number, z: number): void {
    if (this.wakes.length > 95) return;
    const mat = new THREE.MeshBasicMaterial({
      color: 0xdff6ff,
      transparent: true,
      opacity: 0.48,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const m = new THREE.Mesh(this.wakeGeo, mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.68, z);
    this.scene.add(m);
    this.wakes.push({ mesh: m, life: 0, maxLife: 1.55 });
  }

  // ============================================================================
  // 8 KINGDOM-SPECIFIC 3D PORT ARCHITECTURES & FLOATING CALLIGRAPHY BANNERS
  // ============================================================================

  private buildPorts(ports: PortDef[]): void {
    for (let idx = 0; idx < ports.length; idx++) {
      const port = ports[idx];
      const built = buildDetailedPort(port, this.texPack) as ReturnType<typeof buildDetailedPort> & {
        lighthouseBeams?: { pivot: THREE.Object3D; mat: THREE.MeshBasicMaterial; speed: number }[];
        windowMats?: THREE.MeshStandardMaterial[];
      };
      const g = built.group;

      for (let li = 0; li < built.lanternHalos.length; li++) {
        const lh = built.lanternHalos[li];
        this.portLanterns.push({
          halo: lh.mesh,
          mat: lh.mat,
          baseScale: lh.baseScale,
          phase: idx * 1.1 + li * 0.7,
        });
      }

      if (built.lighthouseBeams) {
        for (let lbi = 0; lbi < built.lighthouseBeams.length; lbi++) {
          this.portLighthouseBeams.push(built.lighthouseBeams[lbi]);
        }
      }

      if (built.windowMats) {
        for (let wi = 0; wi < built.windowMats.length; wi++) {
          this.portWindowMats.push(built.windowMats[wi]);
        }
      }

      for (let bi = 0; bi < built.mooredBoats.length; bi++) {
        const boat = built.mooredBoats[bi];
        boat.userData.baseY = boat.position.y;
        this.mooredBoats.push(boat);
      }

      const hRing = g.getObjectByName('harborRing') as THREE.Mesh | undefined;
      if (hRing && hRing.material instanceof THREE.MeshBasicMaterial) {
        this.harborRingMats.push({
          mat: hRing.material,
          baseOpacity: hRing.material.opacity,
          phase: idx * 0.9,
        });
      }

      // High-resolution 3D Floating Calligraphy Port Banner
      const bannerCanvas = document.createElement('canvas');
      bannerCanvas.width = 512;
      bannerCanvas.height = 160;
      const bannerCtx = bannerCanvas.getContext('2d')!;
      const bannerTex = new THREE.CanvasTexture(bannerCanvas);
      bannerTex.colorSpace = THREE.SRGBColorSpace;
      const bannerMat = new THREE.SpriteMaterial({
        map: bannerTex,
        transparent: true,
        depthWrite: false,
      });
      const bannerSprite = new THREE.Sprite(bannerMat);
      const bannerY = Math.max(62, port.height + 42);
      bannerSprite.position.set(0, bannerY, 0);
      bannerSprite.scale.set(64, 20, 1);
      g.add(bannerSprite);

      const record: PortBannerRecord = {
        port,
        canvas: bannerCanvas,
        ctx: bannerCtx,
        tex: bannerTex,
        sprite: bannerSprite,
        occupiedByName: null,
        occupiedByColor: null,
      };
      this.drawPortBanner(record);
      this.portBanners.push(record);

      this.worldGeoGroup.add(g);
    }
  }

  private drawPortBanner(record: PortBannerRecord): void {
    const { ctx, canvas, port, tex, occupiedByName } = record;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const isOutlaw = port.archStyle === 'outlaw' || !port.isSafeHarbor;
    const isDiscovery = Boolean(port.isDiscoveryOnly);
    const isOccupied = Boolean(occupiedByName);

    // Parchment / Obsidian-Ink Plaque Backing
    ctx.fillStyle = isOccupied
      ? 'rgba(46, 16, 14, 0.9)'
      : isDiscovery
        ? 'rgba(10, 34, 48, 0.84)'
        : isOutlaw
          ? 'rgba(34, 14, 16, 0.85)'
          : 'rgba(18, 26, 38, 0.84)';
    ctx.beginPath();
    ctx.roundRect(24, 16, w - 48, h - 32, 16);
    ctx.fill();

    // Cinnabar / Sovereign Gold Seal Border
    ctx.strokeStyle = isOccupied ? '#ffd85a' : isDiscovery ? '#5ef2ff' : isOutlaw ? '#e34c3b' : '#e2b24a';
    ctx.lineWidth = isOccupied ? 5 : 4;
    ctx.beginPath();
    ctx.roundRect(28, 20, w - 56, h - 40, 13);
    ctx.stroke();

    // Inner hairline accent
    ctx.strokeStyle = isOccupied ? 'rgba(255, 92, 62, 0.9)' : 'rgba(200, 62, 50, 0.72)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(35, 27, w - 70, h - 54, 9);
    ctx.stroke();

    // Red Cinnabar Stamp Seal on Left
    ctx.fillStyle = isOccupied ? '#d43a2e' : isDiscovery ? '#14889e' : '#b8332a';
    ctx.beginPath();
    ctx.roundRect(48, 42, 36, 76, 6);
    ctx.fill();
    ctx.fillStyle = isOccupied ? '#ffe484' : '#fff5e4';
    ctx.font = 'bold 20px "Noto Serif TC", "Songti TC", "PMingLiU", Georgia, serif';
    ctx.textAlign = 'center';
    const sealChar = isOccupied ? '霸' : isDiscovery ? '秘' : port.isSafeHarbor ? '港' : '險';
    ctx.fillText(sealChar, 66, 74);
    const sealChar2 = isOccupied ? '印' : isDiscovery ? '境' : '印';
    ctx.fillText(sealChar2, 66, 102);

    // Port Primary Name (CJK Serif Styling)
    const portTitle = port.name[this.lang] || port.name['zh-TW'];
    ctx.fillStyle = '#fff7e2';
    ctx.font = 'bold 42px "Noto Serif TC", "Songti TC", "SimSun", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(portTitle, w * 0.54, 78);

    // Kingdom Subtitle or Conqueror Occupation Banner
    if (isOccupied && occupiedByName) {
      ctx.fillStyle = '#ffd85a';
      ctx.font = '700 22px "Noto Serif TC", "Songti TC", Georgia, serif';
      ctx.fillText(`⚔ ${occupiedByName}`, w * 0.54, 114);
    } else {
      const kingdomTitle = port.kingdomName[this.lang] || port.kingdomName['zh-TW'];
      ctx.fillStyle = isDiscovery ? '#8cf6ff' : isOutlaw ? '#ff9d8c' : '#f3ca6b';
      ctx.font = '600 22px "Noto Serif TC", "Songti TC", Georgia, serif';
      ctx.fillText(`— ${kingdomTitle} —`, w * 0.54, 114);
    }

    tex.needsUpdate = true;
  }



  // ============================================================================
  // 3D ANIMATED WHIRLPOOLS (斷魂水道) & CIRCLING SEAGULLS
  // ============================================================================

  private buildWhirlpools(whirlpools: WhirlpoolDef[]): void {
    if (!this.vortexTexOuter) {
      this.vortexTexOuter = createVortexCanvasTexture('rgba(215, 250, 255, 0.82)', 'rgba(86, 206, 236, 0.55)');
    }
    if (!this.vortexTexInner) {
      this.vortexTexInner = createVortexCanvasTexture('rgba(240, 255, 255, 0.92)', 'rgba(30, 150, 195, 0.75)');
    }

    const moteMat = new THREE.MeshBasicMaterial({
      color: 0xe6fbff,
      transparent: true,
      opacity: 0.85,
    });
    const moteGeo = new THREE.DodecahedronGeometry(1.15, 0);

    for (const w of whirlpools) {
      const group = new THREE.Group();
      group.position.set(w.x, 0.55, w.z);

      const outerGeo = new THREE.CircleGeometry(w.radius, 40);
      outerGeo.rotateX(-Math.PI / 2);
      const outerDisc = new THREE.Mesh(
        outerGeo,
        new THREE.MeshBasicMaterial({
          map: this.vortexTexOuter,
          transparent: true,
          opacity: 0.82,
          depthWrite: false,
        })
      );
      group.add(outerDisc);

      const midGeo = new THREE.CircleGeometry(w.radius * 0.65, 36);
      midGeo.rotateX(-Math.PI / 2);
      const midDisc = new THREE.Mesh(
        midGeo,
        new THREE.MeshBasicMaterial({
          map: this.vortexTexInner,
          transparent: true,
          opacity: 0.88,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      midDisc.position.y = 0.25;
      group.add(midDisc);

      // Dark sunken abyssal funnel throat in center
      const funnelGeo = new THREE.ConeGeometry(w.radius * 0.34, 9.5, 24, 1, true);
      funnelGeo.rotateX(Math.PI);
      const innerFunnel = new THREE.Mesh(
        funnelGeo,
        new THREE.MeshBasicMaterial({
          color: 0x041e30,
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide,
        })
      );
      innerFunnel.position.y = -3.8;
      group.add(innerFunnel);

      // Spiraling foam motes
      const foamMotes: WhirlpoolVisual['foamMotes'] = [];
      for (let i = 0; i < 18; i++) {
        const mesh = new THREE.Mesh(moteGeo, moteMat);
        const angle = (i / 18) * Math.PI * 2;
        const radiusRatio = 0.18 + (i / 18) * 0.78;
        group.add(mesh);
        foamMotes.push({
          mesh,
          angle,
          radiusRatio,
          speed: 1.5 + (1 - radiusRatio) * 2.2,
        });
      }

      this.worldGeoGroup.add(group);
      this.whirlpoolVisuals.push({
        def: w,
        group,
        outerDisc,
        midDisc,
        innerFunnel,
        foamMotes,
      });
    }
  }

  private buildSeagulls(ports: PortDef[]): void {
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf7fafc, roughness: 0.65 });
    const wingTipMat = new THREE.MeshStandardMaterial({ color: 0xe6eff5, roughness: 0.68, side: THREE.DoubleSide });
    const bodyGeo = new THREE.ConeGeometry(0.42, 2.1, 5);
    bodyGeo.rotateX(Math.PI / 2);
    const wingGeo = new THREE.BoxGeometry(2.5, 0.1, 0.85);
    wingGeo.translate(1.25, 0, 0);

    // Focus soaring V-wing seabird flock (~10 birds) over the major ports (jinding, shuntian, moonrise)
    const majorIds = new Set(['jinding', 'qingzhou', 'longbei', 'tsukikyo', 'shuntian', 'moonrise']);
    const majorPorts = ports.filter(
      (p) => majorIds.has(p.id) || p.archStyle === 'republic' || p.archStyle === 'shuntian' || p.archStyle === 'moonrise'
    );
    const pickedPorts: PortDef[] = [];
    const seenStyle = new Set<string>();
    for (const p of majorPorts) {
      if (!seenStyle.has(p.archStyle)) {
        seenStyle.add(p.archStyle);
        pickedPorts.push(p);
      }
      if (pickedPorts.length >= 3) break;
    }
    const anchorPorts =
      pickedPorts.length > 0
        ? pickedPorts
        : ports.length > 0
          ? ports.slice(0, 3)
          : [{ x: -180, z: 120, radius: 75 } as PortDef];

    for (let pi = 0; pi < anchorPorts.length; pi++) {
      const p = anchorPorts[pi];
      const count = pi === 0 ? 4 : 3; // 4 + 3 + 3 = 10 soaring seabirds
      for (let i = 0; i < count; i++) {
        const root = new THREE.Group();
        const body = new THREE.Mesh(bodyGeo, bodyMat);
        root.add(body);

        const leftWing = new THREE.Mesh(wingGeo, wingTipMat);
        root.add(leftWing);

        const rightWing = new THREE.Mesh(wingGeo, wingTipMat);
        rightWing.rotation.y = Math.PI;
        root.add(rightWing);

        this.worldGeoGroup.add(root);
        this.seagulls.push({
          root,
          leftWing,
          rightWing,
          centerX: p.x,
          centerZ: p.z,
          orbitRadius: p.radius * (0.95 + i * 0.34),
          altitude: 44 + i * 8,
          angle: (i / count) * Math.PI * 2 + p.x * 0.02,
          orbitSpeed: (0.28 + i * 0.07) * (i % 2 === 0 ? 1 : -1),
          flapPhase: i * 1.9 + pi * 1.3,
        });
      }
    }
  }

  private buildClouds(): THREE.Group {
    const group = new THREE.Group();
    const mat = this.cloudMat;
    for (let i = 0; i < 34; i++) {
      const puff = new THREE.Group();
      const angle = (i / 34) * Math.PI * 2;
      const dist = 480 + (i % 5) * 440;
      puff.position.set(Math.cos(angle) * dist, 230 + (i % 4) * 36, Math.sin(angle) * dist);
      for (let j = 0; j < 4; j++) {
        const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(26 + (j % 2) * 12, 1), mat);
        blob.position.set((j - 1.5) * 28, (j % 2) * 7, ((j % 3) - 1) * 11);
        blob.scale.set(1.5, 0.55, 1.1);
        puff.add(blob);
      }
      group.add(puff);
    }
    return group;
  }

  private buildSeaWonders(): void {
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x6f747a, roughness: 0.88, metalness: 0.06 });
    const darkRockMat = new THREE.MeshStandardMaterial({ color: 0x3e444c, roughness: 0.92, metalness: 0.05 });
    const bronzeMat = new THREE.MeshStandardMaterial({ color: 0xc89a42, roughness: 0.36, metalness: 0.78 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf6c94d,
      emissive: 0x5c3c06,
      emissiveIntensity: 0.35,
      roughness: 0.28,
      metalness: 0.85,
    });
    const jadeTileMat = new THREE.MeshStandardMaterial({
      color: 0x1d8a74,
      emissive: 0x093a30,
      emissiveIntensity: 0.28,
      roughness: 0.42,
      metalness: 0.18,
    });
    const vermilionMat = new THREE.MeshStandardMaterial({ color: 0xc92c24, roughness: 0.52, metalness: 0.08 });
    const lacquerMat = new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.34, metalness: 0.22 });
    const timberMat = new THREE.MeshStandardMaterial({ color: 0x4b3525, roughness: 0.88, metalness: 0.04 });
    const sailMat = new THREE.MeshStandardMaterial({
      color: 0x9aa39a,
      roughness: 0.95,
      metalness: 0.0,
      side: THREE.DoubleSide,
    });
    const ivoryMat = new THREE.MeshStandardMaterial({ color: 0xe6dfd1, roughness: 0.58, metalness: 0.08 });

    SEA_WONDERS.forEach((wonder, idx) => {
      const root = new THREE.Group();
      root.position.set(wonder.x, 0, wonder.z);

      let orbitGroup: THREE.Object3D | null = null;
      let orbitSpeed = 0.55;
      const bobTargets: { obj: THREE.Object3D; baseY: number; amp: number; speed: number; phase: number }[] = [];
      let glowY = 30;
      let glowBaseScale = 36;

      switch (wonder.kind) {
        case 'golden_buoy': {
          // Carved octagonal stone sea-plinth
          const plinth = new THREE.Mesh(new THREE.CylinderGeometry(10.5, 13.5, 7.5, 8), stoneMat);
          plinth.position.y = 2.0;
          plinth.castShadow = true;
          plinth.receiveShadow = true;
          root.add(plinth);

          const rim = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 10.8, 2.2, 8), stoneMat);
          rim.position.y = 6.5;
          root.add(rim);

          const baseRing = new THREE.Mesh(new THREE.TorusGeometry(9.6, 0.55, 8, 24), bronzeMat);
          baseRing.rotation.x = Math.PI / 2;
          baseRing.position.y = 7.4;
          root.add(baseRing);

          // Gilded bronze tripod legs converging to upper crown
          for (let i = 0; i < 3; i++) {
            const a = (i / 3) * Math.PI * 2;
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.35, 22, 8), bronzeMat);
            leg.position.set(Math.cos(a) * 5.6, 17.2, Math.sin(a) * 5.6);
            leg.rotation.z = Math.cos(a) * 0.24;
            leg.rotation.x = -Math.sin(a) * 0.24;
            leg.castShadow = true;
            root.add(leg);
          }

          const midRing = new THREE.Mesh(new THREE.TorusGeometry(6.0, 0.42, 8, 24), goldMat);
          midRing.rotation.x = Math.PI / 2;
          midRing.position.y = 16.5;
          root.add(midRing);

          const crownDeck = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 6.2, 1.8, 8), bronzeMat);
          crownDeck.position.y = 26.8;
          root.add(crownDeck);

          // Hanging golden bell
          const bellGroup = new THREE.Group();
          bellGroup.position.y = 21.2;
          const bellBody = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 3.4, 5.2, 14), goldMat);
          bellBody.castShadow = true;
          bellGroup.add(bellBody);
          const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 8), bronzeMat);
          clapper.position.y = -2.8;
          bellGroup.add(clapper);
          root.add(bellGroup);
          bobTargets.push({ obj: bellGroup, baseY: 21.2, amp: 0.65, speed: 1.7, phase: idx * 1.1 });

          // Glowing lantern dome & spire
          const domeMat = new THREE.MeshStandardMaterial({
            color: 0xffe48a,
            emissive: 0xffb830,
            emissiveIntensity: 1.65,
            roughness: 0.2,
            metalness: 0.1,
          });
          const dome = new THREE.Mesh(new THREE.SphereGeometry(3.8, 16, 12), domeMat);
          dome.position.y = 30.8;
          root.add(dome);

          const cap = new THREE.Mesh(new THREE.ConeGeometry(4.4, 3.8, 8), goldMat);
          cap.position.y = 35.4;
          root.add(cap);

          const spire = new THREE.Mesh(new THREE.ConeGeometry(0.9, 5.2, 8), goldMat);
          spire.position.y = 39.5;
          root.add(spire);

          glowY = 32;
          glowBaseScale = 40;
          break;
        }

        case 'shuntian_arch': {
          // Twin imperial stone sea-pillars
          for (const side of [-1, 1]) {
            const px = side * 14.5;
            const base = new THREE.Mesh(new THREE.BoxGeometry(9.5, 8.5, 9.5), stoneMat);
            base.position.set(px, 2.2, 0);
            base.castShadow = true;
            base.receiveShadow = true;
            root.add(base);

            const col = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3.1, 29, 12), stoneMat);
            col.position.set(px, 20.5, 0);
            col.castShadow = true;
            root.add(col);

            const collarBot = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.8, 1.8, 12), goldMat);
            collarBot.position.set(px, 7.2, 0);
            root.add(collarBot);

            const collarTop = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 2.9, 2.0, 12), goldMat);
            collarTop.position.set(px, 34.5, 0);
            root.add(collarTop);

            // Curved jade-tiled pagoda cap atop each pillar
            const capRoof = new THREE.Mesh(new THREE.ConeGeometry(6.8, 4.8, 4), jadeTileMat);
            capRoof.rotation.y = Math.PI / 4;
            capRoof.position.set(px, 37.8, 0);
            capRoof.castShadow = true;
            root.add(capRoof);

            const capFinial = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 8), goldMat);
            capFinial.position.set(px, 40.6, 0);
            root.add(capFinial);
          }

          // Gilded crossbeam arch & imperial jade roof
          const lowerBeam = new THREE.Mesh(new THREE.BoxGeometry(36, 3.0, 4.0), goldMat);
          lowerBeam.position.y = 26.8;
          lowerBeam.castShadow = true;
          root.add(lowerBeam);

          const upperBeam = new THREE.Mesh(new THREE.BoxGeometry(31, 2.0, 3.0), bronzeMat);
          upperBeam.position.y = 31.6;
          root.add(upperBeam);

          const plaqueMat = new THREE.MeshStandardMaterial({
            color: 0xffdc70,
            emissive: 0xd69618,
            emissiveIntensity: 0.9,
            roughness: 0.3,
            metalness: 0.75,
          });
          const plaque = new THREE.Mesh(new THREE.BoxGeometry(7.8, 4.4, 4.4), plaqueMat);
          plaque.position.y = 29.2;
          root.add(plaque);

          const centerRoof = new THREE.Mesh(new THREE.ConeGeometry(13.5, 5.4, 4), jadeTileMat);
          centerRoof.rotation.y = Math.PI / 4;
          centerRoof.scale.set(1.45, 1.0, 0.52);
          centerRoof.position.y = 35.8;
          centerRoof.castShadow = true;
          root.add(centerRoof);

          const ridgeOrnament = new THREE.Mesh(new THREE.BoxGeometry(16.5, 1.2, 1.4), goldMat);
          ridgeOrnament.position.y = 38.4;
          root.add(ridgeOrnament);

          glowY = 31;
          glowBaseScale = 44;
          break;
        }

        case 'jade_torii': {
          // Monumental vermilion sea Torii gate
          for (const side of [-1, 1]) {
            const px = side * 13.5;
            const ped = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 4.1, 5.5, 10), lacquerMat);
            ped.position.set(px, 1.6, 0);
            root.add(ped);

            const pillar = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.5, 31, 12), vermilionMat);
            pillar.position.set(px * 0.96, 18.8, 0);
            pillar.rotation.z = side * 0.045;
            pillar.castShadow = true;
            root.add(pillar);
          }

          // Lower tie-beam (nuki) & central tablet (gakuzuka)
          const nuki = new THREE.Mesh(new THREE.BoxGeometry(37, 2.1, 2.3), vermilionMat);
          nuki.position.y = 24.8;
          nuki.castShadow = true;
          root.add(nuki);

          const tablet = new THREE.Mesh(new THREE.BoxGeometry(3.4, 5.0, 2.8), lacquerMat);
          tablet.position.y = 28.4;
          root.add(tablet);

          const tabletTrim = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.6, 3.0), goldMat);
          tabletTrim.position.y = 28.4;
          root.add(tabletTrim);

          // Curved kasagi top lintel with upturned eaves
          const kasagi = new THREE.Mesh(new THREE.BoxGeometry(33, 2.5, 3.4), vermilionMat);
          kasagi.position.y = 31.8;
          kasagi.castShadow = true;
          root.add(kasagi);

          const kasagiCap = new THREE.Mesh(new THREE.BoxGeometry(34.5, 1.35, 3.9), lacquerMat);
          kasagiCap.position.y = 33.4;
          root.add(kasagiCap);

          for (const side of [-1, 1]) {
            const wing = new THREE.Mesh(new THREE.BoxGeometry(7.8, 2.4, 3.4), vermilionMat);
            wing.position.set(side * 19.2, 32.8, 0);
            wing.rotation.z = side * 0.25;
            root.add(wing);

            const wingCap = new THREE.Mesh(new THREE.BoxGeometry(8.2, 1.3, 3.9), lacquerMat);
            wingCap.position.set(side * 19.6, 34.4, 0);
            wingCap.rotation.z = side * 0.25;
            root.add(wingCap);

            // Floating spirit lanterns flanking the Torii
            const lanternGroup = new THREE.Group();
            lanternGroup.position.set(side * 19.5, 14.5, 5.5);
            const orbMat = new THREE.MeshStandardMaterial({
              color: 0x9cffde,
              emissive: 0x2df2b5,
              emissiveIntensity: 1.7,
              roughness: 0.2,
              metalness: 0.05,
            });
            const orb = new THREE.Mesh(new THREE.SphereGeometry(2.1, 12, 10), orbMat);
            lanternGroup.add(orb);
            const frameTop = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1.6, 4), lacquerMat);
            frameTop.position.y = 2.4;
            lanternGroup.add(frameTop);
            const frameBot = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 0.9, 1.0, 6), lacquerMat);
            frameBot.position.y = -2.2;
            lanternGroup.add(frameBot);
            root.add(lanternGroup);
            bobTargets.push({
              obj: lanternGroup,
              baseY: 14.5,
              amp: 1.6,
              speed: 1.45,
              phase: idx + side * 1.4,
            });
          }

          glowY = 29;
          glowBaseScale = 42;
          break;
        }

        case 'frost_spire': {
          // Translucent crystalline cyan ice spire & jagged frost shards
          const iceBaseMat = new THREE.MeshStandardMaterial({
            color: 0x8ad8f0,
            emissive: 0x165a78,
            emissiveIntensity: 0.35,
            roughness: 0.24,
            metalness: 0.12,
          });
          const crystalMat = new THREE.MeshPhysicalMaterial({
            color: 0x7ef6ff,
            emissive: 0x1ec8e8,
            emissiveIntensity: 0.65,
            roughness: 0.12,
            metalness: 0.1,
            transparent: true,
            opacity: 0.84,
            clearcoat: 0.9,
          });

          const shelf = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 15.5, 4.8, 9), iceBaseMat);
          shelf.position.y = 1.2;
          shelf.receiveShadow = true;
          root.add(shelf);

          const mainSpire = new THREE.Mesh(new THREE.ConeGeometry(6.8, 42, 6), crystalMat);
          mainSpire.position.y = 23.0;
          mainSpire.castShadow = true;
          root.add(mainSpire);

          for (let i = 0; i < 7; i++) {
            const a = (i / 7) * Math.PI * 2 + 0.3;
            const h = 13 + (i % 3) * 5.2;
            const shard = new THREE.Mesh(new THREE.ConeGeometry(2.4 + (i % 2) * 0.9, h, 5), crystalMat);
            shard.position.set(Math.cos(a) * 9.5, h * 0.42 + 1.5, Math.sin(a) * 9.5);
            shard.rotation.z = -Math.cos(a) * 0.32;
            shard.rotation.x = Math.sin(a) * 0.32;
            root.add(shard);
          }

          // Upward icy aurora cone (slowly rotating)
          const auroraPivot = new THREE.Group();
          const auroraMat = new THREE.MeshBasicMaterial({
            color: 0x62f7ff,
            transparent: true,
            opacity: 0.26,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          });
          const auroraCone = new THREE.Mesh(new THREE.ConeGeometry(13.5, 48, 20, 1, true), auroraMat);
          auroraCone.position.y = 26;
          auroraPivot.add(auroraCone);
          root.add(auroraPivot);
          orbitGroup = auroraPivot;
          orbitSpeed = 0.42;

          glowY = 34;
          glowBaseScale = 44;
          break;
        }

        case 'sunken_galleon': {
          // Tilted half-submerged ancient treasure galleon hull
          const wreckGroup = new THREE.Group();
          wreckGroup.position.y = 2.8;
          wreckGroup.rotation.z = 0.26;
          wreckGroup.rotation.x = -0.17;
          root.add(wreckGroup);

          const hull = new THREE.Mesh(new THREE.BoxGeometry(11.5, 8.5, 30), timberMat);
          hull.castShadow = true;
          hull.receiveShadow = true;
          wreckGroup.add(hull);

          const bow = new THREE.Mesh(new THREE.ConeGeometry(6.6, 12.5, 4), timberMat);
          bow.rotation.x = Math.PI / 2;
          bow.rotation.y = Math.PI / 4;
          bow.position.set(0, 0.5, 20.5);
          wreckGroup.add(bow);

          const stern = new THREE.Mesh(new THREE.BoxGeometry(11.0, 7.2, 9.5), timberMat);
          stern.position.set(0, 5.2, -11.5);
          stern.castShadow = true;
          wreckGroup.add(stern);

          const sternTrim = new THREE.Mesh(new THREE.BoxGeometry(11.4, 1.3, 9.8), bronzeMat);
          sternTrim.position.set(0, 8.8, -11.5);
          wreckGroup.add(sternTrim);

          // Broken main mast + yardarm + tattered sail
          const mainMast = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.25, 24, 8), timberMat);
          mainMast.position.set(0, 14.5, 1.5);
          mainMast.rotation.z = 0.08;
          mainMast.castShadow = true;
          wreckGroup.add(mainMast);

          const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 16, 8), timberMat);
          yard.rotation.z = Math.PI / 2 - 0.14;
          yard.position.set(0.8, 19.5, 2.2);
          wreckGroup.add(yard);

          const tatteredSail = new THREE.Mesh(new THREE.PlaneGeometry(14, 9.5, 4, 4), sailMat);
          tatteredSail.position.set(0.8, 14.2, 2.6);
          tatteredSail.rotation.z = -0.14;
          wreckGroup.add(tatteredSail);

          const foreMast = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.9, 13, 8), timberMat);
          foreMast.position.set(0, 9.2, 11.5);
          foreMast.rotation.x = 0.22;
          wreckGroup.add(foreMast);

          // Eerie emerald ghost-lanterns
          const ghostMat = new THREE.MeshStandardMaterial({
            color: 0x6bffc6,
            emissive: 0x1ee88c,
            emissiveIntensity: 1.85,
            roughness: 0.2,
            metalness: 0.05,
          });
          const lanternCoords: [number, number, number][] = [
            [-4.6, 12.0, -14.5],
            [4.6, 12.0, -14.5],
            [7.2, 18.8, 2.5],
          ];
          lanternCoords.forEach(([lx, ly, lz], li) => {
            const lantern = new THREE.Mesh(new THREE.SphereGeometry(1.45, 10, 8), ghostMat);
            lantern.position.set(lx, ly, lz);
            wreckGroup.add(lantern);
            bobTargets.push({ obj: lantern, baseY: ly, amp: 0.55, speed: 2.0, phase: idx + li * 1.7 });
          });

          glowY = 24;
          glowBaseScale = 38;
          break;
        }

        case 'coral_atoll': {
          // Shallow translucent turquoise lagoon disc
          const lagoonMat = new THREE.MeshBasicMaterial({
            color: 0x1ce6d8,
            transparent: true,
            opacity: 0.48,
            depthWrite: false,
          });
          const lagoon = new THREE.Mesh(new THREE.CylinderGeometry(23.5, 25.5, 1.0, 28), lagoonMat);
          lagoon.position.y = 0.4;
          root.add(lagoon);

          const coralPalette = [
            new THREE.MeshStandardMaterial({
              color: 0xff5c97,
              emissive: 0x7c1642,
              emissiveIntensity: 0.55,
              roughness: 0.45,
              metalness: 0.05,
            }),
            new THREE.MeshStandardMaterial({
              color: 0xff8a3d,
              emissive: 0x7a2f08,
              emissiveIntensity: 0.5,
              roughness: 0.48,
              metalness: 0.05,
            }),
            new THREE.MeshStandardMaterial({
              color: 0x2bf2e4,
              emissive: 0x0b6c6a,
              emissiveIntensity: 0.65,
              roughness: 0.35,
              metalness: 0.08,
            }),
          ];

          // Ring of vibrant glowing coral spires
          for (let i = 0; i < 14; i++) {
            const a = (i / 14) * Math.PI * 2;
            const r = 13.5 + (i % 3) * 3.2;
            const h = 8.5 + (i % 4) * 3.8;
            const cMat = coralPalette[i % coralPalette.length];
            const spire = new THREE.Mesh(new THREE.ConeGeometry(2.2 + (i % 2) * 0.8, h, 7), cMat);
            spire.position.set(Math.cos(a) * r, h * 0.44, Math.sin(a) * r);
            spire.rotation.z = -Math.cos(a) * 0.22;
            spire.rotation.x = Math.sin(a) * 0.22;
            spire.castShadow = true;
            root.add(spire);

            if (i % 2 === 0) {
              const bulb = new THREE.Mesh(new THREE.IcosahedronGeometry(2.4, 0), coralPalette[(i + 1) % 3]);
              bulb.position.set(Math.cos(a) * (r - 2.6), 3.0 + (i % 3) * 1.1, Math.sin(a) * (r - 2.6));
              root.add(bulb);
            }
          }

          // Central glowing lagoon pearl crystal
          const pearlMat = new THREE.MeshStandardMaterial({
            color: 0xdfffff,
            emissive: 0x3ef5e8,
            emissiveIntensity: 1.5,
            roughness: 0.15,
            metalness: 0.2,
          });
          const pearl = new THREE.Mesh(new THREE.OctahedronGeometry(4.0, 1), pearlMat);
          pearl.position.y = 11.5;
          root.add(pearl);
          bobTargets.push({ obj: pearl, baseY: 11.5, amp: 1.5, speed: 1.6, phase: idx * 0.9 });

          glowY = 18;
          glowBaseScale = 40;
          break;
        }

        case 'sword_pillar': {
          // Jagged dark-basalt sea-stack rock
          const stack = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 14.5, 18, 7), darkRockMat);
          stack.position.y = 7.5;
          stack.castShadow = true;
          stack.receiveShadow = true;
          root.add(stack);

          for (let i = 0; i < 5; i++) {
            const a = (i / 5) * Math.PI * 2 + 0.4;
            const crag = new THREE.Mesh(new THREE.ConeGeometry(4.6, 12 + (i % 2) * 4, 5), darkRockMat);
            crag.position.set(Math.cos(a) * 9.5, 4.5, Math.sin(a) * 9.5);
            crag.rotation.z = -Math.cos(a) * 0.28;
            crag.rotation.x = Math.sin(a) * 0.28;
            root.add(crag);
          }

          // Colossal stone-and-gold ancient greatsword piercing the rock
          const swordGroup = new THREE.Group();
          swordGroup.position.y = 16;
          swordGroup.rotation.z = 0.08;
          root.add(swordGroup);

          const bladeMat = new THREE.MeshStandardMaterial({
            color: 0x9aa6b5,
            emissive: 0x2b3648,
            emissiveIntensity: 0.3,
            roughness: 0.32,
            metalness: 0.72,
          });
          const blade = new THREE.Mesh(new THREE.BoxGeometry(4.6, 26, 1.25), bladeMat);
          blade.position.y = 11;
          blade.castShadow = true;
          swordGroup.add(blade);

          const fuller = new THREE.Mesh(new THREE.BoxGeometry(1.1, 24, 1.5), goldMat);
          fuller.position.y = 11;
          swordGroup.add(fuller);

          const guard = new THREE.Mesh(new THREE.BoxGeometry(14.8, 2.5, 2.7), goldMat);
          guard.position.y = 24.5;
          guard.castShadow = true;
          swordGroup.add(guard);

          const hilt = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.25, 8.5, 8), lacquerMat);
          hilt.position.y = 29.8;
          swordGroup.add(hilt);

          const pommelMat = new THREE.MeshStandardMaterial({
            color: 0xffe67a,
            emissive: 0xffb830,
            emissiveIntensity: 1.6,
            roughness: 0.2,
            metalness: 0.65,
          });
          const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(2.4, 0), pommelMat);
          pommel.position.y = 35.4;
          swordGroup.add(pommel);

          // Slowly orbiting golden rune ring
          const runePivot = new THREE.Group();
          runePivot.position.y = 29;
          const runeRingMat = new THREE.MeshBasicMaterial({
            color: 0xffd866,
            transparent: true,
            opacity: 0.78,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          });
          const runeRing = new THREE.Mesh(new THREE.TorusGeometry(10.8, 0.36, 8, 36), runeRingMat);
          runeRing.rotation.x = Math.PI / 2 + 0.18;
          runePivot.add(runeRing);

          const runeTabMat = new THREE.MeshBasicMaterial({
            color: 0xfff0a0,
            transparent: true,
            opacity: 0.88,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          });
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2;
            const tab = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.6, 0.35), runeTabMat);
            tab.position.set(Math.cos(a) * 10.8, Math.sin(a) * 1.9, Math.sin(a) * 10.8);
            tab.lookAt(0, 0, 0);
            runePivot.add(tab);
          }
          root.add(runePivot);
          orbitGroup = runePivot;
          orbitSpeed = 0.62;

          glowY = 36;
          glowBaseScale = 44;
          break;
        }

        case 'abyssal_arch': {
          // Pair of massive curved ivory sea-dragon rib arches over the waves
          for (const side of [-1, 1]) {
            const anchor = new THREE.Mesh(new THREE.ConeGeometry(6.5, 11, 6), darkRockMat);
            anchor.position.set(side * 18.5, 3.2, 0);
            anchor.castShadow = true;
            root.add(anchor);
          }

          const arch1 = new THREE.Mesh(new THREE.TorusGeometry(19.0, 2.0, 10, 28, Math.PI), ivoryMat);
          arch1.position.set(0, 2.5, -2.8);
          arch1.rotation.y = 0.12;
          arch1.castShadow = true;
          root.add(arch1);

          const arch2 = new THREE.Mesh(new THREE.TorusGeometry(16.8, 1.65, 10, 26, Math.PI), ivoryMat);
          arch2.position.set(0, 2.0, 3.2);
          arch2.rotation.y = -0.14;
          arch2.castShadow = true;
          root.add(arch2);

          // Dragon dorsal bone-crest spines along the primary arch
          for (let i = 1; i <= 7; i++) {
            const ang = (i / 8) * Math.PI;
            const spine = new THREE.Mesh(new THREE.ConeGeometry(1.15, 5.2, 5), ivoryMat);
            spine.position.set(Math.cos(ang) * 20.6, 2.5 + Math.sin(ang) * 20.6, -2.8);
            spine.rotation.z = ang - Math.PI / 2;
            root.add(spine);
          }

          // Eerie jade core glow suspended beneath the rib arch
          const jadeCoreMat = new THREE.MeshStandardMaterial({
            color: 0x7effd4,
            emissive: 0x1bf29e,
            emissiveIntensity: 1.9,
            roughness: 0.15,
            metalness: 0.12,
          });
          const jadeCore = new THREE.Mesh(new THREE.OctahedronGeometry(3.9, 1), jadeCoreMat);
          jadeCore.position.y = 14.5;
          root.add(jadeCore);
          bobTargets.push({ obj: jadeCore, baseY: 14.5, amp: 1.7, speed: 1.55, phase: idx * 1.2 });

          const haloPivot = new THREE.Group();
          haloPivot.position.y = 14.5;
          const haloMat = new THREE.MeshBasicMaterial({
            color: 0x3ef5b8,
            transparent: true,
            opacity: 0.62,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          });
          const halo = new THREE.Mesh(new THREE.TorusGeometry(7.2, 0.34, 8, 28), haloMat);
          halo.rotation.x = Math.PI / 2 + 0.32;
          haloPivot.add(halo);
          root.add(haloPivot);
          orbitGroup = haloPivot;
          orbitSpeed = -0.75;

          glowY = 18;
          glowBaseScale = 44;
          break;
        }
      }

      // Gentle pulsing translucent sea-surface discovery ring tinted with wonder.accentColor
      const ringMat = new THREE.MeshBasicMaterial({
        color: wonder.accentColor,
        transparent: true,
        opacity: 0.38,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const ringMesh = new THREE.Mesh(new THREE.RingGeometry(28, 34, 32), ringMat);
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.position.y = 0.95;
      root.add(ringMesh);

      // Silky luminous beacon glow sprite (brightens dramatically at dusk/night)
      const glowMat = new THREE.SpriteMaterial({
        map: this.texPack.softGlowMap,
        color: wonder.accentColor,
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const glowSprite = new THREE.Sprite(glowMat);
      glowSprite.position.y = glowY;
      glowSprite.scale.setScalar(glowBaseScale);
      root.add(glowSprite);

      this.wonderGroup.add(root);
      this.wonderVisuals.push({
        def: wonder,
        root,
        ringMesh,
        ringMat,
        ringBaseOpacity: 0.38,
        glowSprite,
        glowMat,
        glowBaseScale,
        orbitGroup,
        orbitSpeed,
        bobTargets,
        phase: idx * 1.17,
      });
    });
  }

  private buildFantatopiaTerrain(): void {
    const cellHash = (c: number, r: number, salt: number): number => {
      const n = Math.sin(c * 127.1 + r * 311.7 + salt * 74.7) * 43758.5453123;
      return n - Math.floor(n);
    };

    // 1. Continuous Smooth Sculpted 3D Fantatopia Continents (240 x 200 heightfield = 1 draw call)
    const segX = 240;
    const segZ = 200;
    const cols = segX + 1;
    const rows = segZ + 1;
    const totalVerts = cols * rows;

    const H = new Float32Array(totalVerts);
    const tmpH = new Float32Array(totalVerts);

    // Step A: Sample canonical 60x50 FANTATOPIA_LAND_GRID at 4x sub-cell resolution
    for (let iz = 0; iz < rows; iz++) {
      const gz = (iz / segZ) * MAP_ROWS;
      const cellR = Math.min(MAP_ROWS - 1, Math.floor(gz));
      const rowOff = iz * cols;
      for (let ix = 0; ix < cols; ix++) {
        const gx = (ix / segX) * MAP_COLS;
        const cellC = Math.min(MAP_COLS - 1, Math.floor(gx));
        H[rowOff + ix] = isLandCell(cellC, cellR) ? 1.0 : 0.0;
      }
    }

    // Step B: Fast 2-pass separable Gaussian blur (radius 2: [1, 4, 6, 4, 1] / 16)
    // Turns blocky 90° grid corners into smooth organic coastlines, bays, and 金鼎島's curved coin bay
    for (let pass = 0; pass < 2; pass++) {
      // Horizontal pass: H -> tmpH
      for (let iz = 0; iz < rows; iz++) {
        const rowOff = iz * cols;
        for (let ix = 0; ix < cols; ix++) {
          const i0 = Math.max(0, ix - 2);
          const i1 = Math.max(0, ix - 1);
          const i3 = Math.min(cols - 1, ix + 1);
          const i4 = Math.min(cols - 1, ix + 2);
          tmpH[rowOff + ix] =
            (H[rowOff + i0] +
              H[rowOff + i1] * 4 +
              H[rowOff + ix] * 6 +
              H[rowOff + i3] * 4 +
              H[rowOff + i4]) *
            0.0625;
        }
      }
      // Vertical pass: tmpH -> H
      for (let iz = 0; iz < rows; iz++) {
        const z0 = Math.max(0, iz - 2) * cols;
        const z1 = Math.max(0, iz - 1) * cols;
        const z2 = iz * cols;
        const z3 = Math.min(rows - 1, iz + 1) * cols;
        const z4 = Math.min(rows - 1, iz + 2) * cols;
        for (let ix = 0; ix < cols; ix++) {
          H[z2 + ix] =
            (tmpH[z0 + ix] +
              tmpH[z1 + ix] * 4 +
              tmpH[z2 + ix] * 6 +
              tmpH[z3 + ix] * 4 +
              tmpH[z4 + ix]) *
            0.0625;
        }
      }
    }

    const continentGeo = new THREE.PlaneGeometry(MAP_WORLD_WIDTH, MAP_WORLD_HEIGHT, segX, segZ);
    continentGeo.rotateX(-Math.PI / 2);
    const posAttr = continentGeo.attributes.position as THREE.BufferAttribute;
    const colorArr = new Float32Array(totalVerts * 3);

    const cSeabed = new THREE.Color(0x1a4b5c);
    const cTurquoiseDeep = new THREE.Color(0x2eb8c6);
    const cTurquoiseBright = new THREE.Color(0x58ddd4);
    const cBeachSand = new THREE.Color(0xdcc798);
    const cFrostBeach = new THREE.Color(0xc6d2dc);
    const cRockCliff = new THREE.Color(0x7a7062);
    const cSnowPeak = new THREE.Color(0xedf4f8);
    const cBiomeA = new THREE.Color();
    const cBiomeB = new THREE.Color();
    const cWork = new THREE.Color();

    const finalH = new Float32Array(totalVerts);
    const finalY = new Float32Array(totalVerts);

    // Steps C, D, E: Procedural fractal noise, Harbor Clearance, Elevation & Regional Biome Colors
    for (let idx = 0; idx < totalVerts; idx++) {
      const wx = posAttr.getX(idx);
      const wz = posAttr.getZ(idx);
      const col = (wx + MAP_HALF_X) / MAP_CELL_SIZE;
      const row = (wz + MAP_HALF_Z) / MAP_CELL_SIZE;

      let h = H[idx];

      // Step C: Subtle deterministic fractal coastline perturbation & hill/ridge noise
      const coastNoise = (fbm2D(wx * 0.0022, wz * 0.0022) - 0.5) * 0.16;
      const ridgeNoise = fbm2D(wx * 0.0014 + 31.7, wz * 0.0014 + 17.3);
      const detailNoise = fbm2D(wx * 0.0046 + 9.2, wz * 0.0046 + 43.1);

      if (h > 0.04 && h < 0.96) {
        // Modulate coastline shape organically without spawning phantom islands in open sea
        const edgeWeight = Math.sin(Math.min(1, h) * Math.PI);
        h = Math.max(0, Math.min(1, h + coastNoise * edgeWeight));
      }

      // Step D: CRITICAL HARBOR CLEARANCE for all 12 official ports
      for (let p = 0; p < PORTS.length; p++) {
        const port = PORTS[p];
        const dx = wx - port.x;
        const dz = wz - port.z;
        const outerR = port.harborRadius * 1.15;
        const distSq = dx * dx + dz * dz;
        if (distSq < outerR * outerR) {
          const dist = Math.sqrt(distSq);
          const clearR = port.harborRadius * 0.62;
          if (dist <= clearR) {
            h = 0;
            break;
          }
          const t = (dist - clearR) / (outerR - clearR);
          const smooth = t * t * (3 - 2 * t);
          h *= smooth;
        }
      }

      finalH[idx] = h;

      // Regional biome palette (grass/hills base)
      const isFarNorth = row <= 5.5;
      if (isFarNorth) {
        cBiomeA.setHex(0xc8d8e3);
        cBiomeB.setHex(0xdfe9f1);
      } else if (col >= 40) {
        // Eastern Shuntian Continent: warm emerald-ochre
        cBiomeA.setHex(0x5e8a4c);
        cBiomeB.setHex(0x8e7f54);
      } else if (col <= 16 && row <= 20) {
        // NW Moonrise Twin-Moon: deep pine-jade
        cBiomeA.setHex(0x3f6c54);
        cBiomeB.setHex(0x547864);
      } else if (col <= 16 && row >= 30) {
        // SW Changfeng Island: rich mountain green
        cBiomeA.setHex(0x498147);
        cBiomeB.setHex(0x5d8d50);
      } else {
        // Center Commercial Republic Coin Island & Outer Isles: warm jade-gold
        cBiomeA.setHex(0x749055);
        cBiomeB.setHex(0xa3925c);
      }

      const beachCol = isFarNorth ? cFrostBeach : cBeachSand;

      // Step E: Convert smoothed H (0..1) into world elevation y and vertex color
      // Underwater coastal shelf (0.18 <= h < 0.34) glows luminous turquoise (#2eb8c6 -> #58ddd4)
      let y: number;
      if (h < 0.18) {
        y = -18;
        cWork.copy(cSeabed);
      } else if (h < 0.34) {
        const u = (h - 0.18) / 0.16;
        y = -12 + u * 11.6; // -12 -> -0.4 luminous shallow-bay coastal shelf
        if (u < 0.28) {
          cWork.copy(cSeabed).lerp(cTurquoiseDeep, u / 0.28);
        } else {
          cWork.copy(cTurquoiseDeep).lerp(cTurquoiseBright, (u - 0.28) / 0.72);
        }
      } else if (h < 0.42) {
        const u = (h - 0.34) / 0.08;
        y = -0.4 + u * 4.9; // -0.4 -> +4.5 golden beach edge
        cWork.copy(cTurquoiseBright).lerp(beachCol, Math.min(1, u * 1.15));
      } else if (h < 0.68) {
        const u = (h - 0.42) / 0.26;
        y = 4.5 + u * 29.5 + (ridgeNoise - 0.5) * 9.0 * u; // +4.5 -> ~+34
        cWork.copy(cBiomeA).lerp(cBiomeB, detailNoise);
        if (u < 0.22) {
          cWork.lerp(beachCol, 1 - u / 0.22);
        }
      } else {
        const u = (h - 0.68) / 0.32;
        const ridgeBoost = 0.58 + ridgeNoise * 0.85 + detailNoise * 0.32;
        y = 34 + Math.pow(u, 1.15) * 84 * Math.min(1.15, ridgeBoost); // +34 -> up to ~+118
        cWork.copy(cBiomeA).lerp(cBiomeB, detailNoise * 0.7);
        const cliffBlend = Math.min(1, Math.max(0, (y - 40) / 36));
        cWork.lerp(cRockCliff, cliffBlend * 0.78);
        // Snow-capped northern peaks or high summits (y > 84)
        if (row <= 10.5 && y > 46) {
          const northSnow = Math.min(1, (y - 46) / 26);
          cWork.lerp(cSnowPeak, northSnow * 0.92);
        } else if (y > 84) {
          const summitSnow = Math.min(1, (y - 84) / 18);
          cWork.lerp(cSnowPeak, summitSnow * 0.94);
        }
      }

      finalY[idx] = y;
      posAttr.setY(idx, y);
      const cIdx = idx * 3;
      colorArr[cIdx] = cWork.r;
      colorArr[cIdx + 1] = cWork.g;
      colorArr[cIdx + 2] = cWork.b;
    }

    posAttr.needsUpdate = true;
    continentGeo.setAttribute('color', new THREE.BufferAttribute(colorArr, 3));
    continentGeo.computeVertexNormals();

    this.terrainDetailTex = createTerrainDetailTexture(512);
    this.terrainDetailTex.anisotropy =
      this.graphicsQuality === 'low'
        ? 1
        : this.graphicsQuality === 'medium'
          ? Math.min(this.renderer.capabilities.getMaxAnisotropy() || 1, 4)
          : this.graphicsQuality === 'ultra'
            ? Math.min(this.renderer.capabilities.getMaxAnisotropy() || 1, 16)
            : Math.min(this.renderer.capabilities.getMaxAnisotropy() || 1, 8);
    const continentMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: this.terrainDetailTex,
      roughness: 0.9,
      metalness: 0.02,
    });
    this.continentMesh = new THREE.Mesh(continentGeo, continentMat);
    this.continentMesh.receiveShadow = true;
    this.continentMesh.castShadow = false;
    this.continentMesh.frustumCulled = false;
    this.scene.add(this.continentMesh);

    // 1b. Step 4: Shoreline Foam Surf Overlay (1 draw call along 0.29 <= h <= 0.43 coastal contours)
    const foamPositions: number[] = [];
    const foamUvs: number[] = [];
    const foamIndices: number[] = [];
    let foamVertCount = 0;
    const foamY = 0.72;
    const uvScale = 1 / 145;

    for (let iz = 0; iz < segZ; iz++) {
      const r0 = iz * cols;
      const r1 = (iz + 1) * cols;
      for (let ix = 0; ix < segX; ix++) {
        const i00 = r0 + ix;
        const i10 = i00 + 1;
        const i01 = r1 + ix;
        const i11 = i01 + 1;
        const hAvg = (finalH[i00] + finalH[i10] + finalH[i01] + finalH[i11]) * 0.25;
        if (hAvg < 0.29 || hAvg > 0.43) continue;

        const x00 = posAttr.getX(i00);
        const z00 = posAttr.getZ(i00);
        const x10 = posAttr.getX(i10);
        const z10 = posAttr.getZ(i10);
        const x01 = posAttr.getX(i01);
        const z01 = posAttr.getZ(i01);
        const x11 = posAttr.getX(i11);
        const z11 = posAttr.getZ(i11);

        foamPositions.push(
          x00, foamY, z00,
          x10, foamY, z10,
          x01, foamY, z01,
          x11, foamY, z11
        );
        foamUvs.push(
          x00 * uvScale, z00 * uvScale,
          x10 * uvScale, z10 * uvScale,
          x01 * uvScale, z01 * uvScale,
          x11 * uvScale, z11 * uvScale
        );
        foamIndices.push(
          foamVertCount, foamVertCount + 2, foamVertCount + 1,
          foamVertCount + 1, foamVertCount + 2, foamVertCount + 3
        );
        foamVertCount += 4;
      }
    }

    if (foamVertCount > 0) {
      const shoreFoamGeo = new THREE.BufferGeometry();
      shoreFoamGeo.setAttribute('position', new THREE.Float32BufferAttribute(foamPositions, 3));
      shoreFoamGeo.setAttribute('uv', new THREE.Float32BufferAttribute(foamUvs, 2));
      shoreFoamGeo.setIndex(foamIndices);
      shoreFoamGeo.computeVertexNormals();

      this.shoreFoamMat = new THREE.MeshBasicMaterial({
        color: 0xf0fcff,
        map: this.texPack.shoreFoamMap,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      });
      this.shoreFoamMesh = new THREE.Mesh(shoreFoamGeo, this.shoreFoamMat);
      this.shoreFoamMesh.frustumCulled = false;
      this.scene.add(this.shoreFoamMesh);
    }

    // 2. Reef Rocks (54 real Fantatopia reef cells -> 1 draw call) + Animated Reef Breaker Rings (1 draw call)
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const reefGeo = new THREE.DodecahedronGeometry(MAP_CELL_SIZE * 0.22, 0);
    const reefMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.92,
      metalness: 0.08,
      flatShading: true,
    });
    const reefMesh = new THREE.InstancedMesh(reefGeo, reefMat, FANTATOPIA_REEF_CELLS.length);
    reefMesh.receiveShadow = true;
    reefMesh.frustumCulled = false;

    const reefFoamGeo = new THREE.RingGeometry(MAP_CELL_SIZE * 0.16, MAP_CELL_SIZE * 0.42, 24);
    reefFoamGeo.rotateX(-Math.PI / 2);
    this.reefFoamMat = new THREE.MeshBasicMaterial({
      color: 0xeefbff,
      map: this.texPack.shoreFoamMap,
      transparent: true,
      opacity: 0.68,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    this.reefFoamInstanced = new THREE.InstancedMesh(
      reefFoamGeo,
      this.reefFoamMat,
      FANTATOPIA_REEF_CELLS.length
    );
    this.reefFoamInstanced.frustumCulled = false;
    this.reefFoamData = new Float32Array(FANTATOPIA_REEF_CELLS.length * 4);

    for (let i = 0; i < FANTATOPIA_REEF_CELLS.length; i++) {
      const [col, row] = FANTATOPIA_REEF_CELLS[i];
      const wx = gridToWorldX(col);
      const wz = gridToWorldZ(row);
      const r1 = cellHash(col, row, 7);
      const r2 = cellHash(col, row, 8);
      const r3 = cellHash(col, row, 9);
      const sx = 0.65 + r1 * 0.55;
      const sy = 0.35 + r2 * 0.45;
      const sz = 0.65 + r3 * 0.55;

      dummy.position.set(wx, -6 + sy * 12, wz);
      dummy.rotation.set((r1 - 0.5) * 0.45, r2 * Math.PI * 2, (r3 - 0.5) * 0.45);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      reefMesh.setMatrixAt(i, dummy.matrix);

      color.setHex(row <= 8 ? 0x556674 : r1 > 0.5 ? 0x3b4752 : 0x2f3a44);
      reefMesh.setColorAt(i, color);

      // Matching reef breaker foam ring
      const baseScale = 0.85 + r1 * 0.38;
      const phase = r2 * Math.PI * 2;
      this.reefFoamData[i * 4] = wx;
      this.reefFoamData[i * 4 + 1] = wz;
      this.reefFoamData[i * 4 + 2] = baseScale;
      this.reefFoamData[i * 4 + 3] = phase;

      dummy.position.set(wx, 0.78, wz);
      dummy.rotation.set(0, phase, 0);
      dummy.scale.set(baseScale, 1, baseScale);
      dummy.updateMatrix();
      this.reefFoamInstanced.setMatrixAt(i, dummy.matrix);
    }
    reefMesh.instanceMatrix.needsUpdate = true;
    if (reefMesh.instanceColor) reefMesh.instanceColor.needsUpdate = true;
    this.reefFoamInstanced.instanceMatrix.needsUpdate = true;

    this.scene.add(reefMesh);
    this.terrainMeshes.push(reefMesh);
    this.scene.add(this.reefFoamInstanced);
    this.terrainMeshes.push(this.reefFoamInstanced);

    // 3. Step 5: Coastal Forests (~1,100 Instanced Trees across all Fantatopia biomes = 2 draw calls)
    const treeCandidates: number[] = [];
    for (let idx = 0; idx < totalVerts; idx++) {
      const y = finalY[idx];
      if (y < 7.0 || y > 46.0) continue;
      const wx = posAttr.getX(idx);
      const wz = posAttr.getZ(idx);

      let nearPort = false;
      for (let p = 0; p < PORTS.length; p++) {
        const port = PORTS[p];
        const minR = port.radius * 1.45;
        const dx = wx - port.x;
        const dz = wz - port.z;
        if (dx * dx + dz * dz < minR * minR) {
          nearPort = true;
          break;
        }
      }
      if (!nearPort) {
        treeCandidates.push(idx);
      }
    }

    const maxTrees = 1100;
    const treeCount = Math.min(maxTrees, treeCandidates.length);
    if (treeCount > 0) {
      const trunkGeo = new THREE.CylinderGeometry(2.2, 3.6, 16, 5);
      const trunkMat = new THREE.MeshStandardMaterial({
        color: 0x5c3e26,
        roughness: 0.92,
        metalness: 0.02,
      });
      const treeTrunksMesh = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
      treeTrunksMesh.receiveShadow = true;
      treeTrunksMesh.frustumCulled = false;

      const canopyGeo = new THREE.ConeGeometry(13, 28, 6);
      const canopyMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.86,
        metalness: 0.02,
        flatShading: true,
      });
      const treeCanopiesMesh = new THREE.InstancedMesh(canopyGeo, canopyMat, treeCount);
      treeCanopiesMesh.receiveShadow = true;
      treeCanopiesMesh.frustumCulled = false;

      const stride = treeCandidates.length / treeCount;
      for (let i = 0; i < treeCount; i++) {
        const candIdx = treeCandidates[Math.min(treeCandidates.length - 1, Math.floor(i * stride))];
        const baseX = posAttr.getX(candIdx);
        const baseZ = posAttr.getZ(candIdx);
        const baseY = finalY[candIdx];
        const col = (baseX + MAP_HALF_X) / MAP_CELL_SIZE;
        const row = (baseZ + MAP_HALF_Z) / MAP_CELL_SIZE;

        const h1 = cellHash(col * 3.1, row * 3.1, 13);
        const h2 = cellHash(col * 5.3, row * 5.3, 29);
        const h3 = cellHash(col * 7.7, row * 7.7, 47);

        const tx = baseX + (h1 - 0.5) * 26;
        const tz = baseZ + (h2 - 0.5) * 26;
        const scale = 0.72 + h3 * 0.58;

        // Trunk instance
        dummy.position.set(tx, baseY + 6.5 * scale, tz);
        dummy.rotation.set((h1 - 0.5) * 0.08, h2 * Math.PI * 2, (h3 - 0.5) * 0.08);
        dummy.scale.set(scale, scale, scale);
        dummy.updateMatrix();
        treeTrunksMesh.setMatrixAt(i, dummy.matrix);

        // Canopy instance
        const cScaleXZ = scale * (0.88 + h1 * 0.28);
        const cScaleY = scale * (0.86 + h3 * 0.34);
        dummy.position.set(tx, baseY + 21.5 * scale, tz);
        dummy.rotation.set((h1 - 0.5) * 0.06, h2 * Math.PI * 2, (h3 - 0.5) * 0.06);
        dummy.scale.set(cScaleXZ, cScaleY, cScaleXZ);
        dummy.updateMatrix();
        treeCanopiesMesh.setMatrixAt(i, dummy.matrix);

        // Regional Fantatopia foliage color
        if (row <= 6) {
          color.setHex(h2 > 0.45 ? 0xd4e6ef : 0x83a2b0);
        } else if (col <= 16 && row <= 20) {
          // NW Moonrise: 55% pink sakura cherry blossoms + 45% dark cedar
          color.setHex(h2 < 0.55 ? (h3 > 0.5 ? 0xf4a9c6 : 0xf9c8dc) : 0x2f5e40);
        } else if (col >= 40) {
          // Eastern Shuntian: rich Eastern pine & jade cypress
          color.setHex(h2 > 0.5 ? 0x346a3f : 0x467e48);
        } else if (col <= 16 && row >= 30) {
          // SW Changfeng: lush subtropical mountain green
          color.setHex(h2 > 0.5 ? 0x2e7b44 : 0x49984f);
        } else {
          // Center Commercial Republic & Isles: warm olive-jade
          color.setHex(h2 > 0.5 ? 0x5c8646 : 0x72964e);
        }
        treeCanopiesMesh.setColorAt(i, color);
      }

      treeTrunksMesh.instanceMatrix.needsUpdate = true;
      treeCanopiesMesh.instanceMatrix.needsUpdate = true;
      if (treeCanopiesMesh.instanceColor) treeCanopiesMesh.instanceColor.needsUpdate = true;

      this.scene.add(treeTrunksMesh);
      this.scene.add(treeCanopiesMesh);
      this.terrainMeshes.push(treeTrunksMesh, treeCanopiesMesh);
    }
  }

  // ============================================================================
  // TREASURE CHESTS & NORTHERN DEMON CORES (寒北妖核)
  // ============================================================================

  private createChestMesh(c: ChestState): THREE.Group {
    const g = new THREE.Group();
    g.userData.chest = c;
    g.userData.isDemonCore = Boolean(c.isDemonCore);
    g.userData.isRelic = Boolean(c.isRelic);

    if (c.isDemonCore) {
      // Glowing floating violet-cyan 寒北妖核 crystal orb with orbiting shards
      const coreMat = new THREE.MeshStandardMaterial({
        color: 0x6ef7ff,
        emissive: 0x7b2cbf,
        emissiveIntensity: 0.85,
        roughness: 0.18,
        metalness: 0.35,
      });
      const coreOrb = new THREE.Mesh(new THREE.OctahedronGeometry(2.6, 1), coreMat);
      coreOrb.position.y = 3.2;
      g.add(coreOrb);

      const shardRing = new THREE.Group();
      shardRing.position.y = 3.2;
      shardRing.name = 'demonShardRing';
      const shardMat = new THREE.MeshBasicMaterial({ color: 0xc97aff });
      for (let s = 0; s < 4; s++) {
        const sa = (s / 4) * Math.PI * 2;
        const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.9, 0), shardMat);
        shard.position.set(Math.cos(sa) * 4.4, (s % 2 === 0 ? 1 : -1) * 0.6, Math.sin(sa) * 4.4);
        shard.scale.set(0.6, 1.8, 0.6);
        shardRing.add(shard);
      }
      g.add(shardRing);

      const halo = new THREE.Mesh(
        new THREE.CylinderGeometry(0.4, 2.4, 16, 10, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xa45eff,
          transparent: true,
          opacity: 0.38,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      halo.position.y = 9;
      g.add(halo);
    } else if (c.isRelic) {
      // Distinct jade-and-gold glowing Drift Relic chest + tall translucent horizon light beam
      const jadeBodyMat = new THREE.MeshStandardMaterial({
        color: 0x169c78,
        emissive: 0x0d5c46,
        emissiveIntensity: 0.58,
        roughness: 0.28,
        metalness: 0.24,
      });
      const goldTrimMat = new THREE.MeshStandardMaterial({
        color: 0xffd54f,
        emissive: 0xc98b16,
        emissiveIntensity: 0.55,
        metalness: 0.86,
        roughness: 0.22,
      });

      const box = new THREE.Mesh(new THREE.BoxGeometry(6.0, 3.9, 4.2), jadeBodyMat);
      box.position.y = 1.85;
      box.castShadow = true;
      g.add(box);

      const lid = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 6.0, 12, 1, false, 0, Math.PI), jadeBodyMat);
      lid.rotation.z = Math.PI / 2;
      lid.position.y = 3.8;
      g.add(lid);

      const band = new THREE.Mesh(new THREE.BoxGeometry(6.4, 1.25, 4.6), goldTrimMat);
      band.position.y = 2.8;
      g.add(band);

      const relicGem = new THREE.Mesh(
        new THREE.OctahedronGeometry(1.45, 0),
        new THREE.MeshBasicMaterial({ color: 0x7effd4 })
      );
      relicGem.position.set(0, 6.4, 0);
      g.add(relicGem);

      // Tall soft translucent jade-gold light beam so players can spot sea relics across the horizon
      const outerBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(1.1, 3.6, 56, 12, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0x4ef7c0,
          transparent: true,
          opacity: 0.26,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      outerBeam.position.y = 29;
      g.add(outerBeam);

      const innerBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.4, 1.4, 52, 10, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xffe078,
          transparent: true,
          opacity: 0.44,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      innerBeam.position.y = 27;
      g.add(innerBeam);
    } else {
      // Wooden brass-bound treasure chest + warm golden beacon lantern
      const wood = new THREE.MeshStandardMaterial({
        color: c.isPlunder ? 0x6b2c25 : 0x7c4a21,
        roughness: 0.84,
      });
      const brass = new THREE.MeshStandardMaterial({
        color: 0xffc83b,
        emissive: c.isPlunder ? 0xff5a2c : 0xd48e1a,
        emissiveIntensity: 0.45,
        metalness: 0.82,
        roughness: 0.25,
      });
      const box = new THREE.Mesh(new THREE.BoxGeometry(5.4, 3.6, 3.8), wood);
      box.position.y = 1.7;
      box.castShadow = true;
      g.add(box);

      const lid = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 5.4, 10, 1, false, 0, Math.PI), wood);
      lid.rotation.z = Math.PI / 2;
      lid.position.y = 3.5;
      g.add(lid);

      const band = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.1, 4.2), brass);
      band.position.y = 2.6;
      g.add(band);

      // Warm golden beacon lantern post + beam halo
      const lanternOrb = new THREE.Mesh(
        new THREE.SphereGeometry(0.85, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xffe57f })
      );
      lanternOrb.position.set(0, 5.2, 0);
      g.add(lanternOrb);

      const halo = new THREE.Mesh(
        new THREE.CylinderGeometry(0.35, 2.0, 14, 8, 1, true),
        new THREE.MeshBasicMaterial({
          color: c.isPlunder ? 0xff8444 : 0xffe066,
          transparent: true,
          opacity: 0.34,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      halo.position.y = 8.5;
      g.add(halo);
    }

    g.position.set(c.x, 0.6, c.z);
    return g;
  }

  // ============================================================================
  // 5 DISTINCT 3D PROCEDURAL SHIP MODELS + DEMON SHIPS & QIMEN WIND BUFF AURA
  // ============================================================================

  private createShipRig(ship: SerializedShip): ShipRig {
    const root = new THREE.Group();
    const hullPivot = new THREE.Group();
    root.add(hullPivot);

    const hullTrimMat = new THREE.MeshStandardMaterial({ color: ship.color, roughness: 0.55 });
    const flagMat = new THREE.MeshStandardMaterial({ color: ship.color, roughness: 0.6, side: THREE.DoubleSide });

    // Brace & Patch shield ring
    const braceRing = new THREE.Mesh(
      new THREE.TorusGeometry(11.5, 0.48, 8, 30),
      new THREE.MeshBasicMaterial({ color: 0x5eead4, transparent: true, opacity: 0.75 })
    );
    braceRing.rotation.x = Math.PI / 2;
    braceRing.position.y = 2.6;
    braceRing.visible = false;
    root.add(braceRing);

    // Swirling emerald Qimen Wind Buff Aura (ship.windBuffTimer > 0)
    const windAuraGroup = new THREE.Group();
    windAuraGroup.visible = ship.windBuffTimer > 0;
    const windRibbons: THREE.Mesh[] = [];
    const ribbonMat = new THREE.MeshBasicMaterial({
      color: 0x43f5b0,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    for (let rIdx = 0; rIdx < 3; rIdx++) {
      const rGeo = new THREE.TorusGeometry(11 + rIdx * 2.4, 0.28, 6, 24, Math.PI * 1.25);
      const ribbon = new THREE.Mesh(rGeo, ribbonMat);
      ribbon.rotation.x = Math.PI / 2 + (rIdx - 1) * 0.16;
      ribbon.rotation.z = (rIdx * Math.PI * 2) / 3;
      ribbon.position.y = 3.2 + rIdx * 2.2;
      windAuraGroup.add(ribbon);
      windRibbons.push(ribbon);
    }
    root.add(windAuraGroup);

    // Nameplate + HP bar sprite (2x supersampled internal canvas for crisp CJK/title legibility)
    const hpBarCanvas = document.createElement('canvas');
    hpBarCanvas.width = 640;
    hpBarCanvas.height = 152;
    const hpBarCtx = hpBarCanvas.getContext('2d')!;
    const hpBarTex = new THREE.CanvasTexture(hpBarCanvas);
    hpBarTex.colorSpace = THREE.SRGBColorSpace;
    hpBarTex.minFilter = THREE.LinearMipmapLinearFilter;
    hpBarTex.magFilter = THREE.LinearFilter;
    hpBarTex.generateMipmaps = true;
    hpBarTex.anisotropy = Math.min(this.renderer.capabilities.getMaxAnisotropy() || 1, 8);
    const hpSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: hpBarTex, transparent: true, depthTest: false })
    );
    hpSprite.position.set(0, 34, 0);
    hpSprite.scale.set(19, 4.5, 1);
    root.add(hpSprite);

    const rig: ShipRig = {
      root,
      hullPivot,
      sailMeshes: [],
      sailYards: [],
      pennantMesh: null,
      pennantAngle: this.windAngle - ship.heading,
      flagMat,
      hullTrimMat,
      braceRing,
      windAuraGroup,
      windRibbons,
      demonAuraRing: null,
      wantedAuraRing: null,
      figureheadGroup: new THREE.Group(),
      lastFigureheadId: null,
      figureheadGlowMat: null,
      lanternHalos: [],
      escortLanternHalos: [],
      smokestacks: [],
      smokeTimer: 0,
      sternWakeOffset: 11.5,
      bowWakeOffset: 11.4,
      halfBeam: 3.7,
      sternLanternY: 7.2,
      sternLanternZ: -9.2,
      escortSignature: '',
      escortMeshes: [],
      formation: ship.formation ?? 'line',
      hpBarCanvas,
      hpBarCtx,
      hpBarTex,
      hpSprite,
      lastName: '',
      lastHpRatio: -1,
      lastColor: ship.color,
      lastShipClass: ship.shipClass,
      lastKind: ship.kind,
      lastIsBoss: Boolean(ship.isBoss),
      lastWantedBountyId: null,
      lastActiveTitleId: null,
      isSeaSerpent: Boolean(ship.isSeaSerpent),
      serpentSegments: [],
      serpentBaseZ: [],
      serpentBaseY: [],
      serpentSplashTimer: 0,
      lastSpeed: ship.speed,
      lastLang: this.lang,
      targetPos: new THREE.Vector3(ship.x, 0, ship.z),
      targetHeading: ship.heading,
      targetHeel: ship.heel,
      sailLevel: ship.sailLevel,
      windMult: typeof ship.windMult === 'number' && Number.isFinite(ship.windMult) ? ship.windMult : 1,
      windBuffTimer: ship.windBuffTimer,
      wakeTimer: 0,
      damageSmokeTimer: 0,
      burnVfxTimer: 0,
      crippleVfxTimer: 0,
    };

    this.rebuildShipRigGeometry(rig, ship);
    this.rebuildShipEscorts(rig, ship.escorts ?? []);
    const initialFigId =
      (ship as SerializedShip & { activeFigureheadId?: string | null }).activeFigureheadId ?? null;
    this.rebuildShipFigurehead(rig, initialFigId);
    this.syncWantedAuraRing(rig, ship.wantedBountyId ?? null);
    root.position.copy(rig.targetPos);
    root.rotation.y = ship.heading;
    const initialTitleId =
      (ship as SerializedShip & { activeTitleId?: string | null }).activeTitleId ?? null;
    this.redrawNameplate(
      rig,
      ship.name,
      ship.maxHp > 0 ? ship.hp / ship.maxHp : 1,
      ship.kind,
      ship.shipClass,
      Boolean(ship.isBoss),
      Boolean(ship.wantedBountyId),
      initialTitleId
    );
    return rig;
  }

  private disposeWantedAuraRing(rig: ShipRig): void {
    if (!rig.wantedAuraRing) return;
    rig.root.remove(rig.wantedAuraRing);
    const disposedGeos = new Set<THREE.BufferGeometry>();
    const disposedMats = new Set<THREE.Material>();
    rig.wantedAuraRing.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        if (obj.geometry && !disposedGeos.has(obj.geometry)) {
          disposedGeos.add(obj.geometry);
          obj.geometry.dispose();
        }
        if (Array.isArray(obj.material)) {
          for (const m of obj.material) {
            if (!disposedMats.has(m)) {
              disposedMats.add(m);
              m.dispose();
            }
          }
        } else if (obj.material && !disposedMats.has(obj.material)) {
          disposedMats.add(obj.material);
          obj.material.dispose();
        }
      }
    });
    rig.wantedAuraRing = null;
  }

  private syncWantedAuraRing(rig: ShipRig, wantedBountyId: string | null): void {
    rig.lastWantedBountyId = wantedBountyId;
    if (!wantedBountyId) {
      this.disposeWantedAuraRing(rig);
      return;
    }
    if (rig.wantedAuraRing) return;

    // Crimson sea-surface bounty ring
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xff3b3b,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ringMesh = new THREE.Mesh(new THREE.RingGeometry(15, 19.5, 32), ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.65;

    // Inner gold accent ring
    const goldInnerMat = new THREE.MeshBasicMaterial({
      color: 0xffc84a,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const goldInnerRing = new THREE.Mesh(new THREE.RingGeometry(13.4, 15.0, 32), goldInnerMat);
    goldInnerRing.position.z = 0.04;
    ringMesh.add(goldInnerRing);

    // 8 radial crimson-gold spikes around the perimeter
    const spikeGeo = new THREE.ConeGeometry(1.45, 4.4, 3);
    const spikeMat = new THREE.MeshBasicMaterial({
      color: 0xffb838,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const spike = new THREE.Mesh(spikeGeo, spikeMat);
      const radius = 21.2;
      spike.position.set(Math.cos(ang) * radius, Math.sin(ang) * radius, 0.06);
      spike.rotation.z = ang - Math.PI / 2;
      ringMesh.add(spike);
    }

    rig.root.add(ringMesh);
    rig.wantedAuraRing = ringMesh;
  }

  private rebuildShipRigGeometry(rig: ShipRig, ship: SerializedShip): void {
    // Clear existing hull/mast children inside hullPivot & any demon ring on root
    while (rig.hullPivot.children.length > 0) {
      rig.hullPivot.remove(rig.hullPivot.children[0]);
    }
    if (rig.demonAuraRing) {
      rig.root.remove(rig.demonAuraRing);
      rig.demonAuraRing = null;
    }
    rig.sailMeshes.length = 0;
    rig.sailYards.length = 0;
    rig.pennantMesh = null;
    rig.smokestacks.length = 0;
    for (const lh of rig.lanternHalos) {
      lh.mat.dispose();
    }
    rig.lanternHalos.length = 0;
    rig.serpentSegments.length = 0;
    rig.serpentBaseZ.length = 0;
    rig.serpentBaseY.length = 0;
    rig.hullPivot.scale.setScalar(1.0);
    rig.braceRing.scale.setScalar(1.0);
    rig.hpSprite.position.set(0, 34, 0);
    rig.lastShipClass = ship.shipClass;
    rig.lastKind = ship.kind;
    rig.lastIsBoss = Boolean(ship.isBoss);
    rig.isSeaSerpent = Boolean(ship.isSeaSerpent);

    if (rig.isSeaSerpent) {
      this.buildSeaSerpentGeometry(rig);
      return;
    }

    const isDemon = ship.kind === 'demon';
    const isBoss = Boolean(ship.isBoss);
    const isPirate = ship.kind === 'pirate';
    const shipClass: ShipClassId = ship.shipClass || 'sloop';

    // Update trim & flag base color
    if (isDemon) {
      rig.hullTrimMat.color.setHex(0x8e3dff);
      rig.flagMat.color.setHex(0x4bf2ff);
    } else {
      rig.hullTrimMat.color.set(ship.color);
      rig.flagMat.color.set(ship.color);
    }

    const isIron = (shipClass === 'ironclad' || shipClass === 'dragon_dreadnought') && !isDemon;
    const isDreadnought = shipClass === 'dragon_dreadnought' && !isDemon;
    const usesJunkSail =
      shipClass === 'junk' ||
      shipClass === 'treasure' ||
      shipClass === 'dragon_dreadnought' ||
      isDemon ||
      ship.kind === 'merchant';

    const woodHullColor =
      shipClass === 'treasure'
        ? 0xa34c38
        : shipClass === 'crimson_frigate'
          ? 0x8e2420
          : shipClass === 'caravel'
            ? 0xa87648
            : shipClass === 'brigantine'
              ? 0x6f4a2e
              : shipClass === 'merchant_galleon'
                ? 0x8c5c34
                : 0x9c6e44;

    const hullMat = new THREE.MeshStandardMaterial(
      isDemon
        ? {
            color: 0x2a1d3d,
            map: this.texPack.woodPlankMap,
            bumpMap: this.texPack.woodPlankBump,
            bumpScale: 0.45,
            emissive: 0x170829,
            emissiveIntensity: 0.45,
            roughness: 0.72,
            metalness: 0.25,
          }
        : isIron
          ? {
              color: isDreadnought ? 0x3a3546 : 0x7b8590,
              map: this.texPack.ironPlateMap,
              bumpMap: this.texPack.ironPlateBump,
              bumpScale: 0.5,
              roughness: isDreadnought ? 0.34 : 0.38,
              metalness: isDreadnought ? 0.74 : 0.68,
            }
          : {
              color: woodHullColor,
              map: this.texPack.woodPlankMap,
              bumpMap: this.texPack.woodPlankBump,
              bumpScale: 0.45,
              roughness: 0.82,
              metalness: 0.04,
            }
    );
    const deckMat = new THREE.MeshStandardMaterial(
      isIron
        ? {
            color: isDreadnought ? 0x4b3f4e : 0x707984,
            map: this.texPack.ironPlateMap,
            bumpMap: this.texPack.ironPlateBump,
            bumpScale: 0.35,
            roughness: 0.46,
            metalness: 0.48,
          }
        : {
            color: isDemon ? 0x3f2e54 : 0xc69b6b,
            map: this.texPack.woodPlankMap,
            bumpMap: this.texPack.woodPlankBump,
            bumpScale: 0.45,
            roughness: 0.82,
            metalness: 0.05,
          }
    );
    const mastMat = new THREE.MeshStandardMaterial({
      color: isDemon ? 0x241934 : isDreadnought ? 0x2c242e : isIron ? 0x3b4148 : 0x4a2d15,
      roughness: 0.85,
      metalness: isIron ? 0.55 : 0.05,
    });
    const riggingMat = new THREE.MeshStandardMaterial({
      color: isDemon ? 0x42355c : 0x3a2e22,
      roughness: 0.94,
      metalness: 0.04,
    });
    const gunportMat = new THREE.MeshStandardMaterial({
      color: 0x171412,
      roughness: 0.9,
      metalness: 0.2,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: isDemon ? 0x56f0ff : 0xf0be49,
      emissive: isDemon ? 0x218c9e : 0x523707,
      emissiveIntensity: 0.4,
      metalness: 0.82,
      roughness: 0.25,
    });
    const cannonMat = new THREE.MeshStandardMaterial({
      color:
        shipClass === 'treasure' || shipClass === 'skiff' || shipClass === 'dragon_dreadnought'
          ? 0xc4943a
          : 0x2c3136,
      metalness: 0.82,
      roughness: 0.32,
    });

    const sailColor = isDemon
      ? 0x4e3970
      : isPirate
        ? 0x463d3f
        : shipClass === 'dragon_dreadnought'
          ? 0xd44b3e
          : shipClass === 'crimson_frigate'
            ? 0xe85a4a
            : shipClass === 'treasure'
              ? 0xe26952
              : shipClass === 'merchant_galleon'
                ? 0xfff2d6
                : shipClass === 'junk'
                  ? 0xf0c27b
                  : shipClass === 'caravel'
                    ? 0xfff8ea
                    : 0xffffff;
    const sailMat = new THREE.MeshStandardMaterial({
      color: sailColor,
      map: usesJunkSail ? this.texPack.junkSailMap : this.texPack.canvasSailMap,
      emissive: isDemon ? 0x245d7a : 0x000000,
      emissiveIntensity: isDemon ? 0.42 : 0,
      roughness: 0.82,
      side: THREE.DoubleSide,
      transparent: isDemon,
      opacity: isDemon ? 0.86 : 1.0,
    });

    const hp = rig.hullPivot;

    // Helper to add a slender taut rope/cable between two local hull points
    const ropeUp = new THREE.Vector3(0, 1, 0);
    const addRopeSegment = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, radius = 0.08) => {
      const dx = bx - ax;
      const dy = by - ay;
      const dz = bz - az;
      const len = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (len < 0.05) return;
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 5), riggingMat);
      rope.position.set((ax + bx) * 0.5, (ay + by) * 0.5, (az + bz) * 0.5);
      const dir = new THREE.Vector3(dx / len, dy / len, dz / len);
      rope.quaternion.setFromUnitVectors(ropeUp, dir);
      hp.add(rope);
    };

    // Helper to add port/starboard gunwale railings, stern transom rail, standing rigging shrouds & forestay
    const addMaritimeRiggingAndRails = (opts: {
      halfW: number;
      deckY: number;
      railStartZ: number;
      railEndZ: number;
      transomZ: number;
      transomY: number;
      transomW: number;
      mainMastZ: number;
      mainMastTopY: number;
      foreStayMastZ: number;
      foreStayMastY: number;
      bowspritTipY: number;
      bowspritTipZ: number;
      addBowsprit?: { baseY: number; baseZ: number; length: number; tilt: number };
    }) => {
      const railLen = opts.railEndZ - opts.railStartZ;
      const railMidZ = (opts.railStartZ + opts.railEndZ) * 0.5;
      const railH = 0.78;
      const stanchionCount = Math.max(4, Math.round(railLen / 3.2));

      // Port & starboard gunwale top rails + vertical stanchions
      for (const side of [-1, 1]) {
        const rx = side * (opts.halfW - 0.14);
        const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, railLen), mastMat);
        topRail.position.set(rx, opts.deckY + railH, railMidZ);
        hp.add(topRail);

        for (let s = 0; s <= stanchionCount; s++) {
          const sz = opts.railStartZ + (s / stanchionCount) * railLen;
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, railH, 0.18), mastMat);
          post.position.set(rx, opts.deckY + railH * 0.5, sz);
          hp.add(post);
        }

        // Standing rigging shrouds connecting mainmast top to port & starboard gunwales
        addRopeSegment(0, opts.mainMastTopY, opts.mainMastZ, rx, opts.deckY + 0.6, opts.mainMastZ - 1.35, 0.08);
        addRopeSegment(0, opts.mainMastTopY, opts.mainMastZ, rx, opts.deckY + 0.6, opts.mainMastZ + 1.15, 0.08);
      }

      // Decorative stern transom rail & posts
      const transomRail = new THREE.Mesh(new THREE.BoxGeometry(opts.transomW, 0.26, 0.26), goldMat);
      transomRail.position.set(0, opts.transomY + 0.9, opts.transomZ);
      hp.add(transomRail);
      const tPosts = 5;
      for (let tp = 0; tp < tPosts; tp++) {
        const tx = -opts.transomW * 0.46 + (tp / (tPosts - 1)) * (opts.transomW * 0.92);
        const tPost = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.9, 5), mastMat);
        tPost.position.set(tx, opts.transomY + 0.45, opts.transomZ);
        hp.add(tPost);
      }

      // Optional angled wooden bowsprit projecting forward (+Z)
      if (opts.addBowsprit) {
        const bs = opts.addBowsprit;
        const spar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.36, bs.length, 6), mastMat);
        spar.rotation.x = bs.tilt;
        spar.position.set(0, bs.baseY, bs.baseZ);
        spar.castShadow = true;
        hp.add(spar);
      }

      // Forestay cable connecting bowsprit tip up to fore/main mast top
      addRopeSegment(0, opts.bowspritTipY, opts.bowspritTipZ, 0, opts.foreStayMastY, opts.foreStayMastZ, 0.075);
    };

    // Helper to add broadside cannons & recessed gunport frames per side
    const addBroadsides = (countPerSide: number, xOut: number, yPos: number, zSpan: number, radius = 0.34) => {
      for (let i = 0; i < countPerSide; i++) {
        const t = countPerSide === 1 ? 0.5 : i / (countPerSide - 1);
        const zOff = -zSpan * 0.5 + t * zSpan;
        for (const side of [-1, 1]) {
          const portFrame = new THREE.Mesh(new THREE.BoxGeometry(0.28, radius * 2.7, radius * 2.9), gunportMat);
          portFrame.position.set(side * (xOut - 0.55), yPos, zOff);
          hp.add(portFrame);

          const barrel = new THREE.Mesh(
            new THREE.CylinderGeometry(radius * 0.82, radius, 2.45, 7),
            cannonMat
          );
          barrel.rotation.z = Math.PI / 2;
          barrel.position.set(side * xOut, yPos, zOff);
          hp.add(barrel);
        }
      }
    };

    // Helper to add square/battened mast + yard + sail
    const addRiggedMast = (
      zPos: number,
      mastH: number,
      sailW: number,
      sailH: number,
      sailY: number,
      battened: boolean
    ) => {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.64, mastH, 8), mastMat);
      mast.position.set(0, mastH * 0.5 + 3.6, zPos);
      mast.castShadow = true;
      hp.add(mast);

      const yardGroup = new THREE.Group();
      yardGroup.position.set(0, sailY, zPos);

      const topYard = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, sailW + 1.6, 6), mastMat);
      topYard.rotation.z = Math.PI / 2;
      topYard.position.y = sailH * 0.5;
      yardGroup.add(topYard);

      const sailMesh = new THREE.Mesh(createBillowedSailGeometry(sailW, sailH, battened ? 1.45 : 1.95), sailMat);
      sailMesh.castShadow = true;

      if (battened) {
        // Horizontal bamboo ribs across battened Chinese junk / treasure ship sails
        const ribMat = new THREE.MeshStandardMaterial({ color: isDemon ? 0x56f0ff : 0x6e4720, roughness: 0.85 });
        const ribCount = 4;
        for (let r = 0; r < ribCount; r++) {
          const ry = -sailH * 0.36 + (r / (ribCount - 1)) * (sailH * 0.72);
          const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, sailW + 0.6, 5), ribMat);
          rib.rotation.z = Math.PI / 2;
          rib.position.set(0, ry, 1.15);
          sailMesh.add(rib);
        }
      }

      yardGroup.add(sailMesh);
      rig.sailMeshes.push(sailMesh);
      rig.sailYards.push(yardGroup);
      hp.add(yardGroup);
    };

    if (shipClass === 'skiff') {
      // 1. SKIFF (輕型小帆船): Nimble compact hull, 1 mast with agile lugsail, open deck, 2 brass swivel cannons/side
      const hull = new THREE.Mesh(new THREE.BoxGeometry(6.2, 3.2, 13.6), hullMat);
      hull.position.y = 1.65;
      hull.castShadow = true;
      hull.receiveShadow = true;
      hp.add(hull);

      const bow = new THREE.Mesh(new THREE.ConeGeometry(4.4, 5.6, 4), hullMat);
      bow.rotation.set(Math.PI / 2, Math.PI / 4, 0);
      bow.position.set(0, 1.75, 9.2);
      bow.scale.set(1, 1, 0.55);
      bow.castShadow = true;
      hp.add(bow);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.7, 13.9), rig.hullTrimMat);
      trim.position.y = 3.1;
      hp.add(trim);

      const deck = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.35, 13.0), deckMat);
      deck.position.y = 3.35;
      hp.add(deck);

      // Compact tiller bench at stern
      const bench = new THREE.Mesh(new THREE.BoxGeometry(5.4, 1.2, 2.6), hullMat);
      bench.position.set(0, 4.0, -5.0);
      hp.add(bench);

      addBroadsides(2, 3.4, 3.5, 5.2, 0.28);

      // Single tilted agile lugsail
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.52, 17.5, 8), mastMat);
      mast.position.set(0, 11.5, 1.0);
      mast.castShadow = true;
      hp.add(mast);

      const yardGroup = new THREE.Group();
      yardGroup.position.set(0, 11.8, 1.0);
      const lugYard = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 10.5, 6), mastMat);
      lugYard.rotation.z = Math.PI / 2 + 0.16;
      lugYard.position.y = 4.4;
      yardGroup.add(lugYard);

      const lugSail = new THREE.Mesh(createBillowedSailGeometry(9.4, 8.8, 1.6), sailMat);
      lugSail.rotation.z = 0.08;
      lugSail.castShadow = true;
      yardGroup.add(lugSail);
      rig.sailMeshes.push(lugSail);
      rig.sailYards.push(yardGroup);
      hp.add(yardGroup);

      const pennant = new THREE.Mesh(createPennantGeometry(5.2, 1.8), rig.flagMat);
      pennant.position.set(0, 20.25, 1.0);
      hp.add(pennant);
      rig.pennantMesh = pennant;

      addMaritimeRiggingAndRails({
        halfW: 3.05,
        deckY: 3.45,
        railStartZ: -6.2,
        railEndZ: 6.4,
        transomZ: -6.35,
        transomY: 4.55,
        transomW: 5.4,
        mainMastZ: 1.0,
        mainMastTopY: 19.6,
        foreStayMastZ: 1.0,
        foreStayMastY: 19.2,
        bowspritTipY: 4.6,
        bowspritTipZ: 14.5,
        addBowsprit: { baseY: 3.4, baseZ: 11.2, length: 7.4, tilt: Math.PI * 0.42 },
      });

      rig.hpSprite.position.y = 25.5;
      rig.sternWakeOffset = 8.5;
      rig.bowWakeOffset = 8.2;
      rig.halfBeam = 3.1;
      rig.braceRing.scale.setScalar(0.82);
    } else if (shipClass === 'sloop') {
      // 2. SLOOP (單桅三角帆船): Sleek fast hull with long bowsprit, tall single mast with dramatic triangular lateen sail, 3 cannons/side
      const hull = new THREE.Mesh(new THREE.BoxGeometry(7.4, 3.9, 18.2), hullMat);
      hull.position.y = 1.85;
      hull.castShadow = true;
      hull.receiveShadow = true;
      hp.add(hull);

      const bow = new THREE.Mesh(new THREE.ConeGeometry(5.2, 8.4, 4), hullMat);
      bow.rotation.set(Math.PI / 2, Math.PI / 4, 0);
      bow.position.set(0, 2.0, 12.6);
      bow.scale.set(1, 1, 0.52);
      bow.castShadow = true;
      hp.add(bow);

      const bowsprit = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.44, 10.5, 6), mastMat);
      bowsprit.rotation.x = Math.PI * 0.41;
      bowsprit.position.set(0, 4.3, 16.5);
      hp.add(bowsprit);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.8, 18.5), rig.hullTrimMat);
      trim.position.y = 3.65;
      hp.add(trim);

      const deck = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.4, 17.6), deckMat);
      deck.position.y = 3.95;
      hp.add(deck);

      const cabin = new THREE.Mesh(new THREE.BoxGeometry(6.6, 2.4, 5.4), hullMat);
      cabin.position.set(0, 5.1, -6.2);
      cabin.castShadow = true;
      hp.add(cabin);

      addBroadsides(3, 4.0, 3.3, 8.0, 0.32);

      // Tall single mast + sweeping triangular lateen sail
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.68, 25.5, 8), mastMat);
      mast.position.set(0, 16.2, 1.2);
      mast.castShadow = true;
      hp.add(mast);

      const yardGroup = new THREE.Group();
      yardGroup.position.set(0, 15.6, 1.2);
      const lateenSpar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 21.5, 6), mastMat);
      lateenSpar.rotation.z = Math.PI * 0.28;
      lateenSpar.position.set(-1.2, 2.2, 0);
      yardGroup.add(lateenSpar);

      const lateenSail = new THREE.Mesh(createLateenSailGeometry(15.5, 17.5), sailMat);
      lateenSail.castShadow = true;
      yardGroup.add(lateenSail);
      rig.sailMeshes.push(lateenSail);
      rig.sailYards.push(yardGroup);
      hp.add(yardGroup);

      const pennant = new THREE.Mesh(createPennantGeometry(6.4, 2.2), rig.flagMat);
      pennant.position.set(0, 28.95, 1.2);
      hp.add(pennant);
      rig.pennantMesh = pennant;

      addMaritimeRiggingAndRails({
        halfW: 3.65,
        deckY: 4.05,
        railStartZ: -8.6,
        railEndZ: 8.6,
        transomZ: -8.9,
        transomY: 6.3,
        transomW: 6.5,
        mainMastZ: 1.2,
        mainMastTopY: 28.0,
        foreStayMastZ: 1.2,
        foreStayMastY: 27.6,
        bowspritTipY: 5.8,
        bowspritTipZ: 21.4,
      });

      rig.hpSprite.position.y = 33.5;
      rig.sternWakeOffset = 11.2;
      rig.bowWakeOffset = 11.4;
      rig.halfBeam = 3.7;
      rig.braceRing.scale.setScalar(0.95);
    } else if (shipClass === 'caravel') {
      // 3. CARAVEL (探險船): Twin-masted explorer with raised forecastle, sloped quarterdeck, crow's nest, fore square sail + aft lateen sail, 3 cannons/side
      const hull = new THREE.Mesh(new THREE.BoxGeometry(7.8, 4.0, 19.6), hullMat);
      hull.position.y = 1.9;
      hull.castShadow = true;
      hull.receiveShadow = true;
      hp.add(hull);

      const bow = new THREE.Mesh(new THREE.ConeGeometry(5.5, 8.2, 4), hullMat);
      bow.rotation.set(Math.PI / 2, Math.PI / 4, 0);
      bow.position.set(0, 2.15, 13.0);
      bow.scale.set(1, 1, 0.56);
      bow.castShadow = true;
      hp.add(bow);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.85, 19.9), rig.hullTrimMat);
      trim.position.y = 3.75;
      hp.add(trim);

      const deck = new THREE.Mesh(new THREE.BoxGeometry(7.3, 0.4, 19.0), deckMat);
      deck.position.y = 4.05;
      hp.add(deck);

      // Raised explorer forecastle & stern quarterdeck cabin
      const forecastle = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.5, 4.6), hullMat);
      forecastle.position.set(0, 4.8, 7.2);
      forecastle.castShadow = true;
      hp.add(forecastle);

      const quarterdeck = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.8, 6.4), hullMat);
      quarterdeck.position.set(0, 5.45, -6.5);
      quarterdeck.castShadow = true;
      hp.add(quarterdeck);

      const cabinTrim = new THREE.Mesh(new THREE.BoxGeometry(7.45, 0.42, 6.6), goldMat);
      cabinTrim.position.set(0, 6.85, -6.5);
      hp.add(cabinTrim);

      addBroadsides(3, 4.2, 3.4, 9.2, 0.32);

      // Foremast: square exploration sail + lookout crow's nest
      addRiggedMast(5.4, 19.5, 10.2, 8.8, 13.4, false);
      const crowsNest = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.85, 1.2, 8), mastMat);
      crowsNest.position.set(0, 19.4, 5.4);
      hp.add(crowsNest);

      // Aft mainmast: sweeping triangular lateen sail
      const aftMast = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.62, 22.8, 8), mastMat);
      aftMast.position.set(0, 14.9, -3.4);
      aftMast.castShadow = true;
      hp.add(aftMast);

      const lateenGroup = new THREE.Group();
      lateenGroup.position.set(0, 14.6, -3.4);
      const lateenSpar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 17.5, 6), mastMat);
      lateenSpar.rotation.z = Math.PI * 0.28;
      lateenSpar.position.set(-0.9, 1.8, 0);
      lateenGroup.add(lateenSpar);

      const aftLateen = new THREE.Mesh(createLateenSailGeometry(12.2, 13.8), sailMat);
      aftLateen.castShadow = true;
      lateenGroup.add(aftLateen);
      rig.sailMeshes.push(aftLateen);
      rig.sailYards.push(lateenGroup);
      hp.add(lateenGroup);

      const pennant = new THREE.Mesh(createPennantGeometry(6.4, 2.1), rig.flagMat);
      pennant.position.set(0, 26.3, -3.4);
      hp.add(pennant);
      rig.pennantMesh = pennant;

      addMaritimeRiggingAndRails({
        halfW: 3.85,
        deckY: 4.15,
        railStartZ: -9.3,
        railEndZ: 9.3,
        transomZ: -9.75,
        transomY: 6.9,
        transomW: 7.1,
        mainMastZ: -3.4,
        mainMastTopY: 25.6,
        foreStayMastZ: 5.4,
        foreStayMastY: 22.4,
        bowspritTipY: 6.1,
        bowspritTipZ: 19.6,
        addBowsprit: { baseY: 4.5, baseZ: 15.2, length: 9.0, tilt: Math.PI * 0.41 },
      });

      rig.hpSprite.position.y = 32.5;
      rig.sternWakeOffset = 11.8;
      rig.bowWakeOffset = 12.2;
      rig.halfBeam = 3.9;
      rig.braceRing.scale.setScalar(0.98);
    } else if (shipClass === 'brigantine') {
      // 4. BRIGANTINE (雙桅艦): Sleek twin-masted fast warship with double-tiered square sails, clipper bow, raised helm deck, 5 cannons/side
      const hull = new THREE.Mesh(new THREE.BoxGeometry(8.4, 4.3, 21.8), hullMat);
      hull.position.y = 2.0;
      hull.castShadow = true;
      hull.receiveShadow = true;
      hp.add(hull);

      const bow = new THREE.Mesh(new THREE.ConeGeometry(5.9, 9.6, 4), hullMat);
      bow.rotation.set(Math.PI / 2, Math.PI / 4, 0);
      bow.position.set(0, 2.25, 14.5);
      bow.scale.set(1, 0.96, 0.56);
      bow.castShadow = true;
      hp.add(bow);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.9, 22.1), rig.hullTrimMat);
      trim.position.y = 3.95;
      hp.add(trim);

      const goldStripe = new THREE.Mesh(new THREE.BoxGeometry(8.65, 0.32, 21.9), goldMat);
      goldStripe.position.y = 2.85;
      hp.add(goldStripe);

      const deck = new THREE.Mesh(new THREE.BoxGeometry(7.9, 0.42, 21.2), deckMat);
      deck.position.y = 4.28;
      hp.add(deck);

      // Sleek elevated stern helm deck
      const helmDeck = new THREE.Mesh(new THREE.BoxGeometry(7.8, 2.3, 6.2), hullMat);
      helmDeck.position.set(0, 5.45, -7.6);
      helmDeck.castShadow = true;
      hp.add(helmDeck);

      addBroadsides(5, 4.5, 3.5, 13.0, 0.35);

      // 2 Tall square-rigged warship masts with upper topsails
      addRiggedMast(6.2, 22.5, 11.4, 8.6, 12.6, false);
      addRiggedMast(-3.8, 25.5, 13.0, 9.6, 13.8, false);

      // Upper topsails on both masts for unmistakable brigantine silhouette
      const addTopsail = (zPos: number, yPos: number, w: number, h: number) => {
        const tg = new THREE.Group();
        tg.position.set(0, yPos, zPos);
        const ty = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, w + 1.2, 6), mastMat);
        ty.rotation.z = Math.PI / 2;
        ty.position.y = h * 0.5;
        tg.add(ty);
        const ts = new THREE.Mesh(createBillowedSailGeometry(w, h, 1.45), sailMat);
        ts.castShadow = true;
        tg.add(ts);
        rig.sailMeshes.push(ts);
        rig.sailYards.push(tg);
        hp.add(tg);
      };
      addTopsail(6.2, 20.6, 8.2, 5.6);
      addTopsail(-3.8, 22.8, 9.2, 6.2);

      const pennant = new THREE.Mesh(createPennantGeometry(7.2, 2.3), rig.flagMat);
      pennant.position.set(0, 29.1, -3.8);
      hp.add(pennant);
      rig.pennantMesh = pennant;

      addMaritimeRiggingAndRails({
        halfW: 4.15,
        deckY: 4.4,
        railStartZ: -10.5,
        railEndZ: 10.4,
        transomZ: -10.8,
        transomY: 6.65,
        transomW: 7.7,
        mainMastZ: -3.8,
        mainMastTopY: 28.4,
        foreStayMastZ: 6.2,
        foreStayMastY: 25.4,
        bowspritTipY: 6.6,
        bowspritTipZ: 22.6,
        addBowsprit: { baseY: 4.8, baseZ: 17.6, length: 10.6, tilt: Math.PI * 0.40 },
      });

      rig.hpSprite.position.y = 35.0;
      rig.sternWakeOffset = 13.0;
      rig.bowWakeOffset = 13.8;
      rig.halfBeam = 4.2;
      rig.braceRing.scale.setScalar(1.08);
    } else if (shipClass === 'junk') {
      // 3. JUNK (福船): Iconic high-stern Chinese/Shuntian hull with upturned bow/poop deck, 3 battened junk masts, stern lanterns, 4 cannons/side
      const hull = new THREE.Mesh(new THREE.BoxGeometry(8.8, 4.5, 20.5), hullMat);
      hull.position.y = 2.1;
      hull.castShadow = true;
      hull.receiveShadow = true;
      hp.add(hull);

      // Upturned flat horseshoe Chinese junk bow (昂首方艏)
      const junkBow = new THREE.Mesh(new THREE.BoxGeometry(7.2, 4.2, 5.8), hullMat);
      junkBow.position.set(0, 3.2, 11.8);
      junkBow.rotation.x = -0.32;
      junkBow.castShadow = true;
      hp.add(junkBow);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.95, 20.8), rig.hullTrimMat);
      trim.position.y = 4.1;
      hp.add(trim);

      const deck = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.45, 19.8), deckMat);
      deck.position.y = 4.4;
      hp.add(deck);

      // High upturned stern poop deck castle
      const sternLower = new THREE.Mesh(new THREE.BoxGeometry(8.2, 3.6, 7.2), hullMat);
      sternLower.position.set(0, 6.2, -6.8);
      sternLower.castShadow = true;
      hp.add(sternLower);

      const sternUpper = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.8, 5.2), rig.hullTrimMat);
      sternUpper.position.set(0, 9.2, -7.8);
      sternUpper.castShadow = true;
      hp.add(sternUpper);

      const sternRoof = new THREE.Mesh(new THREE.ConeGeometry(6.2, 2.6, 4), goldMat);
      sternRoof.position.set(0, 11.6, -7.8);
      sternRoof.rotation.y = Math.PI / 4;
      hp.add(sternRoof);

      // Glowing stern lanterns
      const lanternMat = new THREE.MeshBasicMaterial({ color: isDemon ? 0x67f7ff : 0xff9436 });
      for (const side of [-3.2, 3.2]) {
        const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.75, 8, 8), lanternMat);
        lantern.position.set(side, 9.6, -10.8);
        hp.add(lantern);
      }

      addBroadsides(4, 4.7, 3.5, 11.0, 0.35);

      // 3 Masts with battened junk sails (fore, main, mizzen)
      addRiggedMast(7.2, 17.5, 9.6, 8.2, 12.0, true);
      addRiggedMast(0.8, 24.5, 13.4, 11.4, 15.0, true);
      addRiggedMast(-6.6, 16.0, 8.4, 7.2, 14.2, true);

      const pennant = new THREE.Mesh(createPennantGeometry(7.2, 2.4), rig.flagMat);
      pennant.position.set(0, 28.1, 0.8);
      hp.add(pennant);
      rig.pennantMesh = pennant;

      addMaritimeRiggingAndRails({
        halfW: 4.35,
        deckY: 4.55,
        railStartZ: -9.8,
        railEndZ: 9.8,
        transomZ: -10.35,
        transomY: 10.45,
        transomW: 7.2,
        mainMastZ: 0.8,
        mainMastTopY: 27.4,
        foreStayMastZ: 7.2,
        foreStayMastY: 20.5,
        bowspritTipY: 6.1,
        bowspritTipZ: 18.8,
        addBowsprit: { baseY: 4.8, baseZ: 15.2, length: 8.2, tilt: Math.PI * 0.42 },
      });

      rig.hpSprite.position.y = 33.8;
      rig.sternWakeOffset = 12.4;
      rig.bowWakeOffset = 12.6;
      rig.halfBeam = 4.4;
      rig.braceRing.scale.setScalar(1.06);
    } else if (shipClass === 'ironclad') {
      // 4. IRONCLAD (鐵殼船): Dark riveted iron-plated hull, armored casemate, twin smokestacks with puffs, reinforced ram bow, 2 armored masts, 5 heavy cannons/side
      const hull = new THREE.Mesh(new THREE.BoxGeometry(9.4, 4.6, 22.0), hullMat);
      hull.position.y = 2.1;
      hull.castShadow = true;
      hull.receiveShadow = true;
      hp.add(hull);

      // Reinforced ironclad ram bow protruding underwater/waterline
      const ramBow = new THREE.Mesh(new THREE.ConeGeometry(6.2, 8.8, 4), hullMat);
      ramBow.rotation.set(Math.PI / 2, Math.PI / 4, 0);
      ramBow.position.set(0, 1.8, 14.2);
      ramBow.scale.set(1, 0.92, 0.58);
      ramBow.castShadow = true;
      hp.add(ramBow);

      const brassRamSpur = new THREE.Mesh(new THREE.ConeGeometry(1.6, 4.8, 6), goldMat);
      brassRamSpur.rotation.x = Math.PI / 2;
      brassRamSpur.position.set(0, 1.1, 18.2);
      hp.add(brassRamSpur);

      // Captain accent armor belt
      const armorBelt = new THREE.Mesh(new THREE.BoxGeometry(9.8, 1.0, 22.2), rig.hullTrimMat);
      armorBelt.position.y = 3.8;
      hp.add(armorBelt);

      const deck = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.4, 21.2), deckMat);
      deck.position.y = 4.5;
      hp.add(deck);

      // Sloped armored casemate superstructure
      const casemate = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 6.8, 3.8, 4), hullMat);
      casemate.rotation.y = Math.PI / 4;
      casemate.scale.set(1.0, 1.0, 1.85);
      casemate.position.set(0, 6.4, -0.5);
      casemate.castShadow = true;
      hp.add(casemate);

      // Armored pilot house
      const bridge = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.8, 2.4, 8), hullMat);
      bridge.position.set(0, 9.2, 3.4);
      hp.add(bridge);

      // Twin smokestacks / exhaust vents
      const stackMat = new THREE.MeshStandardMaterial({ color: 0x20242a, metalness: 0.75, roughness: 0.35 });
      for (const side of [-1.8, 1.8]) {
        const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.05, 8.8, 10), stackMat);
        stack.position.set(side, 11.4, -1.2);
        stack.castShadow = true;
        hp.add(stack);

        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 1.1, 10), rig.hullTrimMat);
        band.position.set(side, 14.2, -1.2);
        hp.add(band);

        rig.smokestacks.push(new THREE.Vector3(side, 16.0, -1.2));
      }

      addBroadsides(5, 5.1, 3.6, 13.6, 0.42);

      // 2 Armored auxiliary masts
      addRiggedMast(6.8, 18.5, 10.6, 8.4, 13.2, false);
      addRiggedMast(-6.8, 20.5, 11.6, 9.2, 14.2, false);

      const pennant = new THREE.Mesh(createPennantGeometry(6.8, 2.3), rig.flagMat);
      pennant.position.set(0, 24.1, -6.8);
      hp.add(pennant);
      rig.pennantMesh = pennant;

      addMaritimeRiggingAndRails({
        halfW: 4.65,
        deckY: 4.65,
        railStartZ: -10.5,
        railEndZ: 10.4,
        transomZ: -10.85,
        transomY: 4.95,
        transomW: 8.8,
        mainMastZ: -6.8,
        mainMastTopY: 23.4,
        foreStayMastZ: 6.8,
        foreStayMastY: 21.4,
        bowspritTipY: 5.5,
        bowspritTipZ: 19.6,
        addBowsprit: { baseY: 4.3, baseZ: 16.0, length: 8.2, tilt: Math.PI * 0.43 },
      });

      rig.hpSprite.position.y = 31.5;
      rig.sternWakeOffset = 13.2;
      rig.bowWakeOffset = 14.0;
      rig.halfBeam = 4.7;
      rig.braceRing.scale.setScalar(1.14);
    } else if (shipClass === 'merchant_galleon') {
      // 7. MERCHANT GALLEON (萬商巨輪): Broad-beamed high-freeboard trade galleon, towering multi-window stern castle, deck cargo crates, 3 square masts + main topsail, 5 cannons/side
      const hull = new THREE.Mesh(new THREE.BoxGeometry(11.2, 5.6, 25.4), hullMat);
      hull.position.y = 2.55;
      hull.castShadow = true;
      hull.receiveShadow = true;
      hp.add(hull);

      const bow = new THREE.Mesh(new THREE.ConeGeometry(7.6, 9.2, 4), hullMat);
      bow.rotation.set(Math.PI / 2, Math.PI / 4, 0);
      bow.position.set(0, 2.95, 16.0);
      bow.scale.set(1.04, 0.96, 0.62);
      bow.castShadow = true;
      hp.add(bow);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(11.6, 1.05, 25.8), rig.hullTrimMat);
      trim.position.y = 5.0;
      hp.add(trim);

      const goldBelt = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.45, 25.6), goldMat);
      goldBelt.position.y = 3.65;
      hp.add(goldBelt);

      const deck = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.48, 24.6), deckMat);
      deck.position.y = 5.42;
      hp.add(deck);

      // High forecastle & stacked merchant cargo crates midships
      const forecastle = new THREE.Mesh(new THREE.BoxGeometry(9.6, 2.6, 5.4), hullMat);
      forecastle.position.set(0, 6.8, 9.6);
      forecastle.castShadow = true;
      hp.add(forecastle);

      const crateMat = new THREE.MeshStandardMaterial({ color: 0xb8864b, roughness: 0.86, metalness: 0.04 });
      for (const [cx, cz, cw, ch] of [
        [-2.4, 3.8, 2.2, 1.5],
        [2.5, 3.5, 2.4, 1.6],
        [-2.2, -2.4, 2.0, 1.4],
        [2.3, -2.0, 2.3, 1.5],
      ] as [number, number, number, number][]) {
        const crate = new THREE.Mesh(new THREE.BoxGeometry(cw, ch, cw), crateMat);
        crate.position.set(cx, 5.65 + ch * 0.5, cz);
        crate.castShadow = true;
        hp.add(crate);
      }

      // Tall ornate multi-tier stern galleon castle with gold galleries & glowing stern cabin windows
      const castleLower = new THREE.Mesh(new THREE.BoxGeometry(10.4, 3.8, 8.2), hullMat);
      castleLower.position.set(0, 7.45, -8.4);
      castleLower.castShadow = true;
      hp.add(castleLower);

      const castleUpper = new THREE.Mesh(new THREE.BoxGeometry(9.2, 3.0, 6.2), rig.hullTrimMat);
      castleUpper.position.set(0, 10.75, -9.3);
      castleUpper.castShadow = true;
      hp.add(castleUpper);

      const galleryRail = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.55, 6.6), goldMat);
      galleryRail.position.set(0, 12.2, -9.3);
      hp.add(galleryRail);

      const winMat = new THREE.MeshBasicMaterial({ color: isDemon ? 0x67f7ff : 0xffd275 });
      for (const wx of [-3.2, -1.1, 1.1, 3.2]) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.45, 0.3), winMat);
        win.position.set(wx, 10.4, -12.45);
        hp.add(win);
      }
      for (const lx of [-3.6, 3.6]) {
        const sideLantern = new THREE.Mesh(new THREE.SphereGeometry(0.7, 8, 8), winMat);
        sideLantern.position.set(lx, 12.6, -12.6);
        hp.add(sideLantern);
      }

      addBroadsides(5, 5.9, 4.0, 15.0, 0.38);

      // 3 Tall square-rigged masts + main topsail
      addRiggedMast(8.4, 21.5, 11.4, 9.2, 14.5, false);
      addRiggedMast(0.6, 28.0, 14.8, 11.6, 16.4, false);
      addRiggedMast(-7.6, 20.5, 10.2, 8.2, 17.6, false);

      const mainTopGroup = new THREE.Group();
      mainTopGroup.position.set(0, 25.4, 0.6);
      const mainTopYard = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 11.2, 6), mastMat);
      mainTopYard.rotation.z = Math.PI / 2;
      mainTopYard.position.y = 3.2;
      mainTopGroup.add(mainTopYard);
      const mainTopSail = new THREE.Mesh(createBillowedSailGeometry(10.0, 6.4, 1.5), sailMat);
      mainTopSail.castShadow = true;
      mainTopGroup.add(mainTopSail);
      rig.sailMeshes.push(mainTopSail);
      rig.sailYards.push(mainTopGroup);
      hp.add(mainTopGroup);

      const pennant = new THREE.Mesh(createPennantGeometry(8.0, 2.6), rig.flagMat);
      pennant.position.set(0, 31.6, 0.6);
      hp.add(pennant);
      rig.pennantMesh = pennant;

      addMaritimeRiggingAndRails({
        halfW: 5.55,
        deckY: 5.55,
        railStartZ: -12.2,
        railEndZ: 12.2,
        transomZ: -12.6,
        transomY: 12.2,
        transomW: 9.2,
        mainMastZ: 0.6,
        mainMastTopY: 30.8,
        foreStayMastZ: 8.4,
        foreStayMastY: 24.4,
        bowspritTipY: 8.2,
        bowspritTipZ: 23.4,
        addBowsprit: { baseY: 6.2, baseZ: 18.6, length: 9.8, tilt: Math.PI * 0.40 },
      });

      rig.hpSprite.position.y = 38.0;
      rig.sternWakeOffset = 14.8;
      rig.bowWakeOffset = 15.6;
      rig.halfBeam = 5.6;
      rig.braceRing.scale.setScalar(1.28);
    } else if (shipClass === 'crimson_frigate') {
      // 8. CRIMSON FRIGATE (赤焰砲艦): Sleek 3-masted crimson-lacquered heavy fire-frigate with flame-brass beakhead, furnace braziers, gold stern rails, 6 cannons/side
      const hull = new THREE.Mesh(new THREE.BoxGeometry(9.6, 4.9, 25.2), hullMat);
      hull.position.y = 2.25;
      hull.castShadow = true;
      hull.receiveShadow = true;
      hp.add(hull);

      const bow = new THREE.Mesh(new THREE.ConeGeometry(6.6, 10.2, 4), hullMat);
      bow.rotation.set(Math.PI / 2, Math.PI / 4, 0);
      bow.position.set(0, 2.55, 16.4);
      bow.scale.set(0.98, 0.94, 0.58);
      bow.castShadow = true;
      hp.add(bow);

      // Flame-brass reinforced beakhead prow
      const beakSpur = new THREE.Mesh(new THREE.ConeGeometry(1.4, 5.2, 6), goldMat);
      beakSpur.rotation.x = Math.PI / 2 - 0.14;
      beakSpur.position.set(0, 3.6, 20.4);
      hp.add(beakSpur);

      const gunmetalStrake = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.95, 25.5), cannonMat);
      gunmetalStrake.position.y = 4.35;
      hp.add(gunmetalStrake);

      const crimsonTrim = new THREE.Mesh(new THREE.BoxGeometry(9.9, 0.55, 25.4), goldMat);
      crimsonTrim.position.y = 3.25;
      hp.add(crimsonTrim);

      const deck = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.44, 24.4), deckMat);
      deck.position.y = 4.78;
      hp.add(deck);

      // Elevated stern gun-deck with ornate gold railing
      const sternDeck = new THREE.Mesh(new THREE.BoxGeometry(8.8, 3.1, 7.4), hullMat);
      sternDeck.position.set(0, 6.4, -8.8);
      sternDeck.castShadow = true;
      hp.add(sternDeck);

      const sternGoldCrown = new THREE.Mesh(new THREE.BoxGeometry(9.1, 0.52, 7.6), goldMat);
      sternGoldCrown.position.set(0, 8.0, -8.8);
      hp.add(sternGoldCrown);

      // Twin midship fire-furnace vents (for fiery broadside identity & subtle smoke)
      const furnaceMat = new THREE.MeshStandardMaterial({
        color: 0x261d1c,
        emissive: isDemon ? 0x24b8ff : 0xc23812,
        emissiveIntensity: 0.55,
        metalness: 0.72,
        roughness: 0.36,
      });
      for (const side of [-2.4, 2.4]) {
        const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.88, 3.8, 8), furnaceMat);
        vent.position.set(side, 6.8, -3.6);
        vent.castShadow = true;
        hp.add(vent);

        const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.55, 8), goldMat);
        collar.position.set(side, 8.3, -3.6);
        hp.add(collar);

        rig.smokestacks.push(new THREE.Vector3(side, 9.0, -3.6));
      }

      // 6 Heavy cannons per side
      addBroadsides(6, 5.15, 3.8, 16.0, 0.4);

      // 3 Raked warship masts + main topsail
      addRiggedMast(8.2, 22.0, 11.4, 9.0, 14.2, false);
      addRiggedMast(0.4, 27.5, 14.2, 11.0, 15.8, false);
      addRiggedMast(-7.8, 20.5, 10.2, 8.4, 16.2, false);

      const frigateTopGroup = new THREE.Group();
      frigateTopGroup.position.set(0, 24.4, 0.4);
      const frigateTopYard = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 10.6, 6), mastMat);
      frigateTopYard.rotation.z = Math.PI / 2;
      frigateTopYard.position.y = 3.0;
      frigateTopGroup.add(frigateTopYard);
      const frigateTopSail = new THREE.Mesh(createBillowedSailGeometry(9.6, 6.0, 1.5), sailMat);
      frigateTopSail.castShadow = true;
      frigateTopGroup.add(frigateTopSail);
      rig.sailMeshes.push(frigateTopSail);
      rig.sailYards.push(frigateTopGroup);
      hp.add(frigateTopGroup);

      const pennant = new THREE.Mesh(createPennantGeometry(8.2, 2.6), rig.flagMat);
      pennant.position.set(0, 31.1, 0.4);
      hp.add(pennant);
      rig.pennantMesh = pennant;

      addMaritimeRiggingAndRails({
        halfW: 4.75,
        deckY: 4.92,
        railStartZ: -12.1,
        railEndZ: 12.1,
        transomZ: -12.55,
        transomY: 8.15,
        transomW: 8.8,
        mainMastZ: 0.4,
        mainMastTopY: 30.2,
        foreStayMastZ: 8.2,
        foreStayMastY: 24.8,
        bowspritTipY: 7.4,
        bowspritTipZ: 24.6,
        addBowsprit: { baseY: 5.5, baseZ: 19.2, length: 11.2, tilt: Math.PI * 0.41 },
      });

      rig.hpSprite.position.y = 37.5;
      rig.sternWakeOffset = 14.6;
      rig.bowWakeOffset = 15.8;
      rig.halfBeam = 4.8;
      rig.braceRing.scale.setScalar(1.22);
    } else if (shipClass === 'treasure') {
      // 9. TREASURE SHIP (九桅寶船): Grand flagship hull (~1.35x longer/wider), gilded dragon prow, multi-tier vermilion/gold 樓船 pavilion, 4+ staggered imperial battened masts, glowing paper lanterns, 6 heavy brass cannons/side
      const hull = new THREE.Mesh(new THREE.BoxGeometry(11.6, 5.4, 26.8), hullMat);
      hull.position.y = 2.45;
      hull.castShadow = true;
      hull.receiveShadow = true;
      hp.add(hull);

      const bow = new THREE.Mesh(new THREE.BoxGeometry(9.6, 4.8, 7.2), hullMat);
      bow.position.set(0, 3.8, 15.2);
      bow.rotation.x = -0.3;
      bow.castShadow = true;
      hp.add(bow);

      // Ornate gilded dragon-carved prow figurehead
      const dragonNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.5, 6.2, 8), goldMat);
      dragonNeck.position.set(0, 6.8, 18.5);
      dragonNeck.rotation.x = 0.55;
      hp.add(dragonNeck);

      const dragonHead = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.2, 3.8), goldMat);
      dragonHead.position.set(0, 9.2, 20.5);
      hp.add(dragonHead);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(12.2, 1.15, 27.2), goldMat);
      trim.position.y = 4.9;
      hp.add(trim);

      const captainTrim = new THREE.Mesh(new THREE.BoxGeometry(12.0, 0.85, 27.0), rig.hullTrimMat);
      captainTrim.position.y = 3.8;
      hp.add(captainTrim);

      const deck = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.5, 26.0), deckMat);
      deck.position.y = 5.3;
      hp.add(deck);

      // Multi-tiered vermilion & gold stern 樓船 pavilion
      const pav1 = new THREE.Mesh(new THREE.BoxGeometry(10.4, 4.0, 9.5), rig.hullTrimMat);
      pav1.position.set(0, 7.4, -8.8);
      pav1.castShadow = true;
      hp.add(pav1);

      const roof1 = new THREE.Mesh(new THREE.ConeGeometry(8.8, 2.8, 4), goldMat);
      roof1.position.set(0, 10.4, -8.8);
      roof1.rotation.y = Math.PI / 4;
      roof1.scale.set(1.05, 1, 1.0);
      hp.add(roof1);

      const pav2 = new THREE.Mesh(new THREE.BoxGeometry(8.0, 3.4, 7.0), hullMat);
      pav2.position.set(0, 12.4, -9.4);
      pav2.castShadow = true;
      hp.add(pav2);

      const roof2 = new THREE.Mesh(new THREE.ConeGeometry(7.0, 3.2, 4), goldMat);
      roof2.position.set(0, 15.4, -9.4);
      roof2.rotation.y = Math.PI / 4;
      hp.add(roof2);

      // Glowing paper lanterns hanging around the stern pavilion & prow
      const paperLanternMat = new THREE.MeshBasicMaterial({ color: isDemon ? 0x67f7ff : 0xffb648 });
      const lanternCoords: [number, number, number][] = [
        [-4.8, 9.8, -13.6],
        [4.8, 9.8, -13.6],
        [-3.8, 14.2, -12.8],
        [3.8, 14.2, -12.8],
        [-4.2, 6.2, 16.5],
        [4.2, 6.2, 16.5],
      ];
      for (const [lx, ly, lz] of lanternCoords) {
        const lMesh = new THREE.Mesh(new THREE.SphereGeometry(0.85, 8, 8), paperLanternMat);
        lMesh.position.set(lx, ly, lz);
        hp.add(lMesh);
      }

      // 6 Heavy brass cannons per side
      addBroadsides(6, 6.2, 4.1, 16.8, 0.44);

      // 4+ Staggered multi-mast battened imperial sails (5 masts: central grand + staggered side/fore/aft)
      addRiggedMast(10.8, 20.0, 11.2, 9.2, 14.0, true);
      addRiggedMast(4.2, 26.0, 14.8, 12.0, 16.8, true);
      addRiggedMast(-2.4, 29.5, 16.4, 13.6, 18.5, true);
      addRiggedMast(-9.2, 21.5, 11.6, 9.4, 18.0, true);

      // Staggered outrigger fore-mast suggesting 九桅寶船 multi-mast array
      const sideMastL = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 16.5, 7), mastMat);
      sideMastL.position.set(-3.6, 13.0, 7.6);
      hp.add(sideMastL);
      const sideMastR = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 16.5, 7), mastMat);
      sideMastR.position.set(3.6, 13.0, 7.6);
      hp.add(sideMastR);

      const pennant = new THREE.Mesh(createPennantGeometry(8.6, 3.0), rig.flagMat);
      pennant.position.set(0, 33.1, -2.4);
      hp.add(pennant);
      rig.pennantMesh = pennant;

      addMaritimeRiggingAndRails({
        halfW: 5.75,
        deckY: 5.5,
        railStartZ: -12.8,
        railEndZ: 12.8,
        transomZ: -13.45,
        transomY: 9.4,
        transomW: 10.2,
        mainMastZ: -2.4,
        mainMastTopY: 32.2,
        foreStayMastZ: 10.8,
        foreStayMastY: 23.0,
        bowspritTipY: 8.2,
        bowspritTipZ: 24.5,
        addBowsprit: { baseY: 6.5, baseZ: 20.4, length: 9.6, tilt: Math.PI * 0.42 },
      });

      rig.hpSprite.position.y = 39.5;
      rig.sternWakeOffset = 15.6;
      rig.bowWakeOffset = 16.5;
      rig.halfBeam = 5.8;
      rig.braceRing.scale.setScalar(1.38);
    } else {
      // 10. DRAGON DREADNOUGHT (龍王旗艦): Colossal obsidian-iron & imperial-gold dragon battleship, twin dragon-horn armored prow, grand double-eaved stern citadel with gold dragon railings, twin battle smokestacks, 4 towering battened war masts, 7 heavy brass cannons/side
      const hull = new THREE.Mesh(new THREE.BoxGeometry(12.8, 6.2, 30.6), hullMat);
      hull.position.y = 2.8;
      hull.castShadow = true;
      hull.receiveShadow = true;
      hp.add(hull);

      // Armored dragon-ram prow
      const bow = new THREE.Mesh(new THREE.BoxGeometry(10.4, 5.4, 8.2), hullMat);
      bow.position.set(0, 4.1, 17.6);
      bow.rotation.x = -0.26;
      bow.castShadow = true;
      hp.add(bow);

      const ramSpur = new THREE.Mesh(new THREE.ConeGeometry(2.1, 6.4, 6), goldMat);
      ramSpur.rotation.x = Math.PI / 2;
      ramSpur.position.set(0, 1.5, 22.4);
      hp.add(ramSpur);

      // Swept golden dragon-horn ribs flanking the prow
      for (const side of [-1, 1]) {
        const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.95, 7.6, 7), goldMat);
        horn.position.set(side * 4.4, 7.0, 20.6);
        horn.rotation.set(0.68, 0, -side * 0.28);
        hp.add(horn);
      }

      // Imperial gold armor belt + captain faction strake
      const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(13.4, 1.25, 31.0), goldMat);
      goldTrim.position.y = 5.55;
      hp.add(goldTrim);

      const factionBand = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.95, 30.8), rig.hullTrimMat);
      factionBand.position.y = 4.2;
      hp.add(factionBand);

      const deck = new THREE.Mesh(new THREE.BoxGeometry(12.0, 0.55, 29.8), deckMat);
      deck.position.y = 6.0;
      hp.add(deck);

      // Armored midship citadel casemate + twin battle smokestacks
      const citadelBase = new THREE.Mesh(new THREE.BoxGeometry(10.6, 3.0, 10.4), hullMat);
      citadelBase.position.set(0, 7.6, 0.4);
      citadelBase.castShadow = true;
      hp.add(citadelBase);

      const stackMat = new THREE.MeshStandardMaterial({ color: 0x1b1922, metalness: 0.78, roughness: 0.34 });
      for (const side of [-3.2, 3.2]) {
        const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 9.2, 10), stackMat);
        stack.position.set(side, 12.6, 1.2);
        stack.castShadow = true;
        hp.add(stack);

        const stackGoldBand = new THREE.Mesh(new THREE.CylinderGeometry(1.04, 1.04, 1.15, 10), goldMat);
        stackGoldBand.position.set(side, 15.6, 1.2);
        hp.add(stackGoldBand);

        rig.smokestacks.push(new THREE.Vector3(side, 17.5, 1.2));
      }

      // Grand 2-tier Dragon-King stern fortress with ornate gold dragon railings & pagoda eaves
      const sternTier1 = new THREE.Mesh(new THREE.BoxGeometry(11.8, 4.4, 10.4), hullMat);
      sternTier1.position.set(0, 8.3, -10.2);
      sternTier1.castShadow = true;
      hp.add(sternTier1);

      const sternGoldRail1 = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.7, 10.8), goldMat);
      sternGoldRail1.position.set(0, 10.6, -10.2);
      hp.add(sternGoldRail1);

      const eave1 = new THREE.Mesh(new THREE.ConeGeometry(9.8, 3.0, 4), goldMat);
      eave1.position.set(0, 12.1, -10.2);
      eave1.rotation.y = Math.PI / 4;
      eave1.scale.set(1.08, 1.0, 1.02);
      hp.add(eave1);

      const sternTier2 = new THREE.Mesh(new THREE.BoxGeometry(9.0, 3.6, 7.6), rig.hullTrimMat);
      sternTier2.position.set(0, 14.0, -10.8);
      sternTier2.castShadow = true;
      hp.add(sternTier2);

      const eave2 = new THREE.Mesh(new THREE.ConeGeometry(7.8, 3.4, 4), goldMat);
      eave2.position.set(0, 17.1, -10.8);
      eave2.rotation.y = Math.PI / 4;
      hp.add(eave2);

      // Glowing imperial stern & prow lanterns
      const imperialLanternMat = new THREE.MeshBasicMaterial({ color: isDemon ? 0x67f7ff : 0xffcc54 });
      for (const [lx, ly, lz] of [
        [-5.4, 11.2, -15.4],
        [5.4, 11.2, -15.4],
        [-4.2, 15.8, -14.6],
        [4.2, 15.8, -14.6],
      ] as [number, number, number][]) {
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.92, 8, 8), imperialLanternMat);
        orb.position.set(lx, ly, lz);
        hp.add(orb);
      }

      // 7 Heavy gold-bronze dreadnought cannons per side
      addBroadsides(7, 6.8, 4.2, 20.6, 0.46);

      // 4 Towering imperial battened war masts
      addRiggedMast(11.8, 22.5, 12.4, 10.0, 15.5, true);
      addRiggedMast(4.4, 29.0, 16.0, 13.0, 18.4, true);
      addRiggedMast(-3.2, 32.5, 17.6, 14.4, 20.2, true);
      addRiggedMast(-10.4, 24.0, 12.6, 10.2, 19.6, true);

      const pennant = new THREE.Mesh(createPennantGeometry(10.2, 3.4), rig.flagMat);
      pennant.position.set(0, 36.1, -3.2);
      hp.add(pennant);
      rig.pennantMesh = pennant;

      addMaritimeRiggingAndRails({
        halfW: 6.35,
        deckY: 6.2,
        railStartZ: -14.8,
        railEndZ: 14.8,
        transomZ: -15.4,
        transomY: 11.0,
        transomW: 11.6,
        mainMastZ: -3.2,
        mainMastTopY: 35.2,
        foreStayMastZ: 11.8,
        foreStayMastY: 25.5,
        bowspritTipY: 9.2,
        bowspritTipZ: 28.4,
        addBowsprit: { baseY: 7.4, baseZ: 23.6, length: 11.4, tilt: Math.PI * 0.42 },
      });

      rig.hpSprite.position.y = 44.0;
      rig.sternWakeOffset = 17.8;
      rig.bowWakeOffset = 19.2;
      rig.halfBeam = 6.4;
      rig.braceRing.scale.setScalar(1.54);
    }

    // Glowing stern lantern orb + silky soft-glow sprite on EVERY ship (warm amber for normal, frost cyan for demon/boss)
    const lanternColor = isDemon || isBoss ? 0x68f4ff : 0xffca68;
    const sternAnchorByClass: Record<ShipClassId, [number, number, number]> = {
      skiff: [-6.6, 5.6, 8.0],
      sloop: [-9.2, 7.2, 8.0],
      caravel: [-9.9, 7.6, 8.2],
      brigantine: [-11.0, 7.4, 8.8],
      junk: [-11.0, 10.2, 9.2],
      ironclad: [-11.2, 6.6, 9.2],
      merchant_galleon: [-13.0, 12.6, 10.0],
      crimson_frigate: [-12.8, 9.4, 9.8],
      treasure: [-14.0, 14.6, 10.4],
      dragon_dreadnought: [-15.8, 16.4, 11.8],
    };
    const [sternZ, sternY, baseSternHaloScale] = sternAnchorByClass[shipClass] ?? [-9.2, 7.2, 8.0];
    rig.sternLanternY = sternY;
    rig.sternLanternZ = sternZ;

    const sternPost = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 2.2, 6), mastMat);
    sternPost.position.set(0, sternY - 1.1, sternZ);
    hp.add(sternPost);

    const sternOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.75, 8, 8),
      new THREE.MeshBasicMaterial({ color: lanternColor })
    );
    sternOrb.position.set(0, sternY, sternZ);
    hp.add(sternOrb);

    const sternHaloScale = isBoss ? Math.max(11.0, baseSternHaloScale) : baseSternHaloScale;
    const sternHaloMat = new THREE.SpriteMaterial({
      map: this.texPack.softGlowMap,
      color: lanternColor,
      transparent: true,
      opacity: 0.25,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sternHalo = new THREE.Sprite(sternHaloMat);
    sternHalo.position.set(0, sternY, sternZ);
    sternHalo.scale.setScalar(sternHaloScale);
    hp.add(sternHalo);
    rig.lanternHalos.push({ mesh: sternHalo, mat: sternHaloMat, baseScale: sternHaloScale });

    // Demon Fleet (寒北妖船) & Northern Dreadnought Boss (isBoss)
    if (isDemon || isBoss) {
      const innerR = isBoss ? 16.5 : 10.5;
      const outerR = isBoss ? 21.2 : 13.2;
      const ringColor = isBoss ? 0x4ef6ff : 0x8b46ff;
      const demonRing = new THREE.Mesh(
        new THREE.RingGeometry(innerR, outerR, 36),
        new THREE.MeshBasicMaterial({
          color: ringColor,
          transparent: true,
          opacity: isBoss ? 0.66 : 0.52,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      demonRing.rotation.x = -Math.PI / 2;
      demonRing.position.y = 1.15;
      rig.root.add(demonRing);
      rig.demonAuraRing = demonRing;

      const spectralOrbMat = new THREE.MeshBasicMaterial({ color: 0x5ef6ff });
      for (const side of [-4.2, 4.2]) {
        const wisp = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), spectralOrbMat);
        wisp.position.set(side, 7.5, 6.0);
        hp.add(wisp);
      }

      if (isBoss) {
        // Scale Northern Dreadnought Boss hull up 1.52x & crown with glowing frost-cyan dorsal crystal spines
        rig.hullPivot.scale.setScalar(1.52);
        rig.hpSprite.position.y = rig.hpSprite.position.y * 1.48;
        rig.hpSprite.scale.set(25, 6.0, 1);
        rig.sternWakeOffset = rig.sternWakeOffset * 1.45;
        rig.bowWakeOffset = rig.bowWakeOffset * 1.45;
        rig.halfBeam = rig.halfBeam * 1.45;
        rig.braceRing.scale.multiplyScalar(1.52);

        const crystalMat = new THREE.MeshStandardMaterial({
          color: 0x86f9ff,
          emissive: 0x24d6f5,
          emissiveIntensity: 0.95,
          roughness: 0.16,
          metalness: 0.3,
        });
        const spineCoords: [number, number, number, number, number][] = [
          [0, 8.2, 11.5, 1.35, 0.42],
          [-4.4, 7.4, 5.2, 1.15, -0.25],
          [4.4, 7.4, 5.2, 1.15, 0.25],
          [-4.8, 8.0, -2.5, 1.3, -0.32],
          [4.8, 8.0, -2.5, 1.3, 0.32],
          [0, 11.6, -8.5, 1.55, -0.18],
        ];
        for (const [cx, cy, cz, sc, tilt] of spineCoords) {
          const spine = new THREE.Mesh(new THREE.ConeGeometry(1.45 * sc, 7.4 * sc, 5), crystalMat);
          spine.position.set(cx, cy, cz);
          spine.rotation.z = tilt;
          spine.rotation.x = cz > 8 ? 0.38 : -0.16;
          hp.add(spine);
        }
      } else {
        rig.hpSprite.scale.set(19, 4.5, 1);
      }
    } else {
      rig.hpSprite.scale.set(19, 4.5, 1);
    }

    // Position & mount the 3D bow figurehead anchor on the ship's prow
    const figureheadMountByClass: Record<ShipClassId, [number, number, number]> = {
      skiff: [4.1, 10.6, 0.84],
      sloop: [4.3, 14.4, 0.95],
      caravel: [4.6, 14.8, 0.98],
      brigantine: [4.8, 16.4, 1.04],
      junk: [5.2, 14.8, 1.06],
      ironclad: [5.0, 15.8, 1.1],
      merchant_galleon: [6.2, 18.6, 1.18],
      crimson_frigate: [5.6, 18.8, 1.16],
      treasure: [8.2, 21.4, 1.26],
      dragon_dreadnought: [8.6, 24.4, 1.38],
    };
    const [figY, figZ, figScale] = figureheadMountByClass[shipClass] ?? [4.3, 14.4, 0.95];
    rig.figureheadGroup.position.set(0, figY, figZ);
    rig.figureheadGroup.scale.setScalar(figScale);
    hp.add(rig.figureheadGroup);
  }

  /**
   * Builds the articulated 7-segment Emerald-Jade & Gold-Crested Sea Serpent (滄海玄蛟)
   * model inside `rig.hullPivot`, populating `rig.serpentSegments` for sinuous wave animation.
   */
  private buildSeaSerpentGeometry(rig: ShipRig): void {
    const hp = rig.hullPivot;

    const jadeScaleMat = new THREE.MeshStandardMaterial({
      color: 0x0d7a5f,
      emissive: 0x063d30,
      emissiveIntensity: 0.36,
      roughness: 0.28,
      metalness: 0.34,
    });
    const darkJadeMat = new THREE.MeshStandardMaterial({
      color: 0x064e3b,
      emissive: 0x03261d,
      emissiveIntensity: 0.28,
      roughness: 0.38,
      metalness: 0.26,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0x92400e,
      emissiveIntensity: 0.26,
      roughness: 0.24,
      metalness: 0.78,
    });
    const goldFinMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xd97706,
      emissiveIntensity: 0.45,
      roughness: 0.28,
      metalness: 0.48,
      side: THREE.DoubleSide,
    });
    const eyeMat = new THREE.MeshStandardMaterial({
      color: 0xffd54f,
      emissive: 0xffab00,
      emissiveIntensity: 1.6,
      roughness: 0.12,
      metalness: 0.1,
    });
    const fangMat = new THREE.MeshStandardMaterial({
      color: 0xfff8dc,
      roughness: 0.25,
      metalness: 0.15,
    });

    const segmentCount = 7;
    const spacing = 7.5;
    const headBaseZ = 15.0;
    const baseYs = [4.2, 3.1, 2.4, 2.1, 1.9, 1.7, 1.8];

    for (let idx = 0; idx < segmentCount; idx++) {
      const seg = new THREE.Group();
      const baseZ = headBaseZ - idx * spacing;
      const baseY = baseYs[idx];
      seg.position.set(0, baseY, baseZ);

      if (idx === 0) {
        // --- HEAD (seg 0, +Z forward) ---
        // Sculpted emerald-jade cranium
        const cranium = new THREE.Mesh(new THREE.DodecahedronGeometry(3.5, 1), jadeScaleMat);
        cranium.scale.set(1.06, 0.88, 1.32);
        cranium.castShadow = true;
        cranium.receiveShadow = true;
        seg.add(cranium);

        // Tapered upper snout thrusting along +Z
        const snout = new THREE.Mesh(new THREE.ConeGeometry(2.45, 6.2, 6), jadeScaleMat);
        snout.rotation.x = Math.PI / 2;
        snout.scale.set(1.0, 1.0, 0.72);
        snout.position.set(0, 0.22, 4.7);
        snout.castShadow = true;
        seg.add(snout);

        // Golden nasal ridge along snout
        const snoutRidge = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.55, 4.6), goldMat);
        snoutRidge.position.set(0, 1.45, 3.8);
        snoutRidge.rotation.x = 0.14;
        seg.add(snoutRidge);

        // Fierce lower jaw + golden under-chin plate + fangs
        const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.95, 5.0), darkJadeMat);
        lowerJaw.position.set(0, -1.3, 3.6);
        lowerJaw.rotation.x = 0.16;
        seg.add(lowerJaw);

        const chinPlate = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.4, 4.2), goldMat);
        chinPlate.position.set(0, -1.75, 3.5);
        chinPlate.rotation.x = 0.16;
        seg.add(chinPlate);

        for (const side of [-1, 1]) {
          // Fangs
          const fang = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.35, 5), fangMat);
          fang.position.set(side * 1.05, -0.55, 5.6);
          fang.rotation.x = Math.PI;
          seg.add(fang);

          // Glowing amber-gold eyes under sculpted dark brow ridges
          const brow = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.45, 1.85), darkJadeMat);
          brow.position.set(side * 2.1, 1.6, 2.55);
          brow.rotation.z = side * -0.25;
          seg.add(brow);

          const eye = new THREE.Mesh(new THREE.SphereGeometry(0.66, 10, 8), eyeMat);
          eye.position.set(side * 2.05, 0.98, 2.75);
          seg.add(eye);

          // Twin curved golden horns sweeping up and back
          const hornBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.72, 3.8, 7), goldMat);
          hornBase.position.set(side * 1.85, 2.95, -0.85);
          hornBase.rotation.x = -0.72;
          hornBase.rotation.z = side * -0.32;
          hornBase.castShadow = true;
          seg.add(hornBase);

          const hornTip = new THREE.Mesh(new THREE.ConeGeometry(0.44, 4.2, 7), goldMat);
          hornTip.position.set(side * 2.75, 4.7, -3.55);
          hornTip.rotation.x = -1.08;
          hornTip.rotation.z = side * -0.22;
          hornTip.castShadow = true;
          seg.add(hornTip);

          // Sweeping golden dragon whiskers / barbels
          const whisker = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.04, 5.4, 6), goldFinMat);
          whisker.position.set(side * 2.35, -0.15, 3.6);
          whisker.rotation.z = side * 1.12;
          whisker.rotation.y = side * -0.52;
          seg.add(whisker);
        }

        // Dorsal mane crest radiating behind the crown
        for (let ci = 0; ci < 5; ci++) {
          const crestLen = 4.6 - ci * 0.48;
          const crest = new THREE.Mesh(
            new THREE.ConeGeometry(0.62 - ci * 0.06, crestLen, 4),
            ci % 2 === 0 ? goldFinMat : darkJadeMat
          );
          crest.position.set(0, 2.85 - ci * 0.14, -0.4 - ci * 1.05);
          crest.rotation.x = -0.52 - ci * 0.06;
          crest.castShadow = true;
          seg.add(crest);
        }

        // Silky emerald-gold radial glow sprite crowning the head
        const headGlowMat = new THREE.SpriteMaterial({
          map: this.texPack.softGlowMap,
          color: 0x34d399,
          transparent: true,
          opacity: 0.72,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const headGlow = new THREE.Sprite(headGlowMat);
        headGlow.position.set(0, 1.4, 1.8);
        headGlow.scale.setScalar(16.5);
        seg.add(headGlow);
        rig.lanternHalos.push({ mesh: headGlow, mat: headGlowMat, baseScale: 16.5 });
      } else if (idx < segmentCount - 1) {
        // --- BODY (seg 1..5, tapering along -Z) ---
        const taper = 1.0 - (idx - 1) * 0.13;

        // Stretched emerald-jade armored scale segment
        const bodyMesh = new THREE.Mesh(new THREE.SphereGeometry(3.4 * taper, 14, 12), jadeScaleMat);
        bodyMesh.scale.set(0.95, 0.88, 1.56);
        bodyMesh.castShadow = true;
        bodyMesh.receiveShadow = true;
        seg.add(bodyMesh);

        // Dark jade armored scale collar arch
        const scaleArch = new THREE.Mesh(
          new THREE.TorusGeometry(2.75 * taper, 0.44 * taper, 6, 12, Math.PI),
          darkJadeMat
        );
        scaleArch.position.set(0, 0.35 * taper, 0.9 * taper);
        seg.add(scaleArch);

        // Golden underbelly armored plate
        const belly = new THREE.Mesh(
          new THREE.CylinderGeometry(2.45 * taper, 2.25 * taper, 6.4 * taper, 8),
          goldMat
        );
        belly.rotation.x = Math.PI / 2;
        belly.scale.set(0.92, 1.0, 0.36);
        belly.position.set(0, -1.85 * taper, 0);
        seg.add(belly);

        // Sharp golden dorsal fin spines along the top
        for (let si = 0; si < 2; si++) {
          const spineZ = si === 0 ? 1.55 * taper : -1.45 * taper;
          const spineH = (si === 0 ? 4.2 : 3.5) * taper;
          const spine = new THREE.Mesh(
            new THREE.ConeGeometry(0.58 * taper, spineH, 4),
            si === 0 ? goldFinMat : goldMat
          );
          spine.position.set(0, 2.75 * taper, spineZ);
          spine.rotation.x = -0.46;
          spine.castShadow = true;
          seg.add(spine);
        }

        // Flared lateral jade-gold pectoral/flank fins on seg 1 & seg 3
        if (idx === 1 || idx === 3) {
          const finScale = idx === 1 ? 1.0 : 0.72;
          for (const side of [-1, 1]) {
            const flankFin = new THREE.Mesh(
              new THREE.ConeGeometry(1.15 * finScale, 5.4 * finScale, 4),
              goldFinMat
            );
            flankFin.position.set(side * 3.5 * taper, -0.25 * taper, -0.6 * taper);
            flankFin.rotation.z = side * 1.24;
            flankFin.rotation.y = side * -0.58;
            flankFin.scale.set(1.0, 1.0, 0.28);
            seg.add(flankFin);
          }
        }
      } else {
        // --- TAIL (seg 6): sweeping flared caudal tail fin ---
        const tailShaft = new THREE.Mesh(new THREE.ConeGeometry(1.75, 8.6, 8), jadeScaleMat);
        tailShaft.rotation.x = -Math.PI / 2;
        tailShaft.position.set(0, 0, -0.8);
        tailShaft.castShadow = true;
        seg.add(tailShaft);

        const tailBelly = new THREE.Mesh(new THREE.ConeGeometry(1.2, 6.2, 6), goldMat);
        tailBelly.rotation.x = -Math.PI / 2;
        tailBelly.scale.set(0.85, 1.0, 0.35);
        tailBelly.position.set(0, -0.75, 0.4);
        seg.add(tailBelly);

        // Sweeping multi-vane crescent caudal fin (upper, center, lower blades)
        const upperBlade = new THREE.Mesh(new THREE.ConeGeometry(1.75, 9.2, 4), goldFinMat);
        upperBlade.position.set(0, 2.55, -5.8);
        upperBlade.rotation.x = -1.12;
        upperBlade.scale.set(0.24, 1.0, 1.0);
        upperBlade.castShadow = true;
        seg.add(upperBlade);

        const midBlade = new THREE.Mesh(new THREE.ConeGeometry(1.5, 8.4, 4), jadeScaleMat);
        midBlade.position.set(0, 0.35, -6.4);
        midBlade.rotation.x = -Math.PI / 2;
        midBlade.scale.set(0.22, 1.0, 1.0);
        seg.add(midBlade);

        const lowerBlade = new THREE.Mesh(new THREE.ConeGeometry(1.45, 7.6, 4), goldFinMat);
        lowerBlade.position.set(0, -1.75, -5.4);
        lowerBlade.rotation.x = -2.02;
        lowerBlade.scale.set(0.24, 1.0, 1.0);
        seg.add(lowerBlade);
      }

      hp.add(seg);
      rig.serpentSegments.push(seg);
      rig.serpentBaseZ.push(baseZ);
      rig.serpentBaseY.push(baseY);
    }

    // Pulsing emerald-gold water aura ring around the serpent
    const serpentRing = new THREE.Mesh(
      new THREE.RingGeometry(17.5, 22.8, 40),
      new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.66,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    serpentRing.rotation.x = -Math.PI / 2;
    serpentRing.position.y = 1.15;
    rig.root.add(serpentRing);
    rig.demonAuraRing = serpentRing;

    rig.sternWakeOffset = 28.0;
    rig.bowWakeOffset = 18.0;
    rig.halfBeam = 5.2;
    rig.braceRing.scale.setScalar(1.6);
    rig.hpSprite.position.set(0, 22, 0);
    rig.hpSprite.scale.set(25, 6.0, 1);
  }

  private getEscortFormationOffset(formation: FleetFormation, index: number): { x: number; z: number } {
    if (formation === 'wedge') {
      // V-formation: left flank (0), right flank (1), rear-center anchor (2)
      if (index === 0) return { x: -16.5, z: -7.5 };
      if (index === 1) return { x: 16.5, z: -7.5 };
      return { x: 0, z: -22.5 };
    }
    if (formation === 'crane') {
      // Wide Crescent Wing: wide port wing (0), wide starboard wing (1), forward-guard vanguard (2)
      if (index === 0) return { x: -21.5, z: 4.5 };
      if (index === 1) return { x: 21.5, z: 4.5 };
      return { x: 0, z: 30.5 };
    }
    // Line (Column): trailing directly astern at -1x, -2x, -3x spacing
    return { x: 0, z: -19.5 - index * 15.0 };
  }

  private rebuildShipEscorts(rig: ShipRig, escorts: EscortKind[]): void {
    const disposedGeos = new Set<THREE.BufferGeometry>();
    const disposedMats = new Set<THREE.Material>();
    for (const em of rig.escortMeshes) {
      em.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          if (obj.geometry && !disposedGeos.has(obj.geometry)) {
            obj.geometry.dispose();
            disposedGeos.add(obj.geometry);
          }
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of mats) {
            if (m && m !== rig.flagMat && !disposedMats.has(m)) {
              m.dispose();
              disposedMats.add(m);
            }
          }
        }
      });
      rig.root.remove(em);
    }
    rig.escortMeshes.length = 0;
    for (const elh of rig.escortLanternHalos) {
      elh.mat.dispose();
    }
    rig.escortLanternHalos.length = 0;

    const count = Math.min(3, escorts.length);
    for (let i = 0; i < count; i++) {
      const kind = escorts[i];
      const escortGroup = this.buildEscortShipMesh(kind, rig);
      const { x: initX, z: initZ } = this.getEscortFormationOffset(rig.formation, i);
      escortGroup.position.set(initX, 0, initZ);
      rig.root.add(escortGroup);
      rig.escortMeshes.push(escortGroup);
    }

    rig.escortSignature = escorts.join(',');
  }

  private rebuildShipFigurehead(rig: ShipRig, figureheadId: string | null): void {
    const fg = rig.figureheadGroup;
    const disposedMats = new Set<THREE.Material>();
    const disposedGeos = new Set<THREE.BufferGeometry>();

    while (fg.children.length > 0) {
      const child = fg.children[0];
      fg.remove(child);
      child.traverse((node) => {
        if ((node as THREE.Mesh).geometry) {
          const geo = (node as THREE.Mesh).geometry;
          if (!disposedGeos.has(geo)) {
            geo.dispose();
            disposedGeos.add(geo);
          }
        }
        const mat = (node as THREE.Mesh | THREE.Sprite).material;
        if (Array.isArray(mat)) {
          for (const m of mat) {
            if (!disposedMats.has(m)) {
              m.dispose();
              disposedMats.add(m);
            }
          }
        } else if (mat && !disposedMats.has(mat)) {
          mat.dispose();
          disposedMats.add(mat);
        }
      });
    }

    rig.figureheadGlowMat = null;
    rig.lastFigureheadId = figureheadId;

    if (!figureheadId) return;

    const addGlowSprite = (colorHex: number, y: number, z: number, scale: number): void => {
      const glowMat = new THREE.SpriteMaterial({
        map: this.texPack.softGlowMap,
        color: colorHex,
        transparent: true,
        opacity: 0.26 + this.currentNightStormFactor * 0.52,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(glowMat);
      sprite.position.set(0, y, z);
      sprite.scale.setScalar(scale);
      fg.add(sprite);
      rig.figureheadGlowMat = glowMat;
    };

    // Compact gilded prow mounting bracket anchoring the figurehead to the stempost
    const mountMat = new THREE.MeshStandardMaterial({
      color: 0xb8862b,
      roughness: 0.34,
      metalness: 0.78,
    });
    const mount = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.55, 1.35), mountMat);
    mount.position.set(0, 0.15, 0.0);
    mount.rotation.x = 0.22;
    fg.add(mount);

    if (figureheadId === 'golden_tripod') {
      // 金鼎聚財首 — Gleaming gold bronze cauldron + upright twin handles + vertical brass coin halo ring
      const bronzeGoldMat = new THREE.MeshStandardMaterial({
        color: 0xffd25a,
        emissive: 0x996515,
        emissiveIntensity: 0.45,
        roughness: 0.22,
        metalness: 0.86,
      });
      const emberGoldMat = new THREE.MeshStandardMaterial({
        color: 0xfff0a8,
        emissive: 0xffb800,
        emissiveIntensity: 1.05,
        roughness: 0.2,
        metalness: 0.5,
      });

      // Three tripod legs
      for (let i = 0; i < 3; i++) {
        const ang = (i * Math.PI * 2) / 3 + Math.PI / 6;
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.95, 6), bronzeGoldMat);
        leg.position.set(Math.sin(ang) * 0.68, 0.65, Math.cos(ang) * 0.68 + 0.35);
        leg.rotation.z = -Math.sin(ang) * 0.22;
        leg.rotation.x = Math.cos(ang) * 0.22;
        fg.add(leg);
      }

      // Main bronze cauldron bowl & wide rim
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 0.88, 1.35, 12), bronzeGoldMat);
      bowl.position.set(0, 1.48, 0.35);
      fg.add(bowl);

      const rim = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.15, 8, 18), bronzeGoldMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(0, 2.12, 0.35);
      fg.add(rim);

      // Twin upright arched ceremonial handles
      for (const side of [-1, 1]) {
        const handle = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.11, 6, 12, Math.PI), bronzeGoldMat);
        handle.position.set(side * 1.15, 2.18, 0.35);
        fg.add(handle);
      }

      // Glowing gold spirit ingot core inside the cauldron
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.66, 0), emberGoldMat);
      core.position.set(0, 2.35, 0.35);
      fg.add(core);

      // Vertical brass coin halo ring framing the tripod
      const coinHalo = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.15, 8, 24), bronzeGoldMat);
      coinHalo.position.set(0, 2.05, -0.25);
      fg.add(coinHalo);

      const coinBarH = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.16, 0.16), emberGoldMat);
      coinBarH.position.set(0, 2.05, -0.25);
      fg.add(coinBarH);
      const coinBarV = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.3, 0.16), emberGoldMat);
      coinBarV.position.set(0, 2.05, -0.25);
      fg.add(coinBarV);

      addGlowSprite(0xffd25a, 2.15, 0.45, 7.8);
    } else if (figureheadId === 'azure_dragon') {
      // 青龍鎮海首 — Sculpted jade-gold forward-leaping dragon head with twin swept golden horns & glowing emerald eyes
      const jadeMat = new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x065f46,
        emissiveIntensity: 0.48,
        roughness: 0.26,
        metalness: 0.48,
      });
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0x92400e,
        emissiveIntensity: 0.38,
        roughness: 0.22,
        metalness: 0.85,
      });
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0x6ee7b7 });

      // Arched forward-leaping neck
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.94, 2.55, 8), jadeMat);
      neck.position.set(0, 1.15, 0.48);
      neck.rotation.x = 0.62;
      fg.add(neck);

      // Sculpted cranium, upper snout, and parted lower jaw
      const head = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.12, 2.15), jadeMat);
      head.position.set(0, 2.12, 1.55);
      fg.add(head);

      const snout = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.66, 1.48), jadeMat);
      snout.position.set(0, 2.02, 2.85);
      fg.add(snout);

      const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.4, 1.32), goldMat);
      jaw.position.set(0, 1.44, 2.58);
      jaw.rotation.x = 0.24;
      fg.add(jaw);

      // Luminous emerald pearl in the jaws
      const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), eyeMat);
      pearl.position.set(0, 1.72, 3.05);
      fg.add(pearl);

      // Twin swept golden horns, glowing emerald eyes & whiskers
      for (const side of [-1, 1]) {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.22, 2.25, 6), goldMat);
        horn.position.set(side * 0.66, 3.02, 0.82);
        horn.rotation.x = -0.72;
        horn.rotation.z = -side * 0.34;
        fg.add(horn);

        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), eyeMat);
        eye.position.set(side * 0.72, 2.32, 2.18);
        fg.add(eye);

        const whisker = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 1.85, 5), goldMat);
        whisker.position.set(side * 1.12, 1.85, 2.65);
        whisker.rotation.z = side * 1.18;
        whisker.rotation.y = -side * 0.45;
        fg.add(whisker);
      }

      // Golden dorsal mane ridge fins
      for (let f = 0; f < 3; f++) {
        const fin = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.05, 4), goldMat);
        fin.position.set(0, 2.55 - f * 0.42, 0.45 - f * 0.48);
        fin.rotation.x = -0.65;
        fg.add(fin);
      }

      addGlowSprite(0x34d399, 2.0, 2.25, 8.2);
    } else if (figureheadId === 'sakura_phoenix') {
      // 朱雀櫻羽首 — Swept crimson-gold twin phoenix wings flanking a glowing vermilion crest
      const crimsonMat = new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        emissive: 0x9f1239,
        emissiveIntensity: 0.56,
        roughness: 0.25,
        metalness: 0.46,
      });
      const goldPlumeMat = new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xb45309,
        emissiveIntensity: 0.42,
        roughness: 0.22,
        metalness: 0.84,
      });
      const crestGlowMat = new THREE.MeshStandardMaterial({
        color: 0xffa6be,
        emissive: 0xff6b4a,
        emissiveIntensity: 0.98,
        roughness: 0.2,
        metalness: 0.35,
      });

      // Graceful arched phoenix breast & neck
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.86, 2.35, 8), crimsonMat);
      neck.position.set(0, 1.18, 0.58);
      neck.rotation.x = 0.52;
      fg.add(neck);

      // Phoenix head & sharp golden beak
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 8), crimsonMat);
      head.position.set(0, 2.28, 1.48);
      fg.add(head);

      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.26, 1.18, 5), goldPlumeMat);
      beak.rotation.x = Math.PI / 2 + 0.14;
      beak.position.set(0, 2.18, 2.32);
      fg.add(beak);

      // Glowing vermilion-sakura 3-plume crown crest
      for (let p = -1; p <= 1; p++) {
        const plume = new THREE.Mesh(
          new THREE.ConeGeometry(0.18, p === 0 ? 1.65 : 1.28, 5),
          crestGlowMat
        );
        plume.position.set(p * 0.28, 3.05, 1.05 - Math.abs(p) * 0.18);
        plume.rotation.x = -0.68;
        plume.rotation.z = -p * 0.28;
        fg.add(plume);
      }

      // Glowing vermilion breast crystal
      const breastGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 0), crestGlowMat);
      breastGem.position.set(0, 1.42, 1.32);
      fg.add(breastGem);

      // Swept crimson-gold twin phoenix wings (3 layered feather tiers per side)
      for (const side of [-1, 1]) {
        const upperWing = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.22, 1.05), goldPlumeMat);
        upperWing.position.set(side * 1.85, 2.15, 0.18);
        upperWing.rotation.z = side * 0.44;
        upperWing.rotation.y = -side * 0.48;
        fg.add(upperWing);

        const midWing = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.2, 0.88), crimsonMat);
        midWing.position.set(side * 1.65, 1.62, 0.05);
        midWing.rotation.z = side * 0.28;
        midWing.rotation.y = -side * 0.56;
        fg.add(midWing);

        const lowerWing = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.18, 0.72), crestGlowMat);
        lowerWing.position.set(side * 1.32, 1.15, -0.08);
        lowerWing.rotation.z = side * 0.12;
        lowerWing.rotation.y = -side * 0.62;
        fg.add(lowerWing);
      }

      addGlowSprite(0xff6b4a, 2.05, 1.45, 8.4);
    } else if (figureheadId === 'jade_qilin') {
      // 翡翠麒麟首 — Regal jade-gold horned Qilin head with radiant aquamarine mane crest
      const jadeMat = new THREE.MeshStandardMaterial({
        color: 0x2dd4bf,
        emissive: 0x0f766e,
        emissiveIntensity: 0.48,
        roughness: 0.22,
        metalness: 0.44,
      });
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xfcd34d,
        emissive: 0xa16207,
        emissiveIntensity: 0.38,
        roughness: 0.2,
        metalness: 0.86,
      });
      const maneGlowMat = new THREE.MeshStandardMaterial({
        color: 0x5ef2d6,
        emissive: 0x14b8a6,
        emissiveIntensity: 0.92,
        roughness: 0.18,
        metalness: 0.32,
      });
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

      // Proud arched Qilin neck
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.98, 2.5, 8), jadeMat);
      neck.position.set(0, 1.15, 0.46);
      neck.rotation.x = 0.46;
      fg.add(neck);

      // Regal Qilin head & tapered muzzle
      const head = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.22, 2.05), jadeMat);
      head.position.set(0, 2.18, 1.38);
      fg.add(head);

      const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.78, 1.18), goldMat);
      muzzle.position.set(0, 1.94, 2.58);
      fg.add(muzzle);

      // Single curved imperial golden horn rising from the forehead
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.26, 2.25, 7), goldMat);
      horn.position.set(0, 3.28, 1.82);
      horn.rotation.x = 0.48;
      fg.add(horn);

      // Radiant aquamarine mane crest halo (5 fanned crystalline spikes)
      const maneAngles = [-0.92, -0.46, 0, 0.46, 0.92];
      for (const ang of maneAngles) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.26, 1.42, 5), maneGlowMat);
        spike.position.set(Math.sin(ang) * 1.15, 2.25 + Math.cos(ang) * 0.85, 0.78);
        spike.rotation.z = -ang;
        spike.rotation.x = -0.32;
        fg.add(spike);
      }

      // Twin swept jade ears & glowing golden eyes
      for (const side of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.95, 5), jadeMat);
        ear.position.set(side * 0.76, 2.75, 1.05);
        ear.rotation.z = -side * 0.58;
        ear.rotation.x = -0.35;
        fg.add(ear);

        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), eyeMat);
        eye.position.set(side * 0.68, 2.34, 1.98);
        fg.add(eye);
      }

      addGlowSprite(0x5ef2d6, 2.22, 1.72, 8.0);
    } else if (figureheadId === 'boreal_leviathan') {
      // 寒淵玄螭首 — Crystalline frost-cyan horned sea-dragon skull cradling a glowing ice-blue spirit orb
      const frostBoneMat = new THREE.MeshStandardMaterial({
        color: 0xdbeafe,
        emissive: 0x0e7490,
        emissiveIntensity: 0.36,
        roughness: 0.24,
        metalness: 0.34,
      });
      const crystalIceMat = new THREE.MeshStandardMaterial({
        color: 0x67e8f9,
        emissive: 0x06b6d4,
        emissiveIntensity: 0.88,
        roughness: 0.14,
        metalness: 0.28,
      });
      const abyssalMat = new THREE.MeshStandardMaterial({
        color: 0x1e3a8a,
        emissive: 0x0c4a6e,
        emissiveIntensity: 0.42,
        roughness: 0.3,
        metalness: 0.72,
      });
      const orbMat = new THREE.MeshBasicMaterial({ color: 0xa5f3fc });

      // Armored glacial collar mount
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 1.08, 1.85, 6), abyssalMat);
      collar.position.set(0, 1.0, 0.42);
      collar.rotation.x = 0.52;
      fg.add(collar);

      // Angular horned sea-dragon skull & ridged snout
      const skull = new THREE.Mesh(new THREE.BoxGeometry(1.66, 1.15, 2.32), frostBoneMat);
      skull.position.set(0, 1.98, 1.52);
      fg.add(skull);

      const crestRidge = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.45, 5), crystalIceMat);
      crestRidge.position.set(0, 2.78, 1.15);
      crestRidge.rotation.x = -0.58;
      fg.add(crestRidge);

      // Twin massive swept crystalline frost horns, jagged fangs & glowing ice eye sockets
      for (const side of [-1, 1]) {
        const mainHorn = new THREE.Mesh(new THREE.ConeGeometry(0.32, 2.95, 5), crystalIceMat);
        mainHorn.position.set(side * 0.86, 3.08, 0.68);
        mainHorn.rotation.x = -0.78;
        mainHorn.rotation.z = -side * 0.42;
        fg.add(mainHorn);

        const fang = new THREE.Mesh(new THREE.ConeGeometry(0.19, 1.22, 5), frostBoneMat);
        fang.position.set(side * 0.6, 1.36, 2.58);
        fang.rotation.x = Math.PI - 0.36;
        fg.add(fang);

        const eyeSocket = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), orbMat);
        eyeSocket.position.set(side * 0.78, 2.12, 2.12);
        fg.add(eyeSocket);
      }

      // Glowing ice-blue spirit orb cradled ahead of the jaws with a tilted crystal halo ring
      const spiritOrb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 1), orbMat);
      spiritOrb.position.set(0, 1.78, 3.12);
      fg.add(spiritOrb);

      const orbRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.08, 6, 18), crystalIceMat);
      orbRing.position.set(0, 1.78, 3.12);
      orbRing.rotation.x = 0.65;
      orbRing.rotation.y = 0.45;
      fg.add(orbRing);

      addGlowSprite(0x67e8f9, 1.88, 2.85, 8.8);
    }
  }

  private buildEscortShipMesh(kind: EscortKind, rig: ShipRig): THREE.Group {
    const g = new THREE.Group();

    const addGlowHalo = (
      x: number,
      y: number,
      z: number,
      hex: number,
      scale: number,
      baseOpacity = 0.25
    ): void => {
      const haloMat = new THREE.SpriteMaterial({
        map: this.texPack.softGlowMap,
        color: hex,
        transparent: true,
        opacity: baseOpacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const halo = new THREE.Sprite(haloMat);
      halo.position.set(x, y, z);
      halo.scale.setScalar(scale);
      g.add(halo);
      rig.escortLanternHalos.push({ mesh: halo, mat: haloMat, baseScale: scale });
    };

    const addSternLantern = (hex: number, y = 3.6, z = -4.35, haloScale = 7.5): void => {
      const sternOrb = new THREE.Mesh(
        new THREE.SphereGeometry(0.45, 8, 8),
        new THREE.MeshBasicMaterial({ color: hex })
      );
      sternOrb.position.set(0, y, z);
      g.add(sternOrb);
      addGlowHalo(0, y, z, hex, haloScale);
    };

    if (kind === 'fast_clipper') {
      // Fast Clipper: sleek honey-teak twin-mast lateen clipper with tall triangular wind-catching sails & gold pennant
      const hullMat = new THREE.MeshStandardMaterial({
        color: 0xc68b44,
        map: this.texPack.woodPlankMap,
        bumpMap: this.texPack.woodPlankBump,
        bumpScale: 0.4,
        roughness: 0.72,
      });
      const deckMat = new THREE.MeshStandardMaterial({
        color: 0xdfb678,
        map: this.texPack.woodPlankMap,
        bumpMap: this.texPack.woodPlankBump,
        bumpScale: 0.35,
        roughness: 0.76,
      });
      const goldTrimMat = new THREE.MeshStandardMaterial({
        color: 0xf0bd4e,
        roughness: 0.34,
        metalness: 0.58,
      });
      const mastMat = new THREE.MeshStandardMaterial({
        color: 0x6e431f,
        roughness: 0.78,
        metalness: 0.08,
      });
      const sailMat = new THREE.MeshStandardMaterial({
        color: 0xfff6dc,
        map: this.texPack.canvasSailMap,
        roughness: 0.74,
        side: THREE.DoubleSide,
      });
      const goldPennantMat = new THREE.MeshStandardMaterial({
        color: 0xf7c948,
        emissive: 0x7a5600,
        emissiveIntensity: 0.28,
        metalness: 0.42,
        roughness: 0.34,
        side: THREE.DoubleSide,
      });

      // Narrow, elongated sleek clipper hull
      const hull = new THREE.Mesh(new THREE.BoxGeometry(3.15, 1.75, 9.6), hullMat);
      hull.position.y = 0.95;
      hull.castShadow = true;
      hull.receiveShadow = true;
      g.add(hull);

      const bow = new THREE.Mesh(new THREE.ConeGeometry(2.25, 4.8, 4), hullMat);
      bow.rotation.set(Math.PI / 2, Math.PI / 4, 0);
      bow.position.set(0, 1.1, 6.7);
      bow.scale.set(0.95, 1, 0.5);
      bow.castShadow = true;
      g.add(bow);

      // Sweeping bowsprit for aerodynamic silhouette
      const bowsprit = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.17, 4.2, 6), mastMat);
      bowsprit.rotation.x = Math.PI / 2 - 0.26;
      bowsprit.position.set(0, 2.35, 8.35);
      g.add(bowsprit);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(3.42, 0.36, 9.8), goldTrimMat);
      trim.position.y = 1.82;
      g.add(trim);

      const deck = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.22, 9.2), deckMat);
      deck.position.y = 1.98;
      g.add(deck);

      // Low stern cabin & gold rail
      const sternCabin = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.95, 2.2), hullMat);
      sternCabin.position.set(0, 2.5, -3.3);
      sternCabin.castShadow = true;
      g.add(sternCabin);

      const cabinTrim = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.22, 2.35), goldTrimMat);
      cabinTrim.position.set(0, 3.02, -3.3);
      g.add(cabinTrim);

      // Twin lateen masts + tall triangular wind-catching sails
      const addLateenRig = (zPos: number, mastH: number, sailW: number, sailH: number, sparLen: number): void => {
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.27, mastH, 7), mastMat);
        mast.position.set(0, mastH * 0.5 + 1.9, zPos);
        mast.castShadow = true;
        g.add(mast);

        const spar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, sparLen, 6), mastMat);
        spar.rotation.z = Math.PI * 0.28;
        spar.position.set(-0.45, mastH * 0.62 + 2.4, zPos + 0.12);
        g.add(spar);

        const lateenSail = new THREE.Mesh(createLateenSailGeometry(sailW, sailH), sailMat);
        lateenSail.position.set(0, mastH * 0.55 + 2.2, zPos + 0.15);
        lateenSail.castShadow = true;
        g.add(lateenSail);
      };

      addLateenRig(2.55, 10.4, 5.4, 7.6, 9.2);
      addLateenRig(-1.35, 12.6, 6.4, 9.2, 11.0);

      // Flowing gold pennants on both masts
      const mainPennant = new THREE.Mesh(createPennantGeometry(3.8, 1.15), goldPennantMat);
      mainPennant.position.set(0, 14.5, -1.35);
      g.add(mainPennant);

      const forePennant = new THREE.Mesh(createPennantGeometry(2.5, 0.8), goldPennantMat);
      forePennant.position.set(0, 12.3, 2.55);
      g.add(forePennant);

      addSternLantern(0xffdf78, 3.55, -4.85, 7.2);
      return g;
    }

    if (kind === 'fire_frigate') {
      // Fire Frigate: crimson-lacquered war frigate with 3 brass guns/side, flame-red sails, and glowing orange bow brazier
      const hullMat = new THREE.MeshStandardMaterial({
        color: 0x9e1f1c,
        map: this.texPack.woodPlankMap,
        bumpMap: this.texPack.woodPlankBump,
        bumpScale: 0.44,
        roughness: 0.52,
        metalness: 0.18,
      });
      const deckMat = new THREE.MeshStandardMaterial({
        color: 0x4e3528,
        map: this.texPack.woodPlankMap,
        bumpMap: this.texPack.woodPlankBump,
        bumpScale: 0.4,
        roughness: 0.82,
      });
      const charcoalMat = new THREE.MeshStandardMaterial({
        color: 0x261a18,
        roughness: 0.46,
        metalness: 0.58,
      });
      const brassMat = new THREE.MeshStandardMaterial({
        color: 0xe0ae3f,
        metalness: 0.84,
        roughness: 0.24,
      });
      const mastMat = new THREE.MeshStandardMaterial({
        color: 0x2d1a18,
        roughness: 0.78,
        metalness: 0.18,
      });
      const flameSailMat = new THREE.MeshStandardMaterial({
        color: 0xd92b1e,
        emissive: 0x4a0b04,
        emissiveIntensity: 0.22,
        map: this.texPack.canvasSailMap,
        roughness: 0.76,
        side: THREE.DoubleSide,
      });

      const hull = new THREE.Mesh(new THREE.BoxGeometry(4.1, 2.15, 9.4), hullMat);
      hull.position.y = 1.1;
      hull.castShadow = true;
      hull.receiveShadow = true;
      g.add(hull);

      const bow = new THREE.Mesh(new THREE.ConeGeometry(2.9, 4.1, 4), hullMat);
      bow.rotation.set(Math.PI / 2, Math.PI / 4, 0);
      bow.position.set(0, 1.25, 6.25);
      bow.scale.set(1, 1, 0.54);
      bow.castShadow = true;
      g.add(bow);

      const strake = new THREE.Mesh(new THREE.BoxGeometry(4.36, 0.44, 9.6), charcoalMat);
      strake.position.y = 2.08;
      g.add(strake);

      const goldBelt = new THREE.Mesh(new THREE.BoxGeometry(4.32, 0.24, 9.5), brassMat);
      goldBelt.position.y = 1.52;
      g.add(goldBelt);

      const deck = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.24, 8.9), deckMat);
      deck.position.y = 2.25;
      g.add(deck);

      // Elevated crimson stern quarterdeck with brass crown
      const sternDeck = new THREE.Mesh(new THREE.BoxGeometry(3.7, 1.15, 2.6), hullMat);
      sternDeck.position.set(0, 2.85, -3.3);
      sternDeck.castShadow = true;
      g.add(sternDeck);

      const sternCrown = new THREE.Mesh(new THREE.BoxGeometry(3.92, 0.26, 2.75), brassMat);
      sternCrown.position.set(0, 3.48, -3.3);
      g.add(sternCrown);

      // Brass flame-beak spur + glowing orange bow brazier
      const beakSpur = new THREE.Mesh(new THREE.ConeGeometry(0.58, 2.35, 6), brassMat);
      beakSpur.rotation.x = Math.PI / 2 - 0.14;
      beakSpur.position.set(0, 1.35, 8.1);
      g.add(beakSpur);

      const brazierBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.36, 0.65, 8), charcoalMat);
      brazierBowl.position.set(0, 2.55, 5.95);
      g.add(brazierBowl);

      const brazierRim = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.09, 6, 12), brassMat);
      brazierRim.rotation.x = Math.PI / 2;
      brazierRim.position.set(0, 2.86, 5.95);
      g.add(brazierRim);

      const emberCore = new THREE.Mesh(
        new THREE.SphereGeometry(0.48, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xff6a1a })
      );
      emberCore.position.set(0, 3.05, 5.95);
      g.add(emberCore);

      const flameTip = new THREE.Mesh(
        new THREE.ConeGeometry(0.36, 1.05, 6),
        new THREE.MeshBasicMaterial({ color: 0xffc845 })
      );
      flameTip.position.set(0, 3.55, 5.95);
      g.add(flameTip);

      addGlowHalo(0, 3.25, 5.95, 0xff6e1a, 8.6, 0.36);

      // 3 Brass guns per side
      for (const zOff of [-2.5, 0.0, 2.5]) {
        for (const side of [-1, 1]) {
          const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.22, 1.35, 6), brassMat);
          gun.rotation.z = Math.PI / 2;
          gun.position.set(side * 2.28, 2.3, zOff);
          g.add(gun);
        }
      }

      // Twin masts with flame-red billowed sails
      const addFireMast = (zPos: number, mastH: number, yardW: number, sailW: number, sailH: number): void => {
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.32, mastH, 7), mastMat);
        mast.position.set(0, mastH * 0.5 + 2.15, zPos);
        mast.castShadow = true;
        g.add(mast);

        const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, yardW, 6), mastMat);
        yard.rotation.z = Math.PI / 2;
        yard.position.set(0, mastH * 0.78 + 2.15, zPos);
        g.add(yard);

        const sail = new THREE.Mesh(createBillowedSailGeometry(sailW, sailH, 1.25), flameSailMat);
        sail.position.set(0, mastH * 0.54 + 2.05, zPos);
        sail.castShadow = true;
        g.add(sail);
      };

      addFireMast(2.15, 10.0, 5.2, 4.6, 4.8);
      addFireMast(-1.15, 12.2, 6.4, 5.6, 5.9);

      const miniPennant = new THREE.Mesh(createPennantGeometry(3.3, 1.1), rig.flagMat);
      miniPennant.position.set(0, 14.35, -1.15);
      g.add(miniPennant);

      addSternLantern(0xff8b38, 4.15, -4.7, 7.8);
      return g;
    }

    if (kind === 'iron_bastion') {
      // Iron Bastion: dark gunmetal armored ironclad escort with thick steel bulwarks, twin miniature smokestacks, and icy-gold trim
      const armorMat = new THREE.MeshStandardMaterial({
        color: 0x3a434e,
        map: this.texPack.ironPlateMap,
        bumpMap: this.texPack.ironPlateBump,
        bumpScale: 0.58,
        roughness: 0.36,
        metalness: 0.78,
      });
      const deckMat = new THREE.MeshStandardMaterial({
        color: 0x2f3740,
        map: this.texPack.ironPlateMap,
        bumpMap: this.texPack.ironPlateBump,
        bumpScale: 0.4,
        roughness: 0.46,
        metalness: 0.62,
      });
      const stackMat = new THREE.MeshStandardMaterial({
        color: 0x1b2026,
        roughness: 0.34,
        metalness: 0.82,
      });
      const icyGoldMat = new THREE.MeshStandardMaterial({
        color: 0xe6e4a8,
        emissive: 0x364234,
        emissiveIntensity: 0.18,
        roughness: 0.22,
        metalness: 0.86,
      });
      const sailMat = new THREE.MeshStandardMaterial({
        color: 0x5c6878,
        map: this.texPack.canvasSailMap,
        roughness: 0.72,
        side: THREE.DoubleSide,
      });

      // Heavy broad armored hull
      const hull = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.35, 9.2), armorMat);
      hull.position.y = 1.2;
      hull.castShadow = true;
      hull.receiveShadow = true;
      g.add(hull);

      const bow = new THREE.Mesh(new THREE.ConeGeometry(3.2, 3.6, 4), armorMat);
      bow.rotation.set(Math.PI / 2, Math.PI / 4, 0);
      bow.position.set(0, 1.25, 6.0);
      bow.scale.set(1, 0.94, 0.58);
      bow.castShadow = true;
      g.add(bow);

      // Heavy icy-gold armored ram
      const ram = new THREE.Mesh(new THREE.ConeGeometry(0.76, 2.35, 6), icyGoldMat);
      ram.rotation.x = Math.PI / 2;
      ram.position.set(0, 0.95, 7.65);
      g.add(ram);

      // Icy-gold armor belt
      const armorBelt = new THREE.Mesh(new THREE.BoxGeometry(4.86, 0.34, 9.4), icyGoldMat);
      armorBelt.position.y = 1.85;
      g.add(armorBelt);

      const deck = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.24, 8.8), deckMat);
      deck.position.y = 2.4;
      g.add(deck);

      // Thick steel bulwarks along port, starboard & bow
      for (const side of [-1, 1]) {
        const bulwark = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.98, 8.9), armorMat);
        bulwark.position.set(side * 2.16, 2.82, 0);
        bulwark.castShadow = true;
        g.add(bulwark);

        const bulwarkCap = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.18, 9.0), icyGoldMat);
        bulwarkCap.position.set(side * 2.16, 3.36, 0);
        g.add(bulwarkCap);
      }
      const bowBulwark = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.92, 0.55), armorMat);
      bowBulwark.position.set(0, 2.8, 4.3);
      g.add(bowBulwark);

      // Sloped armored casemate citadel
      const casemate = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.55, 1.55, 4), armorMat);
      casemate.rotation.y = Math.PI / 4;
      casemate.scale.set(1.0, 1.0, 1.55);
      casemate.position.set(0, 3.2, -0.55);
      casemate.castShadow = true;
      g.add(casemate);

      // Twin miniature smokestacks with icy-gold collar bands
      for (const side of [-1.02, 1.02]) {
        const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.46, 4.2, 8), stackMat);
        stack.position.set(side, 5.2, -0.8);
        stack.castShadow = true;
        g.add(stack);

        const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 0.48, 8), icyGoldMat);
        collar.position.set(side, 6.45, -0.8);
        g.add(collar);
      }

      // 2 Heavy armored casemate guns per side
      for (const zOff of [-1.7, 1.7]) {
        for (const side of [-1, 1]) {
          const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 1.45, 6), stackMat);
          gun.rotation.z = Math.PI / 2;
          gun.position.set(side * 2.55, 2.65, zOff);
          g.add(gun);

          const muzzleRing = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.2, 6), icyGoldMat);
          muzzleRing.rotation.z = Math.PI / 2;
          muzzleRing.position.set(side * 3.18, 2.65, zOff);
          g.add(muzzleRing);
        }
      }

      // Compact armored auxiliary mast & storm sail
      const mastH = 9.4;
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, mastH, 7), stackMat);
      mast.position.set(0, mastH * 0.5 + 2.35, 2.25);
      mast.castShadow = true;
      g.add(mast);

      const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 5.4, 6), icyGoldMat);
      yard.rotation.z = Math.PI / 2;
      yard.position.set(0, 9.5, 2.25);
      g.add(yard);

      const sail = new THREE.Mesh(createBillowedSailGeometry(4.6, 4.5, 0.95), sailMat);
      sail.position.set(0, 7.1, 2.25);
      sail.castShadow = true;
      g.add(sail);

      const miniPennant = new THREE.Mesh(createPennantGeometry(3.0, 1.0), rig.flagMat);
      miniPennant.position.set(0, mastH + 2.35, 2.25);
      g.add(miniPennant);

      addSternLantern(0xeef6b8, 3.85, -4.65, 7.6);
      return g;
    }

    // Trade Escort & War Escort (existing warm timber merchant sloop & gunboat sloop)
    const isWar = kind === 'war_escort';

    const hullMat = new THREE.MeshStandardMaterial(
      isWar
        ? {
            color: 0x6e7884,
            map: this.texPack.ironPlateMap,
            bumpMap: this.texPack.ironPlateBump,
            bumpScale: 0.5,
            roughness: 0.42,
            metalness: 0.64,
          }
        : {
            color: 0x9e7246,
            map: this.texPack.woodPlankMap,
            bumpMap: this.texPack.woodPlankBump,
            bumpScale: 0.45,
            roughness: 0.8,
          }
    );
    const deckMat = new THREE.MeshStandardMaterial(
      isWar
        ? {
            color: 0x636c77,
            map: this.texPack.ironPlateMap,
            bumpMap: this.texPack.ironPlateBump,
            bumpScale: 0.35,
            roughness: 0.5,
            metalness: 0.35,
          }
        : {
            color: 0xcfa776,
            map: this.texPack.woodPlankMap,
            bumpMap: this.texPack.woodPlankBump,
            bumpScale: 0.45,
            roughness: 0.82,
          }
    );
    const trimMat = new THREE.MeshStandardMaterial(
      isWar
        ? { color: 0x1d2228, roughness: 0.38, metalness: 0.72 }
        : { color: 0xd9a441, roughness: 0.55, metalness: 0.25 }
    );
    const mastMat = new THREE.MeshStandardMaterial({
      color: isWar ? 0x353b42 : 0x52341a,
      roughness: 0.82,
      metalness: isWar ? 0.45 : 0.05,
    });

    // Compact hull & pointed bow (+Z forward)
    const hull = new THREE.Mesh(new THREE.BoxGeometry(isWar ? 3.8 : 4.2, 2.0, 8.6), hullMat);
    hull.position.y = 1.05;
    hull.castShadow = true;
    hull.receiveShadow = true;
    g.add(hull);

    const bow = new THREE.Mesh(new THREE.ConeGeometry(isWar ? 2.7 : 3.0, 3.8, 4), hullMat);
    bow.rotation.set(Math.PI / 2, Math.PI / 4, 0);
    bow.position.set(0, 1.15, 5.8);
    bow.scale.set(1, 1, 0.54);
    bow.castShadow = true;
    g.add(bow);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(isWar ? 4.1 : 4.5, 0.48, 8.8), trimMat);
    trim.position.y = 2.0;
    g.add(trim);

    const deck = new THREE.Mesh(new THREE.BoxGeometry(isWar ? 3.5 : 3.9, 0.24, 8.2), deckMat);
    deck.position.y = 2.15;
    g.add(deck);

    if (isWar) {
      // War Escort: crimson/flag accent stripe, armored stern block, brass gunports & iron ram spur
      const accent = new THREE.Mesh(new THREE.BoxGeometry(4.18, 0.32, 8.6), rig.flagMat);
      accent.position.y = 1.5;
      g.add(accent);

      const ramSpur = new THREE.Mesh(
        new THREE.ConeGeometry(0.65, 2.2, 5),
        new THREE.MeshStandardMaterial({ color: 0xc9963b, metalness: 0.85, roughness: 0.25 })
      );
      ramSpur.rotation.x = Math.PI / 2;
      ramSpur.position.set(0, 0.8, 7.6);
      g.add(ramSpur);

      const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a23d, metalness: 0.85, roughness: 0.26 });
      for (const zOff of [-1.4, 1.4]) {
        for (const side of [-1, 1]) {
          const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.25, 6), brassMat);
          gun.rotation.z = Math.PI / 2;
          gun.position.set(side * 2.15, 2.2, zOff);
          g.add(gun);
        }
      }
    } else {
      // Trade Escort: small cargo crate stack on deck
      const crateMat = new THREE.MeshStandardMaterial({ color: 0xb98245, roughness: 0.86 });
      const crateDarkMat = new THREE.MeshStandardMaterial({ color: 0x8f5d2e, roughness: 0.88 });
      const crateA = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.1, 1.4), crateMat);
      crateA.position.set(-0.75, 2.75, -1.5);
      crateA.castShadow = true;
      g.add(crateA);

      const crateB = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.0, 1.3), crateDarkMat);
      crateB.position.set(0.7, 2.7, -1.65);
      crateB.castShadow = true;
      g.add(crateB);

      const crateTop = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 1.1), crateMat);
      crateTop.position.set(-0.05, 3.65, -1.55);
      crateTop.rotation.y = 0.28;
      crateTop.castShadow = true;
      g.add(crateTop);
    }

    // Mast, yardarm, billowed sail & miniature masthead pennant
    const mastH = isWar ? 11.2 : 10.6;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, mastH, 7), mastMat);
    mast.position.set(0, mastH * 0.5 + 2.0, 0.6);
    mast.castShadow = true;
    g.add(mast);

    const yardW = isWar ? 5.8 : 6.4;
    const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, yardW, 6), mastMat);
    yard.rotation.z = Math.PI / 2;
    yard.position.set(0, isWar ? 10.4 : 10.0, 0.6);
    g.add(yard);

    const sailW = isWar ? 5.0 : 5.6;
    const sailH = isWar ? 5.6 : 5.4;
    const sailMat = isWar
      ? new THREE.MeshStandardMaterial({
          color: 0xc2302d,
          map: this.texPack.canvasSailMap,
          roughness: 0.78,
          side: THREE.DoubleSide,
        })
      : new THREE.MeshStandardMaterial({
          color: 0xf7efd8,
          map: this.texPack.junkSailMap,
          roughness: 0.82,
          side: THREE.DoubleSide,
        });
    const sail = new THREE.Mesh(createBillowedSailGeometry(sailW, sailH, isWar ? 1.15 : 1.38), sailMat);
    sail.position.set(0, isWar ? 7.5 : 7.2, 0.6);
    sail.castShadow = true;
    g.add(sail);

    const miniPennant = new THREE.Mesh(createPennantGeometry(3.0, 1.05), rig.flagMat);
    miniPennant.position.set(0, mastH + 2.0, 0.6);
    g.add(miniPennant);

    // Warm amber stern lantern orb + silky soft-glow sprite
    addSternLantern(isWar ? 0xffe082 : 0xffca68, 3.6, -4.35, 7.5);

    return g;
  }

  private redrawNameplate(
    rig: ShipRig,
    name: string,
    ratio: number,
    kind: ShipKind,
    shipClass: ShipClassId,
    isBoss = rig.lastIsBoss,
    isWanted = Boolean(rig.lastWantedBountyId),
    activeTitleId: string | null = rig.lastActiveTitleId
  ): void {
    const ctx = rig.hpBarCtx;
    const w = 320;
    const h = 76;
    const scaleX = rig.hpBarCanvas.width / w;
    const scaleY = rig.hpBarCanvas.height / h;
    ctx.save();
    ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const isSerpent = rig.isSeaSerpent;
    const titleDef =
      activeTitleId && Object.prototype.hasOwnProperty.call(CAPTAIN_TITLE_BY_ID, activeTitleId)
        ? CAPTAIN_TITLE_BY_ID[activeTitleId]
        : undefined;

    // Backing pill
    ctx.fillStyle = isSerpent
      ? 'rgba(6, 36, 32, 0.92)'
      : isBoss
        ? 'rgba(12, 24, 52, 0.90)'
        : isWanted
          ? 'rgba(46, 10, 14, 0.90)'
          : kind === 'demon'
            ? 'rgba(26, 11, 44, 0.82)'
            : 'rgba(10, 24, 38, 0.76)';
    ctx.beginPath();
    ctx.roundRect(14, 6, w - 28, h - 14, 13);
    ctx.fill();

    if (isSerpent) {
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.95)';
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (isBoss) {
      ctx.strokeStyle = 'rgba(92, 246, 255, 0.92)';
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (isWanted) {
      ctx.strokeStyle = 'rgba(255, 200, 74, 0.94)';
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (kind === 'demon') {
      ctx.strokeStyle = 'rgba(138, 78, 255, 0.75)';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (titleDef) {
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.86)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    const titlePrefix = titleDef ? `${titleDef.icon} [${loc(titleDef.name, this.lang)}] ` : '';
    const badge = SHIP_CLASS_BADGE[shipClass]?.[this.lang] ?? '';
    const prefix = isSerpent ? '🐉 ' : isBoss ? '☠ ' : isWanted ? '☠️ ' : badge ? `[${badge}] ` : '';
    const labelText = `${titlePrefix}${prefix}${name.slice(0, 16)}`;

    ctx.font = 'bold 20px "Noto Sans TC", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.82)';
    ctx.shadowBlur = 3;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 1.5;
    ctx.fillStyle = isSerpent
      ? '#6ee7b7'
      : isBoss
        ? '#7ef9ff'
        : isWanted
          ? '#ffd466'
          : kind === 'demon'
            ? '#82f7ff'
            : kind === 'pirate'
              ? '#ff9288'
              : kind === 'merchant'
                ? '#ffe082'
                : titleDef
                  ? '#fef08a'
                  : '#f4f8fb';
    ctx.fillText(labelText, w * 0.5, 34, w - 34);
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;

    // HP bar track
    const barX = 42;
    const barW = w - 84;
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(barX, 46, barW, 11);

    // HP bar fill
    const clamped = Math.max(0, Math.min(1, ratio));
    ctx.fillStyle = isSerpent
      ? '#34d399'
      : isBoss
        ? '#4ef6ff'
        : isWanted
          ? '#ff4747'
          : kind === 'demon'
            ? '#b76eff'
            : clamped > 0.5
              ? '#34d399'
              : clamped > 0.25
                ? '#f59e0b'
                : '#ef4444';
    ctx.fillRect(barX, 46, barW * clamped, 11);
    ctx.restore();

    rig.hpBarTex.needsUpdate = true;
    rig.lastName = name;
    rig.lastHpRatio = ratio;
    rig.lastLang = this.lang;
    rig.lastActiveTitleId = activeTitleId ?? null;
  }

  // ============================================================================
  // DYNAMIC DAY/NIGHT & WEATHER ATMOSPHERE + POOLED WEATHER PARTICLES
  // ============================================================================

  private updateAtmosphere(dt: number, t: number, focusX: number, focusZ: number): void {
    // Smoothly wrap-interpolate currentTimeOfDay toward targetTimeOfDay
    let deltaTod = this.targetTimeOfDay - this.currentTimeOfDay;
    if (deltaTod > 0.5) deltaTod -= 1.0;
    if (deltaTod < -0.5) deltaTod += 1.0;
    this.currentTimeOfDay = ((this.currentTimeOfDay + deltaTod * Math.min(1, dt * 2.5)) % 1 + 1) % 1;
    const tod = this.currentTimeOfDay;

    // Locate surrounding atmosphere keyframes
    const keys = ATMOSPHERE_KEYS;
    let k0 = keys[keys.length - 1];
    let k1 = keys[0];
    let alpha = 0;
    for (let i = 0; i < keys.length; i++) {
      const a = keys[i];
      const b = keys[(i + 1) % keys.length];
      const span = b.t > a.t ? b.t - a.t : 1 - a.t + b.t;
      const dist = tod >= a.t ? tod - a.t : 1 - a.t + tod;
      if (dist <= span + 1e-6) {
        k0 = a;
        k1 = b;
        alpha = span > 0 ? Math.max(0, Math.min(1, dist / span)) : 0;
        break;
      }
    }

    // Interpolate base time-of-day colors without allocating
    this.scratchBg.setHex(k0.bg).lerp(this.scratchTmpColor.setHex(k1.bg), alpha);
    this.scratchFog.setHex(k0.fog).lerp(this.scratchTmpColor.setHex(k1.fog), alpha);
    this.scratchSky.setHex(k0.skyTint).lerp(this.scratchTmpColor.setHex(k1.skyTint), alpha);
    this.scratchSun.setHex(k0.sunColor).lerp(this.scratchTmpColor.setHex(k1.sunColor), alpha);
    this.scratchHemiSky.setHex(k0.hemiSky).lerp(this.scratchTmpColor.setHex(k1.hemiSky), alpha);
    this.scratchHemiGround.setHex(k0.hemiGround).lerp(this.scratchTmpColor.setHex(k1.hemiGround), alpha);
    this.scratchOceanEmissive.setHex(k0.oceanEmissive).lerp(this.scratchTmpColor.setHex(k1.oceanEmissive), alpha);
    this.scratchOceanTint.setHex(k0.oceanTint).lerp(this.scratchTmpColor.setHex(k1.oceanTint), alpha);
    this.scratchCloud.setHex(k0.cloudTint).lerp(this.scratchTmpColor.setHex(k1.cloudTint), alpha);

    let sunInt = k0.sunInt + (k1.sunInt - k0.sunInt) * alpha;
    let hemiInt = k0.hemiInt + (k1.hemiInt - k0.hemiInt) * alpha;
    const nightFactor = k0.nightFactor + (k1.nightFactor - k0.nightFactor) * alpha;
    this.currentNightFactor = nightFactor;

    // Weather modifiers (tuned for 6x world scale)
    let targetFogDensity = 0.00022;
    let targetWaveAmp = 1.0;
    let weatherLanternBoost = 0.0;

    if (this.currentWeather === 'storm') {
      targetFogDensity = 0.00048;
      targetWaveAmp = 1.58;
      weatherLanternBoost = 0.85;
      this.scratchBg.lerp(this.scratchTmpColor.setHex(0x1c2838), 0.54);
      this.scratchFog.lerp(this.scratchTmpColor.setHex(0x223042), 0.56);
      this.scratchSky.lerp(this.scratchTmpColor.setHex(0x3a4a5e), 0.52);
      this.scratchCloud.lerp(this.scratchTmpColor.setHex(0x465466), 0.62);
      this.scratchOceanTint.lerp(this.scratchTmpColor.setHex(0x6c88a2), 0.35);
      sunInt *= 0.46;
      hemiInt *= 0.78;
    } else if (this.currentWeather === 'monsoon') {
      targetFogDensity = 0.00032;
      targetWaveAmp = 1.24;
      weatherLanternBoost = 0.2;
      this.scratchBg.lerp(this.scratchTmpColor.setHex(0x5faec6), 0.16);
      this.scratchFog.lerp(this.scratchTmpColor.setHex(0x7cc4d6), 0.16);
      this.scratchCloud.lerp(this.scratchTmpColor.setHex(0xdcebf2), 0.22);
    } else if (this.currentWeather === 'frost_mist') {
      targetFogDensity = 0.00045;
      targetWaveAmp = 0.92;
      weatherLanternBoost = 0.55;
      const glacialFogHex = nightFactor > 0.5 ? 0x3a526e : 0xbce0ee;
      const glacialSkyHex = nightFactor > 0.5 ? 0x4b688a : 0xcbe8f4;
      this.scratchBg.lerp(this.scratchTmpColor.setHex(glacialSkyHex), 0.48);
      this.scratchFog.lerp(this.scratchTmpColor.setHex(glacialFogHex), 0.54);
      this.scratchSky.lerp(this.scratchTmpColor.setHex(glacialSkyHex), 0.42);
      this.scratchSun.lerp(this.scratchTmpColor.setHex(0xcbe8ff), 0.45);
      this.scratchHemiSky.lerp(this.scratchTmpColor.setHex(0xc8ecff), 0.4);
      this.scratchCloud.lerp(this.scratchTmpColor.setHex(0xd6eef8), 0.45);
      sunInt *= 0.78;
    }

    // Subtle storm lightning flash (every 7-14s during 'storm', respecting reduceFlash)
    if (this.currentWeather === 'storm') {
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningTimer = 7 + Math.random() * 7;
        this.lightningFlash = this.reduceFlash ? 0 : 1.0;
        if (!this.reduceFlash) {
          this.flashScreen('rgba(215, 236, 255, 0.20)');
        }
        this.callbacks.onLightning?.();
      }
    } else {
      this.lightningTimer = Math.min(this.lightningTimer, 9.0);
    }

    if (this.lightningFlash > 0) {
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 3.4);
      if (!this.reduceFlash) {
        const pulse = this.lightningFlash * (0.72 + Math.sin(t * 55) * 0.28);
        sunInt += pulse * 2.4;
        hemiInt += pulse * 0.85;
        this.scratchBg.lerp(this.scratchTmpColor.setHex(0xdceeff), pulse * 0.42);
        this.scratchFog.lerp(this.scratchTmpColor.setHex(0xc8e2ff), pulse * 0.32);
      }
    }

    // Smoothly lerp live scene atmosphere
    const atmLerp = 1 - Math.exp(-3.2 * dt);
    (this.scene.background as THREE.Color).lerp(this.scratchBg, atmLerp);
    this.fog.color.lerp(this.scratchFog, atmLerp);
    this.fog.density += (targetFogDensity - this.fog.density) * atmLerp;
    this.skyDomeMat.color.lerp(this.scratchSky, atmLerp);
    this.sunLight.color.lerp(this.scratchSun, atmLerp);
    this.sunLight.intensity += (sunInt - this.sunLight.intensity) * atmLerp;
    this.hemiLight.color.lerp(this.scratchHemiSky, atmLerp);
    this.hemiLight.groundColor.lerp(this.scratchHemiGround, atmLerp);
    this.hemiLight.intensity += (hemiInt - this.hemiLight.intensity) * atmLerp;
    this.oceanMat.emissive.lerp(this.scratchOceanEmissive, atmLerp);
    this.oceanMat.color.lerp(this.scratchOceanTint, atmLerp);
    // Modulate ocean normal-map choppiness by live weather & graphics quality
    let targetNormalScale: number;
    if (this.graphicsQuality === 'low') {
      targetNormalScale = 0.35;
    } else if (this.currentWeather === 'storm') {
      targetNormalScale = 0.85;
    } else if (this.currentWeather === 'monsoon') {
      targetNormalScale = 0.78;
    } else {
      targetNormalScale = 0.38;
    }
    const nextNs = this.oceanMat.normalScale.x + (targetNormalScale - this.oceanMat.normalScale.x) * atmLerp;
    this.oceanMat.normalScale.set(nextNs, nextNs);
    this.cloudMat.color.lerp(this.scratchCloud, atmLerp);
    this.currentWaveAmp += (targetWaveAmp - this.currentWaveAmp) * (1 - Math.exp(-1.6 * dt));

    const targetNightStorm = Math.max(nightFactor, weatherLanternBoost);
    this.currentNightStormFactor += (targetNightStorm - this.currentNightStormFactor) * atmLerp;

    // Smoothly modulate procedural PMREM environment reflection intensity across day/dusk/night & weather
    let targetEnvInt = 0.76 - nightFactor * 0.61; // 0.76 daytime -> 0.15 deep night
    if (this.currentWeather === 'storm') {
      targetEnvInt *= 0.65;
    } else if (this.currentWeather === 'frost_mist') {
      targetEnvInt *= 0.84;
    } else if (this.currentWeather === 'monsoon') {
      targetEnvInt *= 0.9;
    }
    if (this.graphicsQuality === 'ultra') {
      targetEnvInt += 0.08 * (1 - nightFactor * 0.6);
    }
    targetEnvInt = Math.max(0.15, targetEnvInt);
    this.scene.environmentIntensity += (targetEnvInt - this.scene.environmentIntensity) * atmLerp;

    // Smoothly modulate tone-mapping exposure (~1.12 dawn/dusk, 1.06 midday, 0.86 deep night, 0.84 heavy storm)
    const clampedNight = Math.max(0, Math.min(1, nightFactor));
    const baseExposure = 1.06 * (1 - clampedNight) + 0.86 * clampedNight;
    const twilightBoost = Math.sin(clampedNight * Math.PI) * 0.16;
    let targetExposure = baseExposure + twilightBoost;
    if (this.currentWeather === 'storm') {
      targetExposure = 0.84;
    }
    this.renderer.toneMappingExposure += (targetExposure - this.renderer.toneMappingExposure) * atmLerp;

    // Celestial Sun / Moon disc arcing across the sky + atmospheric golden-hour/moonlight halo sprite
    const isNightArc = tod >= 0.68;
    const stormHaloMult =
      this.currentWeather === 'storm' ? 0.28 : this.currentWeather === 'frost_mist' ? 0.66 : this.currentWeather === 'monsoon' ? 0.82 : 1.0;
    let arcAngle: number;
    let discZ: number;
    if (!isNightArc) {
      arcAngle = (tod / 0.68) * Math.PI;
      discZ = 1050;
      const horizonWarmth = 1 - Math.sin(arcAngle);
      this.sunDiscMat.color.setHex(0xfff3c4).lerp(this.scratchTmpColor.setHex(0xff8e52), horizonWarmth * 0.72);
      this.sunDisc.scale.setScalar(1.0);

      // Golden-hour warm amber glow (dawn/dusk) -> crisp warm-white glow (midday)
      this.sunHaloMat.color.setHex(0xfff2cc).lerp(this.scratchTmpColor.setHex(0xffb85c), Math.min(1, horizonWarmth * 1.18));
      this.sunHaloSprite.scale.setScalar(360 + horizonWarmth * 160);
      this.sunHaloMat.opacity = (0.42 + horizonWarmth * 0.26) * stormHaloMult;
    } else {
      arcAngle = ((tod - 0.68) / 0.32) * Math.PI;
      discZ = -950;
      this.sunDiscMat.color.setHex(0xdceeff);
      this.sunDisc.scale.setScalar(0.76);

      // Cool silvery moonlight halo (dimmed during heavy storm)
      this.sunHaloMat.color.setHex(0xb8d8ff);
      this.sunHaloSprite.scale.setScalar(280);
      this.sunHaloMat.opacity = 0.45 * stormHaloMult;
    }

    const discX = Math.cos(arcAngle) * 2150;
    const discY = Math.sin(arcAngle) * 1420 + 130;
    this.sunDisc.position.set(focusX + discX, discY, focusZ + discZ);
    this.sunHaloSprite.position.copy(this.sunDisc.position);
    this.skyDome.position.set(focusX, 0, focusZ);

    // Shimmering Sun / Moon Specular Water Path aligned to celestial azimuth
    const sunAzimuth = Math.atan2(discX, discZ);
    const glintDist = 780;
    this.waterGlintMesh.position.set(
      focusX + Math.sin(sunAzimuth) * glintDist,
      0.35,
      focusZ + Math.cos(sunAzimuth) * glintDist
    );
    this.waterGlintMesh.rotation.y = sunAzimuth;
    const waveShimmer = 0.88 + Math.sin(t * 2.6) * 0.08 + Math.cos(t * 4.1) * 0.04;
    if (!isNightArc) {
      const horizonWarmth = 1 - Math.sin(arcAngle);
      this.scratchTmpColor.setHex(0xfff0c8).lerp(this.scratchSun, Math.min(1, 0.35 + horizonWarmth * 0.65));
      this.waterGlintMat.color.lerp(this.scratchTmpColor, atmLerp);
      const targetGlintOp = (0.2 + horizonWarmth * 0.26) * stormHaloMult * waveShimmer;
      this.waterGlintMat.opacity += (targetGlintOp - this.waterGlintMat.opacity) * atmLerp;
    } else {
      this.scratchTmpColor.setHex(0x9ec8ff);
      this.waterGlintMat.color.lerp(this.scratchTmpColor, atmLerp);
      const targetGlintOp = 0.32 * stormHaloMult * waveShimmer;
      this.waterGlintMat.opacity += (targetGlintOp - this.waterGlintMat.opacity) * atmLerp;
    }
    this.waterGlintMesh.visible = this.waterGlintMat.opacity > 0.015;

    // Direction vector for shadow-casting directional sun/moon light (clamped height for crisp shadows)
    this.scratchSunDir.set(discX * 0.12, Math.max(125, discY * 0.22), discZ * 0.14);

    // Starfield fades in smoothly during dusk and night
    const weatherStarMult =
      this.currentWeather === 'storm' ? 0.22 : this.currentWeather === 'frost_mist' ? 0.45 : 0.88;
    const targetStarOpacity = Math.max(0, (nightFactor - 0.25) / 0.75) * weatherStarMult;
    this.starMat.opacity += (targetStarOpacity - this.starMat.opacity) * atmLerp;
    this.starfield.visible = this.starMat.opacity > 0.02;
    if (this.starfield.visible) {
      this.starfield.position.set(focusX, 0, focusZ);
      this.starfield.rotation.y = t * 0.004;
      this.starMat.size = 34 + Math.sin(t * 2.1) * 2.5;
    }
  }

  private updateWeatherParticles(dt: number, t: number, focusX: number, focusZ: number): void {
    const isStorm = this.currentWeather === 'storm';
    const isFrost = this.currentWeather === 'frost_mist' || focusZ < -3200;

    if (!isStorm && !isFrost) {
      this.weatherPoints.visible = false;
      return;
    }

    this.weatherPoints.visible = true;
    const pos = this.weatherPositions;
    const seeds = this.weatherSeeds;
    const halfSpan = 180;
    const fullSpan = halfSpan * 2;
    const maxY = 140;

    if (isStorm) {
      this.weatherMat.color.setHex(0x9bc4e8);
      this.weatherMat.size = 3.2;
      this.weatherMat.opacity = 0.62;
      const vx = Math.sin(this.windAngle) * 34;
      const vz = Math.cos(this.windAngle) * 34;
      const vy = -108;
      for (let i = 0; i < WEATHER_PARTICLE_COUNT; i++) {
        const idx = i * 3;
        let px = pos[idx] + vx * dt;
        let py = pos[idx + 1] + vy * dt;
        let pz = pos[idx + 2] + vz * dt;
        if (py < 0) {
          py += maxY;
          px = focusX + (Math.random() - 0.5) * fullSpan;
          pz = focusZ + (Math.random() - 0.5) * fullSpan;
        }
        if (px < focusX - halfSpan) px += fullSpan;
        else if (px > focusX + halfSpan) px -= fullSpan;
        if (pz < focusZ - halfSpan) pz += fullSpan;
        else if (pz > focusZ + halfSpan) pz -= fullSpan;
        pos[idx] = px;
        pos[idx + 1] = py;
        pos[idx + 2] = pz;
      }
    } else {
      // Drifting pale frost/snow motes
      this.weatherMat.color.setHex(0xdff4ff);
      this.weatherMat.size = 4.4;
      this.weatherMat.opacity = 0.72;
      const vy = -14;
      for (let i = 0; i < WEATHER_PARTICLE_COUNT; i++) {
        const idx = i * 3;
        const sd = seeds[i];
        let px = pos[idx] + Math.sin(t * 0.9 + sd) * 7.5 * dt;
        let py = pos[idx + 1] + vy * dt;
        let pz = pos[idx + 2] + Math.cos(t * 0.7 + sd) * 7.5 * dt;
        if (py < 0) {
          py += maxY;
          px = focusX + (Math.random() - 0.5) * fullSpan;
          pz = focusZ + (Math.random() - 0.5) * fullSpan;
        }
        if (px < focusX - halfSpan) px += fullSpan;
        else if (px > focusX + halfSpan) px -= fullSpan;
        if (pz < focusZ - halfSpan) pz += fullSpan;
        else if (pz > focusZ + halfSpan) pz -= fullSpan;
        pos[idx] = px;
        pos[idx + 1] = py;
        pos[idx + 2] = pz;
      }
    }

    (this.weatherGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  }

  // ============================================================================
  // MAIN FRAME LOOP
  // ============================================================================

  private renderFrame(): void {
    this.timer.update();
    const dt = Math.min(Math.max(this.timer.getDelta(), 0), 0.1);
    this.simTime += dt;
    const t = this.simTime;

    const localRig = this.localPlayerId ? this.shipRigs.get(this.localPlayerId) : null;
    const anchorX = this.previewPort
      ? this.previewPort.x
      : localRig
        ? localRig.root.position.x
        : this.ports[0]?.x ?? -180;
    const anchorZ = this.previewPort
      ? this.previewPort.z
      : localRig
        ? localRig.root.position.z
        : this.ports[0]?.z ?? 120;

    // 0. Dynamic Day/Night & Weather Atmosphere + Pooled Weather Particles
    this.updateAtmosphere(dt, t, anchorX, anchorZ);
    this.updateWeatherParticles(dt, t, anchorX, anchorZ);

    // 1. Dynamic-centered 7200x7200 ocean snapped on 300u grid with world-space wave evaluation (zero popping)
    const oceanSnapX = Math.round(anchorX / 300) * 300;
    const oceanSnapZ = Math.round(anchorZ / 300) * 300;
    this.oceanMesh.position.x = oceanSnapX;
    this.oceanMesh.position.z = oceanSnapZ;
    this.shimmerGrid.position.x = oceanSnapX;
    this.shimmerGrid.position.z = oceanSnapZ;
    this.seabed.position.x = oceanSnapX;
    this.seabed.position.z = oceanSnapZ;

    const pos = this.oceanGeo.attributes.position as THREE.BufferAttribute;
    const col = this.oceanColorAttr;
    const base = this.oceanBasePos;
    const waveAmp = this.currentWaveAmp;
    const invWaveDenom = 1 / Math.max(2.2, 2.5 * waveAmp);
    for (let i = 0; i < pos.count; i++) {
      const idx = i * 3;
      const wx = base[idx] + oceanSnapX;
      const wz = base[idx + 2] + oceanSnapZ;
      const h = sampleWaveHeight(wx, wz, t, waveAmp);
      pos.setY(i, h);

      // Normalized crest factor -> [0..1] (deep sapphire-teal troughs to sunlit aquamarine crests)
      const c = Math.max(0, Math.min(1, (h + 1.25 * waveAmp) * invWaveDenom));
      const r = 0.02 + c * c * 0.27;
      const g = 0.29 + c * 0.41;
      const b = 0.47 + c * 0.37;
      col.setXYZ(i, r, g, b);
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;
    this.oceanGeo.computeVertexNormals();

    // Seamless world-locked wind-drifting ocean normal UVs (zero jump on 300u grid snap)
    const tileWorld = 200; // 7200 / 36
    this.oceanDriftU = (this.oceanDriftU - Math.sin(this.windAngle) * dt * 0.085) % 1;
    this.oceanDriftV = (this.oceanDriftV + Math.cos(this.windAngle) * dt * 0.085) % 1;
    this.oceanNormalTex.offset.set(
      oceanSnapX / tileWorld + this.oceanDriftU,
      -oceanSnapZ / tileWorld + this.oceanDriftV
    );

    // Secondary counter-drifting cross-ripple normal & specular foam overlay
    const tileWorld2 = 7200 / 54;
    const crossAngle = this.windAngle + 1.18;
    this.oceanDriftU2 = (this.oceanDriftU2 - Math.sin(crossAngle) * dt * 0.058) % 1;
    this.oceanDriftV2 = (this.oceanDriftV2 + Math.cos(crossAngle) * dt * 0.058) % 1;
    const shOffX = oceanSnapX / tileWorld2 + this.oceanDriftU2;
    const shOffY = -oceanSnapZ / tileWorld2 + this.oceanDriftV2;
    this.oceanNormalTex2.offset.set(shOffX, shOffY);
    this.shimmerTex.offset.set(shOffX, shOffY);
    this.shimmerMat.opacity = 0.22 * (1 - this.currentNightFactor * 0.45);

    // 1b. Animate Shoreline Foam Surf Overlay & Reef Breaker Rings (zero per-frame allocations)
    this.texPack.shoreFoamMap.offset.set(
      Math.sin(t * 0.65) * 0.14 + t * 0.014,
      Math.cos(t * 0.52) * 0.11
    );
    if (this.shoreFoamMat) {
      this.shoreFoamMat.opacity = 0.64 + Math.sin(t * 1.35) * 0.1;
    }
    if (this.reefFoamInstanced && this.reefFoamData && this.reefFoamMat) {
      this.reefFoamMat.opacity = 0.54 + Math.sin(t * 1.9) * 0.16;
      const reefCount = FANTATOPIA_REEF_CELLS.length;
      const rd = this.reefFoamData;
      const sd = this.scratchDummy;
      for (let i = 0; i < reefCount; i++) {
        const off = i * 4;
        const phase = rd[off + 3];
        const pulse = rd[off + 2] * (0.92 + Math.sin(t * 1.8 + phase) * 0.12);
        sd.position.set(rd[off], 0.76 + Math.sin(t * 1.8 + phase) * 0.1, rd[off + 1]);
        sd.rotation.set(0, phase + t * 0.08, 0);
        sd.scale.set(pulse, 1, pulse);
        sd.updateMatrix();
        this.reefFoamInstanced.setMatrixAt(i, sd.matrix);
      }
      this.reefFoamInstanced.instanceMatrix.needsUpdate = true;
    }

    // 2. Animate Port Landmarks (lighthouse beams, harbor beacons, rings, coins, bonfires, sword-qi, moored boats, seagulls)
    const lanternScaleBoost = 0.78 + this.currentNightStormFactor * 0.42;
    const lanternOpacityBoost = 0.22 + this.currentNightStormFactor * 0.6;
    for (const beacon of this.lighthouseBeacons) {
      beacon.rotation.y += dt * 0.72;
    }
    const beamTargetOpacity = 0.025 + this.currentNightStormFactor * (0.32 - 0.025);
    const portLightLerp = 1 - Math.exp(-4 * dt);
    for (let i = 0; i < this.portLighthouseBeams.length; i++) {
      const beam = this.portLighthouseBeams[i];
      beam.pivot.rotation.y += dt * beam.speed;
      beam.mat.opacity += (beamTargetOpacity - beam.mat.opacity) * portLightLerp;
    }
    const windowTargetEmissive = 0.06 + this.currentNightStormFactor * (1.75 - 0.06);
    for (let i = 0; i < this.portWindowMats.length; i++) {
      const wMat = this.portWindowMats[i];
      wMat.emissiveIntensity += (windowTargetEmissive - wMat.emissiveIntensity) * portLightLerp;
    }
    for (const pl of this.portLanterns) {
      const flicker = 0.94 + Math.sin(t * 4.5 + pl.phase) * 0.06;
      pl.halo.scale.setScalar(pl.baseScale * lanternScaleBoost * flicker);
      pl.mat.opacity = Math.min(0.84, lanternOpacityBoost * flicker);
    }
    for (let bi = 0; bi < this.mooredBoats.length; bi++) {
      const boat = this.mooredBoats[bi];
      const baseY = (boat.userData.baseY as number | undefined) ?? 0.45;
      boat.position.y = baseY + Math.sin(t * 1.9 + bi * 1.3) * 0.45;
      boat.rotation.z = Math.sin(t * 1.45 + bi * 1.7) * 0.065;
    }
    for (const hRing of this.harborRingMats) {
      hRing.mat.opacity = hRing.baseOpacity + Math.sin(t * 2.1 + hRing.phase) * 0.11;
    }
    for (const coin of this.rotatingCoins) {
      coin.rotation.y += dt * 1.15;
    }
    for (const flame of this.animatedFlames) {
      const flicker = flame.baseScale * (0.86 + Math.sin(t * 13 + flame.phase) * 0.16 + Math.cos(t * 19) * 0.08);
      flame.mesh.scale.set(flicker, flicker * (1 + Math.sin(t * 17 + flame.phase) * 0.18), flicker);
      flame.emberTimer -= dt;
      if (flame.emberTimer <= 0) {
        flame.emberTimer = 0.32 + Math.random() * 0.25;
        this.spawnBurst(flame.worldPos.x, flame.worldPos.y + 2, flame.worldPos.z, 1, this.emberMat, 4.5, 0.55, 0.1, -6);
      }
    }
    for (const qi of this.swordQiOrbits) {
      qi.group.rotation.y += dt * qi.speed;
    }
    for (const gull of this.seagulls) {
      gull.angle += dt * gull.orbitSpeed;
      const gx = gull.centerX + Math.cos(gull.angle) * gull.orbitRadius;
      const gz = gull.centerZ + Math.sin(gull.angle) * gull.orbitRadius;
      const gy = gull.altitude + Math.sin(t * 1.2 + gull.flapPhase) * 2.6;
      gull.root.position.set(gx, gy, gz);
      const tangentHeading = gull.orbitSpeed > 0 ? -gull.angle : -gull.angle + Math.PI;
      gull.root.rotation.y = tangentHeading;
      // Graceful soaring V-wing dihedral with periodic lazy wingbeats
      const glideCycle = Math.sin(t * 0.9 + gull.flapPhase);
      const flap = glideCycle > 0.25 ? Math.sin(t * 6.5 + gull.flapPhase) * 0.42 : 0.22 + Math.sin(t * 1.8 + gull.flapPhase) * 0.06;
      gull.leftWing.rotation.z = flap;
      gull.rightWing.rotation.z = flap;
    }

    // 2b. Animate 8 Luminous 3D Open-Sea Wonder Landmarks
    const wonderNightGlow = 0.28 + this.currentNightStormFactor * 0.56;
    const wonderScaleNightBoost = 0.88 + this.currentNightStormFactor * 0.62;
    for (let wi = 0; wi < this.wonderVisuals.length; wi++) {
      const wv = this.wonderVisuals[wi];
      const ringPulse = Math.sin(t * 1.85 + wv.phase);
      wv.ringMat.opacity = Math.min(0.85, (wv.ringBaseOpacity + this.currentNightStormFactor * 0.22) + ringPulse * 0.12);
      const rScale = 1.0 + ringPulse * 0.035;
      wv.ringMesh.scale.set(rScale, rScale, 1);

      const glowPulse = 0.9 + Math.sin(t * 2.4 + wv.phase * 1.3) * 0.1;
      wv.glowMat.opacity = Math.min(0.95, wonderNightGlow * glowPulse);
      wv.glowSprite.scale.setScalar(wv.glowBaseScale * wonderScaleNightBoost * glowPulse);

      if (wv.orbitGroup) {
        wv.orbitGroup.rotation.y += dt * wv.orbitSpeed;
      }
      for (let bi = 0; bi < wv.bobTargets.length; bi++) {
        const b = wv.bobTargets[bi];
        b.obj.position.y = b.baseY + Math.sin(t * b.speed + b.phase) * b.amp;
      }
    }

    // 3. Animate 3D Whirlpools (斷魂水道)
    for (const wp of this.whirlpoolVisuals) {
      wp.outerDisc.rotation.y -= dt * 0.95;
      wp.midDisc.rotation.y += dt * 1.65;
      wp.innerFunnel.rotation.y -= dt * 2.3;
      for (const fm of wp.foamMotes) {
        fm.angle -= dt * fm.speed;
        fm.radiusRatio -= dt * 0.16;
        if (fm.radiusRatio < 0.1) fm.radiusRatio = 0.95;
        const r = wp.def.radius * fm.radiusRatio;
        fm.mesh.position.set(Math.cos(fm.angle) * r, (1 - fm.radiusRatio) * -1.4 + 0.3, Math.sin(fm.angle) * r);
        fm.mesh.scale.setScalar(0.55 + fm.radiusRatio * 0.65);
      }
    }

    // 4. Gently drift clouds along wind vector
    this.cloudGroup.position.x = Math.sin(this.windAngle) * Math.sin(t * 0.025) * 140;
    this.cloudGroup.position.z = Math.cos(this.windAngle) * Math.sin(t * 0.025) * 140;

    // 4b. Animate 3D Auto-Sail Waypoint Beacon when active
    if (this.waypointGroup.visible) {
      this.waypointRing.rotation.y += dt * 1.1;
      const wpPulse = 0.82 + Math.sin(t * 3.8) * 0.18;
      this.waypointBeamMat.opacity = 0.34 * wpPulse;
      this.waypointCoreMat.opacity = 0.56 * wpPulse;
      this.waypointDiamond.position.y = 22 + Math.sin(t * 2.8) * 2.4;
      this.waypointDiamond.rotation.y += dt * 1.8;
    }

    // 4c. Animate Market Boom Golden Harbor Halo when active
    if (this.marketBoomRing.visible) {
      const boomPulse = 1 + Math.sin(t * 2.8) * 0.045;
      const boomR = this.marketBoomBaseRadius * boomPulse;
      this.marketBoomRing.scale.set(boomR, this.marketBoomBaseRadius * 0.42, boomR);
      this.marketBoomRing.position.y = 2.0 + Math.sin(t * 2.2) * 0.55;
      this.marketBoomRing.rotation.y += dt * 0.35;
      this.marketBoomRingMat.opacity = 0.56 + Math.sin(t * 3.4) * 0.24;
    }

    // 4c2. Animate 3D Port Occupation Conquest Halo when any port is occupied (zero allocations)
    if (this.conquestRingGroup.visible) {
      const conqPulse = 1 + Math.sin(t * 2.6) * 0.05;
      const conqR = this.conquestBaseRadius * conqPulse;
      this.conquestRingGroup.scale.set(conqR, this.conquestBaseRadius * 0.42, conqR);
      this.conquestRingGroup.position.y = 2.4 + Math.sin(t * 2.1) * 0.55;
      this.conquestOuterRing.rotation.y += dt * 0.32;
      this.conquestInnerRing.rotation.y -= dt * 0.52;
      const colorMix = 0.5 + 0.5 * Math.sin(t * 2.4);
      this.conquestOuterRingMat.color.copy(this.conquestColorGold).lerp(this.conquestColorCrimson, colorMix * 0.55);
      this.conquestInnerRingMat.color.copy(this.conquestColorCrimson).lerp(this.conquestColorGold, colorMix * 0.55);
      this.conquestOuterRingMat.opacity = 0.58 + Math.sin(t * 3.2) * 0.24;
      this.conquestInnerRingMat.opacity = 0.48 + Math.cos(t * 3.6) * 0.22;
    }

    // 4d. Animate 3D Sea Encounter Signal Flare Beacon when active (zero allocations)
    if (this.encounterBeaconGroup.visible) {
      const encPulse = 1 + Math.sin(t * 3.4) * 0.06;
      this.encounterRing.scale.set(encPulse, 1, encPulse);
      this.encounterRing.position.y = 2.2 + Math.sin(t * 2.6) * 0.6;
      this.encounterRing.rotation.y -= dt * 0.48;
      this.encounterRingMat.opacity = 0.62 + Math.sin(t * 4.2) * 0.24;

      const flarePulse = 0.78 + Math.sin(t * 4.8) * 0.22;
      this.encounterBeamMat.opacity = 0.42 * flarePulse;
      this.encounterCoreMat.opacity = 0.62 * flarePulse;
      const beamRadiusPulse = 0.94 + Math.sin(t * 3.1) * 0.08;
      this.encounterBeam.scale.set(beamRadiusPulse, 1, beamRadiusPulse);
    }

    // 4e. Sync & animate 3D Sunken Treasure Beacon for local player's activeTreasureMap (zero allocations)
    let activeTreasureMap = null;
    if (this.localPlayerId && this.latestSnapshot) {
      const snapShips = this.latestSnapshot.ships;
      for (let i = 0; i < snapShips.length; i++) {
        if (snapShips[i].id === this.localPlayerId) {
          activeTreasureMap = snapShips[i].activeTreasureMap;
          break;
        }
      }
    }
    if (activeTreasureMap) {
      this.treasureBeaconGroup.position.set(activeTreasureMap.x, 0, activeTreasureMap.z);
      this.treasureBeaconGroup.visible = true;

      if (activeTreasureMap.rarity !== this.lastTreasureRarity) {
        this.lastTreasureRarity = activeTreasureMap.rarity;
        const primaryHex =
          activeTreasureMap.rarity === 'legendary'
            ? 0xffe670
            : activeTreasureMap.rarity === 'epic'
              ? 0xd97cff
              : 0xffd25a;
        const outerHex = activeTreasureMap.rarity === 'legendary' ? 0x67f3ff : primaryHex;
        this.treasureSpireMat.color.setHex(primaryHex);
        this.treasureGlowMat.color.setHex(primaryHex);
        this.treasureHaloMat.color.setHex(primaryHex);
        this.treasureInnerRingMat.color.setHex(primaryHex);
        this.treasureOuterRingMat.color.setHex(outerHex);
      }

      const tWaveY = sampleWaveHeight(activeTreasureMap.x, activeTreasureMap.z, t, waveAmp);
      this.treasureCofferGroup.position.y = tWaveY * 0.65 + 1.15 + Math.sin(t * 2.2) * 0.5;
      this.treasureCofferGroup.rotation.y += dt * 0.32;
      this.treasureCofferGroup.rotation.x = Math.sin(t * 1.65) * 0.065;
      this.treasureCofferGroup.rotation.z = Math.cos(t * 1.4) * 0.055;

      this.treasureInnerRing.rotation.y += dt * 0.72;
      this.treasureOuterRing.rotation.y -= dt * 0.44;
      const innerScale = 1 + Math.sin(t * 2.8) * 0.035;
      const outerScale = 1 + Math.cos(t * 2.1) * 0.045;
      this.treasureInnerRing.scale.set(innerScale, 1, innerScale);
      this.treasureOuterRing.scale.set(outerScale, 1, outerScale);
      this.treasureInnerRing.position.y = 1.6 + Math.sin(t * 2.3) * 0.35;
      this.treasureOuterRing.position.y = 1.4 + Math.cos(t * 1.9) * 0.35;

      const nightBoost = this.currentNightStormFactor;
      const spirePulse = 0.78 + Math.sin(t * 3.4) * 0.22;
      this.treasureSpireMat.opacity = Math.min(0.76, (0.28 + nightBoost * 0.32) * spirePulse);
      const spireRadiusPulse = 0.94 + Math.sin(t * 2.6) * 0.07;
      this.treasureSpire.scale.set(spireRadiusPulse, 1, spireRadiusPulse);

      const glowPulse = 0.88 + Math.sin(t * 3.0) * 0.12;
      this.treasureGlowMat.opacity = Math.min(0.98, (0.42 + nightBoost * 0.52) * glowPulse);
      this.treasureGlowSprite.scale.setScalar((36 + nightBoost * 28) * glowPulse);
      this.treasureGlowSprite.position.y = 18 + Math.sin(t * 2.0) * 2.2;

      this.treasureHaloMat.opacity = Math.min(0.85, (0.44 + nightBoost * 0.26) * spirePulse);
      this.treasureInnerRingMat.opacity = Math.min(0.92, (0.58 + nightBoost * 0.24) * spirePulse);
      this.treasureOuterRingMat.opacity = Math.min(0.82, (0.42 + nightBoost * 0.24) * (0.82 + Math.cos(t * 2.7) * 0.18));
    } else {
      this.treasureBeaconGroup.visible = false;
    }

    // 5. Smoothly interpolate ships, sails, pennants, escorts, wind ribbons, glowing lanterns, ironclad smoke & wakes
    const lerpT = 1 - Math.exp(-10 * dt);
    const sailLerp = 1 - Math.exp(-6 * dt);
    const yardLerp = 1 - Math.exp(-4 * dt);
    const pennantLerp = 1 - Math.exp(-7 * dt);
    for (const [id, rig] of this.shipRigs.entries()) {
      rig.root.position.x += (rig.targetPos.x - rig.root.position.x) * lerpT;
      rig.root.position.z += (rig.targetPos.z - rig.root.position.z) * lerpT;

      let dh = rig.targetHeading - rig.root.rotation.y;
      while (dh > Math.PI) dh -= Math.PI * 2;
      while (dh < -Math.PI) dh += Math.PI * 2;
      rig.root.rotation.y += dh * lerpT;

      const wy = sampleWaveHeight(rig.root.position.x, rig.root.position.z, t, waveAmp);
      rig.root.position.y = wy * 0.75 - 0.1;

      const pitchWave = Math.sin(t * 1.9 + rig.root.position.x * 0.04) * 0.036 * waveAmp;
      rig.hullPivot.rotation.z += (rig.targetHeel - rig.hullPivot.rotation.z) * lerpT;
      rig.hullPivot.rotation.x = pitchWave;

      // Dynamic wind-billowed sails & yard alignment
      const targetScaleY = rig.sailLevel === 0 ? 0.28 : rig.sailLevel === 1 ? 0.68 : 1.0;
      const targetScaleZ =
        rig.sailLevel === 0
          ? 0.45
          : rig.sailLevel === 1
            ? 0.85
            : 1.0 + Math.min(0.35, rig.windMult * 0.22);
      const windRel = Math.max(-0.48, Math.min(0.48, Math.sin(this.windAngle - rig.root.rotation.y) * 0.55));
      for (const sm of rig.sailMeshes) {
        sm.scale.y += (targetScaleY - sm.scale.y) * sailLerp;
        sm.scale.z += (targetScaleZ - sm.scale.z) * sailLerp;
      }
      for (const yg of rig.sailYards) {
        yg.rotation.y += (windRel - yg.rotation.y) * yardLerp;
      }

      // Fluttering masthead kingdom pennant aligned with live world windAngle relative to heading
      if (rig.pennantMesh) {
        const targetPennant = this.windAngle - rig.root.rotation.y;
        let dp = targetPennant - rig.pennantAngle;
        while (dp > Math.PI) dp -= Math.PI * 2;
        while (dp < -Math.PI) dp += Math.PI * 2;
        rig.pennantAngle += dp * pennantLerp;
        const flutter = Math.sin(t * 11.5 + rig.root.position.x * 0.07) * 0.14;
        rig.pennantMesh.rotation.y = rig.pennantAngle + flutter;
      }

      // Smooth tactical formation positioning & independent wave bobbing/roll for escort ships (up to 3 wingmen)
      const formationLerp = Math.min(1, dt * 4.2);
      for (let ei = 0; ei < rig.escortMeshes.length; ei++) {
        const esc = rig.escortMeshes[ei];
        const { x: targetEscortX, z: targetEscortZ } = this.getEscortFormationOffset(rig.formation, ei);
        esc.position.x += (targetEscortX - esc.position.x) * formationLerp;
        esc.position.z += (targetEscortZ - esc.position.z) * formationLerp;

        const phase = ei * 2.15 + rig.root.position.x * 0.05 + rig.root.position.z * 0.04;
        esc.position.y = Math.sin(t * 2.1 + phase) * 0.48 * waveAmp;
        esc.rotation.z = Math.sin(t * 1.65 + phase * 1.3) * 0.085 * waveAmp;
        esc.rotation.x = Math.cos(t * 1.85 + phase * 0.9) * 0.055 * waveAmp;
      }

      // Modulate silky flagship & escort lantern glow sprites smoothly from 0.22 (day) -> 0.82 (night/storm)
      const shipLanternFlicker = 0.95 + Math.sin(t * 6.2 + rig.root.position.x * 0.1) * 0.05;
      for (const lh of rig.lanternHalos) {
        lh.mesh.scale.setScalar(lh.baseScale * lanternScaleBoost * shipLanternFlicker);
        lh.mat.opacity = Math.min(0.82, lanternOpacityBoost * shipLanternFlicker);
      }
      for (const elh of rig.escortLanternHalos) {
        elh.mesh.scale.setScalar(elh.baseScale * lanternScaleBoost * shipLanternFlicker);
        elh.mat.opacity = Math.min(0.82, lanternOpacityBoost * shipLanternFlicker);
      }

      // Gently pulse luminous 3D bow figurehead spirit glow (brightens radiantly at dusk/night)
      if (rig.figureheadGlowMat) {
        const figPulse = 0.9 + Math.sin(t * 3.4 + rig.root.position.z * 0.08) * 0.1;
        rig.figureheadGlowMat.opacity = Math.min(
          0.95,
          (0.26 + this.currentNightStormFactor * 0.52) * figPulse
        );
      }

      // Swirling emerald Qimen wind ribbons
      if (rig.windAuraGroup.visible) {
        rig.windAuraGroup.rotation.y += dt * 3.4;
        for (let ri = 0; ri < rig.windRibbons.length; ri++) {
          rig.windRibbons[ri].position.y = 3.0 + ri * 2.2 + Math.sin(t * 4.5 + ri) * 0.75;
        }
      }

      // Pulsing demon / boss / sea serpent spectral aura ring
      if (rig.demonAuraRing) {
        const isBigAura = rig.lastIsBoss || rig.isSeaSerpent;
        rig.demonAuraRing.rotation.z += dt * (isBigAura ? 1.6 : 1.2);
        const baseRingOp = isBigAura ? 0.56 : 0.4;
        (rig.demonAuraRing.material as THREE.MeshBasicMaterial).opacity = baseRingOp + Math.sin(t * 3.6) * 0.18;
      }

      // Pulsing crimson-gold bounty aura ring on Wanted Pirate Lords
      if (rig.wantedAuraRing) {
        rig.wantedAuraRing.rotation.z -= dt * 1.15;
        const pulse = 0.5 + 0.5 * Math.sin(t * 4.2);
        const nightBoost = this.currentNightFactor * 0.16;
        (rig.wantedAuraRing.material as THREE.MeshBasicMaterial).opacity = 0.54 + pulse * 0.28 + nightBoost;
        const ringScale = 0.96 + pulse * 0.08;
        rig.wantedAuraRing.scale.set(ringScale, ringScale, 1);
      }

      // Articulated 7-segment Sea Serpent (滄海玄蛟) sinuous swimming motion & frothy emerald-white splashes (zero allocations)
      if (rig.isSeaSerpent && rig.serpentSegments.length > 0) {
        const segLen = rig.serpentSegments.length;
        for (let idx = 0; idx < segLen; idx++) {
          const seg = rig.serpentSegments[idx];
          const baseY = rig.serpentBaseY[idx];
          seg.position.x = Math.sin(t * 3.6 - idx * 0.72) * (1.2 + idx * 0.75);
          seg.position.y = baseY + Math.cos(t * 2.8 - idx * 0.65) * (0.9 + idx * 0.28);
          seg.rotation.y = Math.cos(t * 3.6 - idx * 0.72) * 0.24;
          seg.rotation.x = -Math.sin(t * 2.8 - idx * 0.65) * 0.11;
        }

        if (rig.root.visible) {
          rig.serpentSplashTimer -= dt;
          if (rig.serpentSplashTimer <= 0) {
            rig.serpentSplashTimer = 0.14 + Math.random() * 0.14;
            const segIdx = Math.floor(Math.random() * segLen);
            const seg = rig.serpentSegments[segIdx];
            this.scratchVecA.copy(seg.position).applyMatrix4(rig.hullPivot.matrixWorld);
            const sideSign = Math.random() < 0.5 ? -1 : 1;
            this.spawnSoftPuff(
              this.scratchVecA.x + (Math.random() - 0.5) * 2.6,
              wy * 0.55 + 0.85,
              this.scratchVecA.z + (Math.random() - 0.5) * 2.6,
              (Math.random() - 0.5) * 5.2 + sideSign * 2.4,
              2.8 + Math.random() * 2.6,
              (Math.random() - 0.5) * 5.2,
              0.78,
              2.2,
              7.2,
              0.62,
              Math.random() < 0.45 ? 0x6ee7b7 : 0xe6fff9,
              6.5,
              sideSign * 1.4,
              1.1,
              false
            );
          }
        }
      }

      // Ironclad twin smokestack puffs (soft pooled billboard smoke drifting with wind)
      if (rig.root.visible && rig.smokestacks.length > 0) {
        rig.smokeTimer -= dt;
        if (rig.smokeTimer <= 0) {
          rig.smokeTimer = rig.sailLevel > 0 ? 0.34 : 0.72;
          const windDx = Math.sin(this.windAngle) * 4.2;
          const windDz = Math.cos(this.windAngle) * 4.2;
          for (const localStack of rig.smokestacks) {
            this.scratchVecA.copy(localStack).applyMatrix4(rig.hullPivot.matrixWorld);
            this.spawnSoftPuff(
              this.scratchVecA.x,
              this.scratchVecA.y,
              this.scratchVecA.z,
              windDx + (Math.random() - 0.5) * 1.5,
              4.2 + Math.random() * 1.8,
              windDz + (Math.random() - 0.5) * 1.5,
              1.15,
              1.8,
              5.8,
              0.52,
              0x4d5660,
              -1.2,
              (Math.random() - 0.5) * 1.1,
              0.5,
              false
            );
          }
        }
      }

      // Emit stern wake rings + twin angled V-shaped bow foam waves & frothy stern foam (speed > 5)
      if (rig.root.visible && (rig.lastSpeed > 5 || rig.sailLevel > 0)) {
        rig.wakeTimer -= dt;
        if (rig.wakeTimer <= 0) {
          rig.wakeTimer = rig.lastSpeed > 26 || rig.sailLevel === 2 ? 0.2 : 0.27;
          const sinH = Math.sin(rig.root.rotation.y);
          const cosH = Math.cos(rig.root.rotation.y);
          const bx = rig.root.position.x - sinH * rig.sternWakeOffset;
          const bz = rig.root.position.z - cosH * rig.sternWakeOffset;
          this.spawnWake(bx, bz);

          if (rig.lastSpeed > 5) {
            const spd = rig.lastSpeed;
            const foamY = wy * 0.55 + 0.62;
            // Twin angled bow foam puffs fanning outward in a classic V-wake (0.85s dissolve)
            const bowX = rig.root.position.x + sinH * rig.bowWakeOffset;
            const bowZ = rig.root.position.z + cosH * rig.bowWakeOffset;
            const sideOut = rig.halfBeam * 0.72;
            const outVel = 5.4 + spd * 0.22;
            const aftVel = spd * 0.14;
            for (let side = -1; side <= 1; side += 2) {
              const rx = cosH * side;
              const rz = -sinH * side;
              this.spawnSoftPuff(
                bowX + rx * sideOut,
                foamY,
                bowZ + rz * sideOut,
                rx * outVel - sinH * aftVel,
                0.7 + Math.random() * 0.6,
                rz * outVel - cosH * aftVel,
                0.85,
                2.3,
                7.6,
                0.56,
                0xebfaff,
                1.3,
                side * 0.9,
                1.2,
                false
              );
            }
            // Subtle frothy stern foam puff trailing behind rudder
            this.spawnSoftPuff(
              bx,
              foamY - 0.08,
              bz,
              -sinH * 3.2 + (Math.random() - 0.5) * 1.4,
              0.35,
              -cosH * 3.2 + (Math.random() - 0.5) * 1.4,
              0.92,
              2.6,
              8.2,
              0.44,
              0xdff6ff,
              0.5,
              (Math.random() - 0.5) * 0.8,
              1.1,
              false
            );
            // Bioluminescent night wake sparkles (zero new allocations via pooled additive glow sprites)
            if (this.currentNightFactor > 0.45 && spd > 18 && Math.random() < 0.75) {
              const bioCount = this.graphicsQuality === 'low' ? 1 : 2;
              for (let bi = 0; bi < bioCount; bi++) {
                const lateral = (Math.random() - 0.5) * rig.halfBeam * 1.9;
                const rx = cosH * lateral;
                const rz = -sinH * lateral;
                this.spawnSoftPuff(
                  bx + rx + (Math.random() - 0.5) * 2.4,
                  foamY + 0.08,
                  bz + rz + (Math.random() - 0.5) * 2.4,
                  -sinH * (1.8 + Math.random() * 2.2) + rx * 0.4,
                  0.55 + Math.random() * 0.9,
                  -cosH * (1.8 + Math.random() * 2.2) + rz * 0.4,
                  0.95 + Math.random() * 0.45,
                  1.1 + Math.random() * 0.6,
                  2.9 + Math.random() * 0.9,
                  0.52 * this.currentNightFactor,
                  0x4ef5e8,
                  -0.3,
                  (Math.random() - 0.5) * 1.6,
                  1.4,
                  true
                );
              }
            }
          }
        }
      }

      rig.hpSprite.visible = id !== this.localPlayerId;
    }

    // 5b. Dynamic 3D PointLights: Player Deck Lantern, Nearest Harbor Beacon, & Combat Muzzle/Explosion Flash
    if (localRig && localRig.root.visible && !this.previewPort) {
      const sinH = Math.sin(localRig.root.rotation.y);
      const cosH = Math.cos(localRig.root.rotation.y);
      this.playerDeckLight.position.set(
        localRig.root.position.x + sinH * localRig.sternLanternZ,
        localRig.root.position.y + Math.max(7.5, localRig.sternLanternY + 1.5),
        localRig.root.position.z + cosH * localRig.sternLanternZ
      );
      const deckFlicker = 0.94 + Math.sin(t * 7.3) * 0.06;
      const targetDeckIntensity =
        this.graphicsQuality === 'low' ? 0 : this.currentNightStormFactor * 18 * deckFlicker;
      this.playerDeckLight.intensity += (targetDeckIntensity - this.playerDeckLight.intensity) * (1 - Math.exp(-5 * dt));
    } else {
      this.playerDeckLight.intensity += (0 - this.playerDeckLight.intensity) * (1 - Math.exp(-6 * dt));
    }

    // Nearest Harbor Beacon PointLight (medium/high/ultra, within 680 units)
    if (this.graphicsQuality !== 'low' && this.ports.length > 0 && this.currentNightStormFactor > 0.02) {
      let nearestPort: PortDef | null = null;
      let nearestDistSq = 680 * 680;
      for (let i = 0; i < this.ports.length; i++) {
        const p = this.ports[i];
        const dx = p.x - anchorX;
        const dz = p.z - anchorZ;
        const dSq = dx * dx + dz * dz;
        if (dSq < nearestDistSq) {
          nearestDistSq = dSq;
          nearestPort = p;
        }
      }
      if (nearestPort) {
        const dist = Math.sqrt(nearestDistSq);
        const distFade = Math.max(0, Math.min(1, (680 - dist) / 140));
        const isOutlaw = nearestPort.archStyle === 'outlaw' || nearestPort.kingdom === 'outlaw' || !nearestPort.isSafeHarbor;
        const isJade =
          Boolean(nearestPort.isDiscoveryOnly) ||
          nearestPort.archStyle === 'jianchao' ||
          nearestPort.id.includes('dragon') ||
          nearestPort.id.includes('crag') ||
          nearestPort.id.includes('long');
        const targetColorHex = isOutlaw ? 0xff6b3d : isJade ? 0x5cf5e8 : 0xffc864;
        const lightDx = this.harborBeaconLight.position.x - nearestPort.x;
        const lightDz = this.harborBeaconLight.position.z - nearestPort.z;
        const needSnap = this.harborBeaconLight.intensity < 0.1 || lightDx * lightDx + lightDz * lightDz > 300 * 300;
        if (needSnap) {
          this.harborBeaconLight.position.set(nearestPort.x, 26, nearestPort.z);
          this.harborBeaconLight.color.setHex(targetColorHex);
        } else {
          const posLerp = 1 - Math.exp(-5 * dt);
          this.harborBeaconLight.position.x += (nearestPort.x - this.harborBeaconLight.position.x) * posLerp;
          this.harborBeaconLight.position.y = 26;
          this.harborBeaconLight.position.z += (nearestPort.z - this.harborBeaconLight.position.z) * posLerp;
          this.harborBeaconLight.color.lerp(this.scratchTmpColor.setHex(targetColorHex), posLerp);
        }
        const harborFlicker = 0.95 + Math.sin(t * 3.1) * 0.05;
        const targetHarborInt = this.currentNightStormFactor * 38 * distFade * harborFlicker;
        this.harborBeaconLight.intensity += (targetHarborInt - this.harborBeaconLight.intensity) * (1 - Math.exp(-4.5 * dt));
      } else {
        this.harborBeaconLight.intensity += (0 - this.harborBeaconLight.intensity) * (1 - Math.exp(-5 * dt));
      }
    } else {
      this.harborBeaconLight.intensity += (0 - this.harborBeaconLight.intensity) * (1 - Math.exp(-6 * dt));
    }

    // Combat Muzzle / Explosion / Sect-Skill Flash PointLight rapid decay
    if (this.combatFlashLight.intensity > 0.05) {
      this.combatFlashLight.intensity *= Math.exp(-14 * dt);
      if (this.combatFlashLight.intensity < 0.05) {
        this.combatFlashLight.intensity = 0;
      }
    }

    // Dynamic Boss / Pirate Threat Aura PointLight (prioritizing bosses over regular pirates within 460 units)
    if (this.graphicsQuality !== 'low' && this.latestSnapshot) {
      const snapShips = this.latestSnapshot.ships;
      const maxThreatDistSq = 460 * 460;
      let bestThreatShip: SerializedShip | null = null;
      let bestThreatRig: ShipRig | null = null;
      let bestThreatIsBoss = false;
      let bestThreatDistSq = maxThreatDistSq;

      for (let i = 0; i < snapShips.length; i++) {
        const s = snapShips[i];
        if (!s.alive) continue;
        const isBoss = Boolean(s.isBoss);
        if (!isBoss && s.kind !== 'pirate') continue;
        const rig = this.shipRigs.get(s.id);
        if (!rig || !rig.root.visible) continue;

        const dx = rig.root.position.x - anchorX;
        const dz = rig.root.position.z - anchorZ;
        const dSq = dx * dx + dz * dz;
        if (dSq > maxThreatDistSq) continue;

        if (isBoss) {
          if (!bestThreatIsBoss || dSq < bestThreatDistSq) {
            bestThreatShip = s;
            bestThreatRig = rig;
            bestThreatIsBoss = true;
            bestThreatDistSq = dSq;
          }
        } else if (!bestThreatIsBoss && dSq < bestThreatDistSq) {
          bestThreatShip = s;
          bestThreatRig = rig;
          bestThreatDistSq = dSq;
        }
      }

      if (bestThreatShip && bestThreatRig) {
        this.nearbyThreatLight.position.set(
          bestThreatRig.root.position.x,
          bestThreatRig.root.position.y + 18,
          bestThreatRig.root.position.z
        );
        const threatColorHex = bestThreatRig.isSeaSerpent
          ? 0x2df5c8
          : bestThreatShip.isBoss
            ? 0x46e8ff
            : 0xff5a2a;
        this.nearbyThreatLight.color.setHex(threatColorHex);
        const targetThreatInt =
          (bestThreatShip.isBoss ? 44 : 22) *
          (0.28 + this.currentNightStormFactor * 0.72) *
          (0.92 + Math.sin(t * 5.2) * 0.08);
        this.nearbyThreatLight.intensity +=
          (targetThreatInt - this.nearbyThreatLight.intensity) * (1 - Math.exp(-5 * dt));
      } else {
        this.nearbyThreatLight.intensity += (0 - this.nearbyThreatLight.intensity) * (1 - Math.exp(-6 * dt));
      }
    } else {
      this.nearbyThreatLight.intensity += (0 - this.nearbyThreatLight.intensity) * (1 - Math.exp(-6 * dt));
    }

    // 5c. Dynamic 3D Port & Starboard Broadside Firing Arcs (zero per-frame allocations)
    let meShip: SerializedShip | null = null;
    if (this.localPlayerId && this.latestSnapshot) {
      const snapShips = this.latestSnapshot.ships;
      for (let i = 0; i < snapShips.length; i++) {
        if (snapShips[i].id === this.localPlayerId) {
          meShip = snapShips[i];
          break;
        }
      }
    }
    if (!meShip || !meShip.alive || meShip.inSafeHarbor || !localRig || !localRig.root.visible || this.previewPort) {
      this.broadsideArcGroup.visible = false;
    } else {
      const meX = localRig.root.position.x;
      const meZ = localRig.root.position.z;
      const h = localRig.root.rotation.y;
      const portNx = Math.cos(h);
      const portNz = -Math.sin(h);
      let hasNearbyHostile = false;
      let portLocked = false;
      let starboardLocked = false;
      const snapShips = this.latestSnapshot!.ships;
      const nearRangeSq = 320 * 320;
      const lockRangeSq = 205 * 205;
      for (let i = 0; i < snapShips.length; i++) {
        const other = snapShips[i];
        if (!other.alive) continue;
        if (other.kind !== 'pirate' && other.kind !== 'demon') continue;
        const dx = other.x - meX;
        const dz = other.z - meZ;
        const distSq = dx * dx + dz * dz;
        if (distSq <= nearRangeSq) {
          hasNearbyHostile = true;
          if (distSq > 0.0001 && distSq <= lockRangeSq) {
            const invDist = 1 / Math.sqrt(distSq);
            const dotPort = (dx * portNx + dz * portNz) * invDist;
            if (dotPort > 0.72) {
              portLocked = true;
            } else if (dotPort < -0.72) {
              starboardLocked = true;
            }
          }
        }
      }

      if (!hasNearbyHostile) {
        this.broadsideArcGroup.visible = false;
      } else {
        this.broadsideArcGroup.visible = true;
        this.broadsideArcGroup.position.set(meX, 0, meZ);
        this.broadsideArcGroup.rotation.y = h;
        const lockOpacity = 0.34 + 0.08 * Math.sin(t * 7);
        if (portLocked) {
          this.portArcMat.color.setHex(0xff6b4a);
          this.portArcMat.opacity = lockOpacity;
        } else {
          this.portArcMat.color.setHex(0x34d399);
          this.portArcMat.opacity = 0.15;
        }
        if (starboardLocked) {
          this.starboardArcMat.color.setHex(0xff6b4a);
          this.starboardArcMat.opacity = lockOpacity;
        } else {
          this.starboardArcMat.color.setHex(0x34d399);
          this.starboardArcMat.opacity = 0.15;
        }
      }
    }

    // 5d. Ship Damage Smoke, Active Deck Fire (burnTimer) & Crippled Sails (sailCrippleTimer) VFX (zero allocations)
    if (this.latestSnapshot) {
      const snapShips = this.latestSnapshot.ships;
      const dmgWindDx = Math.sin(this.windAngle) * 3.6;
      const dmgWindDz = Math.cos(this.windAngle) * 3.6;
      const lowQ = this.graphicsQuality === 'low';
      for (let i = 0; i < snapShips.length; i++) {
        const s = snapShips[i];
        if (!s.alive) continue;
        const statusShip = s as SerializedShip & { burnTimer?: number; sailCrippleTimer?: number };
        const burnTimer = statusShip.burnTimer ?? 0;
        const sailCrippleTimer = statusShip.sailCrippleTimer ?? 0;
        const hpRatio = s.hp / Math.max(1, s.maxHp);
        const needsDamageSmoke = !s.isSeaSerpent && hpRatio < 0.5;
        const needsBurnVfx = burnTimer > 0;
        const needsCrippleVfx = !s.isSeaSerpent && sailCrippleTimer > 0;
        if (!needsDamageSmoke && !needsBurnVfx && !needsCrippleVfx) continue;

        const rig = this.shipRigs.get(s.id);
        if (!rig || !rig.root.visible) continue;

        if (needsDamageSmoke && !rig.isSeaSerpent) {
          rig.damageSmokeTimer -= dt;
          if (rig.damageSmokeTimer <= 0) {
            rig.damageSmokeTimer = hpRatio < 0.25 ? 0.22 : 0.48;
            const baseX = rig.root.position.x + (Math.random() - 0.5) * rig.halfBeam * 1.1;
            const baseY = rig.root.position.y + 3.8 + Math.random() * 1.4;
            const baseZ = rig.root.position.z + (Math.random() - 0.5) * rig.halfBeam * 1.6;
            this.spawnSoftPuff(
              baseX,
              baseY,
              baseZ,
              dmgWindDx + (Math.random() - 0.5) * 1.4,
              3.8 + Math.random() * 1.6,
              dmgWindDz + (Math.random() - 0.5) * 1.4,
              1.35,
              1.8,
              6.8,
              hpRatio < 0.25 ? 0.68 : 0.52,
              0x3b424c,
              -0.9,
              (Math.random() - 0.5) * 1.2,
              0.45,
              false
            );
            if (hpRatio < 0.25) {
              this.spawnSoftPuff(
                baseX + (Math.random() - 0.5) * 1.8,
                baseY + 0.4,
                baseZ + (Math.random() - 0.5) * 1.8,
                dmgWindDx * 0.75 + (Math.random() - 0.5) * 2.8,
                5.6 + Math.random() * 2.8,
                dmgWindDz * 0.75 + (Math.random() - 0.5) * 2.8,
                0.72,
                1.1,
                2.6,
                0.92,
                0xff7b29,
                -1.6,
                (Math.random() - 0.5) * 2.4,
                0.6,
                true
              );
            }
          }
        }

        if (needsBurnVfx) {
          rig.burnVfxTimer -= dt;
          if (rig.burnVfxTimer <= 0) {
            rig.burnVfxTimer = lowQ ? 0.22 : 0.12 + Math.random() * 0.06;
            const spreadBeam = Math.max(2.6, rig.halfBeam);
            const fx = rig.root.position.x + (Math.random() - 0.5) * spreadBeam * 1.45;
            const fy = rig.root.position.y + 3.4 + Math.random() * 1.7;
            const fz = rig.root.position.z + (Math.random() - 0.5) * spreadBeam * 2.2;
            const flameOpacity = Math.min(1.0, 0.9 + this.currentNightFactor * 0.1);
            // Blazing orange-red deck flame
            this.spawnSoftPuff(
              fx,
              fy,
              fz,
              dmgWindDx * 0.65 + (Math.random() - 0.5) * 2.4,
              5.4 + Math.random() * 2.8,
              dmgWindDz * 0.65 + (Math.random() - 0.5) * 2.4,
              0.52 + Math.random() * 0.24,
              2.2 + Math.random() * 0.9,
              4.8 + Math.random() * 1.4,
              flameOpacity,
              0xff5a1f,
              -1.8,
              (Math.random() - 0.5) * 2.6,
              0.5,
              true
            );
            // Bright golden-amber rising ember core
            this.spawnSoftPuff(
              fx + (Math.random() - 0.5) * 1.4,
              fy + 0.5,
              fz + (Math.random() - 0.5) * 1.4,
              dmgWindDx * 0.5 + (Math.random() - 0.5) * 3.2,
              7.6 + Math.random() * 3.4,
              dmgWindDz * 0.5 + (Math.random() - 0.5) * 3.2,
              0.44 + Math.random() * 0.22,
              1.1 + Math.random() * 0.4,
              2.5 + Math.random() * 0.6,
              0.96,
              0xffb84d,
              -2.2,
              (Math.random() - 0.5) * 3.4,
              0.55,
              true
            );
            // Dark curling fire smoke rising off the deck
            if (!lowQ || Math.random() < 0.6) {
              this.spawnSoftPuff(
                fx + (Math.random() - 0.5) * 1.2,
                fy + 1.4,
                fz + (Math.random() - 0.5) * 1.2,
                dmgWindDx * 1.15 + (Math.random() - 0.5) * 1.6,
                4.2 + Math.random() * 1.8,
                dmgWindDz * 1.15 + (Math.random() - 0.5) * 1.6,
                1.35 + Math.random() * 0.35,
                2.2,
                7.6,
                0.64,
                0x282d35,
                -0.8,
                (Math.random() - 0.5) * 1.6,
                0.42,
                false
              );
            }
          }
        }

        if (needsCrippleVfx && !rig.isSeaSerpent) {
          rig.crippleVfxTimer -= dt;
          if (rig.crippleVfxTimer <= 0) {
            rig.crippleVfxTimer = lowQ ? 0.28 : 0.16 + Math.random() * 0.08;
            const mastBaseY = rig.lastIsBoss ? 11.5 : 8.2;
            const mastSpanY = rig.lastIsBoss ? 8.5 : 6.2;
            const sx = rig.root.position.x + (Math.random() - 0.5) * rig.halfBeam * 1.2;
            const sy = rig.root.position.y + mastBaseY + Math.random() * mastSpanY;
            const sz = rig.root.position.z + (Math.random() - 0.5) * rig.halfBeam * 1.8;
            this.spawnSoftPuff(
              sx,
              sy,
              sz,
              dmgWindDx * 2.1 + (Math.random() - 0.5) * 3.0,
              -0.5 + Math.random() * 2.0,
              dmgWindDz * 2.1 + (Math.random() - 0.5) * 3.0,
              0.62 + Math.random() * 0.24,
              1.4,
              4.2,
              0.72,
              0x8beeff,
              1.2,
              (Math.random() - 0.5) * 4.5,
              0.7,
              true
            );
          }
        }
      }
    }

    // 5e. Tactical Projectile In-Flight VFX (chain shot spin, fire shot embers & high-arc mortar comet trails, zero allocations)
    for (const vis of this.projectileMeshes.values()) {
      if (vis.ammoType === 'chain') {
        vis.ball.rotation.y += dt * 16;
        vis.ball.rotation.x += dt * 11;
      } else if (vis.ammoType === 'fire' || vis.isHighArc) {
        vis.emberTimer -= dt;
        if (vis.emberTimer <= 0) {
          vis.emberTimer = this.graphicsQuality === 'low' ? 0.08 : 0.038 + Math.random() * 0.024;
          const px = vis.group.position.x + (Math.random() - 0.5) * 0.9;
          const py = vis.group.position.y + (Math.random() - 0.5) * 0.9;
          const pz = vis.group.position.z + (Math.random() - 0.5) * 0.9;
          const puffColor = vis.isHighArc
            ? Math.random() < 0.65
              ? 0xff9a3c
              : 0xff4d28
            : Math.random() < 0.55
              ? 0xff4d1a
              : 0xffb84d;
          this.spawnSoftPuff(
            px,
            py,
            pz,
            (Math.random() - 0.5) * 2.6,
            1.6 + Math.random() * 2.2,
            (Math.random() - 0.5) * 2.6,
            vis.isHighArc ? 0.42 + Math.random() * 0.2 : 0.34 + Math.random() * 0.18,
            vis.isHighArc ? 1.8 : 1.4,
            vis.isHighArc ? 4.0 : 3.1,
            0.92,
            puffColor,
            -1.2,
            (Math.random() - 0.5) * 3.0,
            0.65,
            true
          );
        }
      }
    }

    // 6. Bobbing Treasure Chests, Drift Relics & Orbiting Northern Demon Cores (寒北妖核)
    for (const mesh of this.chestMeshes.values()) {
      const c = mesh.userData.chest as ChestState | undefined;
      if (!c) continue;
      mesh.position.y = sampleWaveHeight(c.x, c.z, t, waveAmp) * 0.8 + Math.sin(t * 2.5 + c.bobPhase) * 0.38 + 0.25;
      mesh.rotation.y += dt * (c.isDemonCore ? 1.4 : c.isRelic ? 1.1 : 0.8);
      if (c.isDemonCore) {
        const ring = mesh.getObjectByName('demonShardRing');
        if (ring) ring.rotation.y -= dt * 2.8;
      }
    }

    // 7. Update Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      const r = p.life / p.maxLife;
      p.vy -= p.gravity * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      const sc = p.scaleStart + (p.scaleEnd - p.scaleStart) * r;
      p.mesh.scale.setScalar(Math.max(0.02, sc));
    }

    // 7b. Update Pooled Soft-Puff Billboard Particles (bow waves, stern foam, cannon smoke, water geysers)
    const spPool = this.spriteParticlePool;
    for (let i = 0; i < spPool.length; i++) {
      const sp = spPool[i];
      if (!sp.active) continue;
      sp.life += dt;
      if (sp.life >= sp.maxLife) {
        sp.active = false;
        sp.sprite.visible = false;
        continue;
      }
      const r = sp.life / sp.maxLife;
      if (sp.drag > 0) {
        const damp = Math.exp(-sp.drag * dt);
        sp.vx *= damp;
        sp.vz *= damp;
      }
      sp.vy -= sp.gravity * dt;
      sp.sprite.position.x += sp.vx * dt;
      sp.sprite.position.y += sp.vy * dt;
      sp.sprite.position.z += sp.vz * dt;
      const sc = sp.scaleStart + (sp.scaleEnd - sp.scaleStart) * (1 - (1 - r) * (1 - r));
      sp.sprite.scale.setScalar(Math.max(0.05, sc));
      sp.mat.opacity = sp.opacityStart * (1 - r) * (1 - r * 0.35);
      if (sp.rotSpeed !== 0) {
        sp.mat.rotation += sp.rotSpeed * dt;
      }
    }

    // 8. Update Transient Sect Skill, Boss & Discovery Meshes
    for (let i = this.transientFxs.length - 1; i >= 0; i--) {
      const fx = this.transientFxs[i];
      fx.life += dt;
      if (fx.life >= fx.maxLife) {
        this.scene.remove(fx.obj);
        fx.mat.dispose();
        fx.disposableGeo?.dispose();
        this.transientFxs.splice(i, 1);
        continue;
      }
      const r = fx.life / fx.maxLife;
      fx.mat.opacity = fx.baseOpacity * (1 - r);
      if (fx.mode === 'ring_expand' || fx.mode === 'sphere_expand') {
        const sc = 1 + (fx.expandScale - 1) * (1 - (1 - r) * (1 - r));
        fx.obj.scale.setScalar(sc);
      } else if (fx.mode === 'pillar_fade') {
        const scXZ = 1 + (fx.expandScale - 1) * r;
        fx.obj.scale.set(scXZ, 1, scXZ);
      } else if (fx.mode === 'crescent_sweep') {
        fx.obj.position.x += fx.speedX * dt;
        fx.obj.position.z += fx.speedZ * dt;
        const sc = 1 + (fx.expandScale - 1) * r;
        fx.obj.scale.set(sc, 1, sc);
      }
    }

    // 9. Update Foam Wakes
    for (let i = this.wakes.length - 1; i >= 0; i--) {
      const w = this.wakes[i];
      w.life += dt;
      if (w.life >= w.maxLife) {
        this.scene.remove(w.mesh);
        (w.mesh.material as THREE.Material).dispose();
        this.wakes.splice(i, 1);
        continue;
      }
      const r = w.life / w.maxLife;
      const sc = 1 + r * 3.9;
      w.mesh.scale.set(sc, sc, 1);
      (w.mesh.material as THREE.MeshBasicMaterial).opacity = 0.44 * (1 - r);
    }

    // 10. Camera Rig & Shadow Frustum Tracking (zero per-frame allocations)
    if (this.previewPort) {
      // Scenic harbor camera orbit when docked in a Port Modal
      const p = this.previewPort;
      const orbitA = t * 0.14;
      const orbitR = Math.max(135, p.radius * 2.1);
      this.scratchVecA.set(p.x, Math.min(28, p.height * 0.45 + 10), p.z);
      this.scratchVecB.set(p.x + Math.sin(orbitA) * orbitR, 58 + p.height * 0.35, p.z + Math.cos(orbitA) * orbitR);
      this.camFocus.lerp(this.scratchVecA, 1 - Math.exp(-4.5 * dt));
      this.camPosCurrent.lerp(this.scratchVecB, 1 - Math.exp(-3.8 * dt));

      this.sunLight.position.set(p.x + this.scratchSunDir.x, this.scratchSunDir.y, p.z + this.scratchSunDir.z);
      this.sunLight.target.position.set(p.x, 0, p.z);
      this.sunLight.target.updateMatrixWorld();
    } else if (localRig) {
      // Responsive chase camera around local player's ship
      const fx = localRig.root.position.x + Math.sin(localRig.root.rotation.y) * 14;
      const fz = localRig.root.position.z + Math.cos(localRig.root.rotation.y) * 14;
      this.scratchVecA.set(fx, 6.5, fz);
      this.camFocus.lerp(this.scratchVecA, 1 - Math.exp(-7 * dt));

      const camAngle = localRig.root.rotation.y + this.camYawOffset;
      const classZoomBonus =
        localRig.lastShipClass === 'dragon_dreadnought'
          ? 22
          : localRig.lastShipClass === 'treasure'
            ? 16
            : localRig.lastShipClass === 'merchant_galleon'
              ? 12
              : localRig.lastShipClass === 'crimson_frigate'
                ? 10
                : localRig.lastShipClass === 'ironclad'
                  ? 8
                  : localRig.lastShipClass === 'brigantine'
                    ? 4
                    : 0;
      const effectiveDist = this.camDist + classZoomBonus;
      const horiz = Math.cos(this.camPitch) * effectiveDist;
      const vert = Math.sin(this.camPitch) * effectiveDist;
      this.scratchVecB.set(
        this.camFocus.x - Math.sin(camAngle) * horiz,
        this.camFocus.y + vert,
        this.camFocus.z - Math.cos(camAngle) * horiz
      );
      this.camPosCurrent.lerp(this.scratchVecB, 1 - Math.exp(-5.5 * dt));

      this.sunLight.position.set(
        localRig.root.position.x + this.scratchSunDir.x,
        this.scratchSunDir.y,
        localRig.root.position.z + this.scratchSunDir.z
      );
      this.sunLight.target.position.set(localRig.root.position.x, 0, localRig.root.position.z);
      this.sunLight.target.updateMatrixWorld();
    } else {
      // Launch Overlay: smoothly orbit 金鼎島 (ports[0] or (-180, 120)) showcasing coin walls & 財神樓
      const homeX = this.ports[0]?.x ?? -180;
      const homeZ = this.ports[0]?.z ?? 120;
      const homeR = this.ports[0]?.radius ?? 78;
      const orbitA = t * 0.12;
      const dist = Math.max(185, homeR * 2.35);
      this.camFocus.set(homeX, 18, homeZ);
      this.camPosCurrent.set(homeX + Math.sin(orbitA) * dist, 76, homeZ + Math.cos(orbitA) * dist);
      this.sunLight.position.set(homeX + this.scratchSunDir.x, this.scratchSunDir.y, homeZ + this.scratchSunDir.z);
      this.sunLight.target.position.set(homeX, 0, homeZ);
      this.sunLight.target.updateMatrixWorld();
    }

    // Additive decaying trauma-squared camera shake
    let sx = 0;
    let sy = 0;
    if (this.trauma > 0) {
      this.trauma = Math.max(0, this.trauma - 1.35 * dt);
      this.shakeTime += dt * 32;
      const mag = this.trauma * this.trauma * this.shakeStrength * 2.4;
      sx = Math.sin(this.shakeTime * 1.7) * mag;
      sy = Math.sin(this.shakeTime * 2.3) * mag;
    }

    this.camera.position.set(this.camPosCurrent.x + sx, this.camPosCurrent.y + sy, this.camPosCurrent.z);
    this.camera.lookAt(this.camFocus);
    this.renderer.render(this.scene, this.camera);
  }

  public getLatestSnapshot(): WorldSnapshot | null {
    return this.latestSnapshot;
  }

  private onResize(): void {
    const dprCap = this.getDprCap(this.graphicsQuality);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  public dispose(): void {
    this.renderer.setAnimationLoop(null);
    this.timer.dispose();
    window.removeEventListener('resize', this.handleResizeBound);
    window.removeEventListener('pointermove', this.handlePtrMoveBound);
    window.removeEventListener('pointerup', this.handlePtrUpBound);
    window.removeEventListener('pointercancel', this.handlePtrUpBound);
    this.activePointers.clear();
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePtrDownBound);
    this.renderer.domElement.removeEventListener('wheel', this.handleWheelBound);
    this.clearWorldGeography();
    const disposedWonderGeos = new Set<THREE.BufferGeometry>();
    const disposedWonderMats = new Set<THREE.Material>();
    this.wonderGroup.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        if (obj.geometry && !disposedWonderGeos.has(obj.geometry)) {
          disposedWonderGeos.add(obj.geometry);
          obj.geometry.dispose();
        }
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m && !disposedWonderMats.has(m)) {
            disposedWonderMats.add(m);
            m.dispose();
          }
        }
      } else if (obj instanceof THREE.Sprite) {
        if (obj.material && !disposedWonderMats.has(obj.material)) {
          disposedWonderMats.add(obj.material);
          obj.material.dispose();
        }
      }
    });
    this.wonderGroup.clear();
    this.scene.remove(this.wonderGroup);
    this.wonderVisuals.length = 0;
    if (this.continentMesh) {
      this.scene.remove(this.continentMesh);
      this.continentMesh.geometry.dispose();
      (this.continentMesh.material as THREE.Material).dispose();
      this.continentMesh = null;
    }
    if (this.shoreFoamMesh) {
      this.scene.remove(this.shoreFoamMesh);
      this.shoreFoamMesh.geometry.dispose();
      (this.shoreFoamMesh.material as THREE.Material).dispose();
      this.shoreFoamMesh = null;
      this.shoreFoamMat = null;
    }
    this.reefFoamInstanced = null;
    this.reefFoamMat = null;
    this.reefFoamData = null;
    this.terrainDetailTex?.dispose();
    this.terrainDetailTex = null;
    this.texPack.dispose();
    this.oceanNormalTex.dispose();
    this.oceanNormalTex2.dispose();
    this.shimmerTex.dispose();
    this.shimmerMat.dispose();
    this.shimmerGrid.geometry.dispose();
    this.scene.remove(this.waterGlintMesh);
    this.waterGlintGeo.dispose();
    this.waterGlintMat.dispose();
    this.scene.remove(this.harborBeaconLight);
    this.scene.remove(this.combatFlashLight);
    this.scene.remove(this.nearbyThreatLight);
    this.nearbyThreatLight.dispose();
    this.oceanGeo.dispose();
    this.oceanMat.dispose();
    for (const tm of this.terrainMeshes) {
      this.scene.remove(tm);
      tm.geometry.dispose();
      (tm.material as THREE.Material).dispose();
    }
    this.terrainMeshes.length = 0;
    this.marketBoomRing.geometry.dispose();
    this.marketBoomRingMat.dispose();
    this.scene.remove(this.conquestRingGroup);
    this.conquestOuterRing.geometry.dispose();
    this.conquestOuterRingMat.dispose();
    this.conquestInnerRing.geometry.dispose();
    this.conquestInnerRingMat.dispose();
    this.scene.remove(this.encounterBeaconGroup);
    this.encounterRing.geometry.dispose();
    this.encounterRingMat.dispose();
    this.encounterBeam.geometry.dispose();
    this.encounterBeamMat.dispose();
    this.encounterCore.geometry.dispose();
    this.encounterCoreMat.dispose();
    const disposedTreasureGeos = new Set<THREE.BufferGeometry>();
    const disposedTreasureMats = new Set<THREE.Material>();
    this.treasureBeaconGroup.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        if (obj.geometry && !disposedTreasureGeos.has(obj.geometry)) {
          disposedTreasureGeos.add(obj.geometry);
          obj.geometry.dispose();
        }
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m && !disposedTreasureMats.has(m)) {
            disposedTreasureMats.add(m);
            m.dispose();
          }
        }
      } else if (obj instanceof THREE.Sprite) {
        if (obj.material && !disposedTreasureMats.has(obj.material)) {
          disposedTreasureMats.add(obj.material);
          obj.material.dispose();
        }
      }
    });
    this.treasureBeaconGroup.clear();
    this.scene.remove(this.treasureBeaconGroup);
    this.scene.remove(this.broadsideArcGroup);
    this.portArcMesh.geometry.dispose();
    this.portArcMat.dispose();
    this.starboardArcMesh.geometry.dispose();
    this.starboardArcMat.dispose();
    for (const rig of this.shipRigs.values()) {
      this.disposeWantedAuraRing(rig);
      rig.hpBarTex.dispose();
      (rig.hpSprite.material as THREE.Material).dispose();
      for (const lh of rig.lanternHalos) lh.mat.dispose();
      for (const elh of rig.escortLanternHalos) elh.mat.dispose();
    }
    this.shipRigs.clear();
    for (const sp of this.spriteParticlePool) {
      this.scene.remove(sp.sprite);
      sp.mat.dispose();
    }
    this.spriteParticlePool.length = 0;
    this.sunHaloMat.dispose();
    this.sunDisc.geometry.dispose();
    this.sunDiscMat.dispose();
    this.projGlowMat.dispose();
    this.projChainGlowMat.dispose();
    this.projFireGlowMat.dispose();
    this.projTailGeo.dispose();
    this.projTailMat.dispose();
    this.projChainTailMat.dispose();
    this.projFireTailMat.dispose();
    this.ballGeo.dispose();
    this.ballMat.dispose();
    this.chainBallMat.dispose();
    this.fireBallMat.dispose();
    this.particleGeo.dispose();
    this.wakeGeo.dispose();
    this.vortexTexOuter?.dispose();
    this.vortexTexInner?.dispose();
    this.envRenderTarget?.dispose();
    this.envRenderTarget = null;
    this.pmremGenerator?.dispose();
    this.pmremGenerator = null;
    this.scene.environment = null;
    this.renderer.dispose();
  }
}
