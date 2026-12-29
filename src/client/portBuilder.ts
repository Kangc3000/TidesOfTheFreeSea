import * as THREE from 'three';
import type { PortDef } from '../shared/types';
import type { SceneTexturePack } from './sceneTextures';

export interface PortLanternHalo {
  mesh: THREE.Object3D;
  mat: THREE.SpriteMaterial | THREE.MeshBasicMaterial;
  baseScale: number;
}

export interface PortLighthouseBeam {
  pivot: THREE.Object3D;
  mat: THREE.MeshBasicMaterial;
  speed: number;
}

export interface PortBuildResult {
  group: THREE.Group;
  lanternHalos: PortLanternHalo[];
  mooredBoats: THREE.Object3D[];
  lighthouseBeams: PortLighthouseBeam[];
  windowMats: THREE.MeshStandardMaterial[];
}

export type DetailedPortBuildResult = PortBuildResult;

function hashPortSeed(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

function seededRand(seed: number, step: number): number {
  const x = Math.sin(seed * 913.7 + step * 127.1) * 43758.5453123;
  return x - Math.floor(x);
}

interface SharedPortAssets {
  lanternOrbGeo: THREE.SphereGeometry;
  softGlowMap: THREE.CanvasTexture;
  bollardGeo: THREE.CylinderGeometry;
  pilingGeo: THREE.CylinderGeometry;
  barrelGeo: THREE.CylinderGeometry;
  crateGeo: THREE.BoxGeometry;
  postGeo: THREE.CylinderGeometry;
  unitBoxGeo: THREE.BoxGeometry;
  lighthouseBeamGeo: THREE.ConeGeometry;
}

function createSharedAssets(tex: SceneTexturePack): SharedPortAssets {
  return {
    lanternOrbGeo: new THREE.SphereGeometry(0.95, 8, 6),
    softGlowMap: tex.softGlowMap,
    bollardGeo: new THREE.CylinderGeometry(0.42, 0.48, 2.0, 6),
    pilingGeo: new THREE.CylinderGeometry(0.55, 0.62, 7.2, 6),
    barrelGeo: new THREE.CylinderGeometry(0.85, 0.95, 2.2, 8),
    crateGeo: new THREE.BoxGeometry(2.4, 2.2, 2.4),
    postGeo: new THREE.CylinderGeometry(0.24, 0.3, 6.2, 6),
    unitBoxGeo: new THREE.BoxGeometry(1, 1, 1),
    lighthouseBeamGeo: new THREE.ConeGeometry(16, 115, 16, 1, true),
  };
}

function createLanternGlowSprite(
  colorHex: number,
  opacity: number,
  baseScale: number,
  softGlowMap: THREE.CanvasTexture
): { sprite: THREE.Sprite; mat: THREE.SpriteMaterial } {
  const mat = new THREE.SpriteMaterial({
    map: softGlowMap,
    color: colorHex,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.setScalar(baseScale);
  return { sprite, mat };
}

function addLanternPost(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  colorHex: number,
  postMat: THREE.Material,
  assets: SharedPortAssets,
  lanternHalos: PortLanternHalo[],
  baseScale = 8.0
): void {
  const post = new THREE.Mesh(assets.postGeo, postMat);
  post.position.set(x, y + 3.1, z);
  post.castShadow = true;
  parent.add(post);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.28, 0.28), postMat);
  arm.position.set(x + 0.65, y + 5.9, z);
  parent.add(arm);

  const orbMat = new THREE.MeshBasicMaterial({ color: colorHex });
  const orb = new THREE.Mesh(assets.lanternOrbGeo, orbMat);
  orb.position.set(x + 1.35, y + 5.35, z);
  parent.add(orb);

  const { sprite: halo, mat: haloMat } = createLanternGlowSprite(
    colorHex,
    0.28,
    baseScale,
    assets.softGlowMap
  );
  halo.position.set(x + 1.35, y + 5.35, z);
  parent.add(halo);

  lanternHalos.push({ mesh: halo, mat: haloMat, baseScale });

  // Shimmering water-surface reflection pool beneath each pier / promenade lantern
  const reflBaseScale = baseScale * 0.72;
  const { sprite: refl, mat: reflMat } = createLanternGlowSprite(
    colorHex,
    0.18,
    reflBaseScale,
    assets.softGlowMap
  );
  refl.scale.set(baseScale * 0.65, baseScale * 1.15, 1);
  refl.position.set(x + 1.35, 0.25, z);
  parent.add(refl);

  lanternHalos.push({ mesh: refl, mat: reflMat, baseScale: reflBaseScale });
}

function addBuildingWindows(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  paneH: number,
  colsX: number,
  colsZ: number,
  windowMat: THREE.MeshStandardMaterial,
  assets: SharedPortAssets,
  rotY = 0
): void {
  let target: THREE.Object3D = parent;
  let ox = x;
  let oy = y;
  let oz = z;
  if (rotY !== 0) {
    const holder = new THREE.Group();
    holder.position.set(x, y, z);
    holder.rotation.y = rotY;
    parent.add(holder);
    target = holder;
    ox = 0;
    oy = 0;
    oz = 0;
  }

  if (colsX > 0) {
    const spanX = w * 0.68;
    const stepX = spanX / colsX;
    const paneW = Math.min(2.6, stepX * 0.62);
    for (let i = 0; i < colsX; i++) {
      const px = -spanX * 0.5 + stepX * (i + 0.5);
      const pane = new THREE.Mesh(assets.unitBoxGeo, windowMat);
      pane.scale.set(paneW, paneH, d + 0.22);
      pane.position.set(ox + px, oy, oz);
      target.add(pane);
    }
  }

  if (colsZ > 0) {
    const spanZ = d * 0.68;
    const stepZ = spanZ / colsZ;
    const paneD = Math.min(2.6, stepZ * 0.62);
    for (let i = 0; i < colsZ; i++) {
      const pz = -spanZ * 0.5 + stepZ * (i + 0.5);
      const pane = new THREE.Mesh(assets.unitBoxGeo, windowMat);
      pane.scale.set(w + 0.22, paneH, paneD);
      pane.position.set(ox, oy, oz + pz);
      target.add(pane);
    }
  }
}

function addCoastalLighthouse(
  parent: THREE.Group,
  x: number,
  yBase: number,
  z: number,
  height: number,
  towerMat: THREE.Material,
  stripeMat: THREE.Material,
  capMat: THREE.Material,
  beaconColor: number,
  assets: SharedPortAssets,
  lanternHalos: PortLanternHalo[],
  lighthouseBeams: PortLighthouseBeam[],
  windowMat: THREE.MeshStandardMaterial
): void {
  const lh = new THREE.Group();
  lh.position.set(x, yBase, z);

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.6, 4.2, 10), towerMat);
  plinth.position.y = 2.1;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  lh.add(plinth);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 5.2, height, 12), towerMat);
  shaft.position.y = 4.2 + height * 0.5;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  lh.add(shaft);

  const band = new THREE.Mesh(new THREE.CylinderGeometry(3.95, 4.5, height * 0.24, 12), stripeMat);
  band.position.y = 4.2 + height * 0.56;
  lh.add(band);

  // Small glowing spiral-staircase slits along the lighthouse tower shaft
  const slitLow = new THREE.Mesh(assets.unitBoxGeo, windowMat);
  slitLow.scale.set(1.05, 2.2, 9.2);
  slitLow.position.y = 4.2 + height * 0.28;
  lh.add(slitLow);

  const slitHigh = new THREE.Mesh(assets.unitBoxGeo, windowMat);
  slitHigh.scale.set(7.4, 2.0, 1.05);
  slitHigh.position.y = 4.2 + height * 0.78;
  lh.add(slitHigh);

  const gallery = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.1, 1.4, 12), capMat);
  gallery.position.y = 4.2 + height + 0.7;
  gallery.castShadow = true;
  lh.add(gallery);

  const chamberY = 4.2 + height + 3.1;
  const chamber = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6, 2.6, 3.8, 10),
    new THREE.MeshBasicMaterial({ color: beaconColor })
  );
  chamber.position.y = chamberY;
  lh.add(chamber);

  // Sweeping volumetric 3D lighthouse beams (two opposite translucent light cones)
  const beamPivot = new THREE.Group();
  beamPivot.position.y = chamberY;
  beamPivot.rotation.y = Math.abs(x * 0.13 + z * 0.07) % (Math.PI * 2);
  const beamMat = new THREE.MeshBasicMaterial({
    color: beaconColor,
    transparent: true,
    opacity: 0.04,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const beamPosZ = new THREE.Mesh(assets.lighthouseBeamGeo, beamMat);
  beamPosZ.rotation.x = -Math.PI / 2;
  beamPosZ.position.z = 57.5;
  beamPivot.add(beamPosZ);

  const beamNegZ = new THREE.Mesh(assets.lighthouseBeamGeo, beamMat);
  beamNegZ.rotation.x = Math.PI / 2;
  beamNegZ.position.z = -57.5;
  beamPivot.add(beamNegZ);

  lh.add(beamPivot);
  lighthouseBeams.push({
    pivot: beamPivot,
    mat: beamMat,
    speed: 0.52 + (Math.abs(x + z) % 7) * 0.04,
  });

  const cap = new THREE.Mesh(new THREE.ConeGeometry(4.4, 5.8, 10), capMat);
  cap.position.y = chamberY + 4.4;
  cap.castShadow = true;
  lh.add(cap);

  const baseScale = 13.5;
  const { sprite: halo, mat: haloMat } = createLanternGlowSprite(
    beaconColor,
    0.34,
    baseScale,
    assets.softGlowMap
  );
  halo.position.y = chamberY;
  lh.add(halo);
  lanternHalos.push({ mesh: halo, mat: haloMat, baseScale });

  parent.add(lh);
}

function buildHarborCrane(
  woodMat: THREE.Material,
  darkWoodMat: THREE.Material,
  stoneMat: THREE.Material,
  ironMat: THREE.Material
): THREE.Group {
  const crane = new THREE.Group();

  const base = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.8, 3.4), stoneMat);
  base.position.y = 0.9;
  base.castShadow = true;
  crane.add(base);

  const mast = new THREE.Mesh(new THREE.BoxGeometry(1.35, 13.0, 1.35), darkWoodMat);
  mast.position.y = 8.0;
  mast.castShadow = true;
  crane.add(mast);

  const jib = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 12.2), woodMat);
  jib.position.set(0, 13.6, 4.0);
  jib.rotation.x = -0.34;
  jib.castShadow = true;
  crane.add(jib);

  const brace = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 7.6), darkWoodMat);
  brace.position.set(0, 10.2, 2.6);
  brace.rotation.x = -0.82;
  crane.add(brace);

  const counterweight = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.1, 2.4), stoneMat);
  counterweight.position.set(0, 11.4, -2.0);
  counterweight.castShadow = true;
  crane.add(counterweight);

  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 7.2, 5), ironMat);
  rope.position.set(0, 11.8, 9.4);
  crane.add(rope);

  const slingCrate = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.2, 2.6), woodMat);
  slingCrate.position.set(0, 7.4, 9.4);
  slingCrate.castShadow = true;
  crane.add(slingCrate);

  const band = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.35, 2.75), ironMat);
  band.position.set(0, 7.4, 9.4);
  crane.add(band);

  return crane;
}

function buildCargoAndAwningCluster(
  accentColor: number,
  woodMat: THREE.Material,
  darkWoodMat: THREE.Material,
  assets: SharedPortAssets
): THREE.Group {
  const cluster = new THREE.Group();

  const creamMat = new THREE.MeshStandardMaterial({ color: 0xf4ebd6, roughness: 0.82 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.78 });
  const silkA = new THREE.MeshStandardMaterial({ color: 0xb93c34, roughness: 0.82 });
  const silkB = new THREE.MeshStandardMaterial({ color: 0x2b5582, roughness: 0.82 });
  const silkC = new THREE.MeshStandardMaterial({ color: 0xd99e2e, roughness: 0.82 });

  // Striped market awning
  const postOffsets: [number, number][] = [
    [-3.6, -2.2],
    [3.6, -2.2],
    [-3.6, 2.2],
    [3.6, 2.2],
  ];
  for (const [px, pz] of postOffsets) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 4.6, 5), darkWoodMat);
    leg.position.set(px, 2.3, pz);
    leg.castShadow = true;
    cluster.add(leg);
  }
  const stripeCount = 5;
  const canopyW = 8.4;
  const stripeW = canopyW / stripeCount;
  for (let s = 0; s < stripeCount; s++) {
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(stripeW + 0.04, 0.24, 5.4),
      s % 2 === 0 ? accentMat : creamMat
    );
    strip.position.set(-canopyW * 0.5 + stripeW * (s + 0.5), 4.85, 0);
    strip.rotation.x = 0.14;
    strip.castShadow = true;
    cluster.add(strip);
  }

  // Stacked trade crates & colorful silk bales beneath/beside awning
  const c1 = new THREE.Mesh(assets.crateGeo, woodMat);
  c1.position.set(-1.6, 1.1, 0.2);
  c1.rotation.y = 0.15;
  c1.castShadow = true;
  cluster.add(c1);

  const c2 = new THREE.Mesh(assets.crateGeo, woodMat);
  c2.position.set(0.9, 1.1, -0.3);
  c2.rotation.y = -0.18;
  c2.castShadow = true;
  cluster.add(c2);

  const c3 = new THREE.Mesh(assets.crateGeo, woodMat);
  c3.position.set(-0.4, 3.2, -0.1);
  c3.scale.set(0.84, 0.84, 0.84);
  c3.rotation.y = 0.35;
  c3.castShadow = true;
  cluster.add(c3);

  // Silk bales
  const baleGeo = new THREE.BoxGeometry(2.1, 1.25, 1.45);
  const b1 = new THREE.Mesh(baleGeo, silkA);
  b1.position.set(5.2, 0.65, 1.0);
  b1.rotation.y = 0.22;
  b1.castShadow = true;
  cluster.add(b1);

  const b2 = new THREE.Mesh(baleGeo, silkB);
  b2.position.set(5.4, 1.85, 0.9);
  b2.rotation.y = -0.14;
  cluster.add(b2);

  const b3 = new THREE.Mesh(baleGeo, silkC);
  b3.position.set(5.3, 0.65, -0.9);
  b3.rotation.y = 0.4;
  cluster.add(b3);

  // Barrels
  const barrel1 = new THREE.Mesh(assets.barrelGeo, darkWoodMat);
  barrel1.position.set(-5.3, 1.1, 0.8);
  barrel1.castShadow = true;
  cluster.add(barrel1);

  const barrel2 = new THREE.Mesh(assets.barrelGeo, darkWoodMat);
  barrel2.position.set(-5.7, 1.1, -1.1);
  cluster.add(barrel2);

  const barrel3 = new THREE.Mesh(assets.barrelGeo, darkWoodMat);
  barrel3.position.set(-4.3, 0.9, -1.5);
  barrel3.rotation.z = Math.PI / 2;
  barrel3.rotation.y = 0.45;
  cluster.add(barrel3);

  return cluster;
}

function buildMooredSampan(
  woodMat: THREE.Material,
  darkWoodMat: THREE.Material,
  canopyColor: number,
  lanternColor: number
): THREE.Group {
  const boat = new THREE.Group();

  // Central hull body
  const hull = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.45, 7.2), woodMat);
  hull.position.y = 0.45;
  hull.castShadow = true;
  hull.receiveShadow = true;
  boat.add(hull);

  // Tapered prow & stern
  const prowGeo = new THREE.ConeGeometry(2.1, 3.2, 4);
  prowGeo.rotateY(Math.PI / 4);
  const bow = new THREE.Mesh(prowGeo, woodMat);
  bow.rotation.x = Math.PI / 2;
  bow.scale.set(0.85, 1.0, 0.48);
  bow.position.set(0, 0.6, 5.1);
  bow.castShadow = true;
  boat.add(bow);

  const stern = new THREE.Mesh(prowGeo, woodMat);
  stern.rotation.x = -Math.PI / 2;
  stern.scale.set(0.85, 1.0, 0.48);
  stern.position.set(0, 0.55, -5.0);
  boat.add(stern);

  // Dark inner deck recess
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.25, 6.2), darkWoodMat);
  deck.position.y = 1.12;
  boat.add(deck);

  // Curved woven-bamboo sampan canopy
  const canopyMat = new THREE.MeshStandardMaterial({
    color: canopyColor,
    roughness: 0.88,
    side: THREE.DoubleSide,
  });
  const canopyGeo = new THREE.CylinderGeometry(1.55, 1.55, 4.0, 8, 1, true, 0, Math.PI);
  canopyGeo.rotateZ(Math.PI / 2);
  canopyGeo.rotateY(Math.PI / 2);
  const canopy = new THREE.Mesh(canopyGeo, canopyMat);
  canopy.position.set(0, 1.25, -0.4);
  canopy.castShadow = true;
  boat.add(canopy);

  // Short furled bamboo mast & bow lantern
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 5.2, 5), darkWoodMat);
  mast.position.set(0, 3.4, 1.9);
  mast.rotation.x = 0.08;
  boat.add(mast);

  const bowLamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.36, 6, 6),
    new THREE.MeshBasicMaterial({ color: lanternColor })
  );
  bowLamp.position.set(0, 1.85, 5.6);
  boat.add(bowLamp);

  return boat;
}

function addMerchantGuildHouse(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  rotY: number,
  w: number,
  h: number,
  d: number,
  wallMat: THREE.Material,
  roofMat: THREE.Material,
  trimMat: THREE.Material,
  windowMat: THREE.MeshStandardMaterial,
  assets: SharedPortAssets
): void {
  const house = new THREE.Group();
  house.position.set(x, y, z);
  house.rotation.y = rotY;

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  body.position.y = h * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;
  house.add(body);

  // Warm lantern-lit upper and lower story window panes
  addBuildingWindows(house, 0, h * 0.64, 0, w, d, Math.min(1.65, h * 0.22), 3, 2, windowMat, assets);
  addBuildingWindows(house, 0, h * 0.27, 0, w, d, Math.min(1.5, h * 0.2), 2, 1, windowMat, assets);

  const eave = new THREE.Mesh(new THREE.BoxGeometry(w + 1.4, 0.7, d + 1.4), trimMat);
  eave.position.y = h + 0.2;
  house.add(eave);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, h * 0.55, 4), roofMat);
  roof.position.y = h + h * 0.27 + 0.4;
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
  roof.castShadow = true;
  house.add(roof);

  parent.add(house);
}

function addBannerPole(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  height: number,
  flagColor: number,
  poleMat: THREE.Material
): void {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, height, 6), poleMat);
  pole.position.set(x, y + height * 0.5, z);
  pole.castShadow = true;
  parent.add(pole);

  const flag = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, height * 0.34, 4.4),
    new THREE.MeshStandardMaterial({ color: flagColor, roughness: 0.7 })
  );
  flag.position.set(x, y + height * 0.8, z + 2.2);
  parent.add(flag);
}

function addStoneTorii(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  rotY: number,
  scale: number,
  pillarMat: THREE.Material,
  capMat: THREE.Material
): void {
  const torii = new THREE.Group();
  torii.position.set(x, y, z);
  torii.rotation.y = rotY;
  torii.scale.setScalar(scale);

  for (const side of [-5.8, 5.8]) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.12, 15.5, 8), pillarMat);
    pillar.position.set(side, 7.75, 0);
    pillar.castShadow = true;
    torii.add(pillar);
  }
  const kasagi = new THREE.Mesh(new THREE.BoxGeometry(17.5, 1.5, 2.0), pillarMat);
  kasagi.position.set(0, 15.6, 0);
  kasagi.castShadow = true;
  torii.add(kasagi);

  const topCap = new THREE.Mesh(new THREE.BoxGeometry(19.0, 0.85, 2.4), capMat);
  topCap.position.set(0, 16.65, 0);
  torii.add(topCap);

  const nuki = new THREE.Mesh(new THREE.BoxGeometry(14.2, 1.1, 1.35), pillarMat);
  nuki.position.set(0, 12.2, 0);
  torii.add(nuki);

  parent.add(torii);
}

export function buildDetailedPort(port: PortDef, tex: SceneTexturePack): PortBuildResult {
  const group = new THREE.Group();
  group.position.set(port.x, 0, port.z);

  const lanternHalos: PortLanternHalo[] = [];
  const mooredBoats: THREE.Object3D[] = [];
  const lighthouseBeams: PortLighthouseBeam[] = [];
  const windowMats: THREE.MeshStandardMaterial[] = [];
  const assets = createSharedAssets(tex);

  const r = port.radius;
  const seed = hashPortSeed(port.id);
  const style = port.archStyle;
  const isSnow = style === 'coalition';
  const isOutlaw = style === 'outlaw';
  const isCrag = style === 'jianchao' || style === 'yingqian';

  // Shared per-port glowing night window material (ramped up by OceanScene at dusk/night/storm)
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0x261d14,
    emissive: isCrag ? 0x38f2e8 : isOutlaw ? 0xff6e3a : 0xffbe55,
    emissiveIntensity: 0.08,
    roughness: 0.35,
    metalness: 0.2,
  });
  windowMats.push(windowMat);

  // Core shared PBR materials (with weathered wood plank & iron textures from SceneTexturePack)
  const woodPlankMat = new THREE.MeshStandardMaterial({
    color: 0xc29a6b,
    map: tex.woodPlankMap,
    bumpMap: tex.woodPlankBump,
    bumpScale: 0.18,
    roughness: 0.86,
    metalness: 0.04,
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({
    color: 0x5c3c22,
    map: tex.woodPlankMap,
    bumpMap: tex.woodPlankBump,
    bumpScale: 0.16,
    roughness: 0.9,
    metalness: 0.05,
  });
  const warmSandstoneMat = new THREE.MeshStandardMaterial({ color: 0xcab48c, roughness: 0.86 });
  const graniteMat = new THREE.MeshStandardMaterial({ color: 0x737b84, roughness: 0.9, flatShading: true });
  const darkBasaltMat = new THREE.MeshStandardMaterial({ color: 0x352f2d, roughness: 0.95, flatShading: true });
  const snowStoneMat = new THREE.MeshStandardMaterial({ color: 0xeaf4fa, roughness: 0.78 });
  const plasterMat = new THREE.MeshStandardMaterial({ color: 0xf4eee0, roughness: 0.78 });
  const vermilionMat = new THREE.MeshStandardMaterial({ color: 0xc4372b, roughness: 0.66 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf2c24e,
    emissive: 0x5c3c06,
    emissiveIntensity: 0.3,
    metalness: 0.8,
    roughness: 0.25,
  });
  const jadeTileMat = new THREE.MeshStandardMaterial({ color: 0x1e7d69, roughness: 0.58, metalness: 0.14 });
  const indigoRoofMat = new THREE.MeshStandardMaterial({ color: 0x263c5e, roughness: 0.64, metalness: 0.1 });
  const terracottaMat = new THREE.MeshStandardMaterial({ color: 0xb95337, roughness: 0.76 });
  const darkTileMat = new THREE.MeshStandardMaterial({ color: 0x2a313a, roughness: 0.74 });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x4b535c,
    map: tex.ironPlateMap,
    bumpMap: tex.ironPlateBump,
    bumpScale: 0.14,
    roughness: 0.55,
    metalness: 0.68,
  });
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x3d8a52, roughness: 0.86 });
  const mossyStoneMat = new THREE.MeshStandardMaterial({ color: 0x526b5c, roughness: 0.9, flatShading: true });

  // =========================================================================
  // 1. Harbor Foundation, Sandy Shoal, Stone Seawall & Safe-Harbor Ring
  // =========================================================================
  const shoalMat = new THREE.MeshStandardMaterial({
    color: isOutlaw ? 0x4b433f : isSnow ? 0xd6e3ec : 0xe2c893,
    roughness: 0.9,
  });
  const shoal = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.96, r * 1.14, 4.4, 28), shoalMat);
  shoal.position.y = 1.0;
  shoal.receiveShadow = true;
  group.add(shoal);

  // Subtle coastal surf foam ring
  const foamGeo = new THREE.RingGeometry(r * 1.06, r * 1.22, 36);
  foamGeo.rotateX(-Math.PI / 2);
  const foam = new THREE.Mesh(
    foamGeo,
    new THREE.MeshBasicMaterial({
      color: 0xe6f9ff,
      map: tex.shoreFoamMap,
      transparent: true,
      opacity: 0.44,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  foam.position.y = 0.55;
  group.add(foam);

  // Stepped circular/octagonal stone quay & timber-faced seawall
  const quaySegs = style === 'coalition' || style === 'shuntian' ? 8 : 16;
  const quayMat = isOutlaw
    ? darkBasaltMat
    : isSnow
      ? graniteMat
      : isCrag
        ? mossyStoneMat
        : style === 'shuntian'
          ? graniteMat
          : warmSandstoneMat;

  const lowerQuay = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.86, r * 0.92, 6.0, quaySegs), quayMat);
  lowerQuay.position.y = 3.2;
  lowerQuay.castShadow = true;
  lowerQuay.receiveShadow = true;
  group.add(lowerQuay);

  // Warm sandstone/granite coping rim around seawall top
  const copingMat = isSnow ? snowStoneMat : style === 'republic' ? goldMat : warmSandstoneMat;
  const coping = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.88, r * 0.88, 1.0, quaySegs), copingMat);
  coping.position.y = 6.35;
  coping.receiveShadow = true;
  group.add(coping);

  // Timber-faced seawall fender pilings around the quay edge
  const fenderCount = 14;
  for (let f = 0; f < fenderCount; f++) {
    const fa = (f / fenderCount) * Math.PI * 2 + 0.12;
    const fender = new THREE.Mesh(assets.pilingGeo, darkWoodMat);
    fender.position.set(Math.sin(fa) * (r * 0.885), 3.1, Math.cos(fa) * (r * 0.885));
    group.add(fender);
  }

  // Sculpted island terrain backdrop behind the waterfront (except Republic's flat coin lagoon)
  if (style !== 'republic') {
    const upperTerrace = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.68, r * 0.74, 3.6, quaySegs),
      isSnow ? snowStoneMat : quayMat
    );
    upperTerrace.position.set(0, 8.2, -r * 0.08);
    upperTerrace.castShadow = true;
    upperTerrace.receiveShadow = true;
    group.add(upperTerrace);

    const moundMat = isOutlaw ? darkBasaltMat : isSnow ? snowStoneMat : isCrag ? graniteMat : grassMat;
    const mound = new THREE.Mesh(
      new THREE.ConeGeometry(r * 0.64, port.height * 0.82, isCrag ? 8 : 14),
      moundMat
    );
    mound.position.set(0, 9.6 + port.height * 0.34, -r * 0.16);
    mound.castShadow = true;
    mound.receiveShadow = true;
    group.add(mound);
  }

  // Safe-harbor / outlaw / discovery approach ring at port.harborRadius
  const ringColor = isOutlaw
    ? 0xf87171
    : port.isSafeHarbor
      ? 0x34d399
      : port.isDiscoveryOnly
        ? 0x56f0ff
        : 0xf87171;
  const hRingGeo = new THREE.RingGeometry(port.harborRadius - 2.6, port.harborRadius + 1.8, 72);
  hRingGeo.rotateX(-Math.PI / 2);
  const hRingMat = new THREE.MeshBasicMaterial({
    color: ringColor,
    transparent: true,
    opacity: 0.46,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const hRing = new THREE.Mesh(hRingGeo, hRingMat);
  hRing.name = 'harborRing';
  hRing.position.y = 1.05;
  group.add(hRing);

  // =========================================================================
  // 2. Timber Piers, Harbor Crane, Cargo Stacks & 3. Moored Fishing Sampans
  // =========================================================================
  const lanternColor = isOutlaw ? 0xff6b3d : isCrag ? 0x67f5ff : 0xffcf6b;
  const awningAccent =
    style === 'republic'
      ? 0xd69a29
      : style === 'shuntian'
        ? 0xc4372b
        : style === 'moonrise'
          ? 0x2f5388
          : style === 'changfeng'
            ? 0xb95337
            : style === 'coalition'
              ? 0x3b78a8
              : 0x8f2d26;

  const pierCount = port.isDiscoveryOnly || isOutlaw ? 2 : 3;
  const basePierAngle = 0.22 + (seed - 0.5) * 0.25;
  const pierLen = Math.min(30, Math.max(18, (port.harborRadius - r) * 0.44));

  for (let d = 0; d < pierCount; d++) {
    const angle = basePierAngle + (d * Math.PI * 2) / pierCount;
    const dist = r * 0.85 + pierLen * 0.45;
    const pierGroup = new THREE.Group();
    pierGroup.position.set(Math.sin(angle) * dist, 0, Math.cos(angle) * dist);
    pierGroup.rotation.y = angle;

    // Planked timber deck
    const deck = new THREE.Mesh(new THREE.BoxGeometry(8.2, 1.35, pierLen), woodPlankMat);
    deck.position.y = 2.4;
    deck.castShadow = true;
    deck.receiveShadow = true;
    pierGroup.add(deck);

    // Side timber curbs
    for (const sx of [-3.85, 3.85]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, pierLen), darkWoodMat);
      curb.position.set(sx, 3.25, 0);
      pierGroup.add(curb);
    }

    // Timber pilings & mooring bollards
    const pilingRows = [-pierLen * 0.36, 0, pierLen * 0.36];
    for (const pz of pilingRows) {
      for (const sx of [-3.5, 3.5]) {
        const piling = new THREE.Mesh(assets.pilingGeo, darkWoodMat);
        piling.position.set(sx, -0.4, pz);
        pierGroup.add(piling);
      }
      if (pz >= 0) {
        for (const sx of [-3.4, 3.4]) {
          const bollard = new THREE.Mesh(assets.bollardGeo, darkWoodMat);
          bollard.position.set(sx, 3.7, pz);
          pierGroup.add(bollard);
        }
      }
    }

    // Pier-head lantern post
    addLanternPost(
      pierGroup,
      3.1,
      3.0,
      pierLen * 0.42,
      lanternColor,
      darkWoodMat,
      assets,
      lanternHalos,
      8.5
    );

    // Second lantern halfway down main pier
    if (d === 0) {
      addLanternPost(
        pierGroup,
        -3.1,
        3.0,
        -pierLen * 0.12,
        lanternColor,
        darkWoodMat,
        assets,
        lanternHalos,
        7.5
      );

      // Wooden harbor crane on main pier
      const crane = buildHarborCrane(woodPlankMat, darkWoodMat, graniteMat, ironMat);
      crane.position.set(-2.0, 3.05, pierLen * 0.16);
      crane.rotation.y = 0.28;
      pierGroup.add(crane);
    }

    group.add(pierGroup);

    // Moored miniature fishing sampan beside each pier (2-3 total)
    const boatSide = d % 2 === 0 ? 1 : -1;
    const boatDist = r * 0.88 + pierLen * (0.52 + (d % 2) * 0.12);
    const tangentOffset = boatSide * 8.6;
    const bx = Math.sin(angle) * boatDist + Math.cos(angle) * tangentOffset;
    const bz = Math.cos(angle) * boatDist - Math.sin(angle) * tangentOffset;
    const canopyTone = d === 0 ? 0xcfa96e : d === 1 ? 0x9d7a4f : 0xba8d58;
    const sampan = buildMooredSampan(woodPlankMat, darkWoodMat, canopyTone, lanternColor);
    sampan.position.set(bx, 0.45, bz);
    sampan.rotation.y = angle + (seededRand(seed, d + 11) - 0.5) * 0.25;
    group.add(sampan);
    mooredBoats.push(sampan);

    // Cargo stacks & striped market awnings on the stone quay near piers 0 & 1
    if (d < 2 && !port.isDiscoveryOnly) {
      const cargoDist = r * 0.72;
      const cargoAng = angle + (d === 0 ? 0.28 : -0.26);
      const cluster = buildCargoAndAwningCluster(awningAccent, woodPlankMat, darkWoodMat, assets);
      cluster.position.set(Math.sin(cargoAng) * cargoDist, 6.85, Math.cos(cargoAng) * cargoDist);
      cluster.rotation.y = cargoAng + Math.PI;
      group.add(cluster);
    }
  }

  // Additional waterfront promenade lantern posts so every port has 4-6 pier/quay lanterns
  const extraLanternAngles = [basePierAngle + 1.05, basePierAngle + 2.6, basePierAngle + 4.2];
  for (let i = 0; i < extraLanternAngles.length; i++) {
    const la = extraLanternAngles[i];
    const lr = r * 0.81;
    addLanternPost(
      group,
      Math.sin(la) * lr,
      6.85,
      Math.cos(la) * lr,
      lanternColor,
      darkWoodMat,
      assets,
      lanternHalos,
      7.5
    );
  }

  // =========================================================================
  // 4. Kingdom-Distinct Multi-Tiered Landmarks + 5. Coastal Lighthouse
  // =========================================================================
  switch (style) {
    case 'republic': {
      // 金鼎島: Outer circular golden quay enclosing square inner jade lagoon (外圓內方)
      const sqSize = r * 0.72;
      const lagoon = new THREE.Mesh(
        new THREE.BoxGeometry(sqSize, 0.9, sqSize),
        new THREE.MeshPhysicalMaterial({
          color: 0x0f9db0,
          roughness: 0.14,
          metalness: 0.08,
          clearcoat: 0.88,
        })
      );
      lagoon.position.y = 6.5;
      group.add(lagoon);

      // Four golden stone curbs & arched bridges spanning into central plaza
      for (let side = 0; side < 4; side++) {
        const ang = (side * Math.PI) / 2;
        const curb = new THREE.Mesh(new THREE.BoxGeometry(sqSize + 4.2, 2.2, 3.2), warmSandstoneMat);
        curb.position.set(Math.sin(ang) * (sqSize * 0.5), 7.2, Math.cos(ang) * (sqSize * 0.5));
        curb.rotation.y = ang;
        curb.castShadow = true;
        group.add(curb);

        const bridge = new THREE.Mesh(new THREE.BoxGeometry(6.4, 1.4, sqSize * 0.34), warmSandstoneMat);
        bridge.position.set(Math.sin(ang) * (sqSize * 0.34), 7.5, Math.cos(ang) * (sqSize * 0.34));
        bridge.rotation.y = ang;
        group.add(bridge);
      }

      // Central island plinth for 3-tier golden-red Commercial Exchange Pagoda (財神樓)
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(26, 5.6, 26), warmSandstoneMat);
      plinth.position.y = 9.0;
      plinth.castShadow = true;
      plinth.receiveShadow = true;
      group.add(plinth);

      const tiers = [
        { w: 20.5, h: 9.5, y: 16.5, roofR: 18.2 },
        { w: 15.2, h: 8.6, y: 26.2, roofR: 14.0 },
        { w: 10.6, h: 8.0, y: 35.0, roofR: 10.2 },
      ];
      for (const tier of tiers) {
        const body = new THREE.Mesh(new THREE.BoxGeometry(tier.w, tier.h, tier.w), vermilionMat);
        body.position.y = tier.y;
        body.castShadow = true;
        group.add(body);

        // Warm lantern-lit exchange pagoda window panes on all 4 facades
        const cols = tier.w > 16 ? 3 : 2;
        addBuildingWindows(group, 0, tier.y + 0.55, 0, tier.w, tier.w, 2.2, cols, cols, windowMat, assets);

        // Golden balcony railing
        const balcony = new THREE.Mesh(new THREE.BoxGeometry(tier.w + 2.6, 1.1, tier.w + 2.6), goldMat);
        balcony.position.y = tier.y - tier.h * 0.42;
        group.add(balcony);

        // Flared upturned eave roof
        const roof = new THREE.Mesh(new THREE.ConeGeometry(tier.roofR, 5.2, 4), goldMat);
        roof.position.y = tier.y + tier.h * 0.5 + 2.2;
        roof.rotation.y = Math.PI / 4;
        roof.castShadow = true;
        group.add(roof);
      }

      // Gleaming golden ancient coin emblem (TorusGeometry + square center)
      const coinEmblem = new THREE.Group();
      coinEmblem.name = 'republicCoinEmblem';
      coinEmblem.position.set(0, 48.2, 0);
      const coinRim = new THREE.Mesh(new THREE.TorusGeometry(5.6, 1.3, 12, 26), goldMat);
      coinEmblem.add(coinRim);
      for (let b = 0; b < 4; b++) {
        const ba = (b * Math.PI) / 2;
        const bar = new THREE.Mesh(new THREE.BoxGeometry(5.0, 1.05, 1.15), goldMat);
        bar.position.set(Math.cos(ba) * 2.0, Math.sin(ba) * 2.0, 0);
        bar.rotation.z = ba + Math.PI / 2;
        coinEmblem.add(bar);
      }
      group.add(coinEmblem);

      // Surrounding merchant guild halls along outer circular ring
      const hallAngles = [0.75, 2.35, 3.92, 5.48];
      for (const ha of hallAngles) {
        const hr = r * 0.68;
        addMerchantGuildHouse(
          group,
          Math.sin(ha) * hr,
          6.85,
          Math.cos(ha) * hr,
          ha,
          12.5,
          8.5,
          9.0,
          plasterMat,
          terracottaMat,
          goldMat,
          windowMat,
          assets
        );
      }

      // Coastal Republic Lighthouse
      addCoastalLighthouse(
        group,
        r * 0.64,
        6.85,
        -r * 0.52,
        28,
        plasterMat,
        vermilionMat,
        goldMat,
        0xffd26a,
        assets,
        lanternHalos,
        lighthouseBeams,
        windowMat
      );
      break;
    }

    case 'shuntian': {
      // 龍北城 / 青州城 / 銀渡鎮: Imperial crimson-and-jade City Gatehouse & Double-Eave Watchtower
      const rampartZ = r * 0.34;
      const rampart = new THREE.Mesh(new THREE.BoxGeometry(r * 1.12, 11.5, 13.5), graniteMat);
      rampart.position.set(0, 12.2, rampartZ);
      rampart.castShadow = true;
      rampart.receiveShadow = true;
      group.add(rampart);

      // Dark arched gateway opening
      const archGate = new THREE.Mesh(new THREE.BoxGeometry(10.5, 8.2, 14.2), darkTileMat);
      archGate.position.set(0, 10.6, rampartZ);
      group.add(archGate);

      // Stone crenellations along rampart top
      for (let c = -5; c <= 5; c++) {
        const merlon = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.4, 2.0), graniteMat);
        merlon.position.set(c * 6.4, 19.0, rampartZ + 5.6);
        group.add(merlon);
      }

      // Double-eave crimson-and-jade gatehouse pavilion
      const lowerHall = new THREE.Mesh(new THREE.BoxGeometry(24, 9.2, 11.5), vermilionMat);
      lowerHall.position.set(0, 22.4, rampartZ);
      lowerHall.castShadow = true;
      group.add(lowerHall);
      addBuildingWindows(group, 0, 22.6, rampartZ, 24, 11.5, 2.2, 4, 2, windowMat, assets);

      const lowerEave = new THREE.Mesh(new THREE.ConeGeometry(21.5, 5.2, 4), jadeTileMat);
      lowerEave.position.set(0, 29.2, rampartZ);
      lowerEave.rotation.y = Math.PI / 4;
      lowerEave.scale.set(1.25, 1.0, 0.78);
      lowerEave.castShadow = true;
      group.add(lowerEave);

      const upperHall = new THREE.Mesh(new THREE.BoxGeometry(16.5, 7.2, 8.5), vermilionMat);
      upperHall.position.set(0, 33.4, rampartZ);
      upperHall.castShadow = true;
      group.add(upperHall);
      addBuildingWindows(group, 0, 33.5, rampartZ, 16.5, 8.5, 1.9, 3, 2, windowMat, assets);

      const upperRoof = new THREE.Mesh(new THREE.ConeGeometry(15.2, 5.6, 4), jadeTileMat);
      upperRoof.position.set(0, 39.4, rampartZ);
      upperRoof.rotation.y = Math.PI / 4;
      upperRoof.scale.set(1.22, 1.0, 0.78);
      upperRoof.castShadow = true;
      group.add(upperRoof);

      // Golden ridge beam
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(10.0, 1.2, 1.2), goldMat);
      ridge.position.set(0, 42.0, rampartZ);
      group.add(ridge);

      // Flanking stone corner watchtowers & imperial banner poles
      for (const side of [-1, 1]) {
        const wx = side * r * 0.56;
        const wt = new THREE.Mesh(new THREE.BoxGeometry(9.2, 16.5, 9.2), graniteMat);
        wt.position.set(wx, 14.8, rampartZ - 1.5);
        wt.castShadow = true;
        group.add(wt);
        addBuildingWindows(group, wx, 18.8, rampartZ - 1.5, 9.2, 9.2, 2.0, 2, 2, windowMat, assets);
        addBuildingWindows(group, wx, 13.4, rampartZ - 1.5, 9.2, 9.2, 1.8, 2, 2, windowMat, assets);

        const wtRoof = new THREE.Mesh(new THREE.ConeGeometry(8.2, 4.8, 4), jadeTileMat);
        wtRoof.position.set(wx, 25.4, rampartZ - 1.5);
        wtRoof.rotation.y = Math.PI / 4;
        wtRoof.castShadow = true;
        group.add(wtRoof);

        addBannerPole(group, side * 16.5, 18.0, rampartZ + 4.5, 14.5, 0xc8372b, darkWoodMat);
      }

      // Octagonal tiered pagoda on upper terrace behind the gatehouse
      for (let t = 0; t < 3; t++) {
        const s = 1 - t * 0.2;
        const pBody = new THREE.Mesh(new THREE.CylinderGeometry(7.2 * s, 7.8 * s, 7.2, 8), vermilionMat);
        pBody.position.set(-10, 16 + t * 8.2, -14);
        pBody.castShadow = true;
        group.add(pBody);

        const pWinBand = new THREE.Mesh(new THREE.CylinderGeometry(7.38 * s, 7.66 * s, 1.8, 8), windowMat);
        pWinBand.position.set(-10, 16.3 + t * 8.2, -14);
        group.add(pWinBand);

        const pRoof = new THREE.Mesh(new THREE.ConeGeometry(10.5 * s, 4.0, 8), jadeTileMat);
        pRoof.position.set(-10, 21.2 + t * 8.2, -14);
        pRoof.castShadow = true;
        group.add(pRoof);
      }

      // Coastal Jade-Capped Lighthouse
      addCoastalLighthouse(
        group,
        r * 0.62,
        6.85,
        -r * 0.42,
        26,
        graniteMat,
        vermilionMat,
        jadeTileMat,
        0xffcf6b,
        assets,
        lanternHalos,
        lighthouseBeams,
        windowMat
      );
      break;
    }

    case 'moonrise': {
      // 月京: Layered white-plaster & indigo-roofed Tenshukaku Castle Keep, crimson Torii & pink Sakura trees
      addStoneTorii(group, Math.sin(basePierAngle) * (r + 8), 0.2, Math.cos(basePierAngle) * (r + 8), basePierAngle, 1.18, vermilionMat, darkTileMat);

      // Battered stone ishigaki castle base
      const ishigaki = new THREE.Mesh(new THREE.CylinderGeometry(14.5, 19.5, 12.5, 4), graniteMat);
      ishigaki.rotation.y = Math.PI / 4;
      ishigaki.position.set(0, 14.5, -6);
      ishigaki.castShadow = true;
      ishigaki.receiveShadow = true;
      group.add(ishigaki);

      // 4-tier Tenshukaku Castle Keep with indigo roofs & stacked gables
      const keepTiers = [
        { w: 18.5, h: 7.8, y: 24.4 },
        { w: 14.6, h: 7.2, y: 31.8 },
        { w: 11.2, h: 6.6, y: 38.6 },
        { w: 8.2, h: 6.0, y: 44.8 },
      ];
      for (let i = 0; i < keepTiers.length; i++) {
        const lv = keepTiers[i];
        const wall = new THREE.Mesh(new THREE.BoxGeometry(lv.w, lv.h, lv.w), plasterMat);
        wall.position.set(0, lv.y, -6);
        wall.castShadow = true;
        group.add(wall);

        // Glowing shoji-lattice castle keep windows on all 4 faces
        const kCols = i < 2 ? 3 : 2;
        addBuildingWindows(group, 0, lv.y + 0.15, -6, lv.w, lv.w, 1.65, kCols, kCols, windowMat, assets);

        const roof = new THREE.Mesh(new THREE.ConeGeometry(lv.w * 0.92, 4.4, 4), indigoRoofMat);
        roof.position.set(0, lv.y + lv.h * 0.5 + 1.8, -6);
        roof.rotation.y = Math.PI / 4;
        roof.castShadow = true;
        group.add(roof);

        // Triangular chidori-hafu gable accent on front face
        if (i < 3) {
          const gable = new THREE.Mesh(new THREE.ConeGeometry(lv.w * 0.34, 3.2, 3), indigoRoofMat);
          gable.position.set(0, lv.y + lv.h * 0.48, -6 + lv.w * 0.52);
          gable.scale.set(1.2, 1.0, 0.35);
          group.add(gable);
        }
      }

      // Twin golden shachihoko finials on top ridge
      for (const side of [-2.4, 2.4]) {
        const shachi = new THREE.Mesh(new THREE.ConeGeometry(0.85, 3.2, 5), goldMat);
        shachi.position.set(side, 51.6, -6);
        shachi.rotation.z = -side * 0.12;
        group.add(shachi);
      }

      // White-plaster machiya town houses along the quay
      for (const side of [-1, 1]) {
        addMerchantGuildHouse(
          group,
          side * r * 0.52,
          6.85,
          r * 0.36,
          side * 0.35,
          12,
          7.6,
          8.5,
          plasterMat,
          indigoRoofMat,
          darkWoodMat,
          windowMat,
          assets
        );
      }

      // Blooming pink sakura trees around slopes and waterfront
      const sakuraLightMat = new THREE.MeshStandardMaterial({ color: 0xf9a8c4, roughness: 0.78, flatShading: true });
      const sakuraDeepMat = new THREE.MeshStandardMaterial({ color: 0xf484ae, roughness: 0.8, flatShading: true });
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * Math.PI * 2 + 0.35;
        const tr = r * (0.48 + (i % 3) * 0.12);
        const sx = Math.cos(a) * tr;
        const sz = Math.sin(a) * tr;
        const sy = tr < r * 0.62 ? 10.2 : 6.9;

        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.82, 6.2, 6), darkWoodMat);
        trunk.position.set(sx, sy + 3.1, sz);
        trunk.castShadow = true;
        group.add(trunk);

        const canopy = new THREE.Mesh(
          new THREE.DodecahedronGeometry(4.4 + (i % 2) * 0.9, 0),
          i % 2 === 0 ? sakuraLightMat : sakuraDeepMat
        );
        canopy.position.set(sx, sy + 7.2, sz);
        canopy.scale.set(1.28, 0.82, 1.28);
        canopy.castShadow = true;
        group.add(canopy);
      }

      // Coastal Stone-Lantern Lighthouse
      addCoastalLighthouse(
        group,
        -r * 0.62,
        6.85,
        r * 0.42,
        24,
        plasterMat,
        indigoRoofMat,
        indigoRoofMat,
        0xffd282,
        assets,
        lanternHalos,
        lighthouseBeams,
        windowMat
      );
      break;
    }

    case 'changfeng': {
      // 春雨城 / 峰北市: Multi-story Harbor Guild Hall & Clock/Bell Tower, terracotta roofs, night-market lanterns & pennant masts
      const hall = new THREE.Mesh(new THREE.BoxGeometry(24, 12.5, 15), terracottaMat);
      hall.position.set(-4, 15.8, 4);
      hall.castShadow = true;
      hall.receiveShadow = true;
      group.add(hall);
      addBuildingWindows(group, -4, 19.0, 4, 24, 15, 2.0, 4, 3, windowMat, assets);
      addBuildingWindows(group, -4, 15.0, 4, 24, 15, 1.9, 4, 3, windowMat, assets);

      // Cream stone arcade band
      const arcade = new THREE.Mesh(new THREE.BoxGeometry(24.8, 3.2, 15.6), plasterMat);
      arcade.position.set(-4, 11.4, 4);
      group.add(arcade);

      const hallRoof = new THREE.Mesh(new THREE.ConeGeometry(19.5, 6.8, 4), terracottaMat);
      hallRoof.position.set(-4, 25.4, 4);
      hallRoof.rotation.y = Math.PI / 4;
      hallRoof.scale.set(1.22, 1.0, 0.82);
      hallRoof.castShadow = true;
      group.add(hallRoof);

      // Southern swallowtail ridge horns (燕尾脊)
      for (const side of [-1, 1]) {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(1.45, 6.0, 5), goldMat);
        horn.position.set(-4 + side * 12.6, 28.6, 4);
        horn.rotation.z = -side * 0.54;
        group.add(horn);
      }

      // Tall Harbor Clock / Bell Tower beside the guild hall
      const clockX = 14;
      const clockZ = 3;
      const clockShaft = new THREE.Mesh(new THREE.BoxGeometry(8.5, 25, 8.5), plasterMat);
      clockShaft.position.set(clockX, 22.0, clockZ);
      clockShaft.castShadow = true;
      group.add(clockShaft);
      addBuildingWindows(group, clockX, 22.2, clockZ, 8.5, 8.5, 3.1, 1, 1, windowMat, assets);
      addBuildingWindows(group, clockX, 15.2, clockZ, 8.5, 8.5, 2.8, 1, 1, windowMat, assets);

      const clockFaceMat = new THREE.MeshBasicMaterial({ color: 0xfff0c2 });
      for (let f = 0; f < 4; f++) {
        const fa = (f * Math.PI) / 2;
        const face = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.4, 12), clockFaceMat);
        face.rotation.x = Math.PI / 2;
        face.rotation.z = fa;
        face.position.set(clockX + Math.sin(fa) * 4.35, 30.0, clockZ + Math.cos(fa) * 4.35);
        group.add(face);
      }

      const belfryRoof = new THREE.Mesh(new THREE.ConeGeometry(6.8, 6.5, 4), terracottaMat);
      belfryRoof.position.set(clockX, 37.6, clockZ);
      belfryRoof.rotation.y = Math.PI / 4;
      belfryRoof.castShadow = true;
      group.add(belfryRoof);

      // Brick merchant warehouses & maritime pennant masts
      addMerchantGuildHouse(group, -22, 6.85, -14, 0.2, 13, 8.5, 10, terracottaMat, darkTileMat, plasterMat, windowMat, assets);
      addMerchantGuildHouse(group, 18, 6.85, -15, -0.25, 13, 8.5, 10, terracottaMat, darkTileMat, plasterMat, windowMat, assets);
      addBannerPole(group, -19, 6.85, r * 0.56, 16, 0xe2b24a, darkWoodMat);
      addBannerPole(group, 20, 6.85, r * 0.52, 16, 0xc83e32, darkWoodMat);

      // Lantern-lit night-market stalls along the waterfront
      const redLanternMat = new THREE.MeshBasicMaterial({ color: 0xff523b });
      for (let i = 0; i < 6; i++) {
        const lx = -18 + i * 7.2;
        const orb = new THREE.Mesh(assets.lanternOrbGeo, redLanternMat);
        orb.position.set(lx, 12.2 + Math.sin(i * 1.1) * 0.5, r * 0.66);
        group.add(orb);
      }

      // Coastal Harbor Lighthouse
      addCoastalLighthouse(
        group,
        r * 0.62,
        6.85,
        -r * 0.46,
        27,
        plasterMat,
        terracottaMat,
        darkTileMat,
        0xffca62,
        assets,
        lanternHalos,
        lighthouseBeams,
        windowMat
      );
      break;
    }

    case 'coalition': {
      // 靖北港: Massive Stone Frost-Bastion Fortress, twin corner watchtowers, snowy battlements, 4-Kingdom banners & bright lighthouse
      const bastion = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.68, r * 0.74, 13.5, 8), graniteMat);
      bastion.position.y = 13.2;
      bastion.castShadow = true;
      bastion.receiveShadow = true;
      group.add(bastion);

      // Warm hearth-lit casemate window band encircling the frost bastion
      const bastionWinBand = new THREE.Mesh(
        new THREE.CylinderGeometry(r * 0.706, r * 0.718, 2.0, 8),
        windowMat
      );
      bastionWinBand.position.y = 15.2;
      group.add(bastionWinBand);

      // Snowy battlement ring
      for (let b = 0; b < 16; b++) {
        const ba = (b / 16) * Math.PI * 2;
        const merlon = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.8, 2.6), snowStoneMat);
        merlon.position.set(Math.sin(ba) * (r * 0.66), 21.0, Math.cos(ba) * (r * 0.66));
        merlon.rotation.y = ba;
        group.add(merlon);
      }

      // Central 《靖北盟約》 Stele
      const steleBase = new THREE.Mesh(new THREE.BoxGeometry(11, 3.8, 7), graniteMat);
      steleBase.position.set(0, 21.4, -2);
      group.add(steleBase);

      const steleSlab = new THREE.Mesh(new THREE.BoxGeometry(7.2, 20, 2.6), graniteMat);
      steleSlab.position.set(0, 32.8, -2);
      steleSlab.castShadow = true;
      group.add(steleSlab);

      const steleSeal = new THREE.Mesh(
        new THREE.BoxGeometry(3.6, 10.5, 2.9),
        new THREE.MeshBasicMaterial({ color: 0xffc057 })
      );
      steleSeal.position.set(0, 33.2, -2);
      group.add(steleSeal);

      // Twin corner watchtowers with roaring amber beacon braziers
      const fireMat = new THREE.MeshBasicMaterial({ color: 0xff8a24 });
      for (const side of [-1, 1]) {
        const tx = side * r * 0.54;
        const tz = r * 0.34;
        const tower = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 5.8, 21, 8), graniteMat);
        tower.position.set(tx, 18.0, tz);
        tower.castShadow = true;
        group.add(tower);

        const towerWinUpper = new THREE.Mesh(new THREE.CylinderGeometry(5.12, 5.22, 1.7, 8), windowMat);
        towerWinUpper.position.set(tx, 23.2, tz);
        group.add(towerWinUpper);

        const towerWinLower = new THREE.Mesh(new THREE.CylinderGeometry(5.45, 5.56, 1.7, 8), windowMat);
        towerWinLower.position.set(tx, 16.5, tz);
        group.add(towerWinLower);

        const snowCap = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.2, 1.4, 8), snowStoneMat);
        snowCap.position.set(tx, 29.0, tz);
        group.add(snowCap);

        const flame = new THREE.Mesh(new THREE.ConeGeometry(3.1, 6.2, 7), fireMat);
        flame.position.set(tx, 32.4, tz);
        group.add(flame);

        const fBaseScale = 11.5;
        const { sprite: fHalo, mat: fHaloMat } = createLanternGlowSprite(
          0xff9838,
          0.3,
          fBaseScale,
          assets.softGlowMap
        );
        fHalo.position.set(tx, 32.8, tz);
        group.add(fHalo);
        lanternHalos.push({ mesh: fHalo, mat: fHaloMat, baseScale: fBaseScale });
      }

      // Four-Kingdom Alliance Banners (Republic Gold, Shuntian Crimson, Moonrise Indigo, Changfeng Jade)
      const allianceColors = [0xe5b23c, 0xc8382c, 0x325894, 0x2f8f72];
      for (let i = 0; i < 4; i++) {
        const bx = -15 + i * 10;
        addBannerPole(group, bx, 20.0, r * 0.48, 13.5, allianceColors[i], ironMat);
      }

      // Bright Northern Coastal Lighthouse
      addCoastalLighthouse(
        group,
        r * 0.56,
        6.85,
        -r * 0.5,
        32,
        graniteMat,
        snowStoneMat,
        ironMat,
        0xfff0b3,
        assets,
        lanternHalos,
        lighthouseBeams,
        windowMat
      );

      // Drifting northern ice floes
      const iceMat = new THREE.MeshStandardMaterial({ color: 0xe6f6ff, roughness: 0.34, metalness: 0.06 });
      for (let i = 0; i < 6; i++) {
        const ia = (i / 6) * Math.PI * 2 + 0.5;
        const ir = r * (1.24 + (i % 3) * 0.14);
        const floe = new THREE.Mesh(new THREE.CylinderGeometry(4.8 + (i % 3) * 2, 5.6 + (i % 2) * 2, 1.3, 6), iceMat);
        floe.position.set(Math.cos(ia) * ir, 0.45, Math.sin(ia) * ir);
        floe.rotation.y = ia;
        group.add(floe);
      }
      break;
    }

    case 'outlaw': {
      // 黑潮之港: Rugged Timber & Crag Pirate Cove, jagged cliff arch, bone/crimson flags, iron-bound warehouse & smoky braziers
      for (let i = 0; i < 7; i++) {
        const fa = (i / 7) * Math.PI * 2 + 0.25;
        const fr = r * 0.76;
        const fang = new THREE.Mesh(new THREE.ConeGeometry(6.8, 22 + (i % 3) * 7, 5), darkBasaltMat);
        fang.position.set(Math.cos(fa) * fr, 11.5, Math.sin(fa) * fr);
        fang.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.2;
        fang.castShadow = true;
        group.add(fang);
      }

      // Jagged cliff arch framing the cove
      for (const side of [-11.5, 11.5]) {
        const archLeg = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 6.2, 24, 6), darkBasaltMat);
        archLeg.position.set(side, 14.5, r * 0.26);
        archLeg.rotation.z = side > 0 ? 0.22 : -0.22;
        archLeg.castShadow = true;
        group.add(archLeg);
      }
      const archCrown = new THREE.Mesh(new THREE.DodecahedronGeometry(11.5, 0), darkBasaltMat);
      archCrown.position.set(0, 26.5, r * 0.26);
      archCrown.scale.set(1.55, 0.72, 0.85);
      archCrown.castShadow = true;
      group.add(archCrown);

      // Iron-bound timber smuggling warehouse
      const wh = new THREE.Mesh(new THREE.BoxGeometry(19, 10.5, 13), darkWoodMat);
      wh.position.set(-10, 12.2, -10);
      wh.rotation.y = 0.22;
      wh.castShadow = true;
      group.add(wh);
      addBuildingWindows(group, -10, 13.0, -10, 19, 13, 2.2, 3, 2, windowMat, assets, 0.22);

      const whRoof = new THREE.Mesh(new THREE.ConeGeometry(14.5, 5.2, 4), ironMat);
      whRoof.position.set(-10, 20.0, -10);
      whRoof.rotation.y = Math.PI / 4 + 0.22;
      whRoof.scale.set(1.2, 1.0, 0.85);
      whRoof.castShadow = true;
      group.add(whRoof);

      // Bone-white & crimson pirate flags
      addBannerPole(group, 14, 10.0, 12, 18, 0xb82424, darkWoodMat);
      addBannerPole(group, -16, 10.0, 14, 15, 0xeae2cf, darkWoodMat);

      // Smoky brazier beacons
      for (const [bx, bz] of [
        [-11, r * 0.56],
        [11, r * 0.56],
      ]) {
        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 1.2, 2.2, 7), ironMat);
        bowl.position.set(bx, 8.2, bz);
        group.add(bowl);

        const coal = new THREE.Mesh(
          new THREE.SphereGeometry(1.7, 8, 6),
          new THREE.MeshBasicMaterial({ color: 0xff5a1f })
        );
        coal.position.set(bx, 9.6, bz);
        group.add(coal);

        const bBaseScale = 10.5;
        const { sprite: bHalo, mat: bHaloMat } = createLanternGlowSprite(
          0xff6229,
          0.3,
          bBaseScale,
          assets.softGlowMap
        );
        bHalo.position.set(bx, 10.2, bz);
        group.add(bHalo);
        lanternHalos.push({ mesh: bHalo, mat: bHaloMat, baseScale: bBaseScale });
      }

      // Shipwreck hull ribs protruding from shoal
      for (let rib = 0; rib < 4; rib++) {
        const ribMesh = new THREE.Mesh(new THREE.TorusGeometry(5.0, 0.5, 6, 10, Math.PI * 0.85), darkWoodMat);
        ribMesh.position.set(-r * 0.74, 3.8, r * 0.58 + rib * 3.0);
        ribMesh.rotation.z = 0.28;
        group.add(ribMesh);
      }

      // Rugged Pirate Beacon Tower
      addCoastalLighthouse(
        group,
        r * 0.54,
        6.85,
        -r * 0.44,
        24,
        darkBasaltMat,
        ironMat,
        darkWoodMat,
        0xff6b3d,
        assets,
        lanternHalos,
        lighthouseBeams,
        windowMat
      );
      break;
    }

    case 'jianchao':
    case 'yingqian': {
      // 劍潮島 / 影錢島 / 蛇蚺渡: Atmospheric Cliffside Shrine / Ruined Sea Pavilion, stone torii & mystical jade/gold beacon
      addStoneTorii(
        group,
        Math.sin(basePierAngle) * (r * 0.78),
        6.85,
        Math.cos(basePierAngle) * (r * 0.78),
        basePierAngle,
        0.92,
        mossyStoneMat,
        graniteMat
      );

      // Cliffside ruined sea pavilion
      const pavY = 12.2;
      const pavFloor = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 13.0, 3.4, 8), mossyStoneMat);
      pavFloor.position.set(0, pavY, -4);
      pavFloor.castShadow = true;
      group.add(pavFloor);

      for (let p = 0; p < 6; p++) {
        const pa = (p / 6) * Math.PI * 2;
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.75, 9.5, 6), darkWoodMat);
        pillar.position.set(Math.cos(pa) * 8.2, pavY + 6.4, -4 + Math.sin(pa) * 8.2);
        pillar.castShadow = true;
        group.add(pillar);
      }

      const pavRoof = new THREE.Mesh(new THREE.ConeGeometry(13.8, 5.8, 8), jadeTileMat);
      pavRoof.position.set(0, pavY + 13.8, -4);
      pavRoof.castShadow = true;
      group.add(pavRoof);

      // Mystical jade-cyan shrine sanctuary windows & glowing rune rim inside sea pavilion
      const shrineCore = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 5.0, 6), windowMat);
      shrineCore.position.set(0, pavY + 5.8, -4);
      group.add(shrineCore);

      const pavRuneBand = new THREE.Mesh(new THREE.CylinderGeometry(11.75, 12.15, 0.85, 8), windowMat);
      pavRuneBand.position.set(0, pavY + 0.85, -4);
      group.add(pavRuneBand);

      if (style === 'jianchao') {
        // Giant ancient bronze-jade swords piercing the crag
        const swordBladeMat = new THREE.MeshStandardMaterial({
          color: 0x7ea69f,
          emissive: 0x0e3f47,
          emissiveIntensity: 0.35,
          metalness: 0.74,
          roughness: 0.3,
          flatShading: true,
        });
        const swordSpecs = [
          { x: 0, y: port.height * 0.52, z: -12, scale: 1.25, tiltX: 0.08, tiltZ: -0.06 },
          { x: -13, y: port.height * 0.34, z: -6, scale: 0.85, tiltX: -0.2, tiltZ: 0.26 },
          { x: 13, y: port.height * 0.36, z: -8, scale: 0.9, tiltX: 0.18, tiltZ: -0.24 },
        ];
        for (const sp of swordSpecs) {
          const sg = new THREE.Group();
          sg.position.set(sp.x, sp.y, sp.z);
          sg.rotation.set(sp.tiltX, 0, sp.tiltZ);
          sg.scale.setScalar(sp.scale);

          const blade = new THREE.Mesh(new THREE.BoxGeometry(3.4, 28, 1.0), swordBladeMat);
          blade.position.y = 12;
          blade.castShadow = true;
          sg.add(blade);

          const guard = new THREE.Mesh(new THREE.BoxGeometry(10.8, 2.0, 2.4), goldMat);
          guard.position.y = 23;
          sg.add(guard);

          const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 8.0, 8), goldMat);
          hilt.position.y = 28;
          sg.add(hilt);

          group.add(sg);
        }
      } else {
        // 影錢島 / 蛇蚺渡: Mossy monolith ring & sunken stone coin altar
        for (let m = 0; m < 8; m++) {
          const ma = (m / 8) * Math.PI * 2;
          const mr = r * 0.56;
          const mH = 13 + (m % 3) * 4;
          const monolith = new THREE.Mesh(new THREE.BoxGeometry(3.8, mH, 2.6), mossyStoneMat);
          monolith.position.set(Math.cos(ma) * mr, 12, Math.sin(ma) * mr);
          monolith.rotation.y = -ma;
          monolith.castShadow = true;
          group.add(monolith);

          // Glowing ancient glyph band etched across each monolith
          const glyphBand = new THREE.Mesh(assets.unitBoxGeo, windowMat);
          glyphBand.scale.set(4.0, 1.15, 2.8);
          glyphBand.position.set(Math.cos(ma) * mr, 13.5 + (m % 3) * 1.2, Math.sin(ma) * mr);
          glyphBand.rotation.y = -ma;
          group.add(glyphBand);
        }

        const coinAltar = new THREE.Mesh(new THREE.TorusGeometry(9.5, 2.2, 10, 24), goldMat);
        coinAltar.rotation.x = Math.PI / 2;
        coinAltar.position.set(0, pavY + 2.0, -4);
        group.add(coinAltar);
      }

      // Mystical jade/gold shrine beacon lighthouse
      addCoastalLighthouse(
        group,
        r * 0.52,
        6.85,
        -r * 0.42,
        22,
        mossyStoneMat,
        goldMat,
        jadeTileMat,
        style === 'jianchao' ? 0x67f5ff : 0x7df5c4,
        assets,
        lanternHalos,
        lighthouseBeams,
        windowMat
      );
      break;
    }
  }

  return { group, lanternHalos, mooredBoats, lighthouseBeams, windowMats };
}
