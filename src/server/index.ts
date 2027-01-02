import express from 'express';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { WebSocket, WebSocketServer } from 'ws';
import {
  SEA_SERPENT_ID,
  applyPortAction,
  applyUpgrade,
  clampNumber,
  createShip,
  createWorld,
  getCombinedCabinBonuses,
  getShipCargoCapacity,
  getShipCrewCap,
  maxHpForShip,
  serializeWorld,
  stepSimulation,
  triggerGatherSupplies,
} from '../shared/sim';
import type {
  CabinId,
  CaptainExtendedSave,
  CaptainProfileData,
  CrewId,
  EscortKind,
  FigureheadId,
  KingdomId,
  OfficerDeck,
  OfficerId,
  OfficerSlotId,
  PortActionPayload,
  SectSkillId,
  ShipClassId,
  ShipState,
  UpgradeKind,
  WorldEvent,
} from '../shared/types';
import {
  CABIN_DEFS,
  CAPTAIN_TITLE_BY_ID,
  CREW_DEFS,
  ESCORT_DEFS,
  FIGUREHEAD_DEFS,
  KINGDOM_NAMES,
  MAX_ESCORTS,
  OFFICER_DEFS,
  PORTS,
  PORT_BY_ID,
  QUEST_BY_ID,
  SECT_SKILLS,
  SHIP_CLASSES,
  STARTER_TREASURY,
  STORY_CHAINS,
  STORY_CHAIN_BY_ID,
  TRADE_ROUTE_BY_ID,
  createDefaultKingdomRep,
} from '../shared/worldData';

interface FirebaseConfig {
  projectId: string;
  firestoreDatabaseId: string;
}

function loadFirebaseConfig(): FirebaseConfig {
  const cfgPath = path.join(process.cwd(), 'firebase-applet-config.json');
  const raw = fs.readFileSync(cfgPath, 'utf8');
  return JSON.parse(raw) as FirebaseConfig;
}

const fbCfg = loadFirebaseConfig();
const adminApp =
  getApps().length > 0
    ? getApps()[0]
    : initializeApp({ projectId: fbCfg.projectId });
const adminAuth = getAuth(adminApp);
const adminDb = getFirestore(adminApp, fbCfg.firestoreDatabaseId);

const app = express();
app.use(express.json({ limit: '32kb' }));

const SUBPATH_PREFIXES = ['/games/tidesofthesea', '/games/tides-of-the-free-sea'] as const;
app.use((req, res, next) => {
  const rawPath = req.originalUrl.split('?')[0];
  for (const prefix of SUBPATH_PREFIXES) {
    if (rawPath === prefix) {
      const qs = req.originalUrl.includes('?') ? `?${req.originalUrl.split('?')[1]}` : '';
      res.redirect(301, `${prefix}/${qs}`);
      return;
    }
    if (req.url === prefix || req.url.startsWith(`${prefix}/`) || req.url.startsWith(`${prefix}?`)) {
      req.url = req.url.slice(prefix.length) || '/';
      if (!req.url.startsWith('/')) req.url = `/${req.url}`;
      break;
    }
  }
  next();
});

app.use(express.static(path.join(process.cwd(), 'public')));

const world = createWorld(Math.PI * 0.28);
const socketsByShipId = new Map<string, WebSocket>();
const shipIdBySocket = new WeakMap<WebSocket, string>();
let nextPlayerNum = 1;

function sanitizeName(raw: unknown): string {
  const s = typeof raw === 'string' ? raw.trim().replace(/[<>]/g, '') : '';
  return (s || `Captain ${nextPlayerNum}`).slice(0, 32);
}

function sanitizeColor(raw: unknown): string {
  return typeof raw === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw) ? raw : '#d9483b';
}

function isOfficerId(raw: unknown): raw is OfficerId {
  return (
    typeof raw === 'string' &&
    Object.prototype.hasOwnProperty.call(OFFICER_DEFS, raw)
  );
}

function sanitizeRecruitedOfficers(raw: unknown): OfficerId[] {
  if (!Array.isArray(raw)) return [];
  return Array.from(new Set(raw.filter(isOfficerId)));
}

function sanitizeActiveOfficerId(
  raw: unknown,
  recruitedOfficers: OfficerId[],
): OfficerId | null {
  if (!isOfficerId(raw)) return null;
  return recruitedOfficers.includes(raw) ? raw : null;
}

function isOfficerSlot(raw: unknown): raw is OfficerSlotId {
  return raw === 'navigator' || raw === 'gunner' || raw === 'quartermaster';
}

function sanitizeOfficerDeck(
  raw: unknown,
  recruitedOfficers: OfficerId[],
  fallbackActive: OfficerId | null = null,
): OfficerDeck {
  const deck: OfficerDeck = {
    navigator: null,
    gunner: null,
    quartermaster: null,
  };
  const recruitedSet = new Set(recruitedOfficers.filter(isOfficerId));
  const used = new Set<OfficerId>();
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const src = raw as Record<string, unknown>;
    for (const slot of ['navigator', 'gunner', 'quartermaster'] as const) {
      const candidate = src[slot];
      if (isOfficerId(candidate) && recruitedSet.has(candidate) && !used.has(candidate)) {
        deck[slot] = candidate;
        used.add(candidate);
      }
    }
  }
  if (
    !deck.navigator &&
    !deck.gunner &&
    !deck.quartermaster &&
    isOfficerId(fallbackActive) &&
    recruitedSet.has(fallbackActive)
  ) {
    deck.navigator = fallbackActive;
  }
  return deck;
}

function sanitizeOfficerStars(
  raw: unknown,
  recruitedOfficers: OfficerId[],
): Record<string, number> {
  const result: Record<string, number> = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return result;
  }
  const recruitedSet = new Set(recruitedOfficers.filter(isOfficerId));
  for (const [officerId, rawStars] of Object.entries(raw as Record<string, unknown>)) {
    if (!recruitedSet.has(officerId)) continue;
    if (typeof rawStars !== 'number' && typeof rawStars !== 'string') continue;
    const num = Number(rawStars);
    if (!Number.isFinite(num)) continue;
    result[officerId] = clampNumber(Math.floor(num), 1, 3);
  }
  return result;
}

function sanitizeOfficerBonds(raw: unknown): Record<string, number> {
  const result: Record<string, number> = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return result;
  }
  for (const [officerId, rawBond] of Object.entries(raw as Record<string, unknown>)) {
    if (!isOfficerId(officerId)) continue;
    if (typeof rawBond !== 'number' && typeof rawBond !== 'string') continue;
    if (typeof rawBond === 'string' && rawBond.trim() === '') continue;
    const num = Number(rawBond);
    if (!Number.isFinite(num)) continue;
    const val = clampNumber(Math.floor(num), 0, 100);
    if (val > 0) {
      result[officerId] = val;
    }
  }
  return result;
}

function isFigureheadId(raw: unknown): raw is FigureheadId {
  return (
    typeof raw === 'string' &&
    Object.prototype.hasOwnProperty.call(FIGUREHEAD_DEFS, raw)
  );
}

function sanitizeOwnedFigureheads(raw: unknown): FigureheadId[] {
  if (!Array.isArray(raw)) return [];
  return Array.from(new Set(raw.filter(isFigureheadId)));
}

function sanitizeActiveFigureheadId(
  raw: unknown,
  owned: FigureheadId[],
): FigureheadId | null {
  if (!isFigureheadId(raw)) return null;
  return owned.includes(raw) ? raw : null;
}

function isCabinId(raw: unknown): raw is CabinId {
  return (
    typeof raw === 'string' &&
    Object.prototype.hasOwnProperty.call(CABIN_DEFS, raw)
  );
}

function sanitizeShipCabins(raw: unknown, shipClass: ShipClassId): CabinId[] {
  if (!Array.isArray(raw)) return [];
  const maxSlots = SHIP_CLASSES[shipClass]?.cabinSlots ?? 0;
  if (maxSlots <= 0) return [];
  return raw.filter(isCabinId).slice(0, maxSlots);
}

function sanitizeCabinOfficers(
  raw: unknown,
  shipCabins: CabinId[],
  recruitedOfficers: OfficerId[],
): (OfficerId | null)[] {
  const recruitedSet = new Set(recruitedOfficers.filter(isOfficerId));
  const used = new Set<OfficerId>();
  const src = Array.isArray(raw) ? raw : [];
  return shipCabins.map((_, idx) => {
    const candidate = src[idx];
    if (isOfficerId(candidate) && recruitedSet.has(candidate) && !used.has(candidate)) {
      used.add(candidate);
      return candidate;
    }
    return null;
  });
}

function isEscortKind(raw: unknown): raw is EscortKind {
  return (
    typeof raw === 'string' &&
    Object.prototype.hasOwnProperty.call(ESCORT_DEFS, raw)
  );
}

function sanitizeEscorts(raw: unknown): EscortKind[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(isEscortKind).slice(0, MAX_ESCORTS);
}

function sanitizePortInvestments(raw: unknown): Record<string, number> {
  const result: Record<string, number> = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return result;
  }
  for (const [portId, rawLevel] of Object.entries(raw as Record<string, unknown>)) {
    if (!Object.prototype.hasOwnProperty.call(PORT_BY_ID, portId)) continue;
    if (typeof rawLevel !== 'number' && typeof rawLevel !== 'string') continue;
    const num = Number(rawLevel);
    if (!Number.isFinite(num)) continue;
    const level = clampNumber(Math.floor(num), 0, 5);
    if (level > 0) {
      result[portId] = level;
    }
  }
  return result;
}

function sanitizePortAffinity(raw: unknown): Record<string, number> {
  const result: Record<string, number> = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return result;
  }
  for (const [portId, rawVal] of Object.entries(raw as Record<string, unknown>)) {
    if (!Object.prototype.hasOwnProperty.call(PORT_BY_ID, portId)) continue;
    if (typeof rawVal !== 'number' && typeof rawVal !== 'string') continue;
    if (typeof rawVal === 'string' && rawVal.trim() === '') continue;
    const num = Number(rawVal);
    if (!Number.isFinite(num)) continue;
    const val = clampNumber(Math.trunc(num), -100, 100);
    if (val !== 0) {
      result[portId] = val;
    }
  }
  return result;
}

function createDefaultKingdomAffinity(): Record<KingdomId, number> {
  const result = {} as Record<KingdomId, number>;
  for (const k of Object.keys(KINGDOM_NAMES) as KingdomId[]) {
    result[k] = 0;
  }
  return result;
}

function sanitizeKingdomAffinity(raw: unknown): Record<KingdomId, number> {
  const result = createDefaultKingdomAffinity();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return result;
  }
  const src = raw as Record<string, unknown>;
  for (const k of Object.keys(KINGDOM_NAMES) as KingdomId[]) {
    const rawVal = src[k];
    if (typeof rawVal !== 'number' && typeof rawVal !== 'string') continue;
    if (typeof rawVal === 'string' && rawVal.trim() === '') continue;
    const num = Number(rawVal);
    if (!Number.isFinite(num)) continue;
    const val = clampNumber(Math.trunc(num), -100, 100);
    result[k] = val === 0 ? 0 : val;
  }
  return result;
}

function createDefaultSectAffinity(): Record<SectSkillId, number> {
  const result = {} as Record<SectSkillId, number>;
  for (const s of Object.keys(SECT_SKILLS) as SectSkillId[]) {
    result[s] = 0;
  }
  return result;
}

function sanitizeSectAffinity(raw: unknown): Record<SectSkillId, number> {
  const result = createDefaultSectAffinity();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return result;
  }
  const src = raw as Record<string, unknown>;
  for (const s of Object.keys(SECT_SKILLS) as SectSkillId[]) {
    const rawVal = src[s];
    if (typeof rawVal !== 'number' && typeof rawVal !== 'string') continue;
    if (typeof rawVal === 'string' && rawVal.trim() === '') continue;
    const num = Number(rawVal);
    if (!Number.isFinite(num)) continue;
    const val = clampNumber(Math.trunc(num), 0, 100);
    result[s] = val === 0 ? 0 : val;
  }
  return result;
}

function sanitizeCompletedQuests(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return Array.from(
    new Set(
      raw.filter(
        (id): id is string =>
          typeof id === 'string' && Object.prototype.hasOwnProperty.call(QUEST_BY_ID, id)
      )
    )
  );
}

function isCaptainTitleId(raw: unknown): raw is string {
  return (
    typeof raw === 'string' &&
    Object.prototype.hasOwnProperty.call(CAPTAIN_TITLE_BY_ID, raw)
  );
}

function sanitizeClaimedTitles(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return Array.from(new Set(raw.filter(isCaptainTitleId)));
}

function sanitizeActiveTitleId(raw: unknown, claimed: string[]): string | null {
  if (!isCaptainTitleId(raw)) return null;
  return claimed.includes(raw) ? raw : null;
}

function sanitizeSupplies(raw: unknown): number {
  if (typeof raw !== 'number' && typeof raw !== 'string') return 110;
  if (typeof raw === 'string' && raw.trim() === '') return 110;
  const num = Number(raw);
  if (!Number.isFinite(num)) return 110;
  return clampNumber(num, 0, 500);
}

function sanitizeBankSilver(raw: unknown): number {
  if (typeof raw !== 'number' && typeof raw !== 'string') return 0;
  if (typeof raw === 'string' && raw.trim() === '') return 0;
  const num = Math.floor(Number(raw));
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.min(10_000_000, num);
}

function sanitizeInsuranceUntil(raw: unknown): number {
  if (typeof raw !== 'number' && typeof raw !== 'string') return 0;
  if (typeof raw === 'string' && raw.trim() === '') return 0;
  const num = Math.floor(Number(raw));
  if (!Number.isFinite(num) || num <= 0) return 0;
  return num;
}

function sanitizeMarqueKingdom(
  raw: unknown
): 'republic' | 'shuntian' | 'moonrise' | 'changfeng' | null {
  return raw === 'republic' ||
    raw === 'shuntian' ||
    raw === 'moonrise' ||
    raw === 'changfeng'
    ? raw
    : null;
}

async function verifyBearerToken(authHeader: unknown): Promise<DecodedIdToken | null> {
  if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;
  try {
    return await adminAuth.verifyIdToken(token);
  } catch {
    return null;
  }
}

async function loadOrCreateCaptainDoc(
  uid: string,
  fallbackName: string,
  fallbackColor: string
): Promise<CaptainProfileData> {
  const ref = adminDb.collection('captains').doc(uid);
  const snap = await ref.get();
  if (!snap.exists) {
    const initial = {
      uid,
      captainName: sanitizeName(fallbackName),
      shipColor: sanitizeColor(fallbackColor),
      treasuryGold: STARTER_TREASURY,
      notoriety: 0,
      shipsSunk: 0,
      hullLevel: 1,
      cannonLevel: 1,
      sailLevel: 1,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    };
    await ref.set(initial);
    return {
      uid,
      captainName: initial.captainName,
      shipColor: initial.shipColor,
      treasuryGold: STARTER_TREASURY,
      notoriety: 0,
      shipsSunk: 0,
      hullLevel: 1,
      cannonLevel: 1,
      sailLevel: 1,
      recruitedOfficers: [],
      activeOfficerId: null,
      officerDeck: { navigator: null, gunner: null, quartermaster: null },
      officerStars: {},
      ownedFigureheads: [],
      activeFigureheadId: null,
      shipCabins: [],
      cabinOfficers: [],
      portInvestments: {},
      portAffinity: {},
      kingdomAffinity: createDefaultKingdomAffinity(),
      sectAffinity: createDefaultSectAffinity(),
      claimedTitles: [],
      activeTitleId: null,
    };
  }
  const d = snap.data() ?? {};
  const recruitedOfficers = sanitizeRecruitedOfficers(d.recruitedOfficers);
  const activeOfficerId = sanitizeActiveOfficerId(d.activeOfficerId, recruitedOfficers);
  const officerDeck = sanitizeOfficerDeck(d.officerDeck, recruitedOfficers, activeOfficerId);
  const officerStars = sanitizeOfficerStars(d.officerStars, recruitedOfficers);
  const ownedFigureheads = sanitizeOwnedFigureheads(d.ownedFigureheads);
  const activeFigureheadId = sanitizeActiveFigureheadId(d.activeFigureheadId, ownedFigureheads);
  const shipCabins = Array.isArray(d.shipCabins) ? d.shipCabins.filter(isCabinId) : [];
  const cabinOfficers = sanitizeCabinOfficers(d.cabinOfficers, shipCabins, recruitedOfficers);
  const portInvestments = sanitizePortInvestments(d.portInvestments);
  const portAffinity = sanitizePortAffinity(d.portAffinity);
  const kingdomAffinity = sanitizeKingdomAffinity(d.kingdomAffinity);
  const sectAffinity = sanitizeSectAffinity(d.sectAffinity);
  const claimedTitles = sanitizeClaimedTitles(d.claimedTitles);
  const activeTitleId = sanitizeActiveTitleId(d.activeTitleId, claimedTitles);
  return {
    uid,
    captainName: String(d.captainName ?? fallbackName).slice(0, 32),
    shipColor: sanitizeColor(d.shipColor ?? fallbackColor),
    treasuryGold: Math.max(0, Math.floor(Number(d.treasuryGold ?? 0))),
    notoriety: Math.max(0, Math.floor(Number(d.notoriety ?? 0))),
    shipsSunk: Math.max(0, Math.floor(Number(d.shipsSunk ?? 0))),
    hullLevel: clampNumber(Math.floor(Number(d.hullLevel ?? 1)), 1, 5),
    cannonLevel: clampNumber(Math.floor(Number(d.cannonLevel ?? 1)), 1, 5),
    sailLevel: clampNumber(Math.floor(Number(d.sailLevel ?? 1)), 1, 5),
    recruitedOfficers,
    activeOfficerId,
    officerDeck,
    officerStars,
    ownedFigureheads,
    activeFigureheadId,
    shipCabins,
    cabinOfficers,
    portInvestments,
    portAffinity,
    kingdomAffinity,
    sectAffinity,
    claimedTitles,
    activeTitleId,
  };
}

function defaultExtendedSave(): CaptainExtendedSave {
  return {
    shipClass: 'skiff',
    cargoItems: {},
    crew: [],
    recruitedOfficers: [],
    activeOfficerId: null,
    officerDeck: { navigator: null, gunner: null, quartermaster: null },
    officerStars: {},
    officerBonds: {},
    ownedFigureheads: [],
    activeFigureheadId: null,
    shipCabins: [],
    cabinOfficers: [],
    escorts: [],
    kingdomRep: createDefaultKingdomRep(),
    storyProgress: {},
    portInvestments: {},
    portAffinity: {},
    kingdomAffinity: createDefaultKingdomAffinity(),
    sectAffinity: createDefaultSectAffinity(),
    sectSkill: null,
    learnedSkills: [],
    discoveries: [],
    completedQuests: [],
    visitedEvents: [],
    demonCores: 0,
    claimedTitles: [],
    activeTitleId: null,
    supplies: 110,
    bankSilver: 0,
    insuranceUntil: 0,
    marqueKingdom: null,
  };
}

async function loadCaptainExtendedSave(uid: string): Promise<CaptainExtendedSave> {
  const ref = adminDb.collection('captain_saves').doc(uid);
  const snap = await ref.get();
  if (!snap.exists) {
    return defaultExtendedSave();
  }
  const d = snap.data() ?? {};

  const rawClass = d.shipClass;
  const shipClass: ShipClassId =
    typeof rawClass === 'string' && Object.prototype.hasOwnProperty.call(SHIP_CLASSES, rawClass)
      ? (rawClass as ShipClassId)
      : 'skiff';

  const shipCabins = sanitizeShipCabins(d.shipCabins, shipClass);

  const cargoItems: Record<string, number> = {};
  if (d.cargoItems && typeof d.cargoItems === 'object' && !Array.isArray(d.cargoItems)) {
    for (const [k, v] of Object.entries(d.cargoItems as Record<string, unknown>)) {
      if (typeof k === 'string' && k.length > 0 && k.length <= 64) {
        const qty = Math.floor(Number(v));
        if (Number.isFinite(qty) && qty > 0) {
          cargoItems[k] = qty;
        }
      }
    }
  }

  const crew: CrewId[] = Array.isArray(d.crew)
    ? (
        d.crew.filter(
          (c): c is CrewId =>
            typeof c === 'string' && Object.prototype.hasOwnProperty.call(CREW_DEFS, c)
        ) as CrewId[]
      ).slice(0, SHIP_CLASSES[shipClass].crewCap + getCombinedCabinBonuses(shipCabins).crewCapBonus)
    : [];

  const recruitedOfficers = sanitizeRecruitedOfficers(d.recruitedOfficers);
  const activeOfficerId = sanitizeActiveOfficerId(d.activeOfficerId, recruitedOfficers);
  const officerDeck = sanitizeOfficerDeck(d.officerDeck, recruitedOfficers, activeOfficerId);
  const officerStars = sanitizeOfficerStars(d.officerStars, recruitedOfficers);
  const officerBonds = sanitizeOfficerBonds(d.officerBonds);
  const cabinOfficers = sanitizeCabinOfficers(d.cabinOfficers, shipCabins, recruitedOfficers);
  const ownedFigureheads = sanitizeOwnedFigureheads(d.ownedFigureheads);
  const activeFigureheadId = sanitizeActiveFigureheadId(d.activeFigureheadId, ownedFigureheads);

  const learnedSkills: SectSkillId[] = Array.isArray(d.learnedSkills)
    ? Array.from(
        new Set(
          d.learnedSkills.filter(
            (s): s is SectSkillId =>
              typeof s === 'string' && Object.prototype.hasOwnProperty.call(SECT_SKILLS, s)
          )
        )
      )
    : [];

  const sectSkill: SectSkillId | null =
    typeof d.sectSkill === 'string' && Object.prototype.hasOwnProperty.call(SECT_SKILLS, d.sectSkill)
      ? (d.sectSkill as SectSkillId)
      : null;
  if (sectSkill && !learnedSkills.includes(sectSkill)) {
    learnedSkills.push(sectSkill);
  }

  const discoveries: string[] = Array.isArray(d.discoveries)
    ? Array.from(
        new Set(
          d.discoveries.filter(
            (id): id is string => typeof id === 'string' && id.length > 0 && id.length <= 64
          )
        )
      )
    : [];

  const completedQuests = sanitizeCompletedQuests(d.completedQuests);

  const visitedEvents: string[] = Array.isArray(d.visitedEvents)
    ? Array.from(
        new Set(
          d.visitedEvents.filter(
            (id): id is string => typeof id === 'string' && id.length > 0 && id.length <= 64
          )
        )
      )
    : [];

  const escorts = sanitizeEscorts(d.escorts);

  const kingdomRep = createDefaultKingdomRep();
  if (d.kingdomRep && typeof d.kingdomRep === 'object' && !Array.isArray(d.kingdomRep)) {
    const rawRep = d.kingdomRep as Record<string, unknown>;
    for (const k of Object.keys(kingdomRep) as KingdomId[]) {
      const val = Math.floor(Number(rawRep[k]));
      if (Number.isFinite(val) && val > 0) {
        kingdomRep[k] = val;
      }
    }
  }

  const storyProgress: Record<string, number> = {};
  if (d.storyProgress && typeof d.storyProgress === 'object' && !Array.isArray(d.storyProgress)) {
    for (const [chainId, rawStage] of Object.entries(d.storyProgress as Record<string, unknown>)) {
      const chain = STORY_CHAIN_BY_ID[chainId];
      if (!chain) continue;
      const stage = Math.floor(Number(rawStage));
      if (Number.isFinite(stage) && stage > 0) {
        storyProgress[chainId] = clampNumber(stage, 0, chain.chapters.length);
      }
    }
  }

  const portInvestments = sanitizePortInvestments(d.portInvestments);
  const portAffinity = sanitizePortAffinity(d.portAffinity);
  const kingdomAffinity = sanitizeKingdomAffinity(d.kingdomAffinity);
  const sectAffinity = sanitizeSectAffinity(d.sectAffinity);

  const rawCores = Math.floor(Number(d.demonCores ?? 0));
  const demonCores = Number.isFinite(rawCores) && rawCores > 0 ? rawCores : 0;

  const claimedTitles = sanitizeClaimedTitles(d.claimedTitles);
  const activeTitleId = sanitizeActiveTitleId(d.activeTitleId, claimedTitles);
  const supplies = sanitizeSupplies(d.supplies);
  const bankSilver = sanitizeBankSilver(d.bankSilver);
  const insuranceUntil = sanitizeInsuranceUntil(d.insuranceUntil);
  const marqueKingdom = sanitizeMarqueKingdom(d.marqueKingdom);

  return {
    shipClass,
    cargoItems,
    crew,
    recruitedOfficers,
    activeOfficerId,
    officerDeck,
    officerStars,
    officerBonds,
    ownedFigureheads,
    activeFigureheadId,
    shipCabins,
    cabinOfficers,
    escorts,
    kingdomRep,
    storyProgress,
    portInvestments,
    portAffinity,
    kingdomAffinity,
    sectAffinity,
    sectSkill,
    learnedSkills,
    discoveries,
    completedQuests,
    visitedEvents,
    demonCores,
    claimedTitles,
    activeTitleId,
    supplies,
    bankSilver,
    insuranceUntil,
    marqueKingdom,
  };
}

async function persistCaptainExtendedSave(ship: ShipState): Promise<void> {
  if (!ship.uid) return;
  try {
    const recruitedOfficers = sanitizeRecruitedOfficers(ship.recruitedOfficers);
    const activeOfficerId = sanitizeActiveOfficerId(ship.activeOfficerId, recruitedOfficers);
    const officerDeck = sanitizeOfficerDeck(ship.officerDeck, recruitedOfficers, activeOfficerId);
    const officerStars = sanitizeOfficerStars(ship.officerStars, recruitedOfficers);
    const officerBonds = sanitizeOfficerBonds(ship.officerBonds);
    const ownedFigureheads = sanitizeOwnedFigureheads(ship.ownedFigureheads);
    const activeFigureheadId = sanitizeActiveFigureheadId(ship.activeFigureheadId, ownedFigureheads);
    const shipCabins = sanitizeShipCabins(ship.shipCabins, ship.shipClass);
    const cabinOfficers = sanitizeCabinOfficers(ship.cabinOfficers, shipCabins, recruitedOfficers);
    const portInvestments = sanitizePortInvestments(ship.portInvestments);
    const portAffinity = sanitizePortAffinity(ship.portAffinity);
    const kingdomAffinity = sanitizeKingdomAffinity(ship.kingdomAffinity);
    const sectAffinity = sanitizeSectAffinity(ship.sectAffinity);
    const completedQuests = sanitizeCompletedQuests(ship.completedQuests);
    const claimedTitles = sanitizeClaimedTitles(ship.claimedTitles);
    const activeTitleId = sanitizeActiveTitleId(ship.activeTitleId, claimedTitles);
    const supplies = sanitizeSupplies(ship.supplies);
    const bankSilver = sanitizeBankSilver(ship.bankSilver);
    const insuranceUntil = sanitizeInsuranceUntil(ship.insuranceUntil);
    const marqueKingdom = sanitizeMarqueKingdom(ship.marqueKingdom);
    const payload: CaptainExtendedSave = {
      shipClass: ship.shipClass,
      cargoItems: { ...ship.cargoItems },
      crew: [...ship.crew],
      recruitedOfficers,
      activeOfficerId,
      officerDeck,
      officerStars,
      officerBonds,
      ownedFigureheads,
      activeFigureheadId,
      shipCabins,
      cabinOfficers,
      escorts: sanitizeEscorts(ship.escorts),
      kingdomRep: { ...ship.kingdomRep },
      storyProgress: { ...ship.storyProgress },
      portInvestments,
      portAffinity,
      kingdomAffinity,
      sectAffinity,
      sectSkill: ship.sectSkill,
      learnedSkills: [...ship.learnedSkills],
      discoveries: [...ship.discoveries],
      completedQuests,
      visitedEvents: [...ship.visitedEvents],
      demonCores: ship.demonCores,
      claimedTitles,
      activeTitleId,
      supplies,
      bankSilver,
      insuranceUntil,
      marqueKingdom,
    };
    await adminDb
      .collection('captain_saves')
      .doc(ship.uid)
      .set({
        ...payload,
        updatedAt: FieldValue.serverTimestamp(),
      });
  } catch (err) {
    console.warn('Could not persist extended captain save:', (err as Error).message);
  }
}

function applyExtendedSaveToShip(ship: ShipState, ext: CaptainExtendedSave): void {
  const cls: ShipClassId = Object.prototype.hasOwnProperty.call(SHIP_CLASSES, ext.shipClass)
    ? ext.shipClass
    : 'skiff';
  const def = SHIP_CLASSES[cls];
  const recruitedOfficers = sanitizeRecruitedOfficers(ext.recruitedOfficers);
  const activeOfficerId = sanitizeActiveOfficerId(ext.activeOfficerId, recruitedOfficers);
  const officerDeck = sanitizeOfficerDeck(ext.officerDeck, recruitedOfficers, activeOfficerId);
  const officerStars = sanitizeOfficerStars(ext.officerStars, recruitedOfficers);
  const officerBonds = sanitizeOfficerBonds(ext.officerBonds);
  const ownedFigureheads = sanitizeOwnedFigureheads(ext.ownedFigureheads);
  const activeFigureheadId = sanitizeActiveFigureheadId(ext.activeFigureheadId, ownedFigureheads);
  const shipCabins = sanitizeShipCabins(ext.shipCabins, cls);
  const cabinOfficers = sanitizeCabinOfficers(ext.cabinOfficers, shipCabins, recruitedOfficers);
  const escorts = sanitizeEscorts(ext.escorts);
  const kingdomRep = createDefaultKingdomRep();
  if (ext.kingdomRep) {
    for (const k of Object.keys(kingdomRep) as KingdomId[]) {
      const val = ext.kingdomRep[k];
      if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
        kingdomRep[k] = Math.floor(val);
      }
    }
  }
  const storyProgress: Record<string, number> = {};
  if (ext.storyProgress && typeof ext.storyProgress === 'object') {
    for (const [chainId, rawStage] of Object.entries(ext.storyProgress)) {
      const chain = STORY_CHAIN_BY_ID[chainId];
      if (!chain) continue;
      const stage = Math.floor(Number(rawStage));
      if (Number.isFinite(stage) && stage > 0) {
        storyProgress[chainId] = clampNumber(stage, 0, chain.chapters.length);
      }
    }
  }
  const portInvestments = sanitizePortInvestments(ext.portInvestments);
  const portAffinity = sanitizePortAffinity(ext.portAffinity);
  const kingdomAffinity = sanitizeKingdomAffinity(ext.kingdomAffinity);
  const sectAffinity = sanitizeSectAffinity(ext.sectAffinity);
  const claimedTitles = sanitizeClaimedTitles(ext.claimedTitles);
  const activeTitleId = sanitizeActiveTitleId(ext.activeTitleId, claimedTitles);
  ship.shipClass = cls;
  ship.escorts = escorts;
  ship.escortCooldowns = escorts.map(() => 0);
  ship.kingdomRep = kingdomRep;
  ship.storyProgress = storyProgress;
  ship.portInvestments = portInvestments;
  ship.portAffinity = portAffinity;
  ship.kingdomAffinity = kingdomAffinity;
  ship.sectAffinity = sectAffinity;
  ship.recruitedOfficers = recruitedOfficers;
  ship.officerDeck = officerDeck;
  ship.activeOfficerId =
    officerDeck.navigator ?? officerDeck.gunner ?? officerDeck.quartermaster ?? null;
  ship.officerStars = officerStars;
  ship.officerBonds = officerBonds;
  ship.ownedFigureheads = ownedFigureheads;
  ship.activeFigureheadId = activeFigureheadId;
  ship.shipCabins = shipCabins;
  ship.cabinOfficers = cabinOfficers;
  ship.cargoCap = getShipCargoCapacity(ship);
  ship.crewCap = getShipCrewCap(ship);
  ship.cargoItems = { ...ext.cargoItems };
  ship.crew = [...ext.crew].slice(0, ship.crewCap);
  ship.sectSkill = ext.sectSkill;
  ship.learnedSkills = [...ext.learnedSkills];
  ship.discoveries = [...ext.discoveries];
  ship.completedQuests = sanitizeCompletedQuests(ext.completedQuests);
  ship.visitedEvents = [...ext.visitedEvents];
  ship.demonCores = ext.demonCores;
  ship.claimedTitles = claimedTitles;
  ship.activeTitleId = activeTitleId;
  ship.supplies = sanitizeSupplies(ext.supplies);
  ship.bankSilver = sanitizeBankSilver(ext.bankSilver);
  ship.insuranceUntil = sanitizeInsuranceUntil(ext.insuranceUntil);
  ship.marqueKingdom = sanitizeMarqueKingdom(ext.marqueKingdom);
  ship.maxHp = maxHpForShip(
    cls,
    ship.hullUpgrade,
    activeFigureheadId,
    shipCabins,
    cabinOfficers,
    officerStars,
    escorts,
  );
  ship.hp = Math.min(ship.maxHp, ship.hp || ship.maxHp);
}

async function persistCaptainProgress(ship: ShipState): Promise<void> {
  if (!ship.uid) return;
  try {
    await Promise.all([
      adminDb.collection('captains').doc(ship.uid).set(
        {
          uid: ship.uid,
          captainName: ship.name,
          shipColor: ship.color,
          treasuryGold: ship.treasuryGold,
          notoriety: ship.notoriety,
          shipsSunk: ship.shipsSunk,
          hullLevel: ship.hullUpgrade,
          cannonLevel: ship.cannonUpgrade,
          sailLevel: ship.sailUpgrade,
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      ),
      persistCaptainExtendedSave(ship),
    ]);
  } catch (err) {
    console.warn('Could not persist captain progress:', (err as Error).message);
  }
}

app.get('/favicon.ico', (_req, res) => {
  res.status(204).end();
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    tick: world.tick,
    ships: world.ships.size,
    portsCount: PORTS.length,
    weather: world.weather,
    timeOfDay: Number(world.timeOfDay.toFixed(3)),
    bossAlive: Boolean(world.ships.get('boss-demon-dreadnought')?.alive),
    serpentAlive: Boolean(world.ships.get(SEA_SERPENT_ID)?.alive),
    storyChainsCount: STORY_CHAINS.length,
    marketBoomPort: world.marketEvent?.portId ?? null,
    seaEncounterId: world.seaEncounter?.id ?? null,
  });
});

app.post('/api/captain/sync', async (req, res) => {
  const decoded = await verifyBearerToken(req.headers.authorization);
  if (!decoded) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  try {
    const [profile, ext] = await Promise.all([
      loadOrCreateCaptainDoc(
        decoded.uid,
        req.body?.captainName ?? decoded.name ?? 'Captain',
        req.body?.shipColor
      ),
      loadCaptainExtendedSave(decoded.uid),
    ]);

    // Sync live ship if currently connected
    for (const ship of world.ships.values()) {
      if (ship.uid === decoded.uid) {
        ship.name = profile.captainName;
        ship.color = profile.shipColor;
        ship.treasuryGold = Math.max(ship.treasuryGold, profile.treasuryGold);
        ship.notoriety = Math.max(ship.notoriety, profile.notoriety);
        ship.shipsSunk = Math.max(ship.shipsSunk, profile.shipsSunk);
        ship.hullUpgrade = profile.hullLevel;
        ship.cannonUpgrade = profile.cannonLevel;
        ship.sailUpgrade = profile.sailLevel;
        applyExtendedSaveToShip(ship, ext);
      }
    }
    res.json({
      profile: {
        ...profile,
        recruitedOfficers: ext.recruitedOfficers ?? [],
        activeOfficerId: ext.activeOfficerId ?? null,
        officerDeck: ext.officerDeck ?? { navigator: null, gunner: null, quartermaster: null },
        officerStars: ext.officerStars ?? {},
        ownedFigureheads: ext.ownedFigureheads ?? [],
        activeFigureheadId: ext.activeFigureheadId ?? null,
        shipCabins: ext.shipCabins ?? [],
        cabinOfficers: ext.cabinOfficers ?? [],
        portInvestments: ext.portInvestments ?? {},
        portAffinity: ext.portAffinity ?? {},
        kingdomAffinity: ext.kingdomAffinity ?? createDefaultKingdomAffinity(),
        sectAffinity: ext.sectAffinity ?? createDefaultSectAffinity(),
        claimedTitles: ext.claimedTitles ?? [],
        activeTitleId: ext.activeTitleId ?? null,
        marqueKingdom: ext.marqueKingdom ?? null,
      },
      extended: ext,
    });
  } catch (err) {
    console.error('Error syncing captain:', err);
    res.status(500).json({ error: 'Failed to sync captain profile.' });
  }
});

app.post('/api/captain/upgrade', async (req, res) => {
  const decoded = await verifyBearerToken(req.headers.authorization);
  if (!decoded) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const kind = req.body?.kind as UpgradeKind;
  if (kind !== 'hull' && kind !== 'cannon' && kind !== 'sail') {
    res.status(400).json({ error: 'Invalid upgrade type.' });
    return;
  }
  try {
    const ref = adminDb.collection('captains').doc(decoded.uid);
    const liveShip = Array.from(world.ships.values()).find((s) => s.uid === decoded.uid) ?? null;

    if (liveShip) {
      const result = applyUpgrade(liveShip, kind);
      if (!result.ok) {
        res.status(400).json({ error: result.error });
        return;
      }
      await persistCaptainProgress(liveShip);
      res.json({
        ok: true,
        kind,
        level: result.level,
        cost: result.cost,
        treasuryGold: liveShip.treasuryGold,
        hullLevel: liveShip.hullUpgrade,
        cannonLevel: liveShip.cannonUpgrade,
        sailLevel: liveShip.sailUpgrade,
      });
      return;
    }

    // Fallback when player is not currently at sea
    const profile = await loadOrCreateCaptainDoc(decoded.uid, decoded.name ?? 'Captain', '#d9483b');
    const tempShip = createShip({
      id: 'temp',
      uid: decoded.uid,
      name: profile.captainName,
      color: profile.shipColor,
      treasuryGold: profile.treasuryGold,
      notoriety: profile.notoriety,
      shipsSunk: profile.shipsSunk,
      hullUpgrade: profile.hullLevel,
      cannonUpgrade: profile.cannonLevel,
      sailUpgrade: profile.sailLevel,
    });
    const result = applyUpgrade(tempShip, kind);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    await ref.set(
      {
        treasuryGold: tempShip.treasuryGold,
        hullLevel: tempShip.hullUpgrade,
        cannonLevel: tempShip.cannonUpgrade,
        sailLevel: tempShip.sailUpgrade,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
    res.json({
      ok: true,
      kind,
      level: result.level,
      cost: result.cost,
      treasuryGold: tempShip.treasuryGold,
      hullLevel: tempShip.hullUpgrade,
      cannonLevel: tempShip.cannonUpgrade,
      sailLevel: tempShip.sailUpgrade,
    });
  } catch (err) {
    console.error('Upgrade error:', err);
    res.status(500).json({ error: 'Upgrade failed.' });
  }
});

const server = http.createServer(app);
const wss = new WebSocketServer({ noServer: true });
server.on('upgrade', (req, socket, head) => {
  const pathname = new URL(req.url ?? '/', 'http://localhost').pathname;
  if (pathname === '/ws' || pathname.endsWith('/ws')) {
    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit('connection', ws, req);
    });
  } else {
    socket.destroy();
  }
});

function sendJson(ws: WebSocket, payload: unknown): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

wss.on('connection', (ws) => {
  ws.on('message', async (raw) => {
    let msg: Record<string, unknown>;
    try {
      msg = JSON.parse(String(raw)) as Record<string, unknown>;
    } catch {
      return;
    }

    const type = msg.type;
    if (type === 'join') {
      const joinOfficers = sanitizeRecruitedOfficers(msg.recruitedOfficers);
      const joinActiveOfficer = sanitizeActiveOfficerId(msg.activeOfficerId, joinOfficers);
      const joinOfficerDeck = sanitizeOfficerDeck(
        msg.officerDeck,
        joinOfficers,
        joinActiveOfficer
      );
      const joinOfficerStars = sanitizeOfficerStars(msg.officerStars, joinOfficers);
      const joinOfficerBonds = sanitizeOfficerBonds(msg.officerBonds);
      const joinFigureheads = sanitizeOwnedFigureheads(msg.ownedFigureheads);
      const joinActiveFigurehead = sanitizeActiveFigureheadId(
        msg.activeFigureheadId,
        joinFigureheads
      );
      const joinShipClass: ShipClassId =
        typeof msg.shipClass === 'string' &&
        Object.prototype.hasOwnProperty.call(SHIP_CLASSES, msg.shipClass)
          ? (msg.shipClass as ShipClassId)
          : 'skiff';
      const joinCabins = sanitizeShipCabins(msg.shipCabins, joinShipClass);
      const joinCabinOfficers = sanitizeCabinOfficers(
        msg.cabinOfficers,
        joinCabins,
        joinOfficers
      );
      const joinPortInvestments = sanitizePortInvestments(msg.portInvestments);
      const joinPortAffinity = sanitizePortAffinity(msg.portAffinity);
      const joinKingdomAffinity = sanitizeKingdomAffinity(msg.kingdomAffinity);
      const joinSectAffinity = sanitizeSectAffinity(msg.sectAffinity);
      const joinCompletedQuests = sanitizeCompletedQuests(msg.completedQuests);
      const joinClaimedTitles = sanitizeClaimedTitles(msg.claimedTitles);
      const joinActiveTitleId = sanitizeActiveTitleId(msg.activeTitleId, joinClaimedTitles);
      const joinSupplies = sanitizeSupplies(msg.supplies);
      const joinBankSilver = sanitizeBankSilver(msg.bankSilver);
      const joinInsuranceUntil = sanitizeInsuranceUntil(msg.insuranceUntil);
      const joinMarqueKingdom = sanitizeMarqueKingdom(msg.marqueKingdom);
      const existingId = shipIdBySocket.get(ws);
      if (existingId && world.ships.has(existingId)) {
        const ship = world.ships.get(existingId)!;
        ship.name = sanitizeName(msg.name);
        ship.color = sanitizeColor(msg.color);
        if (typeof msg.idToken === 'string' && msg.idToken.length > 10) {
          const decoded = await verifyBearerToken(`Bearer ${msg.idToken}`);
          if (decoded) {
            try {
              const [p, ext] = await Promise.all([
                loadOrCreateCaptainDoc(decoded.uid, ship.name, ship.color),
                loadCaptainExtendedSave(decoded.uid),
              ]);
              ship.uid = decoded.uid;
              ship.name = p.captainName;
              ship.color = p.shipColor;
              ship.treasuryGold = Math.max(ship.treasuryGold, p.treasuryGold);
              ship.notoriety = Math.max(ship.notoriety, p.notoriety);
              ship.shipsSunk = Math.max(ship.shipsSunk, p.shipsSunk);
              ship.hullUpgrade = p.hullLevel;
              ship.cannonUpgrade = p.cannonLevel;
              ship.sailUpgrade = p.sailLevel;
              applyExtendedSaveToShip(ship, ext);
              ship.maxHp = maxHpForShip(
                ship.shipClass,
                p.hullLevel,
                ship.activeFigureheadId,
                ship.shipCabins,
                ship.cabinOfficers,
                ship.officerStars,
                ship.escorts,
              );
              ship.hp = ship.maxHp;
            } catch (err) {
              console.warn('Join auth hydrate warning:', (err as Error).message);
            }
          }
        } else if (
          !ship.uid &&
          (msg.recruitedOfficers !== undefined ||
            msg.activeOfficerId !== undefined ||
            msg.officerDeck !== undefined ||
            msg.officerStars !== undefined ||
            msg.officerBonds !== undefined ||
            msg.ownedFigureheads !== undefined ||
            msg.activeFigureheadId !== undefined ||
            msg.shipCabins !== undefined ||
            msg.cabinOfficers !== undefined ||
            msg.portInvestments !== undefined ||
            msg.portAffinity !== undefined ||
            msg.kingdomAffinity !== undefined ||
            msg.sectAffinity !== undefined ||
            msg.completedQuests !== undefined ||
            msg.claimedTitles !== undefined ||
            msg.activeTitleId !== undefined ||
            msg.supplies !== undefined ||
            msg.bankSilver !== undefined ||
            msg.insuranceUntil !== undefined ||
            msg.marqueKingdom !== undefined)
        ) {
          if (
            msg.recruitedOfficers !== undefined ||
            msg.activeOfficerId !== undefined ||
            msg.officerDeck !== undefined ||
            msg.officerStars !== undefined
          ) {
            const mergedOfficers = sanitizeRecruitedOfficers([
              ...ship.recruitedOfficers,
              ...joinOfficers,
            ]);
            ship.recruitedOfficers = mergedOfficers;
            if (msg.activeOfficerId !== undefined) {
              ship.activeOfficerId = sanitizeActiveOfficerId(
                msg.activeOfficerId,
                mergedOfficers
              );
            }
            if (msg.officerDeck !== undefined || msg.activeOfficerId !== undefined) {
              ship.officerDeck = sanitizeOfficerDeck(
                msg.officerDeck !== undefined ? msg.officerDeck : ship.officerDeck,
                mergedOfficers,
                ship.activeOfficerId
              );
              ship.activeOfficerId =
                ship.officerDeck.navigator ??
                ship.officerDeck.gunner ??
                ship.officerDeck.quartermaster ??
                null;
            }
            const mergedStars = sanitizeOfficerStars(ship.officerStars, mergedOfficers);
            if (msg.officerStars !== undefined) {
              for (const [officerId, stars] of Object.entries(
                sanitizeOfficerStars(msg.officerStars, mergedOfficers)
              )) {
                mergedStars[officerId] = Math.max(mergedStars[officerId] ?? 1, stars);
              }
            }
            ship.officerStars = mergedStars;
            ship.cargoCap = getShipCargoCapacity(ship);
          }
          if (msg.officerBonds !== undefined) {
            const mergedBonds = sanitizeOfficerBonds(ship.officerBonds);
            for (const [officerId, bond] of Object.entries(joinOfficerBonds)) {
              mergedBonds[officerId] = Math.max(mergedBonds[officerId] ?? 0, bond);
            }
            ship.officerBonds = mergedBonds;
          }
          if (msg.ownedFigureheads !== undefined || msg.activeFigureheadId !== undefined) {
            const mergedFigureheads = sanitizeOwnedFigureheads([
              ...ship.ownedFigureheads,
              ...joinFigureheads,
            ]);
            ship.ownedFigureheads = mergedFigureheads;
            if (msg.activeFigureheadId !== undefined) {
              ship.activeFigureheadId = sanitizeActiveFigureheadId(
                msg.activeFigureheadId,
                mergedFigureheads
              );
              ship.maxHp = maxHpForShip(
                ship.shipClass,
                ship.hullUpgrade,
                ship.activeFigureheadId,
                ship.shipCabins,
                ship.cabinOfficers,
                ship.officerStars,
                ship.escorts,
              );
              ship.hp = Math.min(ship.maxHp, ship.hp);
            }
          }
          if (msg.shipCabins !== undefined) {
            ship.shipCabins = sanitizeShipCabins(msg.shipCabins, ship.shipClass);
          }
          if (
            msg.cabinOfficers !== undefined ||
            msg.shipCabins !== undefined ||
            msg.recruitedOfficers !== undefined
          ) {
            ship.cabinOfficers = sanitizeCabinOfficers(
              msg.cabinOfficers !== undefined ? msg.cabinOfficers : ship.cabinOfficers,
              ship.shipCabins,
              ship.recruitedOfficers
            );
            ship.cargoCap = getShipCargoCapacity(ship);
            ship.crewCap = getShipCrewCap(ship);
            ship.crew = ship.crew.slice(0, ship.crewCap);
            ship.maxHp = maxHpForShip(
              ship.shipClass,
              ship.hullUpgrade,
              ship.activeFigureheadId,
              ship.shipCabins,
              ship.cabinOfficers,
              ship.officerStars,
              ship.escorts,
            );
            ship.hp = Math.min(ship.maxHp, ship.hp);
          }
          if (msg.portInvestments !== undefined) {
            const mergedInvestments = sanitizePortInvestments(ship.portInvestments);
            for (const [portId, level] of Object.entries(joinPortInvestments)) {
              mergedInvestments[portId] = Math.max(mergedInvestments[portId] ?? 0, level);
            }
            ship.portInvestments = mergedInvestments;
          }
          if (msg.portAffinity !== undefined) {
            const mergedPortAffinity = sanitizePortAffinity(ship.portAffinity);
            for (const [portId, val] of Object.entries(joinPortAffinity)) {
              if (mergedPortAffinity[portId] === undefined) {
                mergedPortAffinity[portId] = val;
              }
            }
            ship.portAffinity = mergedPortAffinity;
          }
          if (msg.kingdomAffinity !== undefined) {
            const mergedKingdomAffinity = sanitizeKingdomAffinity(ship.kingdomAffinity);
            for (const k of Object.keys(KINGDOM_NAMES) as KingdomId[]) {
              if (mergedKingdomAffinity[k] === 0 && joinKingdomAffinity[k] !== 0) {
                mergedKingdomAffinity[k] = joinKingdomAffinity[k];
              }
            }
            ship.kingdomAffinity = mergedKingdomAffinity;
          }
          if (msg.sectAffinity !== undefined) {
            const mergedSectAffinity = sanitizeSectAffinity(ship.sectAffinity);
            for (const s of Object.keys(SECT_SKILLS) as SectSkillId[]) {
              mergedSectAffinity[s] = Math.max(mergedSectAffinity[s], joinSectAffinity[s]);
            }
            ship.sectAffinity = mergedSectAffinity;
          }
          if (msg.completedQuests !== undefined) {
            ship.completedQuests = sanitizeCompletedQuests([
              ...ship.completedQuests,
              ...joinCompletedQuests,
            ]);
          }
          if (msg.claimedTitles !== undefined || msg.activeTitleId !== undefined) {
            const mergedTitles = sanitizeClaimedTitles([
              ...ship.claimedTitles,
              ...joinClaimedTitles,
            ]);
            ship.claimedTitles = mergedTitles;
            ship.activeTitleId = sanitizeActiveTitleId(
              msg.activeTitleId !== undefined ? msg.activeTitleId : ship.activeTitleId,
              mergedTitles
            );
          }
          if (msg.supplies !== undefined) {
            ship.supplies = joinSupplies;
          }
          if (msg.bankSilver !== undefined) {
            ship.bankSilver = Math.max(ship.bankSilver, joinBankSilver);
          }
          if (msg.insuranceUntil !== undefined) {
            ship.insuranceUntil = Math.max(ship.insuranceUntil, joinInsuranceUntil);
          }
          if (msg.marqueKingdom !== undefined) {
            ship.marqueKingdom = joinMarqueKingdom;
          }
        }
        sendJson(ws, { type: 'welcome', playerId: existingId });
        return;
      }

      const id = `p-${nextPlayerNum++}-${Math.random().toString(36).slice(2, 6)}`;
      let name = sanitizeName(msg.name);
      let color = sanitizeColor(msg.color);
      let uid: string | null = null;
      let stats = {
        treasuryGold: STARTER_TREASURY,
        notoriety: 0,
        shipsSunk: 0,
        hull: 1,
        cannon: 1,
        sail: 1,
      };
      let ext: CaptainExtendedSave | null = null;

      if (typeof msg.idToken === 'string' && msg.idToken.length > 10) {
        const decoded = await verifyBearerToken(`Bearer ${msg.idToken}`);
        if (decoded) {
          try {
            const [p, loadedExt] = await Promise.all([
              loadOrCreateCaptainDoc(decoded.uid, name, color),
              loadCaptainExtendedSave(decoded.uid),
            ]);
            uid = decoded.uid;
            name = p.captainName;
            color = p.shipColor;
            stats = {
              treasuryGold: p.treasuryGold,
              notoriety: p.notoriety,
              shipsSunk: p.shipsSunk,
              hull: p.hullLevel,
              cannon: p.cannonLevel,
              sail: p.sailLevel,
            };
            ext = loadedExt;
          } catch (err) {
            console.warn('Auth hydrate skipped:', (err as Error).message);
          }
        }
      }

      const ship = createShip({
        id,
        uid,
        name,
        color,
        kind: 'player',
        treasuryGold: stats.treasuryGold,
        notoriety: stats.notoriety,
        shipsSunk: stats.shipsSunk,
        hullUpgrade: stats.hull,
        cannonUpgrade: stats.cannon,
        sailUpgrade: stats.sail,
        recruitedOfficers: joinOfficers,
        activeOfficerId: joinActiveOfficer,
        officerDeck: joinOfficerDeck,
        officerStars: joinOfficerStars,
        officerBonds: joinOfficerBonds,
        ownedFigureheads: joinFigureheads,
        activeFigureheadId: joinActiveFigurehead,
        shipCabins: joinCabins,
        cabinOfficers: joinCabinOfficers,
        portInvestments: joinPortInvestments,
        portAffinity: joinPortAffinity,
        kingdomAffinity: joinKingdomAffinity,
        sectAffinity: joinSectAffinity,
        completedQuests: joinCompletedQuests,
        claimedTitles: joinClaimedTitles,
        activeTitleId: joinActiveTitleId,
        supplies: joinSupplies,
        bankSilver: joinBankSilver,
        insuranceUntil: joinInsuranceUntil,
        marqueKingdom: joinMarqueKingdom,
      });
      if (ext) {
        applyExtendedSaveToShip(ship, ext);
        ship.hp = ship.maxHp;
      }
      world.ships.set(id, ship);
      socketsByShipId.set(id, ws);
      shipIdBySocket.set(ws, id);

      sendJson(ws, { type: 'welcome', playerId: id });
      world.pendingEvents.push({
        type: 'callout',
        x: ship.x,
        y: 0,
        z: ship.z,
        shipId: id,
        text: `${ship.name} 揚帆駛入萬洋！`,
        textI18n: {
          'zh-TW': `${ship.name} 揚帆駛入萬洋！`,
          'zh-CN': `${ship.name} 扬帆驶入万洋！`,
          en: `${ship.name} entered the Myriad Sea!`,
        },
      });
      return;
    }

    const shipId = shipIdBySocket.get(ws);
    if (!shipId) return;
    const ship = world.ships.get(shipId);
    if (!ship) return;

    if (type === 'input') {
      applyShipInputMessage(ship, msg);
    } else if (type === 'update_look') {
      ship.name = sanitizeName(msg.name);
      ship.color = sanitizeColor(msg.color);
    } else if (type === 'upgrade_guest') {
      const kind = msg.kind as UpgradeKind;
      if (kind === 'hull' || kind === 'cannon' || kind === 'sail') {
        const result = applyUpgrade(ship, kind);
        if (result.ok && ship.uid) {
          void persistCaptainProgress(ship);
        }
        sendJson(ws, { type: 'upgrade_result', kind, ...result });
      }
    } else if (type === 'port_action') {
      const sanitized = sanitizePortActionPayload(ship, msg.payload);
      if (!sanitized.ok) {
        sendJson(ws, {
          type: 'port_action_result',
          ...(sanitized.action ? { action: sanitized.action } : {}),
          ok: false,
          error: sanitized.error,
        });
        return;
      }
      const payload = sanitized.payload;
      const result = applyPortAction(world, ship, payload);
      if (result.event) {
        world.pendingEvents.push(result.event);
      }
      if (result.ok && ship.uid) {
        void persistCaptainProgress(ship);
      }
      sendJson(ws, { type: 'port_action_result', action: payload.action, ...result });
    } else if (type === 'gather_supplies') {
      const result = triggerGatherSupplies(world, shipId, Date.now());
      if (result.ok && ship.uid) {
        void persistCaptainProgress(ship);
      }
      sendJson(ws, { type: 'gather_supplies_result', ...result });
    }
  });

  ws.on('close', () => {
    const id = shipIdBySocket.get(ws);
    if (id) {
      const s = world.ships.get(id);
      if (s && s.uid) void persistCaptainProgress(s);
      world.ships.delete(id);
      socketsByShipId.delete(id);
    }
  });
});

// Rolling event ring buffer & HTTP fallback session tracking
let eventSeq = 0;
const recentEvents: { seq: number; event: WorldEvent }[] = [];
const httpLastSeen = new Map<string, number>();

function recordEvents(events: WorldEvent[]): void {
  for (const ev of events) {
    eventSeq += 1;
    recentEvents.push({ seq: eventSeq, event: ev });
  }
  if (recentEvents.length > 160) {
    recentEvents.splice(0, recentEvents.length - 160);
  }
}

async function createOrRefreshPlayer(opts: {
  existingId?: string;
  name: unknown;
  color: unknown;
  idToken: unknown;
  shipClass?: unknown;
  recruitedOfficers?: unknown;
  activeOfficerId?: unknown;
  officerDeck?: unknown;
  officerStars?: unknown;
  officerBonds?: unknown;
  ownedFigureheads?: unknown;
  activeFigureheadId?: unknown;
  shipCabins?: unknown;
  cabinOfficers?: unknown;
  portInvestments?: unknown;
  portAffinity?: unknown;
  kingdomAffinity?: unknown;
  sectAffinity?: unknown;
  completedQuests?: unknown;
  claimedTitles?: unknown;
  activeTitleId?: unknown;
  supplies?: unknown;
  bankSilver?: unknown;
  insuranceUntil?: unknown;
  marqueKingdom?: unknown;
}): Promise<ShipState> {
  const joinOfficers = sanitizeRecruitedOfficers(opts.recruitedOfficers);
  const joinActiveOfficer = sanitizeActiveOfficerId(opts.activeOfficerId, joinOfficers);
  const joinOfficerDeck = sanitizeOfficerDeck(
    opts.officerDeck,
    joinOfficers,
    joinActiveOfficer
  );
  const joinOfficerStars = sanitizeOfficerStars(opts.officerStars, joinOfficers);
  const joinOfficerBonds = sanitizeOfficerBonds(opts.officerBonds);
  const joinFigureheads = sanitizeOwnedFigureheads(opts.ownedFigureheads);
  const joinActiveFigurehead = sanitizeActiveFigureheadId(
    opts.activeFigureheadId,
    joinFigureheads
  );
  const joinShipClass: ShipClassId =
    typeof opts.shipClass === 'string' &&
    Object.prototype.hasOwnProperty.call(SHIP_CLASSES, opts.shipClass)
      ? (opts.shipClass as ShipClassId)
      : 'skiff';
  const joinCabins = sanitizeShipCabins(opts.shipCabins, joinShipClass);
  const joinCabinOfficers = sanitizeCabinOfficers(
    opts.cabinOfficers,
    joinCabins,
    joinOfficers
  );
  const joinPortInvestments = sanitizePortInvestments(opts.portInvestments);
  const joinPortAffinity = sanitizePortAffinity(opts.portAffinity);
  const joinKingdomAffinity = sanitizeKingdomAffinity(opts.kingdomAffinity);
  const joinSectAffinity = sanitizeSectAffinity(opts.sectAffinity);
  const joinCompletedQuests = sanitizeCompletedQuests(opts.completedQuests);
  const joinClaimedTitles = sanitizeClaimedTitles(opts.claimedTitles);
  const joinActiveTitleId = sanitizeActiveTitleId(opts.activeTitleId, joinClaimedTitles);
  const joinSupplies = sanitizeSupplies(opts.supplies);
  const joinBankSilver = sanitizeBankSilver(opts.bankSilver);
  const joinInsuranceUntil = sanitizeInsuranceUntil(opts.insuranceUntil);
  const joinMarqueKingdom = sanitizeMarqueKingdom(opts.marqueKingdom);
  if (opts.existingId && world.ships.has(opts.existingId)) {
    const ship = world.ships.get(opts.existingId)!;
    ship.name = sanitizeName(opts.name);
    ship.color = sanitizeColor(opts.color);
    if (typeof opts.idToken === 'string' && opts.idToken.length > 10) {
      const decoded = await verifyBearerToken(`Bearer ${opts.idToken}`);
      if (decoded) {
        try {
          const [p, ext] = await Promise.all([
            loadOrCreateCaptainDoc(decoded.uid, ship.name, ship.color),
            loadCaptainExtendedSave(decoded.uid),
          ]);
          ship.uid = decoded.uid;
          ship.name = p.captainName;
          ship.color = p.shipColor;
          ship.treasuryGold = Math.max(ship.treasuryGold, p.treasuryGold);
          ship.notoriety = Math.max(ship.notoriety, p.notoriety);
          ship.shipsSunk = Math.max(ship.shipsSunk, p.shipsSunk);
          ship.hullUpgrade = p.hullLevel;
          ship.cannonUpgrade = p.cannonLevel;
          ship.sailUpgrade = p.sailLevel;
          applyExtendedSaveToShip(ship, ext);
          ship.maxHp = maxHpForShip(
            ship.shipClass,
            p.hullLevel,
            ship.activeFigureheadId,
            ship.shipCabins,
            ship.cabinOfficers,
            ship.officerStars,
            ship.escorts,
          );
          ship.hp = ship.maxHp;
        } catch (err) {
          console.warn('Auth hydrate warning:', (err as Error).message);
        }
      }
    } else if (
      !ship.uid &&
      (opts.recruitedOfficers !== undefined ||
        opts.activeOfficerId !== undefined ||
        opts.officerDeck !== undefined ||
        opts.officerStars !== undefined ||
        opts.officerBonds !== undefined ||
        opts.ownedFigureheads !== undefined ||
        opts.activeFigureheadId !== undefined ||
        opts.shipCabins !== undefined ||
        opts.cabinOfficers !== undefined ||
        opts.portInvestments !== undefined ||
        opts.portAffinity !== undefined ||
        opts.kingdomAffinity !== undefined ||
        opts.sectAffinity !== undefined ||
        opts.completedQuests !== undefined ||
        opts.claimedTitles !== undefined ||
        opts.activeTitleId !== undefined ||
        opts.supplies !== undefined ||
        opts.bankSilver !== undefined ||
        opts.insuranceUntil !== undefined ||
        opts.marqueKingdom !== undefined)
    ) {
      if (
        opts.recruitedOfficers !== undefined ||
        opts.activeOfficerId !== undefined ||
        opts.officerDeck !== undefined ||
        opts.officerStars !== undefined
      ) {
        const mergedOfficers = sanitizeRecruitedOfficers([
          ...ship.recruitedOfficers,
          ...joinOfficers,
        ]);
        ship.recruitedOfficers = mergedOfficers;
        if (opts.activeOfficerId !== undefined) {
          ship.activeOfficerId = sanitizeActiveOfficerId(
            opts.activeOfficerId,
            mergedOfficers
          );
        }
        if (opts.officerDeck !== undefined || opts.activeOfficerId !== undefined) {
          ship.officerDeck = sanitizeOfficerDeck(
            opts.officerDeck !== undefined ? opts.officerDeck : ship.officerDeck,
            mergedOfficers,
            ship.activeOfficerId
          );
          ship.activeOfficerId =
            ship.officerDeck.navigator ??
            ship.officerDeck.gunner ??
            ship.officerDeck.quartermaster ??
            null;
        }
        const mergedStars = sanitizeOfficerStars(ship.officerStars, mergedOfficers);
        if (opts.officerStars !== undefined) {
          for (const [officerId, stars] of Object.entries(
            sanitizeOfficerStars(opts.officerStars, mergedOfficers)
          )) {
            mergedStars[officerId] = Math.max(mergedStars[officerId] ?? 1, stars);
          }
        }
        ship.officerStars = mergedStars;
        ship.cargoCap = getShipCargoCapacity(ship);
      }
      if (opts.officerBonds !== undefined) {
        const mergedBonds = sanitizeOfficerBonds(ship.officerBonds);
        for (const [officerId, bond] of Object.entries(joinOfficerBonds)) {
          mergedBonds[officerId] = Math.max(mergedBonds[officerId] ?? 0, bond);
        }
        ship.officerBonds = mergedBonds;
      }
      if (opts.ownedFigureheads !== undefined || opts.activeFigureheadId !== undefined) {
        const mergedFigureheads = sanitizeOwnedFigureheads([
          ...ship.ownedFigureheads,
          ...joinFigureheads,
        ]);
        ship.ownedFigureheads = mergedFigureheads;
        if (opts.activeFigureheadId !== undefined) {
          ship.activeFigureheadId = sanitizeActiveFigureheadId(
            opts.activeFigureheadId,
            mergedFigureheads
          );
          ship.maxHp = maxHpForShip(
            ship.shipClass,
            ship.hullUpgrade,
            ship.activeFigureheadId,
            ship.shipCabins,
            ship.cabinOfficers,
            ship.officerStars,
            ship.escorts,
          );
          ship.hp = Math.min(ship.maxHp, ship.hp);
        }
      }
      if (opts.shipCabins !== undefined) {
        ship.shipCabins = sanitizeShipCabins(opts.shipCabins, ship.shipClass);
      }
      if (
        opts.cabinOfficers !== undefined ||
        opts.shipCabins !== undefined ||
        opts.recruitedOfficers !== undefined
      ) {
        ship.cabinOfficers = sanitizeCabinOfficers(
          opts.cabinOfficers !== undefined ? opts.cabinOfficers : ship.cabinOfficers,
          ship.shipCabins,
          ship.recruitedOfficers
        );
        ship.cargoCap = getShipCargoCapacity(ship);
        ship.crewCap = getShipCrewCap(ship);
        ship.crew = ship.crew.slice(0, ship.crewCap);
        ship.maxHp = maxHpForShip(
          ship.shipClass,
          ship.hullUpgrade,
          ship.activeFigureheadId,
          ship.shipCabins,
          ship.cabinOfficers,
          ship.officerStars,
          ship.escorts,
        );
        ship.hp = Math.min(ship.maxHp, ship.hp);
      }
      if (opts.portInvestments !== undefined) {
        const mergedInvestments = sanitizePortInvestments(ship.portInvestments);
        for (const [portId, level] of Object.entries(joinPortInvestments)) {
          mergedInvestments[portId] = Math.max(mergedInvestments[portId] ?? 0, level);
        }
        ship.portInvestments = mergedInvestments;
      }
      if (opts.portAffinity !== undefined) {
        const mergedPortAffinity = sanitizePortAffinity(ship.portAffinity);
        for (const [portId, val] of Object.entries(joinPortAffinity)) {
          if (mergedPortAffinity[portId] === undefined) {
            mergedPortAffinity[portId] = val;
          }
        }
        ship.portAffinity = mergedPortAffinity;
      }
      if (opts.kingdomAffinity !== undefined) {
        const mergedKingdomAffinity = sanitizeKingdomAffinity(ship.kingdomAffinity);
        for (const k of Object.keys(KINGDOM_NAMES) as KingdomId[]) {
          if (mergedKingdomAffinity[k] === 0 && joinKingdomAffinity[k] !== 0) {
            mergedKingdomAffinity[k] = joinKingdomAffinity[k];
          }
        }
        ship.kingdomAffinity = mergedKingdomAffinity;
      }
      if (opts.sectAffinity !== undefined) {
        const mergedSectAffinity = sanitizeSectAffinity(ship.sectAffinity);
        for (const s of Object.keys(SECT_SKILLS) as SectSkillId[]) {
          mergedSectAffinity[s] = Math.max(mergedSectAffinity[s], joinSectAffinity[s]);
        }
        ship.sectAffinity = mergedSectAffinity;
      }
      if (opts.completedQuests !== undefined) {
        ship.completedQuests = sanitizeCompletedQuests([
          ...ship.completedQuests,
          ...joinCompletedQuests,
        ]);
      }
      if (opts.claimedTitles !== undefined || opts.activeTitleId !== undefined) {
        const mergedTitles = sanitizeClaimedTitles([
          ...ship.claimedTitles,
          ...joinClaimedTitles,
        ]);
        ship.claimedTitles = mergedTitles;
        ship.activeTitleId = sanitizeActiveTitleId(
          opts.activeTitleId !== undefined ? opts.activeTitleId : ship.activeTitleId,
          mergedTitles
        );
      }
      if (opts.supplies !== undefined) {
        ship.supplies = joinSupplies;
      }
      if (opts.bankSilver !== undefined) {
        ship.bankSilver = Math.max(ship.bankSilver, joinBankSilver);
      }
      if (opts.insuranceUntil !== undefined) {
        ship.insuranceUntil = Math.max(ship.insuranceUntil, joinInsuranceUntil);
      }
      if (opts.marqueKingdom !== undefined) {
        ship.marqueKingdom = joinMarqueKingdom;
      }
    }
    return ship;
  }

  const id = `p-${nextPlayerNum++}-${Math.random().toString(36).slice(2, 6)}`;
  let name = sanitizeName(opts.name);
  let color = sanitizeColor(opts.color);
  let uid: string | null = null;
  let stats = {
    treasuryGold: STARTER_TREASURY,
    notoriety: 0,
    shipsSunk: 0,
    hull: 1,
    cannon: 1,
    sail: 1,
  };
  let ext: CaptainExtendedSave | null = null;

  if (typeof opts.idToken === 'string' && opts.idToken.length > 10) {
    const decoded = await verifyBearerToken(`Bearer ${opts.idToken}`);
    if (decoded) {
      try {
        const [p, loadedExt] = await Promise.all([
          loadOrCreateCaptainDoc(decoded.uid, name, color),
          loadCaptainExtendedSave(decoded.uid),
        ]);
        uid = decoded.uid;
        name = p.captainName;
        color = p.shipColor;
        stats = {
          treasuryGold: p.treasuryGold,
          notoriety: p.notoriety,
          shipsSunk: p.shipsSunk,
          hull: p.hullLevel,
          cannon: p.cannonLevel,
          sail: p.sailLevel,
        };
        ext = loadedExt;
      } catch (err) {
        console.warn('Auth hydrate skipped:', (err as Error).message);
      }
    }
  }

  const ship = createShip({
    id,
    uid,
    name,
    color,
    kind: 'player',
    treasuryGold: stats.treasuryGold,
    notoriety: stats.notoriety,
    shipsSunk: stats.shipsSunk,
    hullUpgrade: stats.hull,
    cannonUpgrade: stats.cannon,
    sailUpgrade: stats.sail,
    recruitedOfficers: joinOfficers,
    activeOfficerId: joinActiveOfficer,
    officerDeck: joinOfficerDeck,
    officerStars: joinOfficerStars,
    officerBonds: joinOfficerBonds,
    ownedFigureheads: joinFigureheads,
    activeFigureheadId: joinActiveFigurehead,
    shipCabins: joinCabins,
    cabinOfficers: joinCabinOfficers,
    portInvestments: joinPortInvestments,
    portAffinity: joinPortAffinity,
    kingdomAffinity: joinKingdomAffinity,
    sectAffinity: joinSectAffinity,
    completedQuests: joinCompletedQuests,
    claimedTitles: joinClaimedTitles,
    activeTitleId: joinActiveTitleId,
    supplies: joinSupplies,
    bankSilver: joinBankSilver,
    insuranceUntil: joinInsuranceUntil,
    marqueKingdom: joinMarqueKingdom,
  });
  if (ext) {
    applyExtendedSaveToShip(ship, ext);
    ship.hp = ship.maxHp;
  }
  world.ships.set(id, ship);
  world.pendingEvents.push({
    type: 'callout',
    x: ship.x,
    y: 0,
    z: ship.z,
    shipId: id,
    text: `${ship.name} 揚帆駛入萬洋！`,
    textI18n: {
      'zh-TW': `${ship.name} 揚帆駛入萬洋！`,
      'zh-CN': `${ship.name} 扬帆驶入万洋！`,
      en: `${ship.name} entered the Myriad Sea!`,
    },
  });
  return ship;
}

function sanitizePortActionPayload(
  ship: ShipState,
  raw: unknown,
):
  | { ok: true; payload: PortActionPayload }
  | { ok: false; action?: string; error: string } {
  if (
    !raw ||
    typeof raw !== 'object' ||
    typeof (raw as Record<string, unknown>).action !== 'string'
  ) {
    return { ok: false, error: 'Invalid port action.' };
  }
  const src = raw as Record<string, unknown>;
  const actionStr = src.action as string;
  const payload = { ...src } as unknown as PortActionPayload;

  if (
    (actionStr === 'recruit_officer' ||
      actionStr === 'assign_officer' ||
      actionStr === 'promote_officer' ||
      actionStr === 'assign_cabin_officer') &&
    payload.officerId !== undefined &&
    payload.officerId !== null &&
    !isOfficerId(payload.officerId)
  ) {
    return { ok: false, action: actionStr, error: 'Unknown naval officer.' };
  }
  if (
    (actionStr === 'gift_officer' || actionStr === 'spar_officer') &&
    !isOfficerId(payload.officerId)
  ) {
    return { ok: false, action: actionStr, error: 'Unknown naval officer.' };
  }
  if (
    actionStr === 'assign_officer' &&
    payload.officerSlot !== undefined &&
    !isOfficerSlot(payload.officerSlot)
  ) {
    return { ok: false, action: actionStr, error: 'Invalid officer deck slot.' };
  }
  if (
    (actionStr === 'buy_figurehead' || actionStr === 'equip_figurehead') &&
    payload.figureheadId !== undefined &&
    payload.figureheadId !== null &&
    !isFigureheadId(payload.figureheadId)
  ) {
    return { ok: false, action: actionStr, error: 'Unknown ship figurehead.' };
  }
  if (actionStr === 'install_cabin') {
    if (!isCabinId(payload.cabinId)) {
      return { ok: false, action: actionStr, error: 'Unknown ship cabin module.' };
    }
    if (payload.cabinSlotIndex !== undefined) {
      const slotIdx = Number(payload.cabinSlotIndex);
      const maxSlots = SHIP_CLASSES[ship.shipClass]?.cabinSlots ?? 0;
      if (!Number.isInteger(slotIdx) || slotIdx < 0 || slotIdx >= maxSlots) {
        return { ok: false, action: actionStr, error: 'Invalid cabin slot index.' };
      }
      payload.cabinSlotIndex = slotIdx;
    }
  }
  if (actionStr === 'assign_cabin_officer') {
    if (payload.cabinSlotIndex === undefined || payload.cabinSlotIndex === null) {
      return { ok: false, action: actionStr, error: 'Invalid cabin slot index.' };
    }
    const slotIdx = Number(payload.cabinSlotIndex);
    const maxSlots = SHIP_CLASSES[ship.shipClass]?.cabinSlots ?? 0;
    if (!Number.isInteger(slotIdx) || slotIdx < 0 || slotIdx >= maxSlots) {
      return { ok: false, action: actionStr, error: 'Invalid cabin slot index.' };
    }
    payload.cabinSlotIndex = slotIdx;
    if (payload.officerId === undefined) {
      payload.officerId = null;
    }
  }
  if (
    actionStr === 'bombard_port' ||
    actionStr === 'donate_port' ||
    actionStr === 'donate_sect' ||
    actionStr === 'sign_marque' ||
    actionStr === 'revoke_marque'
  ) {
    const rawPortId = src.portId;
    if (rawPortId !== undefined && rawPortId !== null) {
      if (typeof rawPortId !== 'string') {
        return { ok: false, action: actionStr, error: 'Invalid port id.' };
      }
      const trimmedPortId = rawPortId.trim();
      if (trimmedPortId.length > 0) {
        if (!Object.prototype.hasOwnProperty.call(PORT_BY_ID, trimmedPortId)) {
          return { ok: false, action: actionStr, error: 'Unknown port.' };
        }
        payload.portId = trimmedPortId;
      } else {
        delete payload.portId;
      }
    } else {
      delete payload.portId;
    }
  }
  if (actionStr === 'donate_sect') {
    const rawSkillId = src.skillId;
    if (rawSkillId !== undefined && rawSkillId !== null) {
      if (typeof rawSkillId !== 'string') {
        return { ok: false, action: actionStr, error: 'Invalid sect skill id.' };
      }
      const trimmedSkillId = rawSkillId.trim();
      if (trimmedSkillId.length > 0) {
        if (!Object.prototype.hasOwnProperty.call(SECT_SKILLS, trimmedSkillId)) {
          return { ok: false, action: actionStr, error: 'Unknown sect skill.' };
        }
        payload.skillId = trimmedSkillId as SectSkillId;
      } else {
        delete payload.skillId;
      }
    } else {
      delete payload.skillId;
    }
  }
  if (actionStr === 'buy_escort') {
    if (!isEscortKind(payload.escortKind)) {
      return { ok: false, action: actionStr, error: 'Invalid escort vessel type.' };
    }
  }
  if (actionStr === 'dismiss_escort' && payload.escortIndex !== undefined) {
    const idx = Number(payload.escortIndex);
    if (!Number.isInteger(idx) || idx < 0 || idx >= MAX_ESCORTS) {
      return { ok: false, action: actionStr, error: 'Invalid escort index.' };
    }
    payload.escortIndex = idx;
  }
  if (actionStr === 'dispatch_trade_route') {
    const rawRouteId = src.routeId;
    if (typeof rawRouteId !== 'string') {
      return { ok: false, action: actionStr, error: 'Invalid trade route.' };
    }
    const trimmedRouteId = rawRouteId.trim();
    if (
      !trimmedRouteId ||
      !Object.prototype.hasOwnProperty.call(TRADE_ROUTE_BY_ID, trimmedRouteId)
    ) {
      return { ok: false, action: actionStr, error: 'Unknown trade route.' };
    }
    payload.routeId = trimmedRouteId;

    const rawOfficerId = src.officerId;
    if (
      rawOfficerId === undefined ||
      rawOfficerId === null ||
      (typeof rawOfficerId === 'string' && rawOfficerId.trim() === '')
    ) {
      payload.officerId = null;
    } else if (!isOfficerId(rawOfficerId)) {
      return { ok: false, action: actionStr, error: 'Unknown naval officer.' };
    }
  }
  if (actionStr === 'claim_title') {
    const rawTitleId = src.titleId;
    if (typeof rawTitleId !== 'string' || !isCaptainTitleId(rawTitleId.trim())) {
      return { ok: false, action: actionStr, error: 'Unknown captain title.' };
    }
    payload.titleId = rawTitleId.trim();
  }
  if (actionStr === 'equip_title') {
    const rawTitleId = src.titleId;
    if (
      rawTitleId === undefined ||
      rawTitleId === null ||
      (typeof rawTitleId === 'string' && rawTitleId.trim() === '')
    ) {
      payload.titleId = null;
    } else if (typeof rawTitleId !== 'string' || !isCaptainTitleId(rawTitleId.trim())) {
      return { ok: false, action: actionStr, error: 'Unknown captain title.' };
    } else {
      payload.titleId = rawTitleId.trim();
    }
  }
  if (actionStr === 'bank_deposit' || actionStr === 'bank_withdraw') {
    const rawAmount = src.amount;
    if (typeof rawAmount !== 'number' && typeof rawAmount !== 'string') {
      return { ok: false, action: actionStr, error: 'Invalid silver amount.' };
    }
    if (typeof rawAmount === 'string' && rawAmount.trim() === '') {
      return { ok: false, action: actionStr, error: 'Invalid silver amount.' };
    }
    const amt = Number(rawAmount);
    if (!Number.isInteger(amt) || amt < 1 || amt > 10_000_000) {
      return { ok: false, action: actionStr, error: 'Invalid silver amount.' };
    }
    payload.amount = amt;
  }
  if (
    actionStr === 'sign_marque' &&
    src.kingdom !== undefined &&
    src.kingdom !== null &&
    sanitizeMarqueKingdom(src.kingdom) === null
  ) {
    return { ok: false, action: actionStr, error: 'Invalid Letter of Marque kingdom.' };
  }
  // 'resupply_fleet', 'buy_insurance', 'sign_marque', and 'revoke_marque' require no extra payload fields.
  return { ok: true, payload };
}

function applyShipInputMessage(ship: ShipState, msg: Record<string, unknown>): void {
  if (typeof msg.rudder === 'number') {
    ship.input.rudder = clampNumber(msg.rudder, -1, 1);
  }
  if (typeof msg.sailStepDelta === 'number' && msg.sailStepDelta !== 0) {
    ship.input.sailStepDelta = msg.sailStepDelta > 0 ? 1 : -1;
  }
  if (msg.sailLevelTarget === 0 || msg.sailLevelTarget === 1 || msg.sailLevelTarget === 2) {
    ship.input.sailLevelTarget = msg.sailLevelTarget;
  }
  if (msg.firePort === true) ship.input.firePort = true;
  if (msg.fireStarboard === true) ship.input.fireStarboard = true;
  if (msg.fireAuto === true) ship.input.fireAuto = true;
  if (msg.brace === true) ship.input.brace = true;
  if (msg.useSkill === true) ship.input.useSkill = true;
  if (Boolean(msg.fireLongShot)) ship.input.fireLongShot = true;
  if (Boolean(msg.boardNearest)) ship.input.boardNearest = true;
  if (msg.ammoType === 'round' || msg.ammoType === 'chain' || msg.ammoType === 'fire') {
    ship.input.ammoType = msg.ammoType;
  }
}

app.post('/api/mp/join', async (req, res) => {
  try {
    const ship = await createOrRefreshPlayer({
      existingId: typeof req.body?.playerId === 'string' ? req.body.playerId : undefined,
      name: req.body?.name,
      color: req.body?.color,
      idToken: req.body?.idToken,
      shipClass: req.body?.shipClass,
      recruitedOfficers: req.body?.recruitedOfficers,
      activeOfficerId: req.body?.activeOfficerId,
      officerDeck: req.body?.officerDeck,
      officerStars: req.body?.officerStars,
      officerBonds: req.body?.officerBonds,
      ownedFigureheads: req.body?.ownedFigureheads,
      activeFigureheadId: req.body?.activeFigureheadId,
      shipCabins: req.body?.shipCabins,
      cabinOfficers: req.body?.cabinOfficers,
      portInvestments: req.body?.portInvestments,
      portAffinity: req.body?.portAffinity,
      kingdomAffinity: req.body?.kingdomAffinity,
      sectAffinity: req.body?.sectAffinity,
      completedQuests: req.body?.completedQuests,
      claimedTitles: req.body?.claimedTitles,
      activeTitleId: req.body?.activeTitleId,
      supplies: req.body?.supplies,
      bankSilver: req.body?.bankSilver,
      insuranceUntil: req.body?.insuranceUntil,
      marqueKingdom: req.body?.marqueKingdom,
    });
    httpLastSeen.set(ship.id, Date.now());
    const snap = serializeWorld(world, []);
    res.json({ playerId: ship.id, eventSeq, snapshot: snap });
  } catch (err) {
    console.error('HTTP mp join failed:', err);
    res.status(500).json({ error: 'Could not join ocean.' });
  }
});

app.get('/api/mp/state', (req, res) => {
  const playerId = typeof req.query.playerId === 'string' ? req.query.playerId : '';
  const since = Math.max(0, Number(req.query.since) || 0);
  if (playerId && world.ships.has(playerId)) {
    httpLastSeen.set(playerId, Date.now());
  }
  const events = recentEvents.filter((r) => r.seq > since).map((r) => r.event);
  res.json({
    eventSeq,
    snapshot: serializeWorld(world, events),
  });
});

app.post('/api/mp/input', (req, res) => {
  const playerId = typeof req.body?.playerId === 'string' ? req.body.playerId : '';
  const ship = playerId ? world.ships.get(playerId) : undefined;
  if (!ship) {
    res.status(404).json({ error: 'Unknown captain.' });
    return;
  }
  httpLastSeen.set(playerId, Date.now());
  applyShipInputMessage(ship, req.body ?? {});
  res.json({ ok: true });
});

app.post('/api/mp/update-look', (req, res) => {
  const playerId = typeof req.body?.playerId === 'string' ? req.body.playerId : '';
  const ship = playerId ? world.ships.get(playerId) : undefined;
  if (!ship) {
    res.status(404).json({ error: 'Unknown captain.' });
    return;
  }
  ship.name = sanitizeName(req.body?.name);
  ship.color = sanitizeColor(req.body?.color);
  res.json({ ok: true });
});

app.post('/api/mp/upgrade-guest', (req, res) => {
  const playerId = typeof req.body?.playerId === 'string' ? req.body.playerId : '';
  const ship = playerId ? world.ships.get(playerId) : undefined;
  const kind = req.body?.kind as UpgradeKind;
  if (!ship || (kind !== 'hull' && kind !== 'cannon' && kind !== 'sail')) {
    res.status(400).json({ error: 'Invalid upgrade request.' });
    return;
  }
  const result = applyUpgrade(ship, kind);
  if (result.ok && ship.uid) {
    void persistCaptainProgress(ship);
  }
  res.json({ kind, ...result });
});

app.post('/api/mp/action', (req, res) => {
  const playerId = typeof req.body?.playerId === 'string' ? req.body.playerId : '';
  const ship = playerId ? world.ships.get(playerId) : undefined;
  if (!ship) {
    res.status(404).json({ ok: false, error: 'Unknown captain.' });
    return;
  }
  if (
    req.body?.type === 'gather_supplies' ||
    req.body?.payload?.type === 'gather_supplies' ||
    req.body?.payload?.action === 'gather_supplies'
  ) {
    httpLastSeen.set(playerId, Date.now());
    const result = triggerGatherSupplies(world, playerId, Date.now());
    if (result.ok && ship.uid) {
      void persistCaptainProgress(ship);
    }
    res.json({ ...result, eventSeq, snapshot: serializeWorld(world, []) });
    return;
  }
  const sanitized = sanitizePortActionPayload(ship, req.body?.payload);
  if (!sanitized.ok) {
    res.status(400).json({ ok: false, error: sanitized.error });
    return;
  }
  const payload = sanitized.payload;
  httpLastSeen.set(playerId, Date.now());
  const result = applyPortAction(world, ship, payload);
  if (result.event) {
    recordEvents([result.event]);
  }
  if (result.ok && ship.uid) {
    void persistCaptainProgress(ship);
  }
  res.json({ ...result, eventSeq, snapshot: serializeWorld(world, []) });
});

// 20 Hz authoritative server simulation loop
const TICK_MS = 50;
let lastTickAt = Date.now();
setInterval(() => {
  const now = Date.now();
  const dt = Math.min((now - lastTickAt) / 1000, 0.1);
  lastTickAt = now;

  // Clean up idle HTTP fallback ships after 20s without poll/input
  for (const [id, lastAt] of httpLastSeen.entries()) {
    if (now - lastAt > 20000) {
      const s = world.ships.get(id);
      if (s && s.uid) void persistCaptainProgress(s);
      world.ships.delete(id);
      httpLastSeen.delete(id);
    }
  }

  const events = stepSimulation(world, dt, {
    onCargoBanked: (ship) => {
      if (ship.uid) void persistCaptainProgress(ship);
    },
    onShipSunk: (attacker) => {
      if (attacker && attacker.uid) void persistCaptainProgress(attacker);
    },
    onCaptainStateChanged: (s) => {
      if (s.uid) void persistCaptainProgress(s);
    },
  });

  if (events.length > 0) recordEvents(events);

  if (wss.clients.size > 0) {
    const snap = serializeWorld(world, events);
    const payload = JSON.stringify({ type: 'snapshot', snapshot: snap });
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(payload);
      }
    }
  }
}, TICK_MS);

const port = Number(process.env.PORT) || 8080;
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';
server.listen(port, host, () => {
  console.log(`Tides of the Free Sea listening on http://localhost:${port}`);
});
