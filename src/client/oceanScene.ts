import * as THREE from 'three';
import type {
  ArchStyle,
  ChestState,
  EscortKind,
  LangCode,
  PortDef,
  SectSkillId,
  SerializedShip,
  ShipClassId,
  ShipKind,
  WeatherKind,
  WhirlpoolDef,
  WorldEvent,
  WorldSnapshot,
} from '../shared/types';
import {
  FANTATOPIA_LAND_GRID,
  FANTATOPIA_REEF_CELLS,
  MAP_CELL_SIZE,
  MAP_COLS,
  MAP_ROWS,
  gridToWorldX,
  gridToWorldZ,
  isCoastalLandCell,
  isLandCell,
} from '../shared/fantatopiaMap';
import type { NavalAudio } from './audio';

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
  lanternHalos: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; baseScale: number }[];
  smokestacks: THREE.Vector3[];
  smokeTimer: number;
  sternWakeOffset: number;
  escortSignature: string;
  escortMeshes: THREE.Group[];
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
  lastSpeed: number;
  lastLang: LangCode;
  targetPos: THREE.Vector3;
  targetHeading: number;
  targetHeel: number;
  sailLevel: 0 | 1 | 2;
  windMult: number;
  windBuffTimer: number;
  wakeTimer: number;
}

interface PortBannerRecord {
  port: PortDef;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
  sprite: THREE.Sprite;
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
  junk: { 'zh-TW': '福船', 'zh-CN': '福船', en: 'Junk' },
  ironclad: { 'zh-TW': '鐵殼', 'zh-CN': '铁壳', en: 'Ironclad' },
  treasure: { 'zh-TW': '寶船', 'zh-CN': '宝船', en: 'Treasure' },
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
    bg: 0xc85c48,
    fog: 0xdf825d,
    skyTint: 0xf29672,
    sunColor: 0xff7b40,
    sunInt: 2.02,
    hemiSky: 0xffae7c,
    hemiGround: 0x272a46,
    hemiInt: 0.94,
    oceanEmissive: 0x1d1426,
    oceanTint: 0xdaa89a,
    cloudTint: 0xff9e7a,
    nightFactor: 0.52,
  },
  {
    t: 0.75,
    bg: 0x13203f,
    fog: 0x18284b,
    skyTint: 0x283e72,
    sunColor: 0xa2c8ff,
    sunInt: 1.18,
    hemiSky: 0x4e70b0,
    hemiGround: 0x0b162c,
    hemiInt: 0.64,
    oceanEmissive: 0x041026,
    oceanTint: 0x6a8ab8,
    cloudTint: 0x3b4e74,
    nightFactor: 1.0,
  },
  {
    t: 0.92,
    bg: 0x111d3a,
    fog: 0x162444,
    skyTint: 0x243868,
    sunColor: 0xaccfff,
    sunInt: 1.12,
    hemiSky: 0x4969a6,
    hemiGround: 0x0a1428,
    hemiInt: 0.62,
    oceanEmissive: 0x040f24,
    oceanTint: 0x6484b4,
    cloudTint: 0x384b6f,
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

export class OceanScene {
  public readonly renderer: THREE.WebGLRenderer;
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;

  private readonly timer = new THREE.Timer();
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly sunLight: THREE.DirectionalLight;
  private readonly sunDisc: THREE.Mesh;
  private readonly sunDiscMat: THREE.MeshBasicMaterial;
  private readonly skyDome: THREE.Mesh;
  private readonly skyDomeMat: THREE.MeshBasicMaterial;
  private readonly starfield: THREE.Points;
  private readonly starMat: THREE.PointsMaterial;
  private readonly fog: THREE.FogExp2;
  private readonly oceanGeo: THREE.PlaneGeometry;
  private readonly oceanBasePos: Float32Array;
  private readonly oceanColorAttr: THREE.BufferAttribute;
  private readonly oceanMat: THREE.MeshPhysicalMaterial;
  private readonly oceanMesh: THREE.Mesh;
  private readonly shimmerGrid: THREE.Mesh;
  private readonly seabed: THREE.Mesh;
  private readonly terrainMeshes: THREE.InstancedMesh[] = [];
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

  // 3D Sea Encounter Signal Flare Beacon (reusable pulsing ring + 180u sky flare pillar)
  private readonly encounterBeaconGroup: THREE.Group;
  private readonly encounterRing: THREE.Mesh;
  private readonly encounterRingMat: THREE.MeshBasicMaterial;
  private readonly encounterBeam: THREE.Mesh;
  private readonly encounterBeamMat: THREE.MeshBasicMaterial;
  private readonly encounterCore: THREE.Mesh;
  private readonly encounterCoreMat: THREE.MeshBasicMaterial;

  private readonly worldGeoGroup = new THREE.Group();
  private ports: PortDef[] = [];
  private whirlpools: WhirlpoolDef[] = [];
  private lang: LangCode = 'zh-TW';

  private readonly portBanners: PortBannerRecord[] = [];
  private readonly harborRingMats: { mat: THREE.MeshBasicMaterial; baseOpacity: number; phase: number }[] = [];
  private readonly lighthouseBeacons: THREE.Group[] = [];
  private readonly portLanterns: { halo: THREE.Mesh; mat: THREE.MeshBasicMaterial; baseScale: number; phase: number }[] = [];
  private readonly rotatingCoins: THREE.Object3D[] = [];
  private readonly animatedFlames: AnimatedFlame[] = [];
  private readonly swordQiOrbits: SwordQiOrbit[] = [];
  private readonly whirlpoolVisuals: WhirlpoolVisual[] = [];
  private readonly seagulls: SeagullRig[] = [];

  private readonly shipRigs = new Map<string, ShipRig>();
  private readonly projectileMeshes = new Map<number, THREE.Mesh>();
  private readonly chestMeshes = new Map<number, THREE.Group>();
  private readonly particles: Particle[] = [];
  private readonly wakes: WakeRing[] = [];
  private readonly transientFxs: TransientFx[] = [];

  // Shared reusable particle & projectile assets
  private readonly ballGeo = new THREE.SphereGeometry(0.95, 10, 8);
  private readonly ballMat = new THREE.MeshStandardMaterial({ color: 0x1d2329, roughness: 0.38, metalness: 0.72 });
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
  private handlePtrUpBound: () => void;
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
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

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
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.05;
    this.scene.add(sun);
    this.scene.add(sun.target);
    this.sunLight = sun;

    // Celestial Sun / Moon disc arcing across the sky
    this.sunDiscMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4, fog: false });
    this.sunDisc = new THREE.Mesh(new THREE.SphereGeometry(68, 18, 14), this.sunDiscMat);
    this.sunDisc.position.set(1250, 880, 1080);
    this.scene.add(this.sunDisc);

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
      size: 24,
      sizeAttenuation: true,
      vertexColors: true,
      transparent: true,
      opacity: 0,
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

    this.oceanMat = new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      color: 0xffffff,
      emissive: 0x032030,
      roughness: 0.17,
      metalness: 0.08,
      clearcoat: 0.78,
      clearcoatRoughness: 0.18,
      flatShading: true,
    });
    this.oceanMesh = new THREE.Mesh(this.oceanGeo, this.oceanMat);
    this.oceanMesh.receiveShadow = true;
    this.scene.add(this.oceanMesh);

    // Subtle specular foam/navigation shimmer lattice across the open sea
    const shimmerCanvas = document.createElement('canvas');
    shimmerCanvas.width = 128;
    shimmerCanvas.height = 128;
    const shCtx = shimmerCanvas.getContext('2d')!;
    shCtx.clearRect(0, 0, 128, 128);
    shCtx.strokeStyle = 'rgba(220, 248, 255, 0.16)';
    shCtx.lineWidth = 1.5;
    shCtx.beginPath();
    shCtx.moveTo(0, 64);
    shCtx.quadraticCurveTo(32, 48, 64, 64);
    shCtx.quadraticCurveTo(96, 80, 128, 64);
    shCtx.moveTo(64, 0);
    shCtx.quadraticCurveTo(48, 32, 64, 64);
    shCtx.quadraticCurveTo(80, 96, 64, 128);
    shCtx.stroke();
    const shimmerTex = new THREE.CanvasTexture(shimmerCanvas);
    shimmerTex.colorSpace = THREE.SRGBColorSpace;
    shimmerTex.wrapS = THREE.RepeatWrapping;
    shimmerTex.wrapT = THREE.RepeatWrapping;
    shimmerTex.repeat.set(120, 120);
    const shimmerGeo = new THREE.PlaneGeometry(7200, 7200);
    shimmerGeo.rotateX(-Math.PI / 2);
    this.shimmerGrid = new THREE.Mesh(
      shimmerGeo,
      new THREE.MeshBasicMaterial({
        map: shimmerTex,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      })
    );
    this.shimmerGrid.position.y = 0.25;
    this.scene.add(this.shimmerGrid);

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
      color: 0xcce8ff,
      size: 2.8,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.62,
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

    // Expose debug handle for automated Three.js smoke check
    Object.assign(window, { renderer: this.renderer, scene: this.scene });

    // Input listeners for camera orbit & zoom
    this.handleResizeBound = () => this.onResize();
    this.handlePtrDownBound = (e) => {
      if (e.target !== canvas) return;
      this.isDragging = true;
      this.lastPtrX = e.clientX;
      this.lastPtrY = e.clientY;
    };
    this.handlePtrMoveBound = (e) => {
      if (!this.isDragging) return;
      const dx = e.clientX - this.lastPtrX;
      const dy = e.clientY - this.lastPtrY;
      this.lastPtrX = e.clientX;
      this.lastPtrY = e.clientY;
      this.camYawOffset -= dx * 0.006;
      this.camPitch = Math.max(0.18, Math.min(1.08, this.camPitch + dy * 0.005));
    };
    this.handlePtrUpBound = () => {
      this.isDragging = false;
    };
    this.handleWheelBound = (e) => {
      this.camDist = Math.max(38, Math.min(155, this.camDist + e.deltaY * 0.055));
    };

    window.addEventListener('resize', this.handleResizeBound);
    canvas.addEventListener('pointerdown', this.handlePtrDownBound);
    window.addEventListener('pointermove', this.handlePtrMoveBound);
    window.addEventListener('pointerup', this.handlePtrUpBound);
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

  private clearWorldGeography(): void {
    for (const b of this.portBanners) {
      b.tex.dispose();
      (b.sprite.material as THREE.Material).dispose();
    }
    this.portBanners.length = 0;
    this.harborRingMats.length = 0;
    this.lighthouseBeacons.length = 0;
    this.portLanterns.length = 0;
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
      this.redrawNameplate(rig, rig.lastName, rig.lastHpRatio, rig.lastKind, rig.lastShipClass);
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
    if (typeof snap.timeOfDay === 'number' && Number.isFinite(snap.timeOfDay)) {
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
        rig.lastIsBoss !== Boolean(s.isBoss)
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

      const escorts = s.escorts ?? [];
      const escortSig = escorts.join(',');
      if (rig.escortSignature !== escortSig) {
        this.rebuildShipEscorts(rig, escorts);
      }

      const ratio = s.maxHp > 0 ? s.hp / s.maxHp : 0;
      if (
        rig.lastName !== s.name ||
        Math.abs(rig.lastHpRatio - ratio) > 0.01 ||
        rig.lastLang !== this.lang
      ) {
        this.redrawNameplate(rig, s.name, ratio, s.kind, s.shipClass, Boolean(s.isBoss));
      }
    }

    for (const [id, rig] of this.shipRigs.entries()) {
      if (!seenShips.has(id)) {
        this.scene.remove(rig.root);
        rig.hpBarTex.dispose();
        (rig.hpSprite.material as THREE.Material).dispose();
        this.shipRigs.delete(id);
      }
    }

    // Projectiles
    const seenProj = new Set<number>();
    for (const p of snap.projectiles) {
      seenProj.add(p.id);
      let mesh = this.projectileMeshes.get(p.id);
      if (!mesh) {
        mesh = new THREE.Mesh(this.ballGeo, this.ballMat);
        mesh.castShadow = true;
        this.projectileMeshes.set(p.id, mesh);
        this.scene.add(mesh);
      }
      mesh.position.set(p.x, p.y, p.z);
    }
    for (const [id, mesh] of this.projectileMeshes.entries()) {
      if (!seenProj.has(id)) {
        this.scene.remove(mesh);
        this.projectileMeshes.delete(id);
      }
    }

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
        this.spawnBurst(evt.x, evt.y, evt.z, 10, this.smokeMat, 11, 1.5, 4.6, -2);
        this.spawnBurst(evt.x, evt.y, evt.z, 5, this.emberMat, 17, 0.7, 0.1, 10);
        this.audio?.playCannon(isMe ? 1.0 : falloff);
        if (isMe) this.addTrauma(0.3);
        break;
      }
      case 'hit': {
        this.spawnBurst(evt.x, evt.y, evt.z, 12, this.woodMat, 22, 0.95, 0.2, 24);
        this.spawnBurst(evt.x, evt.y, evt.z, 7, this.emberMat, 19, 0.85, 0.1, 14);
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
        this.spawnBurst(evt.x, 0.7, evt.z, 8, this.splashMat, 14, 0.8, 2.3, 22);
        this.audio?.playSplash(falloff * 0.72);
        break;
      }
      case 'sink': {
        this.spawnBurst(evt.x, 4, evt.z, 26, this.woodMat, 30, 1.45, 0.4, 22);
        this.spawnBurst(evt.x, 4, evt.z, 22, this.smokeMat, 16, 2.1, 7.2, -4);
        this.spawnBurst(evt.x, 4, evt.z, 15, this.emberMat, 28, 1.4, 0.2, 16);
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
      case 'boss_pulse': {
        // Huge expanding frost-cyan shockwave ring on the ocean surface (radius 10 -> 165)
        this.spawnTransientRing(evt.x, 1.9, evt.z, 0x56f6ff, 10, 165, 1.35);
        this.spawnTransientRing(evt.x, 2.8, evt.z, 0xdffbff, 10, 138, 1.15);
        this.spawnBurst(evt.x, 5.0, evt.z, 26, this.cyanBurstMat, 36, 1.35, 0.2, 12);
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
      case 'callout': {
        if (msg) this.callbacks.onCallout?.(msg, 'info');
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
        this.audio?.playCannon(isMe ? 1.0 : falloff);
        if (isMe) this.addTrauma(0.42);
        break;
      }

      case 'qimen_wind': {
        // Expanding jade wind cyclone ring + rising emerald motes
        this.spawnTransientRing(evt.x, 2.2, evt.z, 0x3ef0a5, 5, 34, 0.78);
        this.spawnTransientRing(evt.x, 6.5, evt.z, 0x8effd4, 3.5, 26, 0.68);
        this.spawnBurst(evt.x, 2.5, evt.z, 20, this.jadeBurstMat, 18, 1.0, 0.2, -9);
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
        this.audio?.playHit(isMe ? 0.95 : falloff);
        if (isMe) this.addTrauma(0.28);
        break;
      }

      case 'wealth_aura': {
        this.spawnTransientRing(evt.x, 2.2, evt.z, 0xffcf40, 4.5, 24, 0.65);
        this.spawnBurst(evt.x, 4.0, evt.z, 16, this.goldBurstMat, 16, 0.95, 0.15, -4);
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
    const sandMat = new THREE.MeshStandardMaterial({ color: 0xe2c893, roughness: 0.9 });
    const darkVolcanicSandMat = new THREE.MeshStandardMaterial({ color: 0x4d4642, roughness: 0.94 });
    const snowSandMat = new THREE.MeshStandardMaterial({ color: 0xd6e2ea, roughness: 0.85 });

    const grassMat = new THREE.MeshStandardMaterial({ color: 0x3b8d54, roughness: 0.85 });
    const snowRockMat = new THREE.MeshStandardMaterial({ color: 0xeaf3f8, roughness: 0.78 });
    const graniteMat = new THREE.MeshStandardMaterial({ color: 0x6c737a, roughness: 0.92, flatShading: true });
    const volcanicMat = new THREE.MeshStandardMaterial({ color: 0x332d2b, roughness: 0.95, flatShading: true });
    const dockMat = new THREE.MeshStandardMaterial({ color: 0x6e4927, roughness: 0.88 });

    for (let idx = 0; idx < ports.length; idx++) {
      const port = ports[idx];
      const g = new THREE.Group();
      g.position.set(port.x, 0, port.z);

      const isSnow = port.archStyle === 'coalition';
      const isOutlaw = port.archStyle === 'outlaw';
      const isCrag = port.archStyle === 'jianchao' || port.archStyle === 'yingqian';

      // Coastal shoal apron
      const apronMat = isOutlaw ? darkVolcanicSandMat : isSnow ? snowSandMat : sandMat;
      const shoal = new THREE.Mesh(
        new THREE.CylinderGeometry(port.radius * 0.95, port.radius * 1.1, 5.2, 26),
        apronMat
      );
      shoal.position.y = 1.5;
      shoal.receiveShadow = true;
      shoal.castShadow = true;
      g.add(shoal);

      // Coastal surf foam ring
      const foamGeo = new THREE.RingGeometry(port.radius * 1.04, port.radius * 1.18, 36);
      foamGeo.rotateX(-Math.PI / 2);
      const foam = new THREE.Mesh(
        foamGeo,
        new THREE.MeshBasicMaterial({
          color: 0xe3f8ff,
          transparent: true,
          opacity: 0.38,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      foam.position.y = 0.65;
      g.add(foam);

      // Core island terrain mound (Republic gets a terraced golden-plaza plateau with inner square lagoon!)
      if (port.archStyle !== 'republic') {
        const coreMat = isOutlaw ? volcanicMat : isSnow ? snowRockMat : isCrag ? graniteMat : grassMat;
        const mound = new THREE.Mesh(
          new THREE.ConeGeometry(port.radius * 0.82, port.height, isCrag ? 9 : 16),
          coreMat
        );
        mound.position.y = port.height * 0.42 + 2.6;
        mound.castShadow = true;
        mound.receiveShadow = true;
        g.add(mound);
      }

      // Wooden pier jetties extending into harbor
      const pierCount = port.isDiscoveryOnly ? 1 : port.archStyle === 'republic' ? 4 : 2;
      for (let d = 0; d < pierCount; d++) {
        const angle = (d * Math.PI * 2) / pierCount + (port.isDiscoveryOnly ? 0.6 : 0.25);
        const pierLen = Math.min(28, Math.max(16, (port.harborRadius - port.radius) * 0.48));
        const pier = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.2, pierLen), dockMat);
        const dist = port.radius + pierLen * 0.38;
        pier.position.set(Math.sin(angle) * dist, 2.0, Math.cos(angle) * dist);
        pier.rotation.y = angle;
        pier.castShadow = true;
        pier.receiveShadow = true;
        g.add(pier);

        // Mooring bollards
        for (const side of [-2.8, 2.8]) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 2.4, 6), dockMat);
          post.position.set(
            Math.sin(angle) * (dist + pierLen * 0.34) + Math.cos(angle) * side,
            3.6,
            Math.cos(angle) * (dist + pierLen * 0.34) - Math.sin(angle) * side
          );
          g.add(post);
        }

        // Glowing harbor beacon / lighthouse lantern post near the primary pier
        if (d === 0) {
          const beaconDist = dist + pierLen * 0.42;
          const bx = Math.sin(angle) * beaconDist + Math.cos(angle) * 4.4;
          const bz = Math.cos(angle) * beaconDist - Math.sin(angle) * 4.4;
          const lanternTower = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.15, 11.5, 8), graniteMat);
          lanternTower.position.set(bx, 7.2, bz);
          lanternTower.castShadow = true;
          g.add(lanternTower);

          const beaconColor = port.isDiscoveryOnly ? 0x67f5ff : port.archStyle === 'outlaw' ? 0xff6b3d : 0xffc65c;
          const beaconOrb = new THREE.Mesh(
            new THREE.SphereGeometry(1.35, 10, 8),
            new THREE.MeshBasicMaterial({ color: beaconColor })
          );
          beaconOrb.position.set(bx, 13.6, bz);
          g.add(beaconOrb);

          const haloMat = new THREE.MeshBasicMaterial({
            color: beaconColor,
            transparent: true,
            opacity: 0.28,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          });
          const halo = new THREE.Mesh(new THREE.SphereGeometry(4.2, 12, 10), haloMat);
          halo.position.set(bx, 13.6, bz);
          g.add(halo);
          this.portLanterns.push({ halo, mat: haloMat, baseScale: 1.0, phase: idx * 1.1 });
        }
      }

      // Harbor Sanctuary / Outlaw / Discovery Ring at port.harborRadius
      let ringColor = 0x45e8a2; // Emerald-gold safe harbor
      let baseOpacity = 0.48;
      if (port.isDiscoveryOnly) {
        ringColor = 0x56f0ff; // Mystic cyan discovery ring
        baseOpacity = 0.42;
      } else if (!port.isSafeHarbor || port.archStyle === 'outlaw') {
        ringColor = 0xf25c3c; // Crimson-amber outlaw ring
        baseOpacity = 0.44;
      }
      const hRingGeo = new THREE.RingGeometry(port.harborRadius - 2.8, port.harborRadius + 1.8, 72);
      hRingGeo.rotateX(-Math.PI / 2);
      const hRingMat = new THREE.MeshBasicMaterial({
        color: ringColor,
        transparent: true,
        opacity: baseOpacity,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const hRing = new THREE.Mesh(hRingGeo, hRingMat);
      hRing.position.y = 1.1;
      g.add(hRing);
      this.harborRingMats.push({ mat: hRingMat, baseOpacity, phase: idx * 0.9 });

      // Build Kingdom-Specific Architectural Landmark
      this.buildPortLandmark(g, port, port.archStyle);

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
      const bannerY = Math.max(58, port.height + 38);
      bannerSprite.position.set(0, bannerY, 0);
      bannerSprite.scale.set(64, 20, 1);
      g.add(bannerSprite);

      const record: PortBannerRecord = {
        port,
        canvas: bannerCanvas,
        ctx: bannerCtx,
        tex: bannerTex,
        sprite: bannerSprite,
      };
      this.drawPortBanner(record);
      this.portBanners.push(record);

      this.worldGeoGroup.add(g);
    }
  }

  private drawPortBanner(record: PortBannerRecord): void {
    const { ctx, canvas, port, tex } = record;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const isOutlaw = port.archStyle === 'outlaw' || !port.isSafeHarbor;
    const isDiscovery = Boolean(port.isDiscoveryOnly);

    // Parchment / Obsidian-Ink Plaque Backing
    ctx.fillStyle = isDiscovery
      ? 'rgba(10, 34, 48, 0.84)'
      : isOutlaw
        ? 'rgba(34, 14, 16, 0.85)'
        : 'rgba(18, 26, 38, 0.84)';
    ctx.beginPath();
    ctx.roundRect(24, 16, w - 48, h - 32, 16);
    ctx.fill();

    // Cinnabar / Sovereign Gold Seal Border
    ctx.strokeStyle = isDiscovery ? '#5ef2ff' : isOutlaw ? '#e34c3b' : '#e2b24a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(28, 20, w - 56, h - 40, 13);
    ctx.stroke();

    // Inner hairline accent
    ctx.strokeStyle = 'rgba(200, 62, 50, 0.72)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(35, 27, w - 70, h - 54, 9);
    ctx.stroke();

    // Red Cinnabar Stamp Seal on Left
    ctx.fillStyle = isDiscovery ? '#14889e' : '#b8332a';
    ctx.beginPath();
    ctx.roundRect(48, 42, 36, 76, 6);
    ctx.fill();
    ctx.fillStyle = '#fff5e4';
    ctx.font = 'bold 20px "Noto Serif TC", "Songti TC", "PMingLiU", Georgia, serif';
    ctx.textAlign = 'center';
    const sealChar = isDiscovery ? '秘' : port.isSafeHarbor ? '港' : '險';
    ctx.fillText(sealChar, 66, 74);
    const sealChar2 = isDiscovery ? '境' : '印';
    ctx.fillText(sealChar2, 66, 102);

    // Port Primary Name (CJK Serif Styling)
    const portTitle = port.name[this.lang] || port.name['zh-TW'];
    ctx.fillStyle = '#fff7e2';
    ctx.font = 'bold 42px "Noto Serif TC", "Songti TC", "SimSun", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(portTitle, w * 0.54, 78);

    // Kingdom Subtitle
    const kingdomTitle = port.kingdomName[this.lang] || port.kingdomName['zh-TW'];
    ctx.fillStyle = isDiscovery ? '#8cf6ff' : isOutlaw ? '#ff9d8c' : '#f3ca6b';
    ctx.font = '600 22px "Noto Serif TC", "Songti TC", Georgia, serif';
    ctx.fillText(`— ${kingdomTitle} —`, w * 0.54, 114);

    tex.needsUpdate = true;
  }

  private buildPortLandmark(g: THREE.Group, port: PortDef, style: ArchStyle): void {
    const r = port.radius;
    const goldStoneMat = new THREE.MeshStandardMaterial({ color: 0xd9b15f, roughness: 0.65, metalness: 0.18 });
    const bronzeCoinMat = new THREE.MeshStandardMaterial({
      color: 0xf2c14e,
      emissive: 0x5c3c06,
      emissiveIntensity: 0.35,
      metalness: 0.78,
      roughness: 0.26,
    });
    const vermilionMat = new THREE.MeshStandardMaterial({ color: 0xc4372b, roughness: 0.68 });
    const darkTileMat = new THREE.MeshStandardMaterial({ color: 0x2a3038, roughness: 0.72 });
    const plasterMat = new THREE.MeshStandardMaterial({ color: 0xf5efe2, roughness: 0.78 });
    const graniteMat = new THREE.MeshStandardMaterial({ color: 0x6c737a, roughness: 0.92, flatShading: true });
    const timberMat = new THREE.MeshStandardMaterial({ color: 0x5e3a1e, roughness: 0.86 });
    const lanternGlowMat = new THREE.MeshBasicMaterial({ color: 0xffcf6e });

    switch (style) {
      case 'republic': {
        // 金鼎島: Outer circular golden-stone sea wall enclosing a square inner lagoon (外圓內方)
        const outerWall = new THREE.Mesh(
          new THREE.CylinderGeometry(r * 0.88, r * 0.92, 9.5, 32, 1, true),
          goldStoneMat
        );
        outerWall.position.y = 6.2;
        outerWall.castShadow = true;
        outerWall.receiveShadow = true;
        g.add(outerWall);

        // Plaza ring deck
        const plaza = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.86, r * 0.88, 3.6, 32), plasterMat);
        plaza.position.y = 3.2;
        plaza.receiveShadow = true;
        g.add(plaza);

        // Square inner jade lagoon cutout suggestion (外圓內方)
        const sqSize = r * 0.74;
        const lagoonWater = new THREE.Mesh(
          new THREE.BoxGeometry(sqSize, 1.2, sqSize),
          new THREE.MeshPhysicalMaterial({
            color: 0x1098ad,
            roughness: 0.12,
            metalness: 0.1,
            clearcoat: 0.9,
          })
        );
        lagoonWater.position.y = 4.65;
        g.add(lagoonWater);

        // Four golden stone curb beams framing the square inner lagoon
        const curbLen = sqSize + 4;
        for (let side = 0; side < 4; side++) {
          const curb = new THREE.Mesh(new THREE.BoxGeometry(curbLen, 2.8, 3.8), goldStoneMat);
          const ang = (side * Math.PI) / 2;
          curb.position.set(Math.sin(ang) * (sqSize * 0.5), 5.6, Math.cos(ang) * (sqSize * 0.5));
          curb.rotation.y = ang;
          curb.castShadow = true;
          g.add(curb);
        }

        // Central island pedestal inside lagoon for 3-tier 財神樓 (Wealth God Pagoda)
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(26, 7, 26), goldStoneMat);
        plinth.position.y = 7.5;
        plinth.castShadow = true;
        plinth.receiveShadow = true;
        g.add(plinth);

        const tiers = [
          { w: 20, h: 10, y: 15.5, roofR: 17.5 },
          { w: 15, h: 9, y: 25.5, roofR: 13.5 },
          { w: 10.5, h: 8.5, y: 34.5, roofR: 9.8 },
        ];
        for (const tier of tiers) {
          const body = new THREE.Mesh(new THREE.BoxGeometry(tier.w, tier.h, tier.w), vermilionMat);
          body.position.y = tier.y;
          body.castShadow = true;
          g.add(body);

          const roof = new THREE.Mesh(new THREE.ConeGeometry(tier.roofR, 5.2, 4), bronzeCoinMat);
          roof.position.y = tier.y + tier.h * 0.5 + 2.2;
          roof.rotation.y = Math.PI / 4;
          roof.castShadow = true;
          g.add(roof);
        }

        // Rotating giant ancient bronze coin (外圓內方銅錢) crowning 財神樓
        const coinGroup = new THREE.Group();
        coinGroup.position.set(0, 48.5, 0);
        const coinRim = new THREE.Mesh(new THREE.TorusGeometry(5.8, 1.35, 12, 28), bronzeCoinMat);
        coinGroup.add(coinRim);
        // Square hole bars inside the coin
        for (let b = 0; b < 4; b++) {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.1, 1.2), bronzeCoinMat);
          const ba = (b * Math.PI) / 2;
          bar.position.set(Math.cos(ba) * 2.1, Math.sin(ba) * 2.1, 0);
          bar.rotation.z = ba + Math.PI / 2;
          coinGroup.add(bar);
        }
        g.add(coinGroup);
        this.rotatingCoins.push(coinGroup);

        // Merchant harbor cranes
        for (const cx of [-r * 0.62, r * 0.62]) {
          const craneMast = new THREE.Mesh(new THREE.BoxGeometry(2.2, 16, 2.2), timberMat);
          craneMast.position.set(cx, 12, r * 0.45);
          craneMast.castShadow = true;
          g.add(craneMast);
          const jib = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 14), timberMat);
          jib.position.set(cx, 19.5, r * 0.45 + 4.5);
          jib.rotation.x = -0.32;
          g.add(jib);
        }

        // Republic Lighthouse + soft apex-to-rim rotating cone beam
        const lhX = r * 0.68;
        const lhZ = -r * 0.48;
        const tower = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 6.2, 32, 12), plasterMat);
        tower.position.set(lhX, 19, lhZ);
        tower.castShadow = true;
        g.add(tower);

        const stripe = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 5.1, 8, 12), vermilionMat);
        stripe.position.set(lhX, 21, lhZ);
        g.add(stripe);

        const lantern = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.0, 4.4, 10), lanternGlowMat);
        lantern.position.set(lhX, 36.8, lhZ);
        g.add(lantern);

        const cap = new THREE.Mesh(new THREE.ConeGeometry(4.8, 6.5, 10), bronzeCoinMat);
        cap.position.set(lhX, 41.5, lhZ);
        g.add(cap);

        const beacon = this.createLighthouseBeacon();
        beacon.position.set(lhX, 36.8, lhZ);
        g.add(beacon);
        this.lighthouseBeacons.push(beacon);
        break;
      }

      case 'shuntian': {
        // 青州城 / 龍北城: Vermilion fortress gatehouse with upturned golden 飛檐 roofs + octagonal pagoda
        const wallBase = new THREE.Mesh(new THREE.BoxGeometry(r * 1.1, 11, 14), graniteMat);
        wallBase.position.set(0, 8.5, r * 0.36);
        wallBase.castShadow = true;
        wallBase.receiveShadow = true;
        g.add(wallBase);

        const gateHall = new THREE.Mesh(new THREE.BoxGeometry(22, 9.5, 11), vermilionMat);
        gateHall.position.set(0, 18.5, r * 0.36);
        gateHall.castShadow = true;
        g.add(gateHall);

        // Sweeping upturned golden 飛檐 roof
        const gateRoof = new THREE.Mesh(new THREE.ConeGeometry(18.5, 6.5, 4), bronzeCoinMat);
        gateRoof.position.set(0, 26.2, r * 0.36);
        gateRoof.rotation.y = Math.PI / 4;
        gateRoof.scale.set(1.25, 1, 0.82);
        gateRoof.castShadow = true;
        g.add(gateRoof);

        // Multi-tier octagonal pagoda on high ground
        for (let t = 0; t < 4; t++) {
          const s = 1 - t * 0.18;
          const pBody = new THREE.Mesh(new THREE.CylinderGeometry(8.5 * s, 9.2 * s, 7.5, 8), vermilionMat);
          pBody.position.set(-8, 12 + t * 8.2, -6);
          pBody.castShadow = true;
          g.add(pBody);

          const pRoof = new THREE.Mesh(new THREE.ConeGeometry(11.8 * s, 4.2, 8), darkTileMat);
          pRoof.position.set(-8, 17.2 + t * 8.2, -6);
          pRoof.castShadow = true;
          g.add(pRoof);
        }

        // Stone watchtowers & moored sampan boats
        for (const side of [-1, 1]) {
          const wt = new THREE.Mesh(new THREE.BoxGeometry(8.5, 17, 8.5), graniteMat);
          wt.position.set(side * r * 0.56, 11, r * 0.34);
          wt.castShadow = true;
          g.add(wt);
          const wtRoof = new THREE.Mesh(new THREE.ConeGeometry(7.2, 4.5, 4), darkTileMat);
          wtRoof.position.set(side * r * 0.56, 21.5, r * 0.34);
          wtRoof.rotation.y = Math.PI / 4;
          g.add(wtRoof);

          // Moored sampan near jetty
          const sampan = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.4, 8.5), timberMat);
          sampan.position.set(side * (r + 10), 0.9, r * 0.72);
          sampan.rotation.y = side * 0.35;
          g.add(sampan);
        }
        break;
      }

      case 'moonrise': {
        // 月京: Vermilion seaside Torii gate in shallow water, white-plaster Tenshu keep, pink sakura trees
        const toriiZ = r + 11;
        const toriiGroup = new THREE.Group();
        toriiGroup.position.set(0, 0, toriiZ);
        for (const side of [-7.5, 7.5]) {
          const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, 19, 10), vermilionMat);
          pillar.position.set(side, 9.5, 0);
          pillar.castShadow = true;
          toriiGroup.add(pillar);
        }
        const kasagi = new THREE.Mesh(new THREE.BoxGeometry(22, 1.8, 2.4), vermilionMat);
        kasagi.position.set(0, 19.2, 0);
        kasagi.castShadow = true;
        toriiGroup.add(kasagi);
        const topCap = new THREE.Mesh(new THREE.BoxGeometry(23.6, 0.9, 2.8), darkTileMat);
        topCap.position.set(0, 20.4, 0);
        toriiGroup.add(topCap);
        const nuki = new THREE.Mesh(new THREE.BoxGeometry(17.5, 1.3, 1.6), vermilionMat);
        nuki.position.set(0, 15.2, 0);
        toriiGroup.add(nuki);
        g.add(toriiGroup);

        // Stone castle ishigaki base + White-plaster & charcoal-roofed Tenshu keep
        const ishigaki = new THREE.Mesh(new THREE.CylinderGeometry(14, 18, 12, 4), graniteMat);
        ishigaki.rotation.y = Math.PI / 4;
        ishigaki.position.set(0, 11, -4);
        ishigaki.castShadow = true;
        g.add(ishigaki);

        const tenshuLevels = [
          { w: 17, h: 8, y: 20.5 },
          { w: 13, h: 7.5, y: 28.5 },
          { w: 9.2, h: 7, y: 36 },
        ];
        for (const lv of tenshuLevels) {
          const wall = new THREE.Mesh(new THREE.BoxGeometry(lv.w, lv.h, lv.w), plasterMat);
          wall.position.set(0, lv.y, -4);
          wall.castShadow = true;
          g.add(wall);
          const roof = new THREE.Mesh(new THREE.ConeGeometry(lv.w * 0.88, 4.4, 4), darkTileMat);
          roof.position.set(0, lv.y + lv.h * 0.5 + 1.8, -4);
          roof.rotation.y = Math.PI / 4;
          roof.castShadow = true;
          g.add(roof);
        }

        // Pink Sakura blossom trees around slopes
        const sakuraMat = new THREE.MeshStandardMaterial({ color: 0xf69ab8, roughness: 0.78, flatShading: true });
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2 + 0.3;
          const tr = r * (0.46 + (i % 3) * 0.13);
          const sx = Math.cos(a) * tr;
          const sz = Math.sin(a) * tr;
          const sy = 4.5 + (1 - tr / r) * (port.height * 0.35);
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.85, 6.5, 6), timberMat);
          trunk.position.set(sx, sy + 3, sz);
          trunk.castShadow = true;
          g.add(trunk);
          const blossom = new THREE.Mesh(new THREE.DodecahedronGeometry(4.6, 0), sakuraMat);
          blossom.position.set(sx, sy + 7.2, sz);
          blossom.scale.set(1.25, 0.85, 1.25);
          blossom.castShadow = true;
          g.add(blossom);
        }
        break;
      }

      case 'changfeng': {
        // 春雨城: Ornate southern Mazu Temple (媽祖廟) with curved swallowtail ridge, red lanterns, warehouses, foundry
        const templeHall = new THREE.Mesh(new THREE.BoxGeometry(22, 10, 16), vermilionMat);
        templeHall.position.set(0, 12, 4);
        templeHall.castShadow = true;
        g.add(templeHall);

        const templeRoof = new THREE.Mesh(new THREE.ConeGeometry(18.5, 6.8, 4), goldStoneMat);
        templeRoof.position.set(0, 20, 4);
        templeRoof.rotation.y = Math.PI / 4;
        templeRoof.castShadow = true;
        g.add(templeRoof);

        // Curved swallowtail roof ridge horns (燕尾脊)
        for (const side of [-1, 1]) {
          const horn = new THREE.Mesh(new THREE.ConeGeometry(1.6, 6.5, 5), bronzeCoinMat);
          horn.position.set(side * 12.5, 24.2, 4);
          horn.rotation.z = -side * 0.52;
          g.add(horn);
        }

        // Brick guild warehouses & iron foundry chimney
        const brickMat = new THREE.MeshStandardMaterial({ color: 0x8d4a38, roughness: 0.85 });
        for (const wx of [-18, 18]) {
          const wh = new THREE.Mesh(new THREE.BoxGeometry(13, 8.5, 11), brickMat);
          wh.position.set(wx, 8.2, -14);
          wh.castShadow = true;
          g.add(wh);
          const whRoof = new THREE.Mesh(new THREE.ConeGeometry(10.5, 4.5, 4), darkTileMat);
          whRoof.position.set(wx, 14.5, -14);
          whRoof.rotation.y = Math.PI / 4;
          g.add(whRoof);
        }

        const chimney = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 3.2, 26, 10), brickMat);
        chimney.position.set(20, 18, -14);
        chimney.castShadow = true;
        g.add(chimney);

        // Glowing red harbor lantern strings along waterfront
        const redLanternMat = new THREE.MeshBasicMaterial({ color: 0xff4b3a });
        for (let i = 0; i < 8; i++) {
          const lx = -21 + i * 6;
          const lantern = new THREE.Mesh(new THREE.SphereGeometry(1.25, 8, 8), redLanternMat);
          lantern.position.set(lx, 9.5 + Math.sin(i) * 0.6, r * 0.68);
          g.add(lantern);
        }
        break;
      }

      case 'coalition': {
        // 靖北港: Snow-capped granite bastion walls, roaring orange watchtower bonfires, 《靖北盟約》 Stele, ice floes
        const bastion = new THREE.Mesh(
          new THREE.CylinderGeometry(r * 0.72, r * 0.78, 13, 8),
          graniteMat
        );
        bastion.position.y = 9.5;
        bastion.castShadow = true;
        bastion.receiveShadow = true;
        g.add(bastion);

        // Massive carved stone 《靖北盟約》 Stele in the central plaza
        const stelePlinth = new THREE.Mesh(new THREE.BoxGeometry(11, 4, 7), graniteMat);
        stelePlinth.position.set(0, 17, 0);
        g.add(stelePlinth);
        const steleSlab = new THREE.Mesh(new THREE.BoxGeometry(7.2, 21, 2.8), graniteMat);
        steleSlab.position.set(0, 29, 0);
        steleSlab.castShadow = true;
        g.add(steleSlab);
        const steleSeal = new THREE.Mesh(
          new THREE.BoxGeometry(3.8, 11, 3.1),
          new THREE.MeshBasicMaterial({ color: 0xffb347 })
        );
        steleSeal.position.set(0, 29.5, 0);
        g.add(steleSeal);

        // Watchtowers with roaring animated orange bonfires
        const fireMat = new THREE.MeshBasicMaterial({ color: 0xff7b1f });
        for (const side of [-1, 1]) {
          const tx = side * r * 0.56;
          const tz = r * 0.35;
          const tower = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 5.6, 20, 8), graniteMat);
          tower.position.set(tx, 14, tz);
          tower.castShadow = true;
          g.add(tower);

          const flame = new THREE.Mesh(new THREE.ConeGeometry(3.6, 7.5, 7), fireMat);
          flame.position.set(tx, 27, tz);
          g.add(flame);
          this.animatedFlames.push({
            mesh: flame,
            baseScale: 1.0,
            phase: side * 1.4,
            worldPos: new THREE.Vector3(port.x + tx, 27, port.z + tz),
            emberTimer: 0,
          });
        }

        // Northern drifting ice floes in harbor water
        const iceMat = new THREE.MeshStandardMaterial({ color: 0xe6f6ff, roughness: 0.35, metalness: 0.05 });
        for (let i = 0; i < 7; i++) {
          const ia = (i / 7) * Math.PI * 2 + 0.4;
          const ir = r * (1.22 + (i % 3) * 0.16);
          const floe = new THREE.Mesh(new THREE.CylinderGeometry(5 + (i % 3) * 2.5, 6 + (i % 2) * 2.5, 1.4, 6), iceMat);
          floe.position.set(Math.cos(ia) * ir, 0.45, Math.sin(ia) * ir);
          floe.rotation.y = ia;
          g.add(floe);
        }
        break;
      }

      case 'outlaw': {
        // 黑潮之港: Jagged volcanic reef ring framing skull-shaped rock arch, shipwreck ribs, rope bridges, pirate torches
        for (let i = 0; i < 8; i++) {
          const fangA = (i / 8) * Math.PI * 2;
          const fangR = r * 0.82;
          const fang = new THREE.Mesh(
            new THREE.ConeGeometry(6.5, 22 + (i % 3) * 7, 5),
            new THREE.MeshStandardMaterial({ color: 0x2b2523, roughness: 0.96, flatShading: true })
          );
          fang.position.set(Math.cos(fangA) * fangR, 10, Math.sin(fangA) * fangR);
          fang.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.22;
          fang.castShadow = true;
          g.add(fang);
        }

        // Skull-shaped rock arch facing harbor
        const skullMat = new THREE.MeshStandardMaterial({ color: 0x4a433f, roughness: 0.92, flatShading: true });
        const cranium = new THREE.Mesh(new THREE.DodecahedronGeometry(13.5, 1), skullMat);
        cranium.position.set(0, 22, r * 0.34);
        cranium.scale.set(1.15, 1.0, 0.82);
        cranium.castShadow = true;
        g.add(cranium);

        const darkSocketMat = new THREE.MeshBasicMaterial({ color: 0x140d0c });
        for (const side of [-4.5, 4.5]) {
          const socket = new THREE.Mesh(new THREE.SphereGeometry(3.1, 8, 8), darkSocketMat);
          socket.position.set(side, 23, r * 0.34 + 9.2);
          g.add(socket);
          // Blazing eye torch inside skull
          const torchFlame = new THREE.Mesh(
            new THREE.ConeGeometry(1.5, 3.8, 6),
            new THREE.MeshBasicMaterial({ color: 0xff5e1a })
          );
          torchFlame.position.set(side, 22.5, r * 0.34 + 10.5);
          g.add(torchFlame);
          this.animatedFlames.push({
            mesh: torchFlame,
            baseScale: 0.85,
            phase: side,
            worldPos: new THREE.Vector3(port.x + side, 23, port.z + r * 0.34 + 10.5),
            emberTimer: 0,
          });
        }

        // Suspension rope bridge between crags
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(28, 0.9, 3.6), timberMat);
        bridge.position.set(0, 17, -6);
        g.add(bridge);

        // Shipwreck ribs sticking out of shoal
        for (let rib = 0; rib < 5; rib++) {
          const ribMesh = new THREE.Mesh(new THREE.TorusGeometry(5.5, 0.55, 6, 12, Math.PI * 0.85), timberMat);
          ribMesh.position.set(-r * 0.75, 4.2, r * 0.65 + rib * 3.0);
          ribMesh.rotation.z = 0.25;
          g.add(ribMesh);
        }
        break;
      }

      case 'jianchao': {
        // 劍潮島 / 鶚嶼: Sheer crag pierced by giant ancient stone/bronze swords jutting skyward + orbiting cyan sword-qi motes
        const swordBladeMat = new THREE.MeshStandardMaterial({
          color: 0x7ea39e,
          emissive: 0x0d3d45,
          emissiveIntensity: 0.35,
          metalness: 0.72,
          roughness: 0.32,
          flatShading: true,
        });

        const swordSpecs = [
          { x: 0, y: port.height * 0.7, z: 0, scale: 1.35, tiltX: 0.08, tiltZ: -0.06 },
          { x: -11, y: port.height * 0.45, z: 8, scale: 0.9, tiltX: -0.22, tiltZ: 0.28 },
          { x: 12, y: port.height * 0.48, z: -7, scale: 0.95, tiltX: 0.2, tiltZ: -0.25 },
        ];
        for (const sp of swordSpecs) {
          const sg = new THREE.Group();
          sg.position.set(sp.x, sp.y, sp.z);
          sg.rotation.set(sp.tiltX, 0, sp.tiltZ);
          sg.scale.setScalar(sp.scale);

          const blade = new THREE.Mesh(new THREE.BoxGeometry(3.6, 30, 1.1), swordBladeMat);
          blade.position.y = 12;
          blade.castShadow = true;
          sg.add(blade);

          const tip = new THREE.Mesh(new THREE.ConeGeometry(2.6, 7.5, 4), swordBladeMat);
          tip.position.y = 30.5;
          tip.rotation.y = Math.PI / 4;
          tip.scale.set(1, 1, 0.35);
          sg.add(tip);

          const guard = new THREE.Mesh(new THREE.BoxGeometry(11.5, 2.2, 2.6), bronzeCoinMat);
          guard.position.y = 24;
          sg.add(guard);

          const hilt = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.1, 8.5, 8), bronzeCoinMat);
          hilt.position.y = 29;
          sg.add(hilt);

          g.add(sg);
        }

        // Orbiting cyan sword-qi (劍氣) light motes
        const qiGroup = new THREE.Group();
        qiGroup.position.set(0, port.height * 0.65 + 14, 0);
        const qiMat = new THREE.MeshBasicMaterial({ color: 0x67f7ff });
        for (let q = 0; q < 10; q++) {
          const qa = (q / 10) * Math.PI * 2;
          const qr = 15 + (q % 3) * 5;
          const mote = new THREE.Mesh(new THREE.OctahedronGeometry(1.25, 0), qiMat);
          mote.position.set(Math.cos(qa) * qr, ((q % 4) - 1.5) * 4.5, Math.sin(qa) * qr);
          mote.scale.set(0.6, 2.4, 0.6);
          qiGroup.add(mote);
        }
        g.add(qiGroup);
        this.swordQiOrbits.push({ group: qiGroup, speed: 0.95 });
        break;
      }

      case 'yingqian': {
        // 影錢島: Misty stone ring of mossy monoliths around a sunken giant stone coin altar with golden glimmer
        const mossyStoneMat = new THREE.MeshStandardMaterial({ color: 0x4f6859, roughness: 0.9, flatShading: true });
        for (let m = 0; m < 10; m++) {
          const ma = (m / 10) * Math.PI * 2;
          const mr = r * 0.62;
          const monolith = new THREE.Mesh(new THREE.BoxGeometry(4.2, 16 + (m % 3) * 4, 2.8), mossyStoneMat);
          monolith.position.set(Math.cos(ma) * mr, 10, Math.sin(ma) * mr);
          monolith.rotation.y = -ma;
          monolith.rotation.z = (m % 2 === 0 ? 1 : -1) * 0.08;
          monolith.castShadow = true;
          g.add(monolith);
        }

        // Sunken giant stone coin altar
        const coinAltar = new THREE.Mesh(new THREE.TorusGeometry(11.5, 2.8, 10, 28), goldStoneMat);
        coinAltar.rotation.x = Math.PI / 2;
        coinAltar.position.y = 7.5;
        coinAltar.receiveShadow = true;
        g.add(coinAltar);

        // Floating golden glimmer core above the altar
        const glimmerGroup = new THREE.Group();
        glimmerGroup.position.set(0, 14.5, 0);
        const glimmerOrb = new THREE.Mesh(new THREE.OctahedronGeometry(3.4, 0), bronzeCoinMat);
        glimmerGroup.add(glimmerOrb);
        g.add(glimmerGroup);
        this.rotatingCoins.push(glimmerGroup);
        break;
      }
    }
  }

  private createLighthouseBeacon(): THREE.Group {
    const beacon = new THREE.Group();
    const beamCanvas = document.createElement('canvas');
    beamCanvas.width = 4;
    beamCanvas.height = 64;
    const bctx = beamCanvas.getContext('2d')!;
    const bgrad = bctx.createLinearGradient(0, 0, 0, 64);
    bgrad.addColorStop(0.0, 'rgba(255, 240, 190, 0.40)');
    bgrad.addColorStop(0.35, 'rgba(255, 236, 170, 0.14)');
    bgrad.addColorStop(1.0, 'rgba(255, 236, 170, 0.0)');
    bctx.fillStyle = bgrad;
    bctx.fillRect(0, 0, 4, 64);
    const beamTex = new THREE.CanvasTexture(beamCanvas);
    beamTex.colorSpace = THREE.SRGBColorSpace;

    const beamGeo = new THREE.ConeGeometry(16, 120, 16, 1, true);
    beamGeo.rotateZ(Math.PI / 2);
    beamGeo.translate(60, 0, 0);
    const beamMat = new THREE.MeshBasicMaterial({
      map: beamTex,
      transparent: true,
      opacity: 0.76,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    beacon.add(new THREE.Mesh(beamGeo, beamMat));
    const beamB = new THREE.Mesh(beamGeo, beamMat);
    beamB.rotation.y = Math.PI;
    beacon.add(beamB);
    return beacon;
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

  private buildFantatopiaTerrain(): void {
    const cellHash = (c: number, r: number, salt: number): number => {
      const n = Math.sin(c * 127.1 + r * 311.7 + salt * 74.7) * 43758.5453123;
      return n - Math.floor(n);
    };

    const rowCount = Math.min(MAP_ROWS, FANTATOPIA_LAND_GRID.length);
    let landCount = 0;
    let inlandCount = 0;
    for (let r = 0; r < rowCount; r++) {
      for (let c = 0; c < MAP_COLS; c++) {
        if (!isLandCell(c, r)) continue;
        landCount++;
        if (!isCoastalLandCell(c, r)) {
          inlandCount++;
        }
      }
    }

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    // 1. Coastal & Continental Base (all 908 land cells -> 1 draw call)
    const baseGeo = new THREE.BoxGeometry(MAP_CELL_SIZE * 1.04, 18, MAP_CELL_SIZE * 1.04);
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.88,
      metalness: 0.03,
      flatShading: true,
    });
    const baseMesh = new THREE.InstancedMesh(baseGeo, baseMat, landCount);
    baseMesh.receiveShadow = true;
    baseMesh.frustumCulled = false;

    // 2. Inland Mountains & Hills (non-coastal interior cells -> 1 draw call)
    const mtnGeo = new THREE.ConeGeometry(MAP_CELL_SIZE * 0.62, 1, 5);
    mtnGeo.translate(0, 0.5, 0);
    const mtnMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.92,
      metalness: 0.02,
      flatShading: true,
    });
    const mtnMesh = new THREE.InstancedMesh(mtnGeo, mtnMat, Math.max(1, inlandCount));
    mtnMesh.receiveShadow = true;
    mtnMesh.frustumCulled = false;

    let baseIdx = 0;
    let mtnIdx = 0;
    for (let r = 0; r < rowCount; r++) {
      for (let c = 0; c < MAP_COLS; c++) {
        if (!isLandCell(c, r)) continue;
        const wx = gridToWorldX(c);
        const wz = gridToWorldZ(r);
        const coastal = isCoastalLandCell(c, r);
        const hVar = cellHash(c, r, 1);

        // Continental base block centered around y = 4
        dummy.position.set(wx, 4 + (coastal ? (hVar - 0.5) * 1.2 : 0.8 + hVar * 1.8), wz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        baseMesh.setMatrixAt(baseIdx, dummy.matrix);

        if (r <= 5) {
          // Northern Frost
          color.setHex(coastal ? 0xdbe7f0 : 0xc6d5e0);
        } else if (c >= 40) {
          // Eastern Shuntian Continent
          color.setHex(coastal || hVar > 0.45 ? 0x6b8f54 : 0x8c7e57);
        } else if (c <= 16 && r <= 20) {
          // NW Moonrise Twin-Moon
          color.setHex(coastal ? 0x637368 : 0x4e7a5a);
        } else if (c <= 16 && r >= 30) {
          // SW Changfeng Island
          color.setHex(0x54854d);
          color.offsetHSL(0, 0, (hVar - 0.5) * 0.04);
        } else {
          // Center Commercial Republic Coin Island & Outer Isles
          color.setHex(coastal ? 0xb89c68 : 0x7d9259);
        }
        baseMesh.setColorAt(baseIdx, color);
        baseIdx++;

        // Inland mountain cone / ridge
        if (!coastal) {
          const hRand = cellHash(c, r, 2);
          const jx = (cellHash(c, r, 3) - 0.5) * MAP_CELL_SIZE * 0.28;
          const jz = (cellHash(c, r, 4) - 0.5) * MAP_CELL_SIZE * 0.28;
          const mtnH = 45 + hRand * 90;
          const radScale = 0.86 + cellHash(c, r, 5) * 0.32;

          dummy.position.set(wx + jx, 11, wz + jz);
          dummy.rotation.set(0, cellHash(c, r, 6) * Math.PI * 2, 0);
          dummy.scale.set(radScale, mtnH, radScale);
          dummy.updateMatrix();
          mtnMesh.setMatrixAt(mtnIdx, dummy.matrix);

          if (r <= 10) {
            // Snow-capped northern peaks
            color.setHex(hRand > 0.4 ? 0xe8f2f8 : 0xd0e1ec);
          } else if (c >= 40) {
            color.setHex(hRand > 0.5 ? 0x5c7c4a : 0x7c6e50);
          } else if (c <= 16 && r <= 20) {
            color.setHex(hRand > 0.5 ? 0x436752 : 0x586760);
          } else if (c <= 16 && r >= 30) {
            color.setHex(hRand > 0.5 ? 0x43703f : 0x5a7147);
          } else {
            color.setHex(hRand > 0.5 ? 0x8e7c58 : 0x677c4e);
          }
          mtnMesh.setColorAt(mtnIdx, color);
          mtnIdx++;
        }
      }
    }

    baseMesh.instanceMatrix.needsUpdate = true;
    if (baseMesh.instanceColor) baseMesh.instanceColor.needsUpdate = true;
    mtnMesh.instanceMatrix.needsUpdate = true;
    if (mtnMesh.instanceColor) mtnMesh.instanceColor.needsUpdate = true;

    // 3. Reef Rocks (54 real Fantatopia reef cells -> 1 draw call)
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

    for (let i = 0; i < FANTATOPIA_REEF_CELLS.length; i++) {
      const [col, row] = FANTATOPIA_REEF_CELLS[i];
      const r1 = cellHash(col, row, 7);
      const r2 = cellHash(col, row, 8);
      const r3 = cellHash(col, row, 9);
      const sx = 0.65 + r1 * 0.55;
      const sy = 0.35 + r2 * 0.45;
      const sz = 0.65 + r3 * 0.55;

      dummy.position.set(gridToWorldX(col), -6 + sy * 12, gridToWorldZ(row));
      dummy.rotation.set((r1 - 0.5) * 0.45, r2 * Math.PI * 2, (r3 - 0.5) * 0.45);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      reefMesh.setMatrixAt(i, dummy.matrix);

      color.setHex(row <= 8 ? 0x556674 : r1 > 0.5 ? 0x3b4752 : 0x2f3a44);
      reefMesh.setColorAt(i, color);
    }
    reefMesh.instanceMatrix.needsUpdate = true;
    if (reefMesh.instanceColor) reefMesh.instanceColor.needsUpdate = true;

    this.scene.add(baseMesh);
    this.scene.add(mtnMesh);
    this.scene.add(reefMesh);
    this.terrainMeshes.push(baseMesh, mtnMesh, reefMesh);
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

    // Nameplate + HP bar sprite
    const hpBarCanvas = document.createElement('canvas');
    hpBarCanvas.width = 320;
    hpBarCanvas.height = 76;
    const hpBarCtx = hpBarCanvas.getContext('2d')!;
    const hpBarTex = new THREE.CanvasTexture(hpBarCanvas);
    hpBarTex.colorSpace = THREE.SRGBColorSpace;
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
      lanternHalos: [],
      smokestacks: [],
      smokeTimer: 0,
      sternWakeOffset: 11.5,
      escortSignature: '',
      escortMeshes: [],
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
      lastSpeed: ship.speed,
      lastLang: this.lang,
      targetPos: new THREE.Vector3(ship.x, 0, ship.z),
      targetHeading: ship.heading,
      targetHeel: ship.heel,
      sailLevel: ship.sailLevel,
      windMult: typeof ship.windMult === 'number' && Number.isFinite(ship.windMult) ? ship.windMult : 1,
      windBuffTimer: ship.windBuffTimer,
      wakeTimer: 0,
    };

    this.rebuildShipRigGeometry(rig, ship);
    this.rebuildShipEscorts(rig, ship.escorts ?? []);
    root.position.copy(rig.targetPos);
    root.rotation.y = ship.heading;
    this.redrawNameplate(
      rig,
      ship.name,
      ship.maxHp > 0 ? ship.hp / ship.maxHp : 1,
      ship.kind,
      ship.shipClass,
      Boolean(ship.isBoss)
    );
    return rig;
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
    rig.lanternHalos.length = 0;
    rig.hullPivot.scale.setScalar(1.0);
    rig.lastShipClass = ship.shipClass;
    rig.lastKind = ship.kind;
    rig.lastIsBoss = Boolean(ship.isBoss);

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

    const isIron = shipClass === 'ironclad' && !isDemon;
    const hullMat = new THREE.MeshStandardMaterial(
      isDemon
        ? { color: 0x1e152a, emissive: 0x170829, emissiveIntensity: 0.45, roughness: 0.72, metalness: 0.25 }
        : isIron
          ? { color: 0x333a42, roughness: 0.36, metalness: 0.68 }
          : { color: shipClass === 'treasure' ? 0x6c2d1e : 0x5c381c, roughness: 0.82 }
    );
    const deckMat = new THREE.MeshStandardMaterial({
      color: isDemon ? 0x2c203b : isIron ? 0x4b525b : 0x916438,
      roughness: isIron ? 0.45 : 0.82,
      metalness: isIron ? 0.45 : 0.05,
    });
    const mastMat = new THREE.MeshStandardMaterial({
      color: isDemon ? 0x241934 : isIron ? 0x3b4148 : 0x4a2d15,
      roughness: 0.85,
      metalness: isIron ? 0.55 : 0.05,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: isDemon ? 0x56f0ff : 0xf0be49,
      emissive: isDemon ? 0x218c9e : 0x523707,
      emissiveIntensity: 0.4,
      metalness: 0.82,
      roughness: 0.25,
    });
    const cannonMat = new THREE.MeshStandardMaterial({
      color: shipClass === 'treasure' || shipClass === 'skiff' ? 0xb58938 : 0x2c3136,
      metalness: 0.82,
      roughness: 0.32,
    });

    const sailColor = isDemon
      ? 0x35244f
      : isPirate
        ? 0x2b2526
        : shipClass === 'treasure'
          ? 0xd94832
          : shipClass === 'junk'
            ? 0xe2a856
            : 0xf5eedc;
    const sailMat = new THREE.MeshStandardMaterial({
      color: sailColor,
      emissive: isDemon ? 0x245d7a : 0x000000,
      emissiveIntensity: isDemon ? 0.42 : 0,
      roughness: 0.82,
      side: THREE.DoubleSide,
      transparent: isDemon,
      opacity: isDemon ? 0.86 : 1.0,
    });

    const hp = rig.hullPivot;

    // Helper to add broadside cannons per side
    const addBroadsides = (countPerSide: number, xOut: number, yPos: number, zSpan: number, radius = 0.34) => {
      for (let i = 0; i < countPerSide; i++) {
        const t = countPerSide === 1 ? 0.5 : i / (countPerSide - 1);
        const zOff = -zSpan * 0.5 + t * zSpan;
        for (const side of [-1, 1]) {
          const barrel = new THREE.Mesh(
            new THREE.CylinderGeometry(radius * 0.82, radius, 2.35, 7),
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

      rig.hpSprite.position.y = 25.5;
      rig.sternWakeOffset = 8.5;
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

      rig.hpSprite.position.y = 33.5;
      rig.sternWakeOffset = 11.2;
      rig.braceRing.scale.setScalar(0.95);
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

      rig.hpSprite.position.y = 33.8;
      rig.sternWakeOffset = 12.4;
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

      rig.hpSprite.position.y = 31.5;
      rig.sternWakeOffset = 13.2;
      rig.braceRing.scale.setScalar(1.14);
    } else {
      // 5. TREASURE SHIP (九桅寶船): Grand flagship hull (~1.35x longer/wider), gilded dragon prow, multi-tier vermilion/gold 樓船 pavilion, 4+ staggered imperial battened masts, glowing paper lanterns, 6 heavy brass cannons/side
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

      rig.hpSprite.position.y = 39.5;
      rig.sternWakeOffset = 15.6;
      rig.braceRing.scale.setScalar(1.38);
    }

    // Glowing stern lantern orb + soft additive halo on EVERY ship (amber for normal, icy cyan for demon/boss)
    const lanternColor = isDemon || isBoss ? 0x5cf6ff : 0xffb84d;
    const sternZ =
      shipClass === 'skiff'
        ? -6.6
        : shipClass === 'sloop'
          ? -9.2
          : shipClass === 'junk'
            ? -11.0
            : shipClass === 'ironclad'
              ? -11.2
              : -14.0;
    const sternY =
      shipClass === 'skiff'
        ? 5.6
        : shipClass === 'sloop'
          ? 7.2
          : shipClass === 'junk'
            ? 10.2
            : shipClass === 'ironclad'
              ? 6.6
              : 14.6;

    const sternPost = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 2.2, 6), mastMat);
    sternPost.position.set(0, sternY - 1.1, sternZ);
    hp.add(sternPost);

    const sternOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.75, 8, 8),
      new THREE.MeshBasicMaterial({ color: lanternColor })
    );
    sternOrb.position.set(0, sternY, sternZ);
    hp.add(sternOrb);

    const sternHaloMat = new THREE.MeshBasicMaterial({
      color: lanternColor,
      transparent: true,
      opacity: 0.25,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sternHalo = new THREE.Mesh(new THREE.SphereGeometry(2.6, 10, 8), sternHaloMat);
    sternHalo.position.set(0, sternY, sternZ);
    hp.add(sternHalo);
    rig.lanternHalos.push({ mesh: sternHalo, mat: sternHaloMat, baseScale: 1.0 });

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
  }

  private rebuildShipEscorts(rig: ShipRig, escorts: EscortKind[]): void {
    for (const em of rig.escortMeshes) {
      rig.root.remove(em);
    }
    rig.escortMeshes.length = 0;

    const count = Math.min(2, escorts.length);
    for (let i = 0; i < count; i++) {
      const kind = escorts[i];
      const escortGroup = this.buildEscortShipMesh(kind, rig);
      // Local V-formation slightly astern (-Z) on starboard (-X) and port (+X) flanks
      escortGroup.position.set(i === 0 ? -13.5 : 13.5, 0, -10.5);
      rig.root.add(escortGroup);
      rig.escortMeshes.push(escortGroup);
    }

    rig.escortSignature = escorts.join(',');
  }

  private buildEscortShipMesh(kind: EscortKind, rig: ShipRig): THREE.Group {
    const g = new THREE.Group();
    const isWar = kind === 'war_escort';

    const hullMat = new THREE.MeshStandardMaterial(
      isWar
        ? { color: 0x2d343c, roughness: 0.42, metalness: 0.64 }
        : { color: 0x7c4d25, roughness: 0.8 }
    );
    const deckMat = new THREE.MeshStandardMaterial(
      isWar
        ? { color: 0x454d56, roughness: 0.5, metalness: 0.35 }
        : { color: 0xab7e4a, roughness: 0.82 }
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
      ? new THREE.MeshStandardMaterial({ color: 0xc2302d, roughness: 0.78, side: THREE.DoubleSide })
      : new THREE.MeshStandardMaterial({ color: 0xf7efd8, roughness: 0.82, side: THREE.DoubleSide });
    const sail = new THREE.Mesh(createBillowedSailGeometry(sailW, sailH, isWar ? 1.15 : 1.38), sailMat);
    sail.position.set(0, isWar ? 7.5 : 7.2, 0.6);
    sail.castShadow = true;
    g.add(sail);

    const miniPennant = new THREE.Mesh(createPennantGeometry(3.0, 1.05), rig.flagMat);
    miniPennant.position.set(0, mastH + 2.0, 0.6);
    g.add(miniPennant);

    // Warm amber (trade) or bright golden (war) stern lantern + soft additive halo
    const lanternHex = isWar ? 0xffe484 : 0xffb347;
    const sternOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 8, 8),
      new THREE.MeshBasicMaterial({ color: lanternHex })
    );
    sternOrb.position.set(0, 3.6, -4.35);
    g.add(sternOrb);

    const sternHalo = new THREE.Mesh(
      new THREE.SphereGeometry(1.45, 8, 8),
      new THREE.MeshBasicMaterial({
        color: lanternHex,
        transparent: true,
        opacity: isWar ? 0.38 : 0.3,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    sternHalo.position.set(0, 3.6, -4.35);
    g.add(sternHalo);

    return g;
  }

  private redrawNameplate(
    rig: ShipRig,
    name: string,
    ratio: number,
    kind: ShipKind,
    shipClass: ShipClassId,
    isBoss = rig.lastIsBoss
  ): void {
    const ctx = rig.hpBarCtx;
    const w = rig.hpBarCanvas.width;
    const h = rig.hpBarCanvas.height;
    ctx.clearRect(0, 0, w, h);

    // Backing pill
    ctx.fillStyle = isBoss
      ? 'rgba(12, 24, 52, 0.90)'
      : kind === 'demon'
        ? 'rgba(26, 11, 44, 0.82)'
        : 'rgba(10, 24, 38, 0.76)';
    ctx.beginPath();
    ctx.roundRect(14, 6, w - 28, h - 14, 13);
    ctx.fill();

    if (isBoss) {
      ctx.strokeStyle = 'rgba(92, 246, 255, 0.92)';
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (kind === 'demon') {
      ctx.strokeStyle = 'rgba(138, 78, 255, 0.75)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    const badge = SHIP_CLASS_BADGE[shipClass]?.[this.lang] ?? '';
    const prefix = isBoss ? '☠ ' : badge ? `[${badge}] ` : '';
    const labelText = `${prefix}${name.slice(0, 16)}`;

    ctx.font = 'bold 20px "Noto Sans TC", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = isBoss
      ? '#7ef9ff'
      : kind === 'demon'
        ? '#82f7ff'
        : kind === 'pirate'
          ? '#ff9288'
          : kind === 'merchant'
            ? '#ffe082'
            : '#f4f8fb';
    ctx.fillText(labelText, w * 0.5, 34);

    // HP bar track
    const barX = 42;
    const barW = w - 84;
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(barX, 46, barW, 11);

    // HP bar fill
    const clamped = Math.max(0, Math.min(1, ratio));
    ctx.fillStyle = isBoss
      ? '#4ef6ff'
      : kind === 'demon'
        ? '#b76eff'
        : clamped > 0.5
          ? '#34d399'
          : clamped > 0.25
            ? '#f59e0b'
            : '#ef4444';
    ctx.fillRect(barX, 46, barW * clamped, 11);

    rig.hpBarTex.needsUpdate = true;
    rig.lastName = name;
    rig.lastHpRatio = ratio;
    rig.lastLang = this.lang;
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
    this.cloudMat.color.lerp(this.scratchCloud, atmLerp);
    this.currentWaveAmp += (targetWaveAmp - this.currentWaveAmp) * (1 - Math.exp(-1.6 * dt));

    const targetNightStorm = Math.max(nightFactor, weatherLanternBoost);
    this.currentNightStormFactor += (targetNightStorm - this.currentNightStormFactor) * atmLerp;

    // Celestial Sun / Moon disc arcing across the sky
    const isNightArc = tod >= 0.68;
    let arcAngle: number;
    let discZ: number;
    if (!isNightArc) {
      arcAngle = (tod / 0.68) * Math.PI;
      discZ = 1050;
      const horizonWarmth = 1 - Math.sin(arcAngle);
      this.sunDiscMat.color.setHex(0xfff3c4).lerp(this.scratchTmpColor.setHex(0xff8e52), horizonWarmth * 0.72);
      this.sunDisc.scale.setScalar(1.0);
    } else {
      arcAngle = ((tod - 0.68) / 0.32) * Math.PI;
      discZ = -950;
      this.sunDiscMat.color.setHex(0xdceeff);
      this.sunDisc.scale.setScalar(0.76);
    }

    const discX = Math.cos(arcAngle) * 2150;
    const discY = Math.sin(arcAngle) * 1420 + 130;
    this.sunDisc.position.set(focusX + discX, discY, focusZ + discZ);
    this.skyDome.position.set(focusX, 0, focusZ);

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
      this.weatherMat.color.setHex(0xcce8ff);
      this.weatherMat.size = 2.7;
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
      this.weatherMat.color.setHex(0xebf8ff);
      this.weatherMat.size = 3.3;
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

      // Normalized crest factor -> [0..1]
      const c = Math.max(0, Math.min(1, (h + 1.25 * waveAmp) * invWaveDenom));
      const r = 0.03 + c * c * 0.24;
      const g = 0.34 + c * 0.36;
      const b = 0.5 + c * 0.34;
      col.setXYZ(i, r, g, b);
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;
    this.oceanGeo.computeVertexNormals();

    // Subtle shimmer drift
    const shimmerMat = this.shimmerGrid.material as THREE.MeshBasicMaterial;
    if (shimmerMat.map) {
      shimmerMat.map.offset.x = (t * 0.015) % 1;
      shimmerMat.map.offset.y = (t * 0.011) % 1;
    }
    shimmerMat.opacity = 0.34 * (1 - this.currentNightFactor * 0.45);

    // 2. Animate Port Landmarks (lighthouse beams, harbor beacons, rings, coins, bonfires, sword-qi, seagulls)
    const lanternScaleBoost = 0.65 + this.currentNightStormFactor * 1.15;
    const lanternOpacityBoost = 0.16 + this.currentNightStormFactor * 0.52;
    for (const beacon of this.lighthouseBeacons) {
      beacon.rotation.y += dt * 0.72;
    }
    for (const pl of this.portLanterns) {
      const flicker = 0.92 + Math.sin(t * 4.5 + pl.phase) * 0.08;
      pl.halo.scale.setScalar(pl.baseScale * lanternScaleBoost * flicker);
      pl.mat.opacity = Math.min(0.85, lanternOpacityBoost * flicker);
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

      // Gentle independent wave bobbing & roll for V-formation escort ships
      for (let ei = 0; ei < rig.escortMeshes.length; ei++) {
        const esc = rig.escortMeshes[ei];
        const phase = ei * 2.15 + rig.root.position.x * 0.05 + rig.root.position.z * 0.04;
        esc.position.y = Math.sin(t * 2.1 + phase) * 0.48 * waveAmp;
        esc.rotation.z = Math.sin(t * 1.65 + phase * 1.3) * 0.085 * waveAmp;
        esc.rotation.x = Math.cos(t * 1.85 + phase * 0.9) * 0.055 * waveAmp;
      }

      // Scale ship stern lanterns up smoothly as dusk/night/storm approaches
      for (const lh of rig.lanternHalos) {
        const flicker = 0.94 + Math.sin(t * 6.2 + rig.root.position.x * 0.1) * 0.06;
        lh.mesh.scale.setScalar(lh.baseScale * lanternScaleBoost * flicker);
        lh.mat.opacity = Math.min(0.78, lanternOpacityBoost * flicker);
      }

      // Swirling emerald Qimen wind ribbons
      if (rig.windAuraGroup.visible) {
        rig.windAuraGroup.rotation.y += dt * 3.4;
        for (let ri = 0; ri < rig.windRibbons.length; ri++) {
          rig.windRibbons[ri].position.y = 3.0 + ri * 2.2 + Math.sin(t * 4.5 + ri) * 0.75;
        }
      }

      // Pulsing demon / boss spectral aura ring
      if (rig.demonAuraRing) {
        rig.demonAuraRing.rotation.z += dt * (rig.lastIsBoss ? 1.6 : 1.2);
        const baseRingOp = rig.lastIsBoss ? 0.56 : 0.4;
        (rig.demonAuraRing.material as THREE.MeshBasicMaterial).opacity = baseRingOp + Math.sin(t * 3.6) * 0.18;
      }

      // Ironclad twin smokestack puffs (reuse scratchVecA to avoid per-frame allocations)
      if (rig.root.visible && rig.smokestacks.length > 0) {
        rig.smokeTimer -= dt;
        if (rig.smokeTimer <= 0) {
          rig.smokeTimer = rig.sailLevel > 0 ? 0.34 : 0.75;
          for (const localStack of rig.smokestacks) {
            this.scratchVecA.copy(localStack).applyMatrix4(rig.hullPivot.matrixWorld);
            this.spawnBurst(
              this.scratchVecA.x,
              this.scratchVecA.y,
              this.scratchVecA.z,
              1,
              this.darkSmokeMat,
              3.2,
              0.9,
              2.8,
              -3.5
            );
          }
        }
      }

      // Emit subtle expanding white foam wake rings behind moving ships (throttled ~0.28s when speed > 5)
      if (rig.root.visible && (rig.lastSpeed > 5 || rig.sailLevel > 0)) {
        rig.wakeTimer -= dt;
        if (rig.wakeTimer <= 0) {
          rig.wakeTimer = rig.lastSpeed > 26 || rig.sailLevel === 2 ? 0.22 : 0.28;
          const bx = rig.root.position.x - Math.sin(rig.root.rotation.y) * rig.sternWakeOffset;
          const bz = rig.root.position.z - Math.cos(rig.root.rotation.y) * rig.sternWakeOffset;
          this.spawnWake(bx, bz);
        }
      }

      rig.hpSprite.visible = id !== this.localPlayerId;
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
      const classZoomBonus = localRig.lastShipClass === 'treasure' ? 16 : localRig.lastShipClass === 'ironclad' ? 8 : 0;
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
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePtrDownBound);
    this.renderer.domElement.removeEventListener('wheel', this.handleWheelBound);
    this.clearWorldGeography();
    for (const tm of this.terrainMeshes) {
      this.scene.remove(tm);
      tm.geometry.dispose();
      (tm.material as THREE.Material).dispose();
    }
    this.terrainMeshes.length = 0;
    this.marketBoomRing.geometry.dispose();
    this.marketBoomRingMat.dispose();
    this.scene.remove(this.encounterBeaconGroup);
    this.encounterRing.geometry.dispose();
    this.encounterRingMat.dispose();
    this.encounterBeam.geometry.dispose();
    this.encounterBeamMat.dispose();
    this.encounterCore.geometry.dispose();
    this.encounterCoreMat.dispose();
    this.vortexTexOuter?.dispose();
    this.vortexTexInner?.dispose();
    this.renderer.dispose();
  }
}
