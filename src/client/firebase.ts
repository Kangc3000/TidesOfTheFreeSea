import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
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
  SectSkillId,
  ShipClassId,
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
  PORT_BY_ID,
  QUEST_BY_ID,
  SECT_SKILLS,
  SHIP_CLASSES,
  STORY_CHAIN_BY_ID,
  createDefaultKingdomRep,
} from '../shared/worldData';

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: { providerId?: string | null; email?: string | null }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const u = auth.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: u?.uid ?? null,
      email: u?.email ?? null,
      emailVerified: u?.emailVerified ?? null,
      isAnonymous: u?.isAnonymous ?? null,
      tenantId: u?.tenantId ?? null,
      providerInfo:
        u?.providerData?.map((p) => ({
          providerId: p.providerId,
          email: p.email,
        })) ?? [],
    },
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function normalizeLocalhostRedirect(): boolean {
  const standaloneUrl = new URL(window.location.href);
  if (standaloneUrl.hostname === '127.0.0.1') {
    standaloneUrl.hostname = 'localhost';
    window.location.replace(standaloneUrl.toString());
    return true;
  }
  return false;
}

export function isEmbeddedPreview(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function getStandaloneUrlString(): string {
  const u = new URL(window.location.href);
  if (u.hostname === '127.0.0.1') u.hostname = 'localhost';
  return u.toString();
}

export interface SignInResult {
  user: User | null;
  needsExternalBrowser: boolean;
  errorMessage?: string;
}

export async function signInWithGoogle(): Promise<SignInResult> {
  if (normalizeLocalhostRedirect()) {
    return { user: null, needsExternalBrowser: false };
  }
  try {
    const provider = new GoogleAuthProvider();
    const cred = await signInWithPopup(auth, provider);
    return { user: cred.user, needsExternalBrowser: false };
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code ?? '';
    const needsExternal =
      isEmbeddedPreview() ||
      code === 'auth/popup-blocked' ||
      code === 'auth/popup-closed-by-user' ||
      code === 'auth/cancelled-popup-request' ||
      code === 'auth/unauthorized-domain';
    return {
      user: null,
      needsExternalBrowser: needsExternal,
      errorMessage: err instanceof Error ? err.message : 'Sign-in cancelled.',
    };
  }
}

export async function signOutCaptain(): Promise<void> {
  await signOut(auth);
}

export function watchAuth(cb: (user: User | null) => void): Unsubscribe {
  return onAuthStateChanged(auth, cb);
}

const GUEST_SAVE_STORAGE_KEY = 'tides_captain_extended_save';

function clampInt(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function isOfficerId(raw: unknown): raw is OfficerId {
  return (
    typeof raw === 'string' &&
    Object.prototype.hasOwnProperty.call(OFFICER_DEFS, raw)
  );
}

export function sanitizeRecruitedOfficers(raw: unknown): OfficerId[] {
  if (!Array.isArray(raw)) return [];
  return Array.from(new Set(raw.filter(isOfficerId)));
}

export function sanitizeActiveOfficerId(
  raw: unknown,
  recruitedOfficers: OfficerId[]
): OfficerId | null {
  if (!isOfficerId(raw)) return null;
  return recruitedOfficers.includes(raw) ? raw : null;
}

export function sanitizeOfficerDeck(
  raw: unknown,
  recruitedOfficers: OfficerId[],
  fallbackActive: OfficerId | null = null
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

export function sanitizeOfficerStars(
  raw: unknown,
  recruitedOfficers: OfficerId[]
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
    result[officerId] = clampInt(Math.floor(num), 1, 3);
  }
  return result;
}

export function sanitizeOfficerBonds(raw: unknown): Record<string, number> {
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
    const val = clampInt(Math.floor(num), 0, 100);
    if (val > 0) {
      result[officerId] = val;
    }
  }
  return result;
}

export function isFigureheadId(raw: unknown): raw is FigureheadId {
  return (
    typeof raw === 'string' &&
    Object.prototype.hasOwnProperty.call(FIGUREHEAD_DEFS, raw)
  );
}

export function sanitizeOwnedFigureheads(raw: unknown): FigureheadId[] {
  if (!Array.isArray(raw)) return [];
  return Array.from(new Set(raw.filter(isFigureheadId)));
}

export function sanitizeActiveFigureheadId(
  raw: unknown,
  owned: FigureheadId[]
): FigureheadId | null {
  if (!isFigureheadId(raw)) return null;
  return owned.includes(raw) ? raw : null;
}

export function isCabinId(raw: unknown): raw is CabinId {
  return (
    typeof raw === 'string' &&
    Object.prototype.hasOwnProperty.call(CABIN_DEFS, raw)
  );
}

export function sanitizeShipCabins(raw: unknown, shipClass: ShipClassId): CabinId[] {
  if (!Array.isArray(raw)) return [];
  const maxSlots = SHIP_CLASSES[shipClass]?.cabinSlots ?? 0;
  if (maxSlots <= 0) return [];
  return raw.filter(isCabinId).slice(0, maxSlots);
}

export function sanitizeCabinOfficers(
  raw: unknown,
  shipCabins: CabinId[],
  recruitedOfficers: OfficerId[]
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

export function isEscortKind(raw: unknown): raw is EscortKind {
  return (
    typeof raw === 'string' &&
    Object.prototype.hasOwnProperty.call(ESCORT_DEFS, raw)
  );
}

export function sanitizeEscorts(raw: unknown): EscortKind[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(isEscortKind).slice(0, MAX_ESCORTS);
}

export function sanitizePortInvestments(raw: unknown): Record<string, number> {
  const result: Record<string, number> = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return result;
  }
  for (const [portId, rawLevel] of Object.entries(raw as Record<string, unknown>)) {
    if (!Object.prototype.hasOwnProperty.call(PORT_BY_ID, portId)) continue;
    if (typeof rawLevel !== 'number' && typeof rawLevel !== 'string') continue;
    const num = Number(rawLevel);
    if (!Number.isFinite(num)) continue;
    const level = clampInt(Math.floor(num), 0, 5);
    if (level > 0) {
      result[portId] = level;
    }
  }
  return result;
}

export function sanitizePortAffinity(raw: unknown): Record<string, number> {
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
    const val = clampInt(Math.trunc(num), -100, 100);
    if (val !== 0) {
      result[portId] = val;
    }
  }
  return result;
}

export function createDefaultKingdomAffinity(): Record<KingdomId, number> {
  const result = {} as Record<KingdomId, number>;
  for (const k of Object.keys(KINGDOM_NAMES) as KingdomId[]) {
    result[k] = 0;
  }
  return result;
}

export function sanitizeKingdomAffinity(raw: unknown): Record<KingdomId, number> {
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
    const val = clampInt(Math.trunc(num), -100, 100);
    result[k] = val === 0 ? 0 : val;
  }
  return result;
}

export function createDefaultSectAffinity(): Record<SectSkillId, number> {
  const result = {} as Record<SectSkillId, number>;
  for (const s of Object.keys(SECT_SKILLS) as SectSkillId[]) {
    result[s] = 0;
  }
  return result;
}

export function sanitizeSectAffinity(raw: unknown): Record<SectSkillId, number> {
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
    const val = clampInt(Math.trunc(num), 0, 100);
    result[s] = val === 0 ? 0 : val;
  }
  return result;
}

export function sanitizeCompletedQuests(raw: unknown): string[] {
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

export function isCaptainTitleId(raw: unknown): raw is string {
  return (
    typeof raw === 'string' &&
    Object.prototype.hasOwnProperty.call(CAPTAIN_TITLE_BY_ID, raw)
  );
}

export function sanitizeClaimedTitles(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return Array.from(new Set(raw.filter(isCaptainTitleId)));
}

export function sanitizeActiveTitleId(
  raw: unknown,
  claimed: string[]
): string | null {
  if (!isCaptainTitleId(raw)) return null;
  return claimed.includes(raw) ? raw : null;
}

export function sanitizeSupplies(raw: unknown): number {
  if (typeof raw !== 'number' && typeof raw !== 'string') return 110;
  if (typeof raw === 'string' && raw.trim() === '') return 110;
  const num = Number(raw);
  if (!Number.isFinite(num)) return 110;
  return Math.max(0, Math.min(500, num));
}

export function sanitizeBankSilver(raw: unknown): number {
  if (typeof raw !== 'number' && typeof raw !== 'string') return 0;
  if (typeof raw === 'string' && raw.trim() === '') return 0;
  const num = Math.floor(Number(raw));
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.min(10_000_000, num);
}

export function sanitizeInsuranceUntil(raw: unknown): number {
  if (typeof raw !== 'number' && typeof raw !== 'string') return 0;
  if (typeof raw === 'string' && raw.trim() === '') return 0;
  const num = Math.floor(Number(raw));
  if (!Number.isFinite(num) || num <= 0) return 0;
  return num;
}

export function sanitizeMarqueKingdom(
  raw: unknown
): 'republic' | 'shuntian' | 'moonrise' | 'changfeng' | null {
  return raw === 'republic' ||
    raw === 'shuntian' ||
    raw === 'moonrise' ||
    raw === 'changfeng'
    ? raw
    : null;
}

export function defaultCaptainExtendedSave(): CaptainExtendedSave {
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

export function sanitizeCaptainExtendedSave(raw: unknown): CaptainExtendedSave {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return defaultCaptainExtendedSave();
  }
  const d = raw as Record<string, unknown>;

  const rawClass = d.shipClass;
  const shipClass: ShipClassId =
    typeof rawClass === 'string' && Object.prototype.hasOwnProperty.call(SHIP_CLASSES, rawClass)
      ? (rawClass as ShipClassId)
      : 'skiff';

  const shipCabins = sanitizeShipCabins(d.shipCabins, shipClass);
  const extraCrewCap = shipCabins.reduce(
    (sum, id) => sum + (CABIN_DEFS[id]?.crewCapBonus ?? 0),
    0
  );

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
      ).slice(0, SHIP_CLASSES[shipClass].crewCap + extraCrewCap)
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
        storyProgress[chainId] = clampInt(stage, 0, chain.chapters.length);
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

export function loadGuestExtendedSave(): CaptainExtendedSave {
  try {
    const raw = window.localStorage.getItem(GUEST_SAVE_STORAGE_KEY);
    if (!raw) return defaultCaptainExtendedSave();
    return sanitizeCaptainExtendedSave(JSON.parse(raw));
  } catch {
    return defaultCaptainExtendedSave();
  }
}

export function saveGuestExtendedSave(
  partial: Partial<CaptainExtendedSave>
): CaptainExtendedSave {
  const current = loadGuestExtendedSave();
  const sanitized = sanitizeCaptainExtendedSave({
    ...current,
    ...partial,
  });
  try {
    window.localStorage.setItem(GUEST_SAVE_STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    // Ignore storage quota or private-browsing failures
  }
  return sanitized;
}

export async function loadCaptainExtendedSave(
  uid?: string
): Promise<CaptainExtendedSave | null> {
  const targetUid = uid ?? auth.currentUser?.uid;
  if (!targetUid) return null;
  try {
    const ref = doc(db, 'captain_saves', targetUid);
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    const sanitized = sanitizeCaptainExtendedSave(snap.data());
    saveGuestExtendedSave(sanitized);
    return sanitized;
  } catch (err) {
    console.warn('Could not load captain_saves doc:', err);
    return null;
  }
}

export async function saveCaptainExtendedSave(
  save: Partial<CaptainExtendedSave>,
  uid?: string
): Promise<CaptainExtendedSave> {
  const sanitized = saveGuestExtendedSave(save);
  const targetUid = uid ?? auth.currentUser?.uid;
  if (!targetUid) return sanitized;
  try {
    const ref = doc(db, 'captain_saves', targetUid);
    await setDoc(
      ref,
      {
        ...sanitized,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (err) {
    console.warn('Could not save captain_saves doc:', err);
  }
  return sanitized;
}

export async function ensureCaptainProfile(
  user: User,
  captainName: string,
  shipColor: string
): Promise<CaptainProfileData | null> {
  const ref = doc(db, 'captains', user.uid);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const safeName = (captainName.trim() || user.displayName || 'Captain').slice(0, 32);
      const safeColor = /^#[0-9a-fA-F]{6}$/.test(shipColor) ? shipColor : '#d9483b';
      await setDoc(ref, {
        uid: user.uid,
        captainName: safeName,
        shipColor: safeColor,
        treasuryGold: 0,
        notoriety: 0,
        shipsSunk: 0,
        hullLevel: 1,
        cannonLevel: 1,
        sailLevel: 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return {
        uid: user.uid,
        captainName: safeName,
        shipColor: safeColor,
        treasuryGold: 0,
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
    const d = snap.data();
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
      uid: String(d.uid ?? user.uid),
      captainName: String(d.captainName ?? 'Captain'),
      shipColor: String(d.shipColor ?? '#d9483b'),
      treasuryGold: Number(d.treasuryGold ?? 0),
      notoriety: Number(d.notoriety ?? 0),
      shipsSunk: Number(d.shipsSunk ?? 0),
      hullLevel: Number(d.hullLevel ?? 1),
      cannonLevel: Number(d.cannonLevel ?? 1),
      sailLevel: Number(d.sailLevel ?? 1),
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
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `captains/${user.uid}`);
  }
}

export async function saveCaptainCustomization(
  captainName: string,
  shipColor: string
): Promise<void> {
  let user = auth.currentUser;
  if (!user) {
    const res = await signInWithGoogle();
    user = res.user;
    if (!user) throw new Error(res.errorMessage ?? 'Sign in required.');
  }
  const safeName = captainName.trim().slice(0, 32);
  if (!safeName) throw new Error('Captain name cannot be empty.');
  const safeColor = /^#[0-9a-fA-F]{6}$/.test(shipColor) ? shipColor : '#d9483b';

  const ref = doc(db, 'captains', user.uid);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await ensureCaptainProfile(user, safeName, safeColor);
      return;
    }
    await updateDoc(ref, {
      captainName: safeName,
      shipColor: safeColor,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `captains/${user.uid}`);
  }
}

export function subscribeLeaderboard(
  onUpdate: (entries: CaptainProfileData[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(db, 'captains'), orderBy('notoriety', 'desc'), limit(15));
  return onSnapshot(
    q,
    (snap) => {
      const rows: CaptainProfileData[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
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
        const hasKingdomAffinity = Object.values(kingdomAffinity).some((v) => v !== 0);
        const hasSectAffinity = Object.values(sectAffinity).some((v) => v !== 0);
        const hasDeckOfficer = Boolean(
          officerDeck.navigator || officerDeck.gunner || officerDeck.quartermaster
        );
        return {
          uid: String(d.uid ?? docSnap.id),
          captainName: String(d.captainName ?? 'Captain'),
          shipColor: String(d.shipColor ?? '#d9483b'),
          treasuryGold: Number(d.treasuryGold ?? 0),
          notoriety: Number(d.notoriety ?? 0),
          shipsSunk: Number(d.shipsSunk ?? 0),
          hullLevel: Number(d.hullLevel ?? 1),
          cannonLevel: Number(d.cannonLevel ?? 1),
          sailLevel: Number(d.sailLevel ?? 1),
          ...(recruitedOfficers.length > 0 ? { recruitedOfficers } : {}),
          ...(activeOfficerId ? { activeOfficerId } : {}),
          ...(hasDeckOfficer ? { officerDeck } : {}),
          ...(Object.keys(officerStars).length > 0 ? { officerStars } : {}),
          ...(ownedFigureheads.length > 0 ? { ownedFigureheads } : {}),
          ...(activeFigureheadId ? { activeFigureheadId } : {}),
          ...(shipCabins.length > 0 ? { shipCabins } : {}),
          ...(cabinOfficers.some((id) => id !== null) ? { cabinOfficers } : {}),
          ...(Object.keys(portInvestments).length > 0 ? { portInvestments } : {}),
          ...(Object.keys(portAffinity).length > 0 ? { portAffinity } : {}),
          ...(hasKingdomAffinity ? { kingdomAffinity } : {}),
          ...(hasSectAffinity ? { sectAffinity } : {}),
          ...(claimedTitles.length > 0 ? { claimedTitles } : {}),
          ...(activeTitleId ? { activeTitleId } : {}),
        };
      });
      onUpdate(rows);
    },
    (err) => {
      onError?.(err);
      handleFirestoreError(err, OperationType.LIST, 'captains');
    }
  );
}

export interface TavernPostRecord {
  id: string;
  ownerId: string;
  authorName: string;
  message: string;
}

export function subscribeTavernPosts(
  onUpdate: (posts: TavernPostRecord[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(db, 'tavern_posts'), orderBy('createdAt', 'desc'), limit(20));
  return onSnapshot(
    q,
    (snap) => {
      const rows: TavernPostRecord[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          ownerId: String(d.ownerId ?? ''),
          authorName: String(d.authorName ?? 'Captain'),
          message: String(d.message ?? ''),
        };
      });
      onUpdate(rows);
    },
    (err) => {
      onError?.(err);
      handleFirestoreError(err, OperationType.LIST, 'tavern_posts');
    }
  );
}

export async function createTavernPost(authorName: string, message: string): Promise<void> {
  let user = auth.currentUser;
  if (!user) {
    const res = await signInWithGoogle();
    user = res.user;
    if (!user) throw new Error(res.errorMessage ?? 'Sign in required.');
  }
  const safeMsg = message.trim().slice(0, 240);
  if (!safeMsg) throw new Error('Enter a message first.');
  const safeAuthor = (authorName.trim() || user.displayName || 'Captain').slice(0, 32);

  try {
    await addDoc(collection(db, 'tavern_posts'), {
      ownerId: user.uid,
      authorName: safeAuthor,
      message: safeMsg,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'tavern_posts');
  }
}

export async function removeTavernPost(postId: string): Promise<void> {
  if (!auth.currentUser) throw new Error('Sign in required.');
  try {
    await deleteDoc(doc(db, 'tavern_posts', postId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `tavern_posts/${postId}`);
  }
}
