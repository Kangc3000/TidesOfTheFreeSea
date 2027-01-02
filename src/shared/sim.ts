import type {
  ActiveTradeRoute,
  ActiveTreasureMap,
  AmmoType,
  BroadsideSide,
  CabinId,
  CaptainTitleDef,
  ChestState,
  CrewId,
  EscortKind,
  FigureheadDef,
  FigureheadId,
  FleetFormation,
  KingdomId,
  LetterOfMarqueDef,
  LocalizedText,
  MarketEventState,
  MarqueKingdomId,
  OfficerDeck,
  OfficerDef,
  OfficerId,
  OfficerSlotId,
  PortActionPayload,
  PortDef,
  PortFortState,
  SeaEncounterState,
  SectSkillId,
  SerializedPortFort,
  SerializedShip,
  SerializedWantedBounty,
  ShipClassId,
  ShipInput,
  ShipKind,
  ShipState,
  TimePhase,
  TradeRouteDef,
  UpgradeKind,
  WantedBountyDef,
  WeatherKind,
  WorldEvent,
  WorldSnapshot,
  WorldState,
} from './types';
import {
  CABIN_DEFS,
  CANON_AI_FLEET,
  CAPTAIN_TITLE_BY_ID,
  type CanonAiShipDef,
  CREW_DEFS,
  ESCORT_DEFS,
  FIGUREHEAD_DEFS,
  KINGDOM_NAMES,
  LETTER_OF_MARQUE_COST,
  LETTERS_OF_MARQUE,
  MARKET_EVENT_POOL,
  MAX_ACTIVE_TRADE_ROUTES,
  MAX_ESCORTS,
  MAX_PORT_INVEST_LEVEL,
  OFFICER_DEFS,
  PORT_BY_ID,
  PORT_DONATE_COST,
  PORT_INVEST_DIVIDEND_PER_LV,
  PORT_INVEST_NOTORIETY_REWARD,
  PORT_INVEST_REP_REWARD,
  PORT_RUMORS,
  PORTS,
  QUEST_BY_ID,
  SEA_WONDERS,
  SECT_DONATE_COST,
  SECT_SKILLS,
  SHIP_CLASSES,
  STARTER_PORT_ID,
  STARTER_TREASURY,
  STORY_CHAIN_BY_ID,
  TRADE_GOODS,
  TRADE_ROUTE_BY_ID,
  TREASURE_MAP_COST,
  TREASURE_MAP_POOL,
  WANTED_BOUNTY_BY_ID,
  WANTED_BOUNTY_POOL,
  WHIRLPOOLS,
  WORLD_HALF_X,
  WORLD_HALF_Z,
  createDefaultKingdomRep,
  getAffinityTier,
  getKingdomRank,
  getNextPortInvestCost,
  getOfficerMartialProfile,
  getPortBuyPrice,
  getPortSellPrice,
  getSectAffinityTier,
  getTotalInvestLevels,
  portHasShipyard,
} from './worldData';
import {
  COAST_COLLISION_RADIUS,
  MAP_CELL_SIZE,
  gridToWorldX,
  gridToWorldZ,
  isLandWorld,
  resolveLandCollision,
} from './fantatopiaMap';

// Re-export world layout & starter constants for convenience
export { WORLD_HALF_X, WORLD_HALF_Z, STARTER_PORT_ID, STARTER_TREASURY };

// Core Fantatopia 60x50 simulation constants
export const WORLD_CLAMP_X = WORLD_HALF_X - 60;
export const WORLD_CLAMP_Z = WORLD_HALF_Z - 60;

export const SAIL_THROTTLE: readonly [number, number, number] = [0, 0.55, 1.0];
export const SPEED_PER_SAIL_LVL = 7.5;
export const WIND_MULT_MIN = 0.48;
export const WIND_MULT_PEAK = 1.35;
export const TURN_RATE_FURLED = 0.72;
export const TURN_RATE_BATTLE = 1.45;
export const TURN_RATE_FULL = 0.95;

export const HP_PER_HULL_LVL = 35;
export const BASE_CANNON_DMG = 16;
export const DMG_PER_CANNON_LVL = 4;
export const RELOAD_BASE = 3.2;
export const RELOAD_STEP = 0.22;
export const RELOAD_MIN = 2.1;
export const BALL_SPEED = 155;
export const BALL_GRAVITY = 42;

export const CHAIN_SHOT_DAMAGE_MULT = 0.78;
export const CHAIN_SHOT_CRIPPLE_SEC = 4.5;
export const CHAIN_SHOT_SLOW_MULT = 0.6;
export const FIRE_SHOT_DAMAGE_MULT = 0.88;
export const FIRE_SHOT_BURN_SEC = 5.0;
export const FIRE_SHOT_DPS = 8;

export const LONG_SHOT_RANGE = 520;
export const LONG_SHOT_COOLDOWN = 6.5;
export const BOARDING_RANGE = 115;
export const BOARDING_COOLDOWN = 8.0;
export const PORT_OCCUPY_DURATION_SEC = 300;
export const PORT_CAPTURE_SILVER_REWARD = 250;
export const PORT_CAPTURE_NOTORIETY_REWARD = 50;
export const PORT_BATTERY_RANGE = 420;

export const BRACE_COOLDOWN = 10.0;
export const BRACE_DURATION = 2.5;
export const BRACE_HEAL_RATIO = 0.15;
export const TAVERN_FEAST_COST = 35;
export const TAVERN_FEAST_DURATION_SEC = 180;
export const TAVERN_FEAST_HEAL_HP = 25;
export const SUPPLY_GATHER_COOLDOWN = 40;
export const INSURANCE_COST = 50;
export const INSURANCE_DURATION_MS = 10 * 60 * 1000;
export const INSURANCE_MAX_DURATION_MS = 30 * 60 * 1000;
export const HUMAN_RESPAWN_TIME = 4.0;
export const AI_RESPAWN_TIME = 7.0;

export const MAX_FLOTSAM_CHESTS = 48;
export const MIN_RELIC_CHESTS = 5;
export const CHEST_PICKUP_RADIUS = 19;
export const HARBOR_REPAIR_RATE = 15;
export const UPGRADE_MAX_LEVEL = 5;
export const UPGRADE_BASE_COST = 100;

export const MAX_OFFICER_STARS = 3;
export const OFFICER_GIFT_COST = 60;
export const OFFICER_GIFT_BOND_GAIN = 20;
export const OFFICER_SPAR_BOND_GAIN = 12;
export const OFFICER_SLOTS: readonly OfficerSlotId[] = ['navigator', 'gunner', 'quartermaster'];

const OFFICER_SLOT_LABELS: Record<OfficerSlotId, LocalizedText> = {
  navigator: { 'zh-TW': '領航席', 'zh-CN': '领航席', en: 'Navigator Post' },
  gunner: { 'zh-TW': '砲術席', 'zh-CN': '炮术席', en: 'Gunner Post' },
  quartermaster: { 'zh-TW': '商務席', 'zh-CN': '商务席', en: 'Quartermaster Post' },
};

export const SHIP_RADIUS = 10;
export const SHIP_HIT_RADIUS = 12;

const CHEST_SPAWN_HALF_X = WORLD_HALF_X - 360;
const CHEST_SPAWN_HALF_Z = WORLD_HALF_Z - 360;
const DEMON_MIN_PATROL_Z = gridToWorldZ(14);
const DEMON_MAX_WAYPOINT_Z = gridToWorldZ(13);
const DEMON_BOSS_HOME_X = gridToWorldX(28);
const DEMON_BOSS_HOME_Z = gridToWorldZ(6);
export const DEMON_BOSS_ID = 'boss-demon-dreadnought';
const SEA_SERPENT_HOME_X = gridToWorldX(14);
const SEA_SERPENT_HOME_Z = gridToWorldZ(27);
export const SEA_SERPENT_ID = 'boss-sea-serpent';
export const MAX_ACTIVE_WANTED_LORDS = 2;
export const WANTED_RESPAWN_DELAY_SEC = 90;

const WEATHER_WEIGHTS: readonly { kind: WeatherKind; weight: number }[] = [
  { kind: 'clear', weight: 3 },
  { kind: 'monsoon', weight: 3 },
  { kind: 'storm', weight: 2 },
  { kind: 'frost_mist', weight: 2 },
];

const WEATHER_ANNOUNCEMENTS: Record<WeatherKind, LocalizedText> = {
  clear: {
    'zh-TW': '萬洋雲散天晴，海面湛藍如鏡。',
    'zh-CN': '万洋云散天晴，海面湛蓝如镜。',
    en: 'Skies clear across the Myriad Sea — calm azure waters ahead.',
  },
  monsoon: {
    'zh-TW': '季風驟起！滿帆順風航速大增！',
    'zh-CN': '季风骤起！满帆顺风航速大增！',
    en: 'Monsoon winds surge! Full sails gain brisk tailwind speed!',
  },
  storm: {
    'zh-TW': '黑潮暴雷來襲！浪濤翻湧，諸艦小心掌舵！',
    'zh-CN': '黑潮暴雷来袭！浪涛翻涌，诸舰小心掌舵！',
    en: 'Blacktide storm rolls in! Heavy swells and lightning across the sea!',
  },
  frost_mist: {
    'zh-TW': '北溟寒霧南下，海面籠罩冰嵐，航速略減。',
    'zh-CN': '北溟寒雾南下，海面笼罩冰岚，航速略减。',
    en: 'Northern Frost Mist drifts south — icy haze slows vessel headway.',
  },
};

const AI_FLEET_BY_ID: Map<string, CanonAiShipDef> = new Map(
  CANON_AI_FLEET.map((def) => [def.id, def]),
);

export interface SimCallbacks {
  onCargoBanked?: (ship: ShipState, goldBanked: number, notorietyGain: number) => void;
  onShipSunk?: (attacker: ShipState | null, victim: ShipState, bounty: number) => void;
  onCaptainStateChanged?: (ship: ShipState) => void;
}

export interface PortActionResult {
  ok: boolean;
  error?: string;
  messageI18n?: LocalizedText;
  event?: WorldEvent;
}

export interface CreateShipOptions {
  id: string;
  uid?: string | null;
  name: string;
  kind?: ShipKind;
  shipClass?: ShipClassId;
  kingdom?: KingdomId;
  color: string;
  x?: number;
  z?: number;
  heading?: number;
  treasuryGold?: number;
  notoriety?: number;
  shipsSunk?: number;
  hullUpgrade?: number;
  cannonUpgrade?: number;
  sailUpgrade?: number;
  cargoItems?: Record<string, number>;
  crew?: CrewId[];
  recruitedOfficers?: OfficerId[];
  activeOfficerId?: OfficerId | null;
  officerDeck?: Partial<OfficerDeck>;
  officerStars?: Record<string, number>;
  officerBonds?: Record<string, number>;
  ownedFigureheads?: FigureheadId[];
  activeFigureheadId?: FigureheadId | null;
  shipCabins?: CabinId[];
  cabinOfficers?: (OfficerId | null)[];
  escorts?: EscortKind[];
  formation?: FleetFormation;
  sectSkill?: SectSkillId | null;
  learnedSkills?: SectSkillId[];
  discoveries?: string[];
  activeQuestId?: string | null;
  questProgress?: number;
  completedQuests?: string[];
  visitedEvents?: string[];
  demonCores?: number;
  kingdomRep?: Partial<Record<KingdomId, number>>;
  portAffinity?: Record<string, number>;
  sectAffinity?: Partial<Record<SectSkillId, number>>;
  kingdomAffinity?: Partial<Record<KingdomId, number>>;
  storyProgress?: Record<string, number>;
  portInvestments?: Record<string, number>;
  activeTreasureMap?: ActiveTreasureMap | null;
  treasuresFound?: number;
  claimedTitles?: string[];
  activeTitleId?: string | null;
  supplies?: number;
  bankSilver?: number;
  insuranceUntil?: number;
  marqueKingdom?: MarqueKingdomId | null;
}

// ---------------------------------------------------------------------------
// Pure Math, Economy & Geometry Helpers
// ---------------------------------------------------------------------------

function trilingual(zhTW: string, zhCN: string, en: string): LocalizedText {
  return { 'zh-TW': zhTW, 'zh-CN': zhCN, en };
}

export function clampNumber(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function normalizeAngle(rad: number): number {
  let a = rad % (Math.PI * 2);
  if (a > Math.PI) a -= Math.PI * 2;
  if (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function getTimePhase(timeOfDay: number): TimePhase {
  const t = ((timeOfDay % 1) + 1) % 1;
  if (t >= 0 && t < 0.14) return 'dawn';
  if (t >= 0.14 && t < 0.56) return 'day';
  if (t >= 0.56 && t < 0.7) return 'dusk';
  return 'night';
}

function pickNextWeather(current: WeatherKind): WeatherKind {
  const candidates = WEATHER_WEIGHTS.filter((w) => w.kind !== current);
  const totalWeight = candidates.reduce((acc, w) => acc + w.weight, 0);
  let r = Math.random() * totalWeight;
  for (const c of candidates) {
    r -= c.weight;
    if (r <= 0) return c.kind;
  }
  return candidates[0].kind;
}

export function rollTreasureMap(excludeId?: string): ActiveTreasureMap {
  const pool = excludeId
    ? TREASURE_MAP_POOL.filter((t) => t.id !== excludeId)
    : TREASURE_MAP_POOL;
  const candidates = pool.length > 0 ? pool : TREASURE_MAP_POOL;
  const rarityWeight = (r: ActiveTreasureMap['rarity']): number =>
    r === 'rare' ? 5 : r === 'epic' ? 3 : 2;
  const totalWeight = candidates.reduce((acc, t) => acc + rarityWeight(t.rarity), 0);
  let r = Math.random() * totalWeight;
  let picked = candidates[0];
  for (const t of candidates) {
    r -= rarityWeight(t.rarity);
    if (r <= 0) {
      picked = t;
      break;
    }
  }
  return {
    id: picked.id,
    rarity: picked.rarity,
    name: picked.name,
    clue: picked.clue,
    x: picked.x,
    z: picked.z,
    rewardSilver: picked.rewardSilver,
    rewardNotoriety: picked.rewardNotoriety,
    rewardDemonCores: picked.rewardDemonCores ?? 0,
  };
}

/**
 * Forward = (sin(heading), 0, cos(heading))
 * Wind travels toward (sin(windAngle), 0, cos(windAngle))
 * Peak speed (1.35x) at broad/beam reach (95 deg off wind),
 * downwind (0 deg) = 1.18x, dead into wind (180 deg) = 0.48x.
 */
export function computeWindMultiplier(heading: number, windAngle: number): number {
  const diff = Math.abs(normalizeAngle(heading - windAngle)); // 0..PI
  const deg = (diff * 180) / Math.PI;
  if (deg <= 95) {
    const t = deg / 95;
    return 1.18 + (WIND_MULT_PEAK - 1.18) * Math.sin(t * (Math.PI / 2));
  }
  const t = (deg - 95) / 85;
  const smooth = t * t * (3 - 2 * t);
  return WIND_MULT_PEAK - (WIND_MULT_PEAK - WIND_MULT_MIN) * smooth;
}

export function forwardVector(heading: number): { x: number; z: number } {
  return { x: Math.sin(heading), z: Math.cos(heading) };
}

export function starboardVector(heading: number): { x: number; z: number } {
  // forward x (0, 1, 0) = (-cos h, 0, sin h)
  return { x: -Math.cos(heading), z: Math.sin(heading) };
}

export function portVector(heading: number): { x: number; z: number } {
  return { x: Math.cos(heading), z: -Math.sin(heading) };
}

export function createEmptyInput(): ShipInput {
  return {
    rudder: 0,
    sailStepDelta: 0,
    firePort: false,
    fireStarboard: false,
    fireAuto: false,
    brace: false,
    useSkill: false,
    fireLongShot: false,
    boardNearest: false,
  };
}

export function applyShipInput(ship: ShipState, input: Partial<ShipInput>): void {
  if (typeof input.rudder === 'number' && Number.isFinite(input.rudder)) {
    ship.input.rudder = clampNumber(input.rudder, -1, 1);
  }
  if (typeof input.sailStepDelta === 'number' && input.sailStepDelta !== 0) {
    ship.input.sailStepDelta = input.sailStepDelta > 0 ? 1 : -1;
  }
  if (input.sailLevelTarget === 0 || input.sailLevelTarget === 1 || input.sailLevelTarget === 2) {
    ship.input.sailLevelTarget = input.sailLevelTarget;
  }
  if (input.firePort === true) ship.input.firePort = true;
  if (input.fireStarboard === true) ship.input.fireStarboard = true;
  if (input.fireAuto === true) ship.input.fireAuto = true;
  if (input.fireLongShot === true) ship.input.fireLongShot = true;
  if (input.boardNearest === true) ship.input.boardNearest = true;
  if (input.brace === true) ship.input.brace = true;
  if (input.useSkill === true) ship.input.useSkill = true;
  if (input.ammoType === 'round' || input.ammoType === 'chain' || input.ammoType === 'fire') {
    ship.ammoType = input.ammoType;
    ship.input.ammoType = input.ammoType;
  }
}

export function cargoUsedCount(cargoItems: Record<string, number>): number {
  let total = 0;
  for (const qty of Object.values(cargoItems)) {
    if (Number.isFinite(qty) && qty > 0) {
      total += qty;
    }
  }
  return total;
}

export function getActiveOfficer(
  ship: Pick<ShipState, 'activeOfficerId'>,
): OfficerDef | null {
  if (!ship.activeOfficerId) return null;
  return OFFICER_DEFS[ship.activeOfficerId] ?? null;
}

export function getOfficerStarMultiplier(stars: number): number {
  if (stars >= MAX_OFFICER_STARS) return 1.55;
  if (stars === 2) return 1.25;
  return 1.0;
}

export function getOfficerBondTier(bond: number): {
  tier: number;
  perkMult: number;
  martialMult: number;
  label: LocalizedText;
} {
  const b = Number.isFinite(bond) ? Math.max(0, bond) : 0;
  if (b >= 100) {
    return {
      tier: 4,
      perkMult: 1.2,
      martialMult: 1.16,
      label: trilingual('同舟共濟', '同舟共济', 'Sworn Kin'),
    };
  }
  if (b >= 75) {
    return {
      tier: 3,
      perkMult: 1.15,
      martialMult: 1.12,
      label: trilingual('生死之交', '生死之交', 'Blood-Sworn'),
    };
  }
  if (b >= 45) {
    return {
      tier: 2,
      perkMult: 1.1,
      martialMult: 1.08,
      label: trilingual('知己', '知己', 'Confidant'),
    };
  }
  if (b >= 20) {
    return {
      tier: 1,
      perkMult: 1.05,
      martialMult: 1.04,
      label: trilingual('袍澤', '袍泽', 'Comrade'),
    };
  }
  return {
    tier: 0,
    perkMult: 1.0,
    martialMult: 1.0,
    label: trilingual('初識', '初识', 'Acquaintance'),
  };
}

export function getOfficerPromoteCost(
  officer: OfficerDef,
  currentStars: number,
): { silver: number; cores: number } | null {
  if (currentStars >= MAX_OFFICER_STARS) return null;
  if (currentStars <= 1) {
    return { silver: Math.round(officer.cost * 0.75), cores: 0 };
  }
  return {
    silver: Math.round(officer.cost * 1.4),
    cores: officer.rarity === 'super' || officer.rarity === 'legendary' ? 1 : 0,
  };
}

export interface CombinedOfficerBonuses {
  speedBonus: number;
  cannonDmgBonus: number;
  bossDmgBonus: number;
  reloadBonus: number;
  skillCdBonus: number;
  braceHealBonus: number;
  dmgReduction: number;
  tradeSellBonus: number;
  holdBonus: number;
  plunderBonus: number;
}

function syncActiveOfficerId(deck: OfficerDeck): OfficerId | null {
  return deck.navigator ?? deck.gunner ?? deck.quartermaster ?? null;
}

export function getCombinedOfficerBonuses(
  ship: Partial<
    Pick<ShipState | SerializedShip, 'officerDeck' | 'activeOfficerId' | 'officerStars' | 'officerBonds'>
  >,
): CombinedOfficerBonuses {
  const totals: CombinedOfficerBonuses = {
    speedBonus: 0,
    cannonDmgBonus: 0,
    bossDmgBonus: 0,
    reloadBonus: 0,
    skillCdBonus: 0,
    braceHealBonus: 0,
    dmgReduction: 0,
    tradeSellBonus: 0,
    holdBonus: 0,
    plunderBonus: 0,
  };

  const seen = new Set<OfficerId>();
  const ids: OfficerId[] = [];
  if (ship.officerDeck) {
    for (const slot of OFFICER_SLOTS) {
      const id = ship.officerDeck[slot];
      if (id && !seen.has(id)) {
        seen.add(id);
        ids.push(id);
      }
    }
  }
  if (ids.length === 0 && ship.activeOfficerId && !seen.has(ship.activeOfficerId)) {
    seen.add(ship.activeOfficerId);
    ids.push(ship.activeOfficerId);
  }

  let rawHoldBonus = 0;
  for (const id of ids) {
    const def = OFFICER_DEFS[id];
    if (!def) continue;
    const stars = clampNumber(Math.floor(ship.officerStars?.[id] ?? 1), 1, MAX_OFFICER_STARS);
    const bondTier = getOfficerBondTier(ship.officerBonds?.[id] ?? 0);
    const mult = getOfficerStarMultiplier(stars) * bondTier.perkMult;
    if (def.speedBonus) totals.speedBonus += def.speedBonus * mult;
    if (def.cannonDmgBonus) totals.cannonDmgBonus += def.cannonDmgBonus * mult;
    if (def.bossDmgBonus) totals.bossDmgBonus += def.bossDmgBonus * mult;
    if (def.reloadBonus) totals.reloadBonus += def.reloadBonus * mult;
    if (def.skillCdBonus) totals.skillCdBonus += def.skillCdBonus * mult;
    if (def.braceHealBonus) totals.braceHealBonus += def.braceHealBonus * mult;
    if (def.dmgReduction) totals.dmgReduction += def.dmgReduction * mult;
    if (def.tradeSellBonus) totals.tradeSellBonus += def.tradeSellBonus * mult;
    if (def.holdBonus) rawHoldBonus += def.holdBonus * mult;
    if (def.plunderBonus) totals.plunderBonus += def.plunderBonus * mult;
  }

  totals.holdBonus = Math.round(rawHoldBonus);
  return totals;
}

export interface OfficerUnlockStatus {
  unlocked: boolean;
  current: number;
  target: number;
}

const SEA_WONDER_ID_SET = new Set(SEA_WONDERS.map((w) => w.id));

export function checkOfficerUnlock(
  ship: Pick<
    ShipState | SerializedShip,
    | 'completedQuests'
    | 'storyProgress'
    | 'shipsSunk'
    | 'discoveries'
    | 'treasuresFound'
    | 'kingdomRep'
    | 'portInvestments'
    | 'demonCores'
    | 'notoriety'
  >,
  officer: OfficerDef,
): OfficerUnlockStatus {
  const req = officer.unlockReq;
  if (!req) {
    return { unlocked: true, current: 1, target: 1 };
  }
  switch (req.kind) {
    case 'quest_done': {
      const done = (ship.completedQuests ?? []).includes(req.questId);
      return { unlocked: done, current: done ? 1 : 0, target: 1 };
    }
    case 'story_done': {
      const chain = STORY_CHAIN_BY_ID[req.storyId];
      const stage = ship.storyProgress?.[req.storyId] ?? 0;
      const target = chain?.chapters.length ?? 3;
      return { unlocked: stage >= target, current: stage, target };
    }
    case 'sunk_min': {
      const current = Math.max(0, Math.floor(ship.shipsSunk ?? 0));
      return { unlocked: current >= req.count, current, target: req.count };
    }
    case 'wonders_min': {
      const current = (ship.discoveries ?? []).filter((id) => SEA_WONDER_ID_SET.has(id)).length;
      return { unlocked: current >= req.count, current, target: req.count };
    }
    case 'treasures_min': {
      const current = Math.max(0, Math.floor(ship.treasuresFound ?? 0));
      return { unlocked: current >= req.count, current, target: req.count };
    }
    case 'kingdom_rep': {
      const current = Math.floor(ship.kingdomRep?.[req.kingdom] ?? 0);
      return { unlocked: current >= req.minRep, current, target: req.minRep };
    }
    case 'port_invest': {
      const current = Math.max(0, Math.floor(ship.portInvestments?.[req.portId] ?? 0));
      return { unlocked: current >= req.minLevel, current, target: req.minLevel };
    }
    case 'total_invest': {
      const current = getTotalInvestLevels(ship.portInvestments);
      return { unlocked: current >= req.minLevels, current, target: req.minLevels };
    }
    case 'demon_cores_min': {
      const current = Math.max(0, Math.floor(ship.demonCores ?? 0));
      return { unlocked: current >= req.count, current, target: req.count };
    }
    case 'notoriety_min': {
      const current = Math.floor(ship.notoriety ?? 0);
      return { unlocked: current >= req.count, current, target: req.count };
    }
  }
}

export function checkTitleUnlocked(
  ship: Pick<
    ShipState | SerializedShip,
    | 'treasuryGold'
    | 'convoysCompleted'
    | 'portInvestments'
    | 'discoveries'
    | 'treasuresFound'
    | 'recruitedOfficers'
    | 'escorts'
    | 'shipsSunk'
    | 'notoriety'
    | 'sectAffinity'
    | 'demonCores'
    | 'claimedTitles'
    | 'visitedEvents'
  >,
  def: CaptainTitleDef,
): { unlocked: boolean; current: number; target: number } {
  const target = def.reqTarget;
  switch (def.reqKind) {
    case 'ports_visited': {
      const current = Math.max(1, (ship.visitedEvents ?? []).length);
      return { unlocked: current >= target, current, target };
    }
    case 'treasury_or_convoy': {
      const treasury = Math.max(0, Math.floor(ship.treasuryGold ?? 0));
      const convoys = Math.max(0, Math.floor(ship.convoysCompleted ?? 0));
      const unlocked = treasury >= target || convoys >= 1;
      return { unlocked, current: unlocked ? Math.max(treasury, target) : treasury, target };
    }
    case 'total_invest': {
      const current = getTotalInvestLevels(ship.portInvestments);
      return { unlocked: current >= target, current, target };
    }
    case 'wonders_min': {
      const current = (ship.discoveries ?? []).filter((id) => SEA_WONDER_ID_SET.has(id)).length;
      return { unlocked: current >= target, current, target };
    }
    case 'treasures_min': {
      const current = Math.max(0, Math.floor(ship.treasuresFound ?? 0));
      return { unlocked: current >= target, current, target };
    }
    case 'officers_min': {
      const current = (ship.recruitedOfficers ?? []).length;
      return { unlocked: current >= target, current, target };
    }
    case 'escorts_min': {
      const current = (ship.escorts ?? []).length;
      return { unlocked: current >= target, current, target };
    }
    case 'sunk_min': {
      const current = Math.max(0, Math.floor(ship.shipsSunk ?? 0));
      return { unlocked: current >= target, current, target };
    }
    case 'notoriety_min': {
      const current = Math.max(0, Math.floor(ship.notoriety ?? 0));
      return { unlocked: current >= target, current, target };
    }
    case 'sect_affinity_min': {
      const vals = Object.values(ship.sectAffinity ?? {}).filter(
        (v): v is number => typeof v === 'number' && Number.isFinite(v),
      );
      const current = vals.length > 0 ? Math.max(0, Math.floor(Math.max(...vals))) : 0;
      return { unlocked: current >= target, current, target };
    }
    case 'demon_cores_min': {
      const current = Math.max(0, Math.floor(ship.demonCores ?? 0));
      return { unlocked: current >= target, current, target };
    }
    case 'titles_min': {
      const current = (ship.claimedTitles ?? []).filter((id) => id !== def.id).length;
      return { unlocked: current >= target, current, target };
    }
  }
}

export function getActiveFigurehead(
  ship: Pick<ShipState, 'activeFigureheadId'>,
): FigureheadDef | null {
  if (!ship.activeFigureheadId) return null;
  return FIGUREHEAD_DEFS[ship.activeFigureheadId] ?? null;
}

export interface CombinedCabinBonuses {
  cargoBonus: number;
  cannonDmgBonus: number;
  reloadBonus: number;
  crewCapBonus: number;
  plunderBonus: number;
  maxHpBonus: number;
  dmgReduction: number;
  regenPerSec: number;
  braceHealBonus: number;
  speedBonus: number;
  skillCdBonus: number;
}

export function getCombinedCabinBonuses(
  cabins?: CabinId[],
  cabinOfficers?: (OfficerId | null)[],
  officerStars?: Record<string, number>,
): CombinedCabinBonuses {
  const totals: CombinedCabinBonuses = {
    cargoBonus: 0,
    cannonDmgBonus: 0,
    reloadBonus: 0,
    crewCapBonus: 0,
    plunderBonus: 0,
    maxHpBonus: 0,
    dmgReduction: 0,
    regenPerSec: 0,
    braceHealBonus: 0,
    speedBonus: 0,
    skillCdBonus: 0,
  };
  if (!cabins || cabins.length === 0) return totals;
  let rawCargo = 0;
  let rawCrewCap = 0;
  let rawMaxHp = 0;
  for (let i = 0; i < cabins.length; i++) {
    const id = cabins[i];
    const def = CABIN_DEFS[id];
    if (!def) continue;
    const assignedOfficerId = cabinOfficers?.[i] ?? null;
    let mult = 1;
    if (assignedOfficerId && OFFICER_DEFS[assignedOfficerId]) {
      const stars = clampNumber(
        Math.floor(officerStars?.[assignedOfficerId] ?? 1),
        1,
        MAX_OFFICER_STARS,
      );
      mult = 1.5 + (stars - 1) * 0.15;
    }
    if (def.cargoBonus) rawCargo += def.cargoBonus * mult;
    if (def.cannonDmgBonus) totals.cannonDmgBonus += def.cannonDmgBonus * mult;
    if (def.reloadBonus) totals.reloadBonus += def.reloadBonus * mult;
    if (def.crewCapBonus) rawCrewCap += def.crewCapBonus * mult;
    if (def.plunderBonus) totals.plunderBonus += def.plunderBonus * mult;
    if (def.maxHpBonus) rawMaxHp += def.maxHpBonus * mult;
    if (def.dmgReduction) totals.dmgReduction += def.dmgReduction * mult;
    if (def.regenPerSec) totals.regenPerSec += def.regenPerSec * mult;
    if (def.braceHealBonus) totals.braceHealBonus += def.braceHealBonus * mult;
    if (def.speedBonus) totals.speedBonus += def.speedBonus * mult;
    if (def.skillCdBonus) totals.skillCdBonus += def.skillCdBonus * mult;
  }
  totals.cargoBonus = Math.round(rawCargo);
  totals.crewCapBonus = Math.round(rawCrewCap);
  totals.maxHpBonus = Math.round(rawMaxHp);
  return totals;
}

export function getShipCrewCap(
  ship: Pick<ShipState | SerializedShip, 'shipClass' | 'shipCabins'> &
    Partial<Pick<ShipState | SerializedShip, 'cabinOfficers' | 'officerStars'>>,
): number {
  return (
    SHIP_CLASSES[ship.shipClass].crewCap +
    getCombinedCabinBonuses(ship.shipCabins, ship.cabinOfficers, ship.officerStars).crewCapBonus
  );
}

export function getShipMaxSupplies(
  ship: Pick<ShipState | SerializedShip, 'shipClass' | 'shipCabins'>,
): number {
  const cabinBonus = (ship.shipCabins ?? []).reduce(
    (acc, id) => acc + (id === 'crew_quarters' || id === 'cargo_hold' ? 10 : 0),
    0,
  );
  const cargoScale = (SHIP_CLASSES[ship.shipClass]?.cargoCap ?? 40) * 0.25;
  return Math.round(100 + cabinBonus + cargoScale);
}

export interface CombinedEscortBonuses {
  cargoBonus: number;
  speedBonus: number;
  maxHpBonus: number;
  dmgReduction: number;
}

export function getCombinedEscortBonuses(escorts?: EscortKind[]): CombinedEscortBonuses {
  const totals: CombinedEscortBonuses = {
    cargoBonus: 0,
    speedBonus: 0,
    maxHpBonus: 0,
    dmgReduction: 0,
  };
  if (!escorts || escorts.length === 0) return totals;
  for (const e of escorts) {
    const def = ESCORT_DEFS[e];
    if (!def) continue;
    totals.cargoBonus += def.cargoBonus;
    if (def.speedBonus) totals.speedBonus += def.speedBonus;
    if (def.maxHpBonus) totals.maxHpBonus += def.maxHpBonus;
    if (def.dmgReduction) totals.dmgReduction += def.dmgReduction;
  }
  return totals;
}

export function cargoCapForShip(
  shipClass: ShipClassId,
  escorts: EscortKind[] = [],
  activeOfficerId: OfficerId | null = null,
  officerDeck?: OfficerDeck,
  officerStars?: Record<string, number>,
  shipCabins?: CabinId[],
  cabinOfficers?: (OfficerId | null)[],
  officerBonds?: Record<string, number>,
): number {
  const base = SHIP_CLASSES[shipClass].cargoCap;
  let bonus = getCombinedEscortBonuses(escorts).cargoBonus;
  const officerBonuses = getCombinedOfficerBonuses({
    officerDeck,
    activeOfficerId,
    officerStars,
    officerBonds,
  });
  bonus += officerBonuses.holdBonus;
  bonus += getCombinedCabinBonuses(shipCabins, cabinOfficers, officerStars).cargoBonus;
  return base + bonus;
}

export function getShipCargoCapacity(
  ship: Pick<ShipState, 'shipClass' | 'escorts' | 'activeOfficerId'> &
    Partial<
      Pick<ShipState, 'officerDeck' | 'officerStars' | 'officerBonds' | 'shipCabins' | 'cabinOfficers'>
    >,
): number {
  return cargoCapForShip(
    ship.shipClass,
    ship.escorts,
    ship.activeOfficerId,
    ship.officerDeck,
    ship.officerStars,
    ship.shipCabins,
    ship.cabinOfficers,
    ship.officerBonds,
  );
}

export function getMarqueBonuses(
  ship: Pick<ShipState, 'marqueKingdom'> | { marqueKingdom?: MarqueKingdomId | null },
): LetterOfMarqueDef | null {
  const k = ship.marqueKingdom;
  if (!k) return null;
  return LETTERS_OF_MARQUE[k] ?? null;
}

function isMarqueKingdom(kingdom: KingdomId): kingdom is MarqueKingdomId {
  return Object.prototype.hasOwnProperty.call(LETTERS_OF_MARQUE, kingdom);
}

export function maxHpForShip(
  shipClass: ShipClassId,
  hullUpgrade: number,
  activeFigureheadId: FigureheadId | null = null,
  shipCabins?: CabinId[],
  cabinOfficers?: (OfficerId | null)[],
  officerStars?: Record<string, number>,
  escorts?: EscortKind[],
  marqueKingdom: MarqueKingdomId | null = null,
): number {
  const fhBonus = activeFigureheadId
    ? (FIGUREHEAD_DEFS[activeFigureheadId]?.maxHpBonus ?? 0)
    : 0;
  const cabinBonus = getCombinedCabinBonuses(shipCabins, cabinOfficers, officerStars).maxHpBonus;
  const escortBonus = getCombinedEscortBonuses(escorts).maxHpBonus;
  const base =
    SHIP_CLASSES[shipClass].maxHp +
    (Math.max(1, hullUpgrade) - 1) * HP_PER_HULL_LVL +
    fhBonus +
    cabinBonus +
    escortBonus;
  const marqueBonus = marqueKingdom ? (LETTERS_OF_MARQUE[marqueKingdom]?.maxHpBonus ?? 0) : 0;
  return marqueBonus > 0 ? Math.round(base * (1 + marqueBonus)) : base;
}

export function maxHpForLevel(hullUpgrade: number, shipClass: ShipClassId = 'skiff'): number {
  return maxHpForShip(shipClass, hullUpgrade);
}

export function cannonDamageForShip(
  ship: Pick<ShipState, 'cannonUpgrade' | 'crew'> & {
    activeOfficerId?: OfficerId | null;
    officerDeck?: OfficerDeck;
    officerStars?: Record<string, number>;
    activeFigureheadId?: FigureheadId | null;
    shipCabins?: CabinId[];
    cabinOfficers?: (OfficerId | null)[];
    marqueKingdom?: MarqueKingdomId | null;
  },
): number {
  const base = BASE_CANNON_DMG + (Math.max(1, ship.cannonUpgrade) - 1) * DMG_PER_CANNON_LVL;
  const veteranCount = ship.crew.filter((c) => c === 'veteran').length;
  const officerBonuses = getCombinedOfficerBonuses(ship);
  const figurehead = ship.activeFigureheadId
    ? FIGUREHEAD_DEFS[ship.activeFigureheadId]
    : undefined;
  const cabinBonuses = getCombinedCabinBonuses(ship.shipCabins, ship.cabinOfficers, ship.officerStars);
  const marqueBonus = getMarqueBonuses(ship)?.cannonDmgBonus ?? 0;
  const cannonBonus =
    officerBonuses.cannonDmgBonus +
    (figurehead?.cannonDmgBonus ?? 0) +
    cabinBonuses.cannonDmgBonus +
    marqueBonus;
  return Math.round(base * (1 + veteranCount * 0.18 + cannonBonus));
}

export function reloadTimeForLevel(cannonUpgrade: number): number {
  return Math.max(RELOAD_MIN, RELOAD_BASE - (Math.max(1, cannonUpgrade) - 1) * RELOAD_STEP);
}

export function upgradeCost(currentLevel: number): number {
  if (currentLevel >= UPGRADE_MAX_LEVEL) return 0;
  return UPGRADE_BASE_COST * Math.max(1, currentLevel);
}

export function repairHullCost(ship: { hp: number; maxHp: number }, freeRepair = false): number {
  if (ship.hp >= ship.maxHp || freeRepair) return 0;
  return Math.max(10, Math.ceil((ship.maxHp - ship.hp) * 0.45));
}

export function computeTradeRouteExpectedSilver(
  route: TradeRouteDef,
  ship: Pick<ShipState | SerializedShip, 'officerStars' | 'portInvestments'> & {
    marqueKingdom?: MarqueKingdomId | null;
  },
  officerId: OfficerId | null,
): number {
  let mult = 1;
  const off = officerId ? OFFICER_DEFS[officerId] : undefined;
  if (officerId && off) {
    const stars = clampNumber(
      Math.floor(ship.officerStars?.[officerId] ?? 1),
      1,
      MAX_OFFICER_STARS,
    );
    mult += 0.15 + (off.tradeSellBonus ?? 0) + (stars - 1) * 0.1;
  }
  const fromLv = clampNumber(
    Math.floor(ship.portInvestments?.[route.fromPortId] ?? 0),
    0,
    MAX_PORT_INVEST_LEVEL,
  );
  const toLv = clampNumber(
    Math.floor(ship.portInvestments?.[route.toPortId] ?? 0),
    0,
    MAX_PORT_INVEST_LEVEL,
  );
  mult += (fromLv + toLv) * 0.03;
  mult += getMarqueBonuses(ship)?.convoyPayoutBonus ?? 0;
  return Math.round(route.baseRewardSilver * mult);
}

function veteranMultiplier(ship: Pick<ShipState, 'crew'>): number {
  return 1 + ship.crew.filter((c) => c === 'veteran').length * 0.18;
}

function plunderMultiplier(
  ship: Pick<ShipState, 'crew'> & {
    activeOfficerId?: OfficerId | null;
    officerDeck?: OfficerDeck;
    officerStars?: Record<string, number>;
    activeFigureheadId?: FigureheadId | null;
    shipCabins?: CabinId[];
    cabinOfficers?: (OfficerId | null)[];
    marqueKingdom?: MarqueKingdomId | null;
  },
): number {
  const officerPlunder = getCombinedOfficerBonuses(ship).plunderBonus;
  const figureheadPlunder =
    (ship.activeFigureheadId ? FIGUREHEAD_DEFS[ship.activeFigureheadId]?.plunderBonus : 0) ?? 0;
  const cabinPlunder = getCombinedCabinBonuses(
    ship.shipCabins,
    ship.cabinOfficers,
    ship.officerStars,
  ).plunderBonus;
  const marquePlunder = getMarqueBonuses(ship)?.plunderBonus ?? 0;
  return (
    1 +
    ship.crew.filter((c) => c === 'pcrew').length * 0.25 +
    officerPlunder +
    figureheadPlunder +
    cabinPlunder +
    marquePlunder
  );
}

function sailorSpeedMultiplier(ship: Pick<ShipState, 'crew'>): number {
  return 1 + ship.crew.filter((c) => c === 'sailor').length * 0.08;
}

export function getFormationModifiers(formation: FleetFormation): {
  speedMult: number;
  dmgMult: number;
  incomingDmgReduction: number;
} {
  switch (formation) {
    case 'wedge':
      return { speedMult: 0.92, dmgMult: 1.15, incomingDmgReduction: 0 };
    case 'crane':
      return { speedMult: 0.94, dmgMult: 1.0, incomingDmgReduction: 0.15 };
    case 'line':
    default:
      return { speedMult: 1.12, dmgMult: 1.0, incomingDmgReduction: 0 };
  }
}

function damageReductionForShip(
  ship: Pick<ShipState, 'shipClass' | 'crew' | 'braceTimer' | 'formation'> & {
    activeOfficerId?: OfficerId | null;
    officerDeck?: OfficerDeck;
    officerStars?: Record<string, number>;
    activeFigureheadId?: FigureheadId | null;
    shipCabins?: CabinId[];
    cabinOfficers?: (OfficerId | null)[];
    escorts?: EscortKind[];
  },
): number {
  const classRed = SHIP_CLASSES[ship.shipClass].dmgReduction;
  const formRed = getFormationModifiers(ship.formation).incomingDmgReduction;
  const guardRed = ship.crew.filter((c) => c === 'guard').length * 0.12;
  const officerRed = getCombinedOfficerBonuses(ship).dmgReduction;
  const figureheadRed =
    (ship.activeFigureheadId ? FIGUREHEAD_DEFS[ship.activeFigureheadId]?.dmgReduction : 0) ?? 0;
  const cabinRed = getCombinedCabinBonuses(
    ship.shipCabins,
    ship.cabinOfficers,
    ship.officerStars,
  ).dmgReduction;
  const escortRed = getCombinedEscortBonuses(ship.escorts).dmgReduction;
  const braceRed = ship.braceTimer > 0 ? 0.35 : 0;
  return Math.min(
    0.68,
    classRed + formRed + guardRed + officerRed + figureheadRed + cabinRed + escortRed + braceRed,
  );
}

function isClearOfPorts(x: number, z: number, pad: number, ports: PortDef[]): boolean {
  for (const port of ports) {
    const dx = x - port.x;
    const dz = z - port.z;
    const minDist = port.radius + pad;
    if (dx * dx + dz * dz < minDist * minDist) return false;
  }
  return true;
}

function nudgeClearOfPorts(
  x: number,
  z: number,
  pad: number,
  ports: PortDef[],
): { x: number; z: number } {
  let rx = x;
  let rz = z;
  for (const port of ports) {
    const dx = rx - port.x;
    const dz = rz - port.z;
    const dist = Math.hypot(dx, dz);
    const minDist = port.radius + pad;
    if (dist < minDist) {
      const nx = dist > 0.001 ? dx / dist : 1;
      const nz = dist > 0.001 ? dz / dist : 0;
      rx = port.x + nx * minDist;
      rz = port.z + nz * minDist;
    }
  }
  return {
    x: clampNumber(rx, -WORLD_CLAMP_X, WORLD_CLAMP_X),
    z: clampNumber(rz, -WORLD_CLAMP_Z, WORLD_CLAMP_Z),
  };
}

function isInsideSafeHarbor(x: number, z: number, ports: PortDef[]): boolean {
  for (const port of ports) {
    if (!port.isSafeHarbor) continue;
    const dx = x - port.x;
    const dz = z - port.z;
    if (dx * dx + dz * dz <= port.harborRadius * port.harborRadius) {
      return true;
    }
  }
  return false;
}

function distSqPointToSegment2D(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): number {
  const abx = bx - ax;
  const abz = bz - az;
  const lenSq = abx * abx + abz * abz;
  if (lenSq <= 0.000001) {
    const dx = px - ax;
    const dz = pz - az;
    return dx * dx + dz * dz;
  }
  const t = clampNumber(((px - ax) * abx + (pz - az) * abz) / lenSq, 0, 1);
  const cx = ax + abx * t;
  const cz = az + abz * t;
  const dx = px - cx;
  const dz = pz - cz;
  return dx * dx + dz * dz;
}

export function findNearestDockablePort(
  x: number,
  z: number,
  ports: PortDef[] = PORTS,
): PortDef | null {
  let nearest: PortDef | null = null;
  let bestDistSq = Infinity;
  for (const port of ports) {
    if (port.isDiscoveryOnly) continue;
    const dx = x - port.x;
    const dz = z - port.z;
    const dSq = dx * dx + dz * dz;
    if (dSq <= port.harborRadius * port.harborRadius && dSq < bestDistSq) {
      bestDistSq = dSq;
      nearest = port;
    }
  }
  return nearest;
}

function findNearestPort(x: number, z: number, ports: PortDef[] = PORTS): PortDef | null {
  let nearest: PortDef | null = null;
  let bestDistSq = Infinity;
  for (const port of ports) {
    const dx = x - port.x;
    const dz = z - port.z;
    const dSq = dx * dx + dz * dz;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      nearest = port;
    }
  }
  return nearest;
}

export function findNearestWater(x: number, z: number): { x: number; z: number } {
  const cx = clampNumber(x, -WORLD_CLAMP_X, WORLD_CLAMP_X);
  const cz = clampNumber(z, -WORLD_CLAMP_Z, WORLD_CLAMP_Z);
  if (!isLandWorld(cx, cz)) {
    return { x: cx, z: cz };
  }

  const step = MAP_CELL_SIZE * 0.5;
  for (let ring = 1; ring <= 24; ring++) {
    const r = ring * step;
    const samples = Math.max(8, ring * 8);
    for (let i = 0; i < samples; i++) {
      const angle = (i / samples) * Math.PI * 2;
      const tx = clampNumber(cx + Math.cos(angle) * r, -WORLD_CLAMP_X, WORLD_CLAMP_X);
      const tz = clampNumber(cz + Math.sin(angle) * r, -WORLD_CLAMP_Z, WORLD_CLAMP_Z);
      if (!isLandWorld(tx, tz)) {
        return { x: tx, z: tz };
      }
    }
  }
  return { x: gridToWorldX(27), z: gridToWorldZ(23) };
}

export function findSpawnPointAtPort(
  portId = STARTER_PORT_ID,
  angleSeed?: number,
): { x: number; z: number; heading: number } {
  const port = PORT_BY_ID[portId] ?? PORT_BY_ID[STARTER_PORT_ID] ?? PORTS[0];
  const baseAngle = angleSeed ?? Math.random() * Math.PI * 2;
  const r = port.radius + 38;
  for (let attempt = 0; attempt < 12; attempt++) {
    const angle = normalizeAngle(baseAngle + (attempt * Math.PI) / 6);
    const sx = port.x + Math.sin(angle) * r;
    const sz = port.z + Math.cos(angle) * r;
    if (!isLandWorld(sx, sz) && !resolveLandCollision(sx, sz, COAST_COLLISION_RADIUS).collided) {
      return { x: sx, z: sz, heading: angle };
    }
  }
  const safe = findNearestWater(port.x, port.z);
  return { x: safe.x, z: safe.z, heading: baseAngle };
}

// ---------------------------------------------------------------------------
// World & Ship Creation
// ---------------------------------------------------------------------------

export function defaultSectAffinity(): Record<SectSkillId, number> {
  return {
    wealth_aura: 0,
    tiangong_volley: 0,
    shushan_thunder: 0,
    qimen_wind: 0,
    kagemoon_slash: 0,
    thunderbolt_blast: 0,
    blacktide_fury: 0,
  };
}

export function defaultKingdomAffinity(): Record<KingdomId, number> {
  return {
    republic: 0,
    shuntian: 0,
    moonrise: 0,
    changfeng: 0,
    coalition: 0,
    outlaw: 0,
  };
}

function adjustPortAffinity(ship: ShipState, portId: string, delta: number): number {
  const next = clampNumber(Math.round((ship.portAffinity[portId] ?? 0) + delta), -100, 100);
  ship.portAffinity[portId] = next;
  return next;
}

function adjustKingdomAffinity(ship: ShipState, kingdom: KingdomId, delta: number): number {
  const next = clampNumber(Math.round((ship.kingdomAffinity[kingdom] ?? 0) + delta), -100, 100);
  ship.kingdomAffinity[kingdom] = next;
  return next;
}

function adjustSectAffinity(ship: ShipState, skillId: SectSkillId, delta: number): number {
  const next = clampNumber(Math.round((ship.sectAffinity[skillId] ?? 0) + delta), 0, 100);
  ship.sectAffinity[skillId] = next;
  return next;
}

export function createShip(opts: CreateShipOptions): ShipState {
  const kind: ShipKind = opts.kind ?? 'player';
  const shipClass: ShipClassId =
    opts.shipClass && SHIP_CLASSES[opts.shipClass] ? opts.shipClass : 'skiff';
  const kingdom: KingdomId = opts.kingdom ?? 'republic';
  const spawn =
    opts.x !== undefined && opts.z !== undefined
      ? { x: opts.x, z: opts.z, heading: opts.heading ?? 0 }
      : findSpawnPointAtPort(STARTER_PORT_ID);

  const hullUpgrade = clampNumber(Math.floor(opts.hullUpgrade ?? 1), 1, UPGRADE_MAX_LEVEL);
  const cannonUpgrade = clampNumber(Math.floor(opts.cannonUpgrade ?? 1), 1, UPGRADE_MAX_LEVEL);
  const sailUpgrade = clampNumber(Math.floor(opts.sailUpgrade ?? 1), 1, UPGRADE_MAX_LEVEL);

  const classDef = SHIP_CLASSES[shipClass];
  const cargoItems: Record<string, number> = {};
  if (opts.cargoItems) {
    for (const [goodId, qty] of Object.entries(opts.cargoItems)) {
      if (Number.isFinite(qty) && qty > 0) {
        cargoItems[goodId] = Math.floor(qty);
      }
    }
  }

  const shipCabins: CabinId[] = (opts.shipCabins ?? [])
    .filter((id): id is CabinId => Boolean(id && CABIN_DEFS[id]))
    .slice(0, classDef.cabinSlots);
  const recruitedOfficers: OfficerId[] = [
    ...new Set(
      (opts.recruitedOfficers ?? []).filter((id): id is OfficerId => Boolean(id && OFFICER_DEFS[id])),
    ),
  ];
  const officerStars: Record<string, number> = {};
  for (const id of recruitedOfficers) {
    const rawStar = opts.officerStars?.[id];
    officerStars[id] =
      typeof rawStar === 'number' && Number.isFinite(rawStar)
        ? clampNumber(Math.floor(rawStar), 1, MAX_OFFICER_STARS)
        : 1;
  }
  const officerBonds: Record<string, number> = {};
  if (opts.officerBonds) {
    for (const [oid, rawBond] of Object.entries(opts.officerBonds)) {
      if (!OFFICER_DEFS[oid]) continue;
      const val = Math.floor(Number(rawBond));
      if (Number.isFinite(val)) {
        officerBonds[oid] = clampNumber(val, 0, 100);
      }
    }
  }
  const assignedCabinOfficers = new Set<OfficerId>();
  const cabinOfficers: (OfficerId | null)[] = shipCabins.map((_, idx) => {
    const candidate = opts.cabinOfficers?.[idx] ?? null;
    if (
      candidate &&
      OFFICER_DEFS[candidate] &&
      recruitedOfficers.includes(candidate) &&
      !assignedCabinOfficers.has(candidate)
    ) {
      assignedCabinOfficers.add(candidate);
      return candidate;
    }
    return null;
  });
  const crewCap = getShipCrewCap({ shipClass, shipCabins, cabinOfficers, officerStars });
  const crew: CrewId[] = [...(opts.crew ?? [])].slice(0, crewCap);
  const officerDeck: OfficerDeck = {
    navigator: null,
    gunner: null,
    quartermaster: null,
  };
  const assignedOfficers = new Set<OfficerId>();
  if (opts.officerDeck) {
    for (const slot of OFFICER_SLOTS) {
      const candidate = opts.officerDeck[slot];
      if (
        candidate &&
        OFFICER_DEFS[candidate] &&
        recruitedOfficers.includes(candidate) &&
        !assignedOfficers.has(candidate)
      ) {
        officerDeck[slot] = candidate;
        assignedOfficers.add(candidate);
      }
    }
  }
  if (
    assignedOfficers.size === 0 &&
    opts.activeOfficerId &&
    OFFICER_DEFS[opts.activeOfficerId] &&
    recruitedOfficers.includes(opts.activeOfficerId)
  ) {
    officerDeck.navigator = opts.activeOfficerId;
  }
  const activeOfficerId: OfficerId | null = syncActiveOfficerId(officerDeck);
  const ownedFigureheads: FigureheadId[] = [
    ...new Set(
      (opts.ownedFigureheads ?? []).filter((id): id is FigureheadId =>
        Boolean(id && FIGUREHEAD_DEFS[id]),
      ),
    ),
  ];
  const activeFigureheadId: FigureheadId | null =
    opts.activeFigureheadId &&
    FIGUREHEAD_DEFS[opts.activeFigureheadId] &&
    ownedFigureheads.includes(opts.activeFigureheadId)
      ? opts.activeFigureheadId
      : null;
  const escorts: EscortKind[] = [...(opts.escorts ?? [])]
    .filter((e): e is EscortKind => Boolean(e && Object.prototype.hasOwnProperty.call(ESCORT_DEFS, e)))
    .slice(0, MAX_ESCORTS);
  const escortCooldowns: number[] = escorts.map(() => 0);
  const marqueKingdom: MarqueKingdomId | null =
    opts.marqueKingdom && isMarqueKingdom(opts.marqueKingdom) ? opts.marqueKingdom : null;
  const maxHp = maxHpForShip(
    shipClass,
    hullUpgrade,
    activeFigureheadId,
    shipCabins,
    cabinOfficers,
    officerStars,
    escorts,
    marqueKingdom,
  );
  const learnedSkills: SectSkillId[] = [...new Set(opts.learnedSkills ?? [])];
  const discoveries: string[] = [...new Set(opts.discoveries ?? [])];
  const completedQuests: string[] = [...new Set(opts.completedQuests ?? [])];
  const visitedEvents: string[] = [...new Set(opts.visitedEvents ?? [])];
  const defaultTreasury = kind === 'player' ? STARTER_TREASURY : 0;
  const kingdomRep = createDefaultKingdomRep();
  if (opts.kingdomRep) {
    for (const k of Object.keys(kingdomRep) as KingdomId[]) {
      const raw = opts.kingdomRep[k];
      if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
        kingdomRep[k] = Math.floor(raw);
      }
    }
  }
  const storyProgress: Record<string, number> = {};
  if (opts.storyProgress) {
    for (const [chainId, rawStage] of Object.entries(opts.storyProgress)) {
      const chain = STORY_CHAIN_BY_ID[chainId];
      if (!chain) continue;
      const stage = Math.floor(Number(rawStage));
      if (Number.isFinite(stage) && stage > 0) {
        storyProgress[chainId] = clampNumber(stage, 0, chain.chapters.length);
      }
    }
  }
  const portInvestments: Record<string, number> = {};
  if (opts.portInvestments) {
    for (const [portId, rawLv] of Object.entries(opts.portInvestments)) {
      if (!PORT_BY_ID[portId]) continue;
      const lv = Math.floor(Number(rawLv));
      if (Number.isFinite(lv) && lv > 0) {
        portInvestments[portId] = clampNumber(lv, 0, MAX_PORT_INVEST_LEVEL);
      }
    }
  }
  const portAffinity: Record<string, number> = {};
  if (opts.portAffinity) {
    for (const [portId, rawVal] of Object.entries(opts.portAffinity)) {
      if (!PORT_BY_ID[portId]) continue;
      const val = Math.round(Number(rawVal));
      if (Number.isFinite(val)) {
        portAffinity[portId] = clampNumber(val, -100, 100);
      }
    }
  }
  const sectAffinity = defaultSectAffinity();
  if (opts.sectAffinity) {
    for (const skillId of Object.keys(sectAffinity) as SectSkillId[]) {
      const rawVal = opts.sectAffinity[skillId];
      if (typeof rawVal === 'number' && Number.isFinite(rawVal)) {
        sectAffinity[skillId] = clampNumber(Math.round(rawVal), 0, 100);
      }
    }
  }
  const kingdomAffinity = defaultKingdomAffinity();
  if (opts.kingdomAffinity) {
    for (const k of Object.keys(kingdomAffinity) as KingdomId[]) {
      const rawVal = opts.kingdomAffinity[k];
      if (typeof rawVal === 'number' && Number.isFinite(rawVal)) {
        kingdomAffinity[k] = clampNumber(Math.round(rawVal), -100, 100);
      }
    }
  }

  const claimedTitles: string[] = [
    ...new Set(
      (opts.claimedTitles ?? []).filter((id): id is string => Boolean(id && CAPTAIN_TITLE_BY_ID[id])),
    ),
  ];
  const activeTitleId: string | null =
    opts.activeTitleId &&
    CAPTAIN_TITLE_BY_ID[opts.activeTitleId] &&
    claimedTitles.includes(opts.activeTitleId)
      ? opts.activeTitleId
      : null;

  const maxSupplies = getShipMaxSupplies({ shipClass, shipCabins });
  const supplies = clampNumber(
    typeof opts.supplies === 'number' && Number.isFinite(opts.supplies)
      ? opts.supplies
      : maxSupplies,
    0,
    maxSupplies,
  );
  const bankSilver = Math.max(0, Math.floor(opts.bankSilver ?? 0));
  const insuranceUntil = Math.max(0, Math.floor(opts.insuranceUntil ?? 0));

  return {
    id: opts.id,
    uid: opts.uid ?? null,
    name: opts.name.slice(0, 32) || 'Captain',
    kind,
    shipClass,
    kingdom,
    color: opts.color,
    x: spawn.x,
    z: spawn.z,
    heading: opts.heading ?? spawn.heading,
    speed: 0,
    turnVel: 0,
    heel: 0,
    sailLevel: kind !== 'player' ? 2 : 0,
    hp: maxHp,
    maxHp,
    cargoGold: 0,
    treasuryGold: Math.max(0, Math.floor(opts.treasuryGold ?? defaultTreasury)),
    cargoItems,
    cargoCap: cargoCapForShip(
      shipClass,
      escorts,
      activeOfficerId,
      officerDeck,
      officerStars,
      shipCabins,
      cabinOfficers,
      officerBonds,
    ),
    crew,
    crewCap,
    recruitedOfficers,
    activeOfficerId,
    officerDeck,
    officerStars,
    officerBonds,
    ownedFigureheads,
    activeFigureheadId,
    shipCabins,
    cabinOfficers,
    sectSkill: opts.sectSkill ?? null,
    learnedSkills,
    skillCooldown: 0,
    windBuffTimer: 0,
    crewFeastTimer: 0,
    notoriety: Math.max(0, Math.floor(opts.notoriety ?? 0)),
    shipsSunk: Math.max(0, Math.floor(opts.shipsSunk ?? 0)),
    hullUpgrade,
    cannonUpgrade,
    sailUpgrade,
    portCooldown: 0,
    starboardCooldown: 0,
    longShotCd: 0,
    boardingCd: 0,
    hostilePorts: {},
    braceCooldown: 0,
    braceTimer: 0,
    ammoType: 'round',
    burnTimer: 0,
    sailCrippleTimer: 0,
    inSafeHarbor: isInsideSafeHarbor(spawn.x, spawn.z, PORTS),
    dockedPortId: findNearestDockablePort(spawn.x, spawn.z, PORTS)?.id ?? null,
    discoveries,
    activeQuestId: opts.activeQuestId ?? null,
    questProgress: Math.max(0, Math.floor(opts.questProgress ?? 0)),
    completedQuests,
    visitedEvents,
    demonCores: Math.max(0, Math.floor(opts.demonCores ?? 0)),
    alive: true,
    respawnTimer: 0,
    lastAttackerId: null,
    aiTimer: 0,
    aiTargetX: spawn.x,
    aiTargetZ: spawn.z,
    aiState: 'patrol',
    windMult: 1,
    escorts,
    escortCooldowns,
    formation:
      opts.formation === 'line' || opts.formation === 'wedge' || opts.formation === 'crane'
        ? opts.formation
        : 'line',
    kingdomRep,
    portAffinity,
    sectAffinity,
    kingdomAffinity,
    storyProgress,
    portInvestments,
    dividendTimer: 60,
    activeTreasureMap: opts.activeTreasureMap ? { ...opts.activeTreasureMap } : null,
    treasuresFound: Math.max(0, Math.floor(opts.treasuresFound ?? 0)),
    activeTradeRoutes: [],
    convoysCompleted: 0,
    claimedTitles,
    activeTitleId,
    supplies,
    maxSupplies,
    supplyGatherCooldown: 0,
    bankSilver,
    insuranceUntil,
    marqueKingdom,
    input: createEmptyInput(),
  };
}

export function spawnFlotsamChest(
  world: WorldState,
  custom?: {
    x: number;
    z: number;
    gold: number;
    isPlunder: boolean;
    isDemonCore?: boolean;
    isRelic?: boolean;
    goodId?: string;
  },
): ChestState {
  let x = custom?.x ?? 0;
  let z = custom?.z ?? 0;
  if (!custom) {
    let found = false;
    for (let tries = 0; tries < 80; tries++) {
      const tx = (Math.random() * 2 - 1) * CHEST_SPAWN_HALF_X;
      const tz = (Math.random() * 2 - 1) * CHEST_SPAWN_HALF_Z;
      if (!isLandWorld(tx, tz) && isClearOfPorts(tx, tz, 48, world.ports)) {
        x = tx;
        z = tz;
        found = true;
        break;
      }
    }
    if (!found) {
      const fallback = nudgeClearOfPorts(gridToWorldX(30), gridToWorldZ(25), 48, world.ports);
      const water = findNearestWater(fallback.x, fallback.z);
      x = water.x;
      z = water.z;
    }
  } else {
    const safe = findNearestWater(x, z);
    x = safe.x;
    z = safe.z;
  }

  const chest: ChestState = {
    id: world.nextChestId++,
    x,
    z,
    gold: custom?.gold ?? 30 + Math.floor(Math.random() * 46),
    isPlunder: custom?.isPlunder ?? false,
    ...(custom?.isDemonCore !== undefined ? { isDemonCore: custom.isDemonCore } : {}),
    ...(custom?.isRelic !== undefined ? { isRelic: custom.isRelic } : {}),
    ...(custom?.goodId !== undefined ? { goodId: custom.goodId } : {}),
    bobPhase: Math.random() * Math.PI * 2,
  };
  world.chests.push(chest);
  return chest;
}

function spawnRelicChest(world: WorldState): ChestState {
  let x = gridToWorldX(32);
  let z = gridToWorldZ(28);
  let found = false;
  const jinding = PORT_BY_ID[STARTER_PORT_ID];
  const jx = jinding?.x ?? 0;
  const jz = jinding?.z ?? 0;
  for (let tries = 0; tries < 80; tries++) {
    const tx = (Math.random() * 2 - 1) * CHEST_SPAWN_HALF_X;
    const tz = (Math.random() * 2 - 1) * CHEST_SPAWN_HALF_Z;
    if (
      !isLandWorld(tx, tz) &&
      Math.hypot(tx - jx, tz - jz) >= 1200 &&
      isClearOfPorts(tx, tz, 60, world.ports)
    ) {
      x = tx;
      z = tz;
      found = true;
      break;
    }
  }
  if (!found) {
    const fallback = nudgeClearOfPorts(gridToWorldX(32), gridToWorldZ(28), 60, world.ports);
    const water = findNearestWater(fallback.x, fallback.z);
    x = water.x;
    z = water.z;
  }
  return spawnFlotsamChest(world, {
    x,
    z,
    gold: 140 + Math.floor(Math.random() * 61),
    isPlunder: false,
    isRelic: true,
  });
}

export function spawnDemonBoss(world: WorldState): ShipState {
  const nudged = nudgeClearOfPorts(DEMON_BOSS_HOME_X, DEMON_BOSS_HOME_Z, 48, world.ports);
  const pos = findNearestWater(nudged.x, nudged.z);
  const boss = createShip({
    id: DEMON_BOSS_ID,
    name: '玄冰七尾妖母艦',
    kind: 'demon',
    shipClass: 'treasure',
    kingdom: 'outlaw',
    color: '#4de8ff',
    x: pos.x,
    z: pos.z,
    heading: Math.atan2(-pos.x, -pos.z),
    hullUpgrade: 3,
    cannonUpgrade: 3,
    sailUpgrade: 2,
  });
  boss.maxHp = 950;
  boss.hp = 950;
  boss.isBoss = true;
  boss.bossPulseCooldown = 10;
  boss.sailLevel = 2;
  boss.cargoGold = 240;
  boss.aiTargetX = pos.x;
  boss.aiTargetZ = pos.z;
  world.ships.set(boss.id, boss);
  return boss;
}

export function spawnSeaSerpent(world: WorldState): ShipState {
  const nudged = nudgeClearOfPorts(SEA_SERPENT_HOME_X, SEA_SERPENT_HOME_Z, 48, world.ports);
  const pos = findNearestWater(nudged.x, nudged.z);
  const serpent = createShip({
    id: SEA_SERPENT_ID,
    name: '滄海玄蛟・萬洋玄鱗',
    kind: 'demon',
    shipClass: 'treasure',
    kingdom: 'outlaw',
    color: '#10b981',
    x: pos.x,
    z: pos.z,
    heading: Math.atan2(-pos.x, -pos.z),
    hullUpgrade: 2,
    cannonUpgrade: 2,
    sailUpgrade: 2,
  });
  serpent.maxHp = 780;
  serpent.hp = 780;
  serpent.isBoss = true;
  serpent.isSeaSerpent = true;
  serpent.bossPulseCooldown = 12;
  serpent.sailLevel = 2;
  serpent.cargoGold = 220;
  serpent.aiTargetX = pos.x;
  serpent.aiTargetZ = pos.z;
  world.ships.set(serpent.id, serpent);
  return serpent;
}

export function spawnWantedPirateLord(
  world: WorldState,
  preferredDef?: WantedBountyDef,
): ShipState | null {
  const activeIds = new Set<string>();
  for (const s of world.ships.values()) {
    if (s.alive && s.wantedBountyId) {
      activeIds.add(s.wantedBountyId);
    }
  }
  let def: WantedBountyDef | undefined = preferredDef;
  if (!def) {
    const candidates = WANTED_BOUNTY_POOL.filter((b) => !activeIds.has(b.id));
    if (candidates.length === 0) return null;
    def = candidates[Math.floor(Math.random() * candidates.length)];
  }
  const nudged = nudgeClearOfPorts(def.patrolX, def.patrolZ, 55, world.ports);
  const pos = findNearestWater(nudged.x, nudged.z);
  const lord = createShip({
    id: `wanted-${def.id}`,
    name: `${def.name['zh-TW']}「${def.title['zh-TW']}」`,
    kind: 'pirate',
    shipClass: def.shipClass,
    kingdom: 'outlaw',
    color: '#8f1d22',
    x: pos.x,
    z: pos.z,
    heading: Math.atan2(-pos.x, -pos.z),
    hullUpgrade: 2,
    cannonUpgrade: 2,
    sailUpgrade: 2,
  });
  lord.wantedBountyId = def.id;
  lord.maxHp = def.maxHp;
  lord.hp = def.maxHp;
  lord.sailLevel = 2;
  lord.cargoGold = 140;
  lord.aiTargetX = pos.x;
  lord.aiTargetZ = pos.z;
  world.ships.set(lord.id, lord);
  return lord;
}

function defaultAiCargoGold(kind: ShipKind): number {
  if (kind === 'merchant') return 85;
  if (kind === 'demon') return 110;
  return 65;
}

export function rotateMarketEvent(world: WorldState): MarketEventState {
  const candidates =
    MARKET_EVENT_POOL.length > 1
      ? MARKET_EVENT_POOL.filter((e) => e.id !== world.marketEvent?.id)
      : MARKET_EVENT_POOL;
  const tpl = candidates[Math.floor(Math.random() * candidates.length)] ?? MARKET_EVENT_POOL[0];
  const duration = 90 + Math.random() * 30;
  const ev: MarketEventState = {
    ...tpl,
    goodIds: [...tpl.goodIds],
    remainingSec: Math.ceil(duration),
  };
  world.marketEvent = ev;
  world.marketEventTimer = duration;

  const port = PORT_BY_ID[ev.portId];
  world.pendingEvents.push({
    type: 'market_boom',
    x: port?.x ?? 0,
    y: 2,
    z: port?.z ?? 0,
    portId: ev.portId,
    text: ev.labelI18n.en,
    textI18n: ev.labelI18n,
  });
  return ev;
}

type SeaEncounterTemplate = Omit<SeaEncounterState, 'remainingSec'>;

const SEA_ENCOUNTER_TEMPLATES: readonly SeaEncounterTemplate[] = [
  {
    id: 'enc_republic_distress',
    kind: 'distress',
    kingdom: 'republic',
    x: gridToWorldX(24),
    z: gridToWorldZ(18),
    rewardGold: 160,
    rewardRep: 22,
    titleI18n: {
      'zh-TW': '商業共和商船遇險！金鼎商隊正發出求救信號！',
      'zh-CN': '商业共和商船遇险！金鼎商队正发出求救信号！',
      en: 'Republic Merchant Distress! A Jinding convoy is firing distress flares!',
    },
  },
  {
    id: 'enc_shuntian_tea_convoy',
    kind: 'distress',
    kingdom: 'shuntian',
    x: gridToWorldX(34),
    z: gridToWorldZ(24),
    rewardGold: 180,
    rewardRep: 24,
    titleI18n: {
      'zh-TW': '順天茶瓷漕船受困！急需友艦馳援護航！',
      'zh-CN': '顺天茶瓷漕船受困！急需友舰驰援护航！',
      en: 'Shuntian Tea Convoy Distress! Imperial barges request immediate escort!',
    },
  },
  {
    id: 'enc_moonrise_blade_courier',
    kind: 'distress',
    kingdom: 'moonrise',
    x: gridToWorldX(16),
    z: gridToWorldZ(22),
    rewardGold: 195,
    rewardRep: 25,
    titleI18n: {
      'zh-TW': '月出劍使快船遇險！西海急信請求援手！',
      'zh-CN': '月出剑使快船遇险！西海急信请求援手！',
      en: 'Moonrise Blade Courier Distress! A Tsukikyo dispatch sloop needs aid!',
    },
  },
  {
    id: 'enc_jingbei_north_bounty',
    kind: 'bounty',
    kingdom: 'coalition',
    x: gridToWorldX(26),
    z: gridToWorldZ(8),
    rewardGold: 240,
    rewardRep: 30,
    titleI18n: {
      'zh-TW': '靖北寒海急賞！北溟妖霧中現出聯軍重賞目標！',
      'zh-CN': '靖北寒海急赏！北溟妖雾中现出联军重赏目标！',
      en: 'Jingbei Northern Bounty! Coalition command posts a high-priority sea bounty!',
    },
  },
];

export function spawnSeaEncounter(world: WorldState): SeaEncounterState {
  let tpl: SeaEncounterTemplate;
  if (world.tick === 0 && !world.seaEncounter) {
    tpl = SEA_ENCOUNTER_TEMPLATES[0];
  } else {
    const candidates =
      SEA_ENCOUNTER_TEMPLATES.length > 1
        ? SEA_ENCOUNTER_TEMPLATES.filter((t) => t.id !== world.seaEncounter?.id)
        : SEA_ENCOUNTER_TEMPLATES;
    tpl = candidates[Math.floor(Math.random() * candidates.length)] ?? SEA_ENCOUNTER_TEMPLATES[0];
  }

  const waterPos = findNearestWater(tpl.x, tpl.z);
  const enc: SeaEncounterState = {
    ...tpl,
    x: waterPos.x,
    z: waterPos.z,
    remainingSec: 85,
  };
  world.seaEncounter = enc;
  world.seaEncounterTimer = 85;

  world.pendingEvents.push({
    type: 'sea_encounter',
    x: enc.x,
    y: 2,
    z: enc.z,
    amount: enc.rewardGold,
    text: enc.titleI18n.en,
    textI18n: enc.titleI18n,
  });
  return enc;
}

export function createWorld(seedWindAngle = Math.PI * 0.28): WorldState {
  const initialBoom = MARKET_EVENT_POOL[0];
  const portForts = new Map<string, PortFortState>();
  for (const port of PORTS) {
    const maxFortHp =
      port.isCapital || port.id === 'jingbei' || port.id === 'jinding' ? 520 : 360;
    portForts.set(port.id, {
      portId: port.id,
      fortHp: maxFortHp,
      maxFortHp,
      occupiedByShipId: null,
      occupiedByName: null,
      occupyRemainingSec: 0,
      batteryCd: 0,
    });
  }
  const world: WorldState = {
    tick: 0,
    time: 0,
    windAngle: seedWindAngle,
    windSpeed: 14,
    weather: 'clear',
    weatherTimer: 85,
    timeOfDay: 0.18,
    bossRespawnTimer: 0,
    bossDamageByShip: {},
    serpentRespawnTimer: 0,
    serpentDamageByShip: {},
    wantedRespawnTimers: [],
    marketEvent: initialBoom
      ? {
          ...initialBoom,
          goodIds: [...initialBoom.goodIds],
          remainingSec: 95,
        }
      : null,
    marketEventTimer: 95,
    seaEncounter: null,
    seaEncounterTimer: 85,
    ports: PORTS.map((p) => ({ ...p })),
    portForts,
    whirlpools: WHIRLPOOLS.map((w) => ({ ...w })),
    ships: new Map(),
    projectiles: [],
    chests: [],
    nextProjectileId: 1,
    nextChestId: 1,
    pendingEvents: [],
  };

  for (const def of CANON_AI_FLEET) {
    const nudged = nudgeClearOfPorts(def.homeX, def.homeZ, 48, world.ports);
    const pos = findNearestWater(nudged.x, nudged.z);
    const ship = createShip({
      id: def.id,
      name: def.name,
      kind: def.kind,
      shipClass: def.shipClass,
      kingdom: def.kingdom,
      color: def.color,
      x: pos.x,
      z: pos.z,
      heading: Math.atan2(-pos.x, -pos.z),
    });
    ship.sailLevel = 2;
    ship.cargoGold = defaultAiCargoGold(def.kind);
    ship.aiTargetX = pos.x;
    ship.aiTargetZ = def.kind === 'demon' ? Math.min(pos.z, DEMON_MAX_WAYPOINT_Z) : pos.z;
    world.ships.set(ship.id, ship);
  }

  spawnDemonBoss(world);
  spawnSeaSerpent(world);
  for (let i = 0; i < MAX_ACTIVE_WANTED_LORDS; i++) {
    spawnWantedPirateLord(world);
  }
  spawnSeaEncounter(world);

  for (let i = 0; i < MIN_RELIC_CHESTS; i++) {
    spawnRelicChest(world);
  }
  for (let i = 0; i < Math.max(0, MAX_FLOTSAM_CHESTS - MIN_RELIC_CHESTS); i++) {
    spawnFlotsamChest(world);
  }
  return world;
}

// ---------------------------------------------------------------------------
// Combat & Sect Skills
// ---------------------------------------------------------------------------

function handleShipSunk(
  world: WorldState,
  attacker: ShipState | null,
  victim: ShipState,
  callbacks: SimCallbacks = {},
): void {
  if (!victim.alive) return;

  victim.alive = false;
  victim.hp = 0;
  victim.respawnTimer = victim.kind === 'player' ? HUMAN_RESPAWN_TIME : AI_RESPAWN_TIME;
  victim.speed = 0;
  victim.turnVel = 0;
  victim.burnTimer = 0;
  victim.sailCrippleTimer = 0;

  const nowMs = Date.now();
  if (victim.kind === 'player' && victim.insuranceUntil > nowMs) {
    let cargoValue = victim.cargoGold;
    for (const [goodId, qty] of Object.entries(victim.cargoItems)) {
      if (qty > 0) {
        cargoValue += qty * (TRADE_GOODS[goodId]?.basePrice ?? 20);
      }
    }
    const payout = Math.max(120, Math.round(cargoValue * 0.8));
    victim.bankSilver += payout;
    victim.insuranceUntil = 0;
    const insText = trilingual(
      `🛡️ 四國海商銀號理賠入帳！沉船貨損理賠 +${payout} 兩已存入銀號金庫！`,
      `🛡️ 四国海商银号理赔入账！沉船货损理赔 +${payout} 两已存入银号金库！`,
      `🛡️ Four-Kingdom Bank Insurance Payout! +${payout} taels deposited into your bank vault!`,
    );
    world.pendingEvents.push({
      type: 'insurance_payout',
      x: victim.x,
      y: 4,
      z: victim.z,
      shipId: victim.id,
      amount: payout,
      text: insText.en,
      textI18n: insText,
    });
    callbacks.onCaptainStateChanged?.(victim);
  }

  const dropped = Math.floor(victim.cargoGold * 0.5);
  const baseDrop = dropped + (victim.kind === 'demon' ? 90 : 40);
  const dropGold = attacker ? Math.round(baseDrop * plunderMultiplier(attacker)) : baseDrop;
  victim.cargoGold = Math.max(0, victim.cargoGold - dropped);

  spawnFlotsamChest(world, {
    x: victim.x,
    z: victim.z,
    gold: dropGold,
    isPlunder: true,
    ...(victim.kind === 'demon' ? { isDemonCore: true } : {}),
  });

  if (attacker) {
    attacker.shipsSunk += 1;
    attacker.notoriety += victim.kind === 'demon' ? 300 : 200;
    if (attacker.kind === 'player') {
      attacker.supplies = Math.min(attacker.maxSupplies, attacker.supplies + 15);
    }
    if (victim.kind === 'pirate') {
      const nearPort = findNearestPort(victim.x, victim.z, world.ports);
      const repKingdom: KingdomId = nearPort?.kingdom ?? 'republic';
      attacker.kingdomRep[repKingdom] = (attacker.kingdomRep[repKingdom] ?? 0) + 8;
      if (
        !victim.wantedBountyId &&
        attacker.kind === 'player' &&
        !attacker.activeTreasureMap &&
        Math.random() < 0.35
      ) {
        const rolled = rollTreasureMap();
        attacker.activeTreasureMap = rolled;
        const mapDropText = trilingual(
          `🗺️ 自海盜船長艙中搜獲傳奇藏寶圖【${rolled.name['zh-TW']}】！`,
          `🗺️ 自海盗船长舱中搜获传奇藏宝图【${rolled.name['zh-CN']}】！`,
          `🗺️ Looted Legendary Treasure Map: ${rolled.name.en}!`,
        );
        world.pendingEvents.push({
          type: 'callout',
          x: victim.x,
          y: 4,
          z: victim.z,
          shipId: attacker.id,
          text: mapDropText.en,
          textI18n: mapDropText,
        });
      }
    } else if (victim.kind === 'demon') {
      attacker.kingdomRep.coalition = (attacker.kingdomRep.coalition ?? 0) + 15;
    }
    if (attacker.activeQuestId) {
      const quest = QUEST_BY_ID[attacker.activeQuestId];
      if (quest && quest.kind === 'bounty' && quest.targetShipKind === victim.kind) {
        const targetCount = quest.targetCount ?? 1;
        attacker.questProgress = Math.min(targetCount, attacker.questProgress + 1);
      }
    }
    if (
      attacker.kind === 'player' &&
      attacker.marqueKingdom &&
      (victim.kind === 'pirate' || Boolean(victim.wantedBountyId) || victim.kind === 'demon')
    ) {
      const marqueKingdom = attacker.marqueKingdom;
      const marqueDef = LETTERS_OF_MARQUE[marqueKingdom];
      const wantedReward =
        victim.wantedBountyId && WANTED_BOUNTY_BY_ID[victim.wantedBountyId]
          ? WANTED_BOUNTY_BY_ID[victim.wantedBountyId].rewardSilver
          : 0;
      const baseBounty = wantedReward > 0 ? wantedReward : dropGold;
      const marqueBonusSilver = Math.max(1, Math.round(baseBounty * 0.25));
      attacker.treasuryGold += marqueBonusSilver;
      const curAff = attacker.kingdomAffinity[marqueKingdom] ?? 0;
      attacker.kingdomAffinity[marqueKingdom] = clampNumber(Math.round(curAff + 4), 0, 100);
      const marqueText = trilingual(
        `${marqueDef.icon} 【${marqueDef.name['zh-TW']}】私掠戰功！追加賞銀 +${marqueBonusSilver} 兩，${KINGDOM_NAMES[marqueKingdom]['zh-TW']}好感 +4！`,
        `${marqueDef.icon} 【${marqueDef.name['zh-CN']}】私掠战功！追加赏银 +${marqueBonusSilver} 两，${KINGDOM_NAMES[marqueKingdom]['zh-CN']}好感 +4！`,
        `${marqueDef.icon} ${marqueDef.name.en} Privateer Bounty! +${marqueBonusSilver} bonus silver & +4 ${KINGDOM_NAMES[marqueKingdom].en} Affinity!`,
      );
      world.pendingEvents.push({
        type: 'callout',
        x: victim.x,
        y: 4,
        z: victim.z,
        shipId: attacker.id,
        amount: marqueBonusSilver,
        text: marqueText.en,
        textI18n: marqueText,
      });
      callbacks.onCaptainStateChanged?.(attacker);
    }
    callbacks.onShipSunk?.(attacker, victim, dropGold);
    if (attacker.uid) {
      callbacks.onCaptainStateChanged?.(attacker);
    }
  }

  const sinkText = attacker
    ? trilingual(
        `${attacker.name} 擊沉了 ${victim.name}！（掉落 ${dropGold} 兩戰利品${victim.kind === 'demon' ? '與寒北妖核' : ''}）`,
        `${attacker.name} 击沉了 ${victim.name}！（掉落 ${dropGold} 两战利品${victim.kind === 'demon' ? '与寒北妖核' : ''}）`,
        `${attacker.name} sank ${victim.name}! (${dropGold} taels plunder${victim.kind === 'demon' ? ' + Demon Core' : ''})`,
      )
    : trilingual(
        `${victim.name} 葬身萬洋怒濤！（掉落 ${dropGold} 兩）`,
        `${victim.name} 葬身万洋怒涛！（掉落 ${dropGold} 两）`,
        `${victim.name} was claimed by the sea! (${dropGold} taels)`,
      );

  world.pendingEvents.push({
    type: 'sink',
    x: victim.x,
    y: 2,
    z: victim.z,
    shipId: attacker?.id,
    targetId: victim.id,
    amount: dropGold,
    text: sinkText.en,
    textI18n: sinkText,
  });

  if (victim.isSeaSerpent) {
    const defeatText = trilingual(
      '【滄海玄蛟・萬洋玄鱗】已被討伐！所有參戰船長獲得 320 兩賞銀、聲望 +40、四國聲望 +15 與寒北妖核 ×1！',
      '【沧海玄蛟・万洋玄鳞】已被讨伐！所有参战船长获得 320 两赏银、声望 +40、四国声望 +15 与寒北妖核 ×1！',
      'Abyssal Sea Serpent slain! All contributing captains earn 320 taels, +40 Renown, +15 Four-Kingdom Rep & 1 Demon Core!',
    );
    world.pendingEvents.push({
      type: 'boss_defeat',
      x: victim.x,
      y: 4,
      z: victim.z,
      shipId: attacker?.id,
      targetId: victim.id,
      amount: 320,
      text: defeatText.en,
      textI18n: defeatText,
    });

    for (const [shipId, dmgDealt] of Object.entries(world.serpentDamageByShip)) {
      if (!dmgDealt || dmgDealt <= 0) continue;
      const contributor = world.ships.get(shipId);
      if (!contributor || contributor.kind !== 'player') continue;
      contributor.treasuryGold += 320;
      contributor.notoriety += 40;
      contributor.demonCores += 1;
      contributor.kingdomRep.republic = (contributor.kingdomRep.republic ?? 0) + 15;
      contributor.kingdomRep.shuntian = (contributor.kingdomRep.shuntian ?? 0) + 15;
      contributor.kingdomRep.moonrise = (contributor.kingdomRep.moonrise ?? 0) + 15;
      contributor.kingdomRep.changfeng = (contributor.kingdomRep.changfeng ?? 0) + 15;
      if (contributor.id !== attacker?.id && contributor.activeQuestId) {
        const quest = QUEST_BY_ID[contributor.activeQuestId];
        if (quest && quest.kind === 'bounty' && quest.targetShipKind === 'demon') {
          const targetCount = quest.targetCount ?? 1;
          contributor.questProgress = Math.min(targetCount, contributor.questProgress + 1);
        }
      }
      if (contributor.uid) {
        callbacks.onCaptainStateChanged?.(contributor);
      }
    }

    const serpentRelics = [
      { dx: -18, dz: -10, gold: 200 },
      { dx: 18, dz: 12, gold: 200 },
    ];
    for (const d of serpentRelics) {
      spawnFlotsamChest(world, {
        x: clampNumber(victim.x + d.dx, -WORLD_CLAMP_X + 20, WORLD_CLAMP_X - 20),
        z: clampNumber(victim.z + d.dz, -WORLD_CLAMP_Z + 20, WORLD_CLAMP_Z - 20),
        gold: d.gold,
        isPlunder: false,
        isRelic: true,
      });
    }

    world.serpentDamageByShip = {};
    world.serpentRespawnTimer = 95;
    world.ships.delete(victim.id);
  } else if (victim.isBoss) {
    const defeatText = trilingual(
      '【玄冰七尾妖母艦】已被討伐！所有參戰船長獲得 350 兩賞銀、聲望 +45 與寒北妖核 ×2！',
      '【玄冰七尾妖母舰】已被讨伐！所有参战船长获得 350 两赏银、声望 +45 与寒北妖核 ×2！',
      'Frost-Tail Dreadnought defeated! All contributing captains earn 350 taels, +45 Renown & 2 Demon Cores!',
    );
    world.pendingEvents.push({
      type: 'boss_defeat',
      x: victim.x,
      y: 4,
      z: victim.z,
      shipId: attacker?.id,
      targetId: victim.id,
      amount: 350,
      text: defeatText.en,
      textI18n: defeatText,
    });

    for (const [shipId, dmgDealt] of Object.entries(world.bossDamageByShip)) {
      if (!dmgDealt || dmgDealt <= 0) continue;
      const contributor = world.ships.get(shipId);
      if (!contributor || contributor.kind !== 'player') continue;
      contributor.treasuryGold += 350;
      contributor.notoriety += 45;
      contributor.demonCores += 2;
      contributor.kingdomRep.coalition = (contributor.kingdomRep.coalition ?? 0) + 35;
      contributor.kingdomRep.republic = (contributor.kingdomRep.republic ?? 0) + 10;
      contributor.kingdomRep.shuntian = (contributor.kingdomRep.shuntian ?? 0) + 10;
      contributor.kingdomRep.moonrise = (contributor.kingdomRep.moonrise ?? 0) + 10;
      contributor.kingdomRep.changfeng = (contributor.kingdomRep.changfeng ?? 0) + 10;
      if (contributor.id !== attacker?.id && contributor.activeQuestId) {
        const quest = QUEST_BY_ID[contributor.activeQuestId];
        if (quest && quest.kind === 'bounty' && quest.targetShipKind === 'demon') {
          const targetCount = quest.targetCount ?? 1;
          contributor.questProgress = Math.min(targetCount, contributor.questProgress + 1);
        }
      }
      if (contributor.uid) {
        callbacks.onCaptainStateChanged?.(contributor);
      }
    }

    const wreckDrops = [
      { dx: -18, dz: -12, gold: 180, isDemonCore: true, isRelic: false },
      { dx: 18, dz: -10, gold: 180, isDemonCore: true, isRelic: false },
      { dx: 0, dz: 20, gold: 220, isDemonCore: false, isRelic: true },
    ];
    for (const d of wreckDrops) {
      spawnFlotsamChest(world, {
        x: clampNumber(victim.x + d.dx, -WORLD_CLAMP_X + 20, WORLD_CLAMP_X - 20),
        z: clampNumber(victim.z + d.dz, -WORLD_CLAMP_Z + 20, WORLD_CLAMP_Z - 20),
        gold: d.gold,
        isPlunder: !d.isRelic,
        ...(d.isDemonCore ? { isDemonCore: true } : {}),
        ...(d.isRelic ? { isRelic: true } : {}),
      });
    }

    world.bossDamageByShip = {};
    world.bossRespawnTimer = 90;
    world.ships.delete(victim.id);
  } else if (victim.wantedBountyId) {
    const wantedDef = WANTED_BOUNTY_BY_ID[victim.wantedBountyId];
    if (wantedDef) {
      if (attacker && attacker.kind === 'player') {
        attacker.treasuryGold += wantedDef.rewardSilver;
        attacker.notoriety += wantedDef.rewardNotoriety;
        if (wantedDef.rewardDemonCores > 0) {
          attacker.demonCores += wantedDef.rewardDemonCores;
        }
        adjustKingdomAffinity(attacker, wantedDef.kingdom, 20);
        if (wantedDef.kingdom !== 'outlaw') {
          attacker.kingdomRep[wantedDef.kingdom] =
            (attacker.kingdomRep[wantedDef.kingdom] ?? 0) + 15;
        }
        let grantedMapTw = '';
        let grantedMapCn = '';
        let grantedMapEn = '';
        if (!attacker.activeTreasureMap) {
          const rolled = rollTreasureMap();
          attacker.activeTreasureMap = rolled;
          grantedMapTw = `、並搜獲藏寶圖【${rolled.name['zh-TW']}】`;
          grantedMapCn = `、并搜获藏宝图【${rolled.name['zh-CN']}】`;
          grantedMapEn = ` & looted Treasure Map [${rolled.name.en}]`;
        }
        const coreTw =
          wantedDef.rewardDemonCores > 0 ? `、寒北妖核 ×${wantedDef.rewardDemonCores}` : '';
        const coreCn =
          wantedDef.rewardDemonCores > 0 ? `、寒北妖核 ×${wantedDef.rewardDemonCores}` : '';
        const coreEn =
          wantedDef.rewardDemonCores > 0
            ? `, +${wantedDef.rewardDemonCores} Demon Core${wantedDef.rewardDemonCores > 1 ? 's' : ''}`
            : '';
        const bountyText = trilingual(
          `🏴‍☠️ 懸賞通緝斬首！${attacker.name} 擊潰【${wantedDef.name['zh-TW']}・${wantedDef.title['zh-TW']}】！獲得賞銀 ${wantedDef.rewardSilver} 兩、聲望 +${wantedDef.rewardNotoriety}${coreTw}、${KINGDOM_NAMES[wantedDef.kingdom]['zh-TW']}好感 +20${grantedMapTw}！`,
          `🏴‍☠️ 悬赏通缉斩首！${attacker.name} 击溃【${wantedDef.name['zh-CN']}・${wantedDef.title['zh-CN']}】！获得赏银 ${wantedDef.rewardSilver} 两、声望 +${wantedDef.rewardNotoriety}${coreCn}、${KINGDOM_NAMES[wantedDef.kingdom]['zh-CN']}好感 +20${grantedMapCn}！`,
          `🏴‍☠️ Wanted Bounty Claimed! ${attacker.name} defeated ${wantedDef.name.en} (${wantedDef.title.en})! Earned ${wantedDef.rewardSilver} taels, +${wantedDef.rewardNotoriety} Renown${coreEn}, +20 ${KINGDOM_NAMES[wantedDef.kingdom].en} Affinity${grantedMapEn}!`,
        );
        world.pendingEvents.push({
          type: 'bounty_claimed',
          x: victim.x,
          y: 4,
          z: victim.z,
          shipId: attacker.id,
          targetId: victim.id,
          amount: wantedDef.rewardSilver,
          text: bountyText.en,
          textI18n: bountyText,
        });
        callbacks.onCaptainStateChanged?.(attacker);
      }
      world.wantedRespawnTimers.push(WANTED_RESPAWN_DELAY_SEC);
      world.ships.delete(victim.id);
    }
  }
}

function applyDirectDamage(
  world: WorldState,
  attacker: ShipState,
  target: ShipState,
  rawDamage: number,
  callbacks: SimCallbacks,
): number {
  const attackerOfficerBonuses = getCombinedOfficerBonuses(attacker);
  const attackerFigurehead = getActiveFigurehead(attacker);
  const attackerMarqueBossBonus = getMarqueBonuses(attacker)?.longShotBossBonus ?? 0;
  const totalBossBonus =
    attackerOfficerBonuses.bossDmgBonus +
    (attackerFigurehead?.bossDmgBonus ?? 0) +
    attackerMarqueBossBonus;
  const bossMult =
    (target.isBoss || target.kind === 'demon') && totalBossBonus > 0
      ? 1 + totalBossBonus
      : 1;
  const red = damageReductionForShip(target);
  const dmg = Math.max(1, Math.round(rawDamage * bossMult * (1 - red)));
  target.hp = Math.max(0, target.hp - dmg);
  target.lastAttackerId = attacker.id;
  if (target.isSeaSerpent) {
    world.serpentDamageByShip[attacker.id] = (world.serpentDamageByShip[attacker.id] ?? 0) + dmg;
  } else if (target.isBoss) {
    world.bossDamageByShip[attacker.id] = (world.bossDamageByShip[attacker.id] ?? 0) + dmg;
  }
  world.pendingEvents.push({
    type: 'hit',
    x: target.x,
    y: 3.2,
    z: target.z,
    shipId: attacker.id,
    targetId: target.id,
    amount: dmg,
  });
  if (target.hp <= 0) {
    handleShipSunk(world, attacker, target, callbacks);
  }
  return dmg;
}

function findNearestEnemy(
  world: WorldState,
  ship: ShipState,
  maxRange: number,
): ShipState | null {
  let nearest: ShipState | null = null;
  let bestDistSq = maxRange * maxRange;
  for (const other of world.ships.values()) {
    if (!other.alive || other.id === ship.id || other.inSafeHarbor) continue;
    const dx = other.x - ship.x;
    const dz = other.z - ship.z;
    const dSq = dx * dx + dz * dz;
    if (dSq <= bestDistSq) {
      bestDistSq = dSq;
      nearest = other;
    }
  }
  return nearest;
}

export function fireBroadside(world: WorldState, ship: ShipState, side: BroadsideSide): boolean {
  if (!ship.alive) return false;
  if (side === 'port' && ship.portCooldown > 0) return false;
  if (side === 'starboard' && ship.starboardCooldown > 0) return false;

  const baseReload = reloadTimeForLevel(ship.cannonUpgrade);
  const officerBonuses = getCombinedOfficerBonuses(ship);
  const figurehead = getActiveFigurehead(ship);
  const cabinBonuses = getCombinedCabinBonuses(
    ship.shipCabins,
    ship.cabinOfficers,
    ship.officerStars,
  );
  const officerReloadMult = 1 + officerBonuses.reloadBonus;
  const figureheadReloadMult = 1 + (figurehead?.reloadBonus ?? 0);
  const cabinReloadMult = 1 + cabinBonuses.reloadBonus;
  const feastReloadMult = ship.crewFeastTimer > 0 ? 1.15 : 1;
  const reload =
    baseReload / (officerReloadMult * figureheadReloadMult * cabinReloadMult * feastReloadMult);
  if (side === 'port') ship.portCooldown = reload;
  else ship.starboardCooldown = reload;

  const dir = side === 'port' ? portVector(ship.heading) : starboardVector(ship.heading);
  const fwd = forwardVector(ship.heading);
  const ammo: AmmoType = ship.ammoType ?? 'round';
  const ammoDmgMult =
    ammo === 'chain'
      ? CHAIN_SHOT_DAMAGE_MULT
      : ammo === 'fire'
        ? FIRE_SHOT_DAMAGE_MULT
        : 1;
  const supplyDmgMult = ship.kind === 'player' && ship.supplies <= 0 ? 0.85 : 1;
  const dmg = Math.max(
    1,
    Math.round(
      cannonDamageForShip(ship) *
        getFormationModifiers(ship.formation).dmgMult *
        ammoDmgMult *
        supplyDmgMult,
    ),
  );
  const cannons = Math.max(1, SHIP_CLASSES[ship.shipClass].cannonsPerSide);

  for (let i = 0; i < cannons; i++) {
    const offset = cannons === 1 ? 0 : -6 + (12 * i) / (cannons - 1);
    const spread = (Math.random() - 0.5) * 0.08;
    const cosS = Math.cos(spread);
    const sinS = Math.sin(spread);
    const dx = dir.x * cosS - dir.z * sinS;
    const dz = dir.x * sinS + dir.z * cosS;
    world.projectiles.push({
      id: world.nextProjectileId++,
      ownerId: ship.id,
      x: ship.x + fwd.x * offset + dir.x * 5.2,
      y: 3.4,
      z: ship.z + fwd.z * offset + dir.z * 5.2,
      vx: dx * BALL_SPEED + fwd.x * ship.speed * 0.35,
      vy: 19 + (Math.random() - 0.5) * 2.2,
      vz: dz * BALL_SPEED + fwd.z * ship.speed * 0.35,
      damage: dmg,
      life: 2.2,
      ammoType: ammo,
    });
  }

  ship.heel += side === 'port' ? -0.14 : 0.14;
  world.pendingEvents.push({
    type: 'fire',
    x: ship.x + dir.x * 6,
    y: 3.4,
    z: ship.z + dir.z * 6,
    shipId: ship.id,
    side,
  });
  return true;
}

export function damagePortFort(
  world: WorldState,
  portId: string,
  attacker: ShipState,
  damage: number,
  callbacks: SimCallbacks = {},
): boolean {
  const port = world.ports.find((p) => p.id === portId);
  const fort = world.portForts.get(portId);
  if (!port || !fort || !attacker.alive) return false;
  if (fort.occupiedByShipId === attacker.id) return false;

  attacker.hostilePorts[portId] = 180;
  adjustPortAffinity(attacker, portId, -25);
  adjustKingdomAffinity(attacker, port.kingdom, -12);
  const dmg = Math.max(1, Math.round(damage));
  fort.fortHp = Math.max(0, fort.fortHp - dmg);

  const bombardText = trilingual(
    `💥 ${attacker.name} 砲轟【${port.name['zh-TW']}】要塞！（防禦值 ${Math.round(fort.fortHp)}/${fort.maxFortHp}）`,
    `💥 ${attacker.name} 炮轰【${port.name['zh-CN']}】要塞！（防御值 ${Math.round(fort.fortHp)}/${fort.maxFortHp}）`,
    `💥 ${attacker.name} bombarded ${port.name.en} fort! (HP ${Math.round(fort.fortHp)}/${fort.maxFortHp})`,
  );
  world.pendingEvents.push({
    type: 'port_bombard',
    x: port.x,
    y: 6,
    z: port.z,
    shipId: attacker.id,
    portId: port.id,
    targetX: port.x,
    targetZ: port.z,
    amount: dmg,
    text: bombardText.en,
    textI18n: bombardText,
  });

  if (fort.fortHp <= 0) {
    fort.occupiedByShipId = attacker.id;
    fort.occupiedByName = attacker.name;
    fort.occupyRemainingSec = PORT_OCCUPY_DURATION_SEC;
    fort.fortHp = Math.round(fort.maxFortHp * 0.5);
    delete attacker.hostilePorts[portId];
    attacker.treasuryGold += PORT_CAPTURE_SILVER_REWARD;
    attacker.notoriety += PORT_CAPTURE_NOTORIETY_REWARD;

    const captureText = trilingual(
      `🏴 ${attacker.name} 攻克【${port.name['zh-TW']}】！限時佔領 5 分鐘（賞銀 +${PORT_CAPTURE_SILVER_REWARD} 兩、聲望 +${PORT_CAPTURE_NOTORIETY_REWARD}、免費修船、買貨 -15%／賣貨 +20%）！`,
      `🏴 ${attacker.name} 攻克【${port.name['zh-CN']}】！限时占领 5 分钟（赏银 +${PORT_CAPTURE_SILVER_REWARD} 两、声望 +${PORT_CAPTURE_NOTORIETY_REWARD}、免费修船、买货 -15%／卖货 +20%）！`,
      `🏴 ${attacker.name} captured ${port.name.en} for 5 min! (+${PORT_CAPTURE_SILVER_REWARD} taels, +${PORT_CAPTURE_NOTORIETY_REWARD} Renown, Free Repair, -15% Buy / +20% Sell!)`,
    );
    world.pendingEvents.push({
      type: 'port_captured',
      x: port.x,
      y: 8,
      z: port.z,
      shipId: attacker.id,
      portId: port.id,
      amount: PORT_CAPTURE_SILVER_REWARD,
      text: captureText.en,
      textI18n: captureText,
    });
    callbacks.onCaptainStateChanged?.(attacker);
  }

  return true;
}

export function fireLongShot(
  world: WorldState,
  ship: ShipState,
  _callbacks: SimCallbacks = {},
): boolean {
  if (!ship.alive || ship.longShotCd > 0) return false;

  const officerBonuses = getCombinedOfficerBonuses(ship);
  const figurehead = getActiveFigurehead(ship);
  const cabinBonuses = getCombinedCabinBonuses(
    ship.shipCabins,
    ship.cabinOfficers,
    ship.officerStars,
  );
  const reloadBonus =
    officerBonuses.reloadBonus +
    (figurehead?.reloadBonus ?? 0) +
    cabinBonuses.reloadBonus +
    (ship.crewFeastTimer > 0 ? 0.15 : 0);
  ship.longShotCd = LONG_SHOT_COOLDOWN / (1 + reloadBonus);

  const rangeSq = LONG_SHOT_RANGE * LONG_SHOT_RANGE;

  // 1) Nearest alive hostile ship within LONG_SHOT_RANGE
  let targetShip: ShipState | null = null;
  let bestShipDistSq = rangeSq;
  for (const s of world.ships.values()) {
    if (s.id === ship.id || !s.alive || s.inSafeHarbor) continue;
    const dx = s.x - ship.x;
    const dz = s.z - ship.z;
    const dSq = dx * dx + dz * dz;
    if (dSq <= bestShipDistSq) {
      bestShipDistSq = dSq;
      targetShip = s;
    }
  }

  // 2) Otherwise nearest port fort within LONG_SHOT_RANGE not occupied by ship.id
  let targetPort: PortDef | null = null;
  if (!targetShip) {
    let bestPortDistSq = rangeSq;
    for (const port of world.ports) {
      const fort = world.portForts.get(port.id);
      if (!fort || fort.occupiedByShipId === ship.id) continue;
      const dx = port.x - ship.x;
      const dz = port.z - ship.z;
      const dSq = dx * dx + dz * dz;
      if (dSq <= bestPortDistSq) {
        bestPortDistSq = dSq;
        targetPort = port;
      }
    }
  }

  const fwd = forwardVector(ship.heading);
  let aimX = fwd.x;
  let aimZ = fwd.z;
  let dist = 460;
  let targetPortId: string | undefined;

  if (targetShip) {
    const dx = targetShip.x - ship.x;
    const dz = targetShip.z - ship.z;
    dist = Math.max(1, Math.hypot(dx, dz));
    aimX = dx / dist;
    aimZ = dz / dist;
  } else if (targetPort) {
    const dx = targetPort.x - ship.x;
    const dz = targetPort.z - ship.z;
    dist = Math.max(1, Math.hypot(dx, dz));
    aimX = dx / dist;
    aimZ = dz / dist;
    targetPortId = targetPort.id;
  }

  const shellSpeed = 310;
  const ttl = 2.2;
  const startY = 4.5;
  const tFlight = clampNumber(dist / shellSpeed, 0.25, 2.05);
  const vy = (3.0 - startY + 0.5 * BALL_GRAVITY * tFlight * tFlight) / tFlight;

  const ammo: AmmoType = ship.ammoType ?? 'round';
  const ammoDmgMult =
    ammo === 'chain'
      ? CHAIN_SHOT_DAMAGE_MULT
      : ammo === 'fire'
        ? FIRE_SHOT_DAMAGE_MULT
        : 1;
  const marqueLongShotMult = 1 + (getMarqueBonuses(ship)?.longShotBossBonus ?? 0);
  const dmg = Math.max(
    1,
    Math.round(
      cannonDamageForShip(ship) *
        1.15 *
        marqueLongShotMult *
        getFormationModifiers(ship.formation).dmgMult *
        ammoDmgMult,
    ),
  );

  const perpX = -aimZ;
  const perpZ = aimX;

  for (let i = 0; i < 2; i++) {
    const sideOffset = i === 0 ? -2.2 : 2.2;
    const spread = i === 0 ? -0.006 : 0.006;
    const cosS = Math.cos(spread);
    const sinS = Math.sin(spread);
    const dx = aimX * cosS - aimZ * sinS;
    const dz = aimX * sinS + aimZ * cosS;

    world.projectiles.push({
      id: world.nextProjectileId++,
      ownerId: ship.id,
      x: ship.x + aimX * 7 + perpX * sideOffset,
      y: startY,
      z: ship.z + aimZ * 7 + perpZ * sideOffset,
      vx: dx * shellSpeed,
      vy,
      vz: dz * shellSpeed,
      damage: dmg,
      life: ttl,
      maxLife: ttl,
      ammoType: ammo,
      isHighArc: true,
      ...(targetPortId ? { targetPortId } : {}),
      arcProgress: 0,
    });
  }

  world.pendingEvents.push({
    type: 'fire',
    x: ship.x + aimX * 7,
    y: startY,
    z: ship.z + aimZ * 7,
    shipId: ship.id,
    ...(targetPortId ? { portId: targetPortId } : {}),
  });
  return true;
}

const SHIPSIDE_CABIN_SET = new Set<CabinId>(['crew_quarters', 'gun_deck', 'armor_bulkhead']);

function collectShipsideOfficers(ship: ShipState): OfficerId[] {
  const seen = new Set<OfficerId>();
  const result: OfficerId[] = [];
  for (let i = 0; i < ship.shipCabins.length; i++) {
    if (!SHIPSIDE_CABIN_SET.has(ship.shipCabins[i])) continue;
    const oid = ship.cabinOfficers[i];
    if (oid && OFFICER_DEFS[oid] && !seen.has(oid)) {
      seen.add(oid);
      result.push(oid);
    }
  }
  const gunnerId = ship.officerDeck.gunner;
  if (gunnerId && OFFICER_DEFS[gunnerId] && !seen.has(gunnerId)) {
    seen.add(gunnerId);
    result.push(gunnerId);
  }
  return result;
}

function pickTopBoardingChampion(ship: ShipState): {
  officer: OfficerDef;
  effectivePower: number;
  profile: ReturnType<typeof getOfficerMartialProfile>;
} | null {
  const officers = collectShipsideOfficers(ship);
  let best: {
    officer: OfficerDef;
    effectivePower: number;
    profile: ReturnType<typeof getOfficerMartialProfile>;
  } | null = null;
  for (const oid of officers) {
    const officer = OFFICER_DEFS[oid];
    if (!officer) continue;
    const profile = getOfficerMartialProfile(officer);
    const stars = clampNumber(Math.floor(ship.officerStars[oid] ?? 1), 1, MAX_OFFICER_STARS);
    const sectTier = getSectAffinityTier(ship.sectAffinity[profile.sectStyle] ?? 0);
    const bondTier = getOfficerBondTier(ship.officerBonds?.[oid] ?? 0);
    const effectivePower = Math.round(
      profile.martialPower *
        getOfficerStarMultiplier(stars) *
        (1 + sectTier.powerBonus) *
        bondTier.martialMult,
    );
    if (!best || effectivePower > best.effectivePower) {
      best = { officer, effectivePower, profile };
    }
  }
  return best;
}

export function attemptBoarding(
  world: WorldState,
  ship: ShipState,
  callbacks: SimCallbacks = {},
): boolean {
  if (!ship.alive || ship.inSafeHarbor || ship.boardingCd > 0) return false;

  let target: ShipState | null = null;
  let bestDistSq = BOARDING_RANGE * BOARDING_RANGE;
  for (const other of world.ships.values()) {
    if (other.id === ship.id || !other.alive || other.inSafeHarbor) continue;
    const dx = other.x - ship.x;
    const dz = other.z - ship.z;
    const dSq = dx * dx + dz * dz;
    if (dSq <= bestDistSq) {
      bestDistSq = dSq;
      target = other;
    }
  }
  if (!target) return false;

  // Stage 1: Romance of the Three Kingdoms Champion Duel (武將單挑)
  const shipsideOfficers = collectShipsideOfficers(ship);
  const champion = shipsideOfficers.length > 0 ? pickTopBoardingChampion(ship) : null;

  let duelResult: 'win' | 'draw' | 'loss' | undefined;
  let duelTextI18n: LocalizedText | undefined;
  let sectStyle: SectSkillId | undefined;
  let duelChampName: LocalizedText | undefined;
  let duelChampIcon: string | undefined;
  let duelChampMartial: number | undefined;
  let duelEnemyName: string | undefined;
  let duelEnemyMartial: number | undefined;
  let duelArtName: LocalizedText | undefined;
  let champBonusDmg = 0;
  let bonusDuelGold = 0;
  let meleeMult = 1.0;
  let plunderMult = 1.0;

  if (champion) {
    const champPower = champion.effectivePower;
    const wantedTargetDef = target.wantedBountyId
      ? WANTED_BOUNTY_BY_ID[target.wantedBountyId]
      : undefined;
    let enemyPower: number;
    if (target.kind === 'player') {
      const enemyChamp = pickTopBoardingChampion(target);
      enemyPower = enemyChamp ? enemyChamp.effectivePower : 48;
    } else if (wantedTargetDef) {
      enemyPower = wantedTargetDef.martialPower;
    } else if (target.isBoss || target.isSeaSerpent) {
      enemyPower = 86;
    } else if (target.kind === 'demon') {
      enemyPower = 75;
    } else if (target.kind === 'pirate') {
      enemyPower = 62;
    } else {
      enemyPower = 48;
    }

    duelChampName = champion.officer.name;
    duelChampIcon = champion.officer.icon;
    duelChampMartial = champPower;
    duelEnemyName = target.name;
    duelEnemyMartial = enemyPower;
    duelArtName = champion.profile.duelArtName;

    sectStyle = champion.profile.sectStyle;
    if (champPower >= enemyPower + 2) {
      duelResult = 'win';
      champBonusDmg = clampNumber(Math.round(26 + (champPower - enemyPower) * 0.65), 26, 52);
      meleeMult = 1.35;
      plunderMult = 1.4;
      switch (champion.profile.sectStyle) {
        case 'tiangong_volley':
          target.burnTimer = Math.max(target.burnTimer, 4.0);
          break;
        case 'blacktide_fury':
          ship.hp = Math.min(ship.maxHp, ship.hp + 18);
          break;
        case 'thunderbolt_blast':
        case 'qimen_wind':
          target.sailCrippleTimer = Math.max(target.sailCrippleTimer, 4.5);
          break;
        case 'wealth_aura':
          bonusDuelGold = 30;
          break;
        case 'shushan_thunder':
        case 'kagemoon_slash':
          champBonusDmg += 16;
          break;
      }
      adjustSectAffinity(ship, champion.profile.sectStyle, 3);
      duelTextI18n = trilingual(
        `⚔️ 武將單挑！【${champion.officer.name['zh-TW']}・武力 ${champPower}】施展${champion.profile.duelArtName['zh-TW']}大勝敵將！全軍士氣沸騰！`,
        `⚔️ 武将单挑！【${champion.officer.name['zh-CN']}・武力 ${champPower}】施展${champion.profile.duelArtName['zh-CN']}大胜敌将！全军士气沸腾！`,
        `⚔️ Champion Duel! [${champion.officer.name.en} · Martial ${champPower}] unleashed ${champion.profile.duelArtName.en} and crushed the enemy champion! Morale surges!`,
      );
    } else if (champPower <= enemyPower - 8) {
      duelResult = 'loss';
      meleeMult = 0.85;
      ship.hp = Math.max(1, ship.hp - 10);
      duelTextI18n = trilingual(
        `⚔️ 武將單挑！【${champion.officer.name['zh-TW']}・武力 ${champPower}】迎戰敵將（武力 ${enemyPower}）惜敗負傷，全軍仍奮勇殺上敵舷！`,
        `⚔️ 武将单挑！【${champion.officer.name['zh-CN']}・武力 ${champPower}】迎战敌将（武力 ${enemyPower}）惜败负伤，全军仍奋勇杀上敌舷！`,
        `⚔️ Champion Duel! [${champion.officer.name.en} · Martial ${champPower}] was bested by the enemy champion (${enemyPower}), yet the crew storms aboard!`,
      );
    } else {
      duelResult = 'draw';
      meleeMult = 1.12;
      plunderMult = 1.1;
      duelTextI18n = trilingual(
        `⚔️ 武將單挑！【${champion.officer.name['zh-TW']}・武力 ${champPower}】以${champion.profile.duelArtName['zh-TW']}與敵將激戰平手！眾軍趁勢衝鋒！`,
        `⚔️ 武将单挑！【${champion.officer.name['zh-CN']}・武力 ${champPower}】以${champion.profile.duelArtName['zh-CN']}与敌将激战平手！众军趁势冲锋！`,
        `⚔️ Champion Duel! [${champion.officer.name.en} · Martial ${champPower}] matched the enemy champion with ${champion.profile.duelArtName.en}! All hands charge!`,
      );
    }
  }

  // Stage 2: All-Out Deck Melee (一擁而上)
  let activeOfficerCount = OFFICER_SLOTS.filter((slot) => ship.officerDeck[slot] !== null).length;
  if (activeOfficerCount === 0 && ship.activeOfficerId) {
    activeOfficerCount = 1;
  }

  const cabinBonuses = getCombinedCabinBonuses(
    ship.shipCabins,
    ship.cabinOfficers,
    ship.officerStars,
  );
  const officerBonuses = getCombinedOfficerBonuses(ship);
  const base = 34 + ship.crew.length * 10 + (activeOfficerCount + shipsideOfficers.length) * 8;
  const meleeDmg = Math.round(
    base *
      (1 +
        cabinBonuses.plunderBonus +
        officerBonuses.cannonDmgBonus +
        (getMarqueBonuses(ship)?.plunderBonus ?? 0)) *
      meleeMult,
  );
  const boardingDmg = meleeDmg + champBonusDmg;

  const stolen =
    Math.round((20 + Math.min(45, target.maxHp * 0.12)) * plunderMultiplier(ship) * plunderMult) +
    bonusDuelGold;
  ship.treasuryGold += stolen;
  target.sailCrippleTimer = Math.max(target.sailCrippleTimer, 2.5);
  ship.boardingCd = BOARDING_COOLDOWN;

  applyDirectDamage(world, ship, target, boardingDmg, callbacks);

  const clashText = champion
    ? trilingual(
        `🏴‍☠️ 一擁而上！${ship.name} 眾將士殺上 ${target.name} 甲板，斬獲 ${boardingDmg} 傷並劫掠 ${stolen} 兩白銀！`,
        `🏴‍☠️ 一拥而上！${ship.name} 众将士杀上 ${target.name} 甲板，斩获 ${boardingDmg} 伤并劫掠 ${stolen} 两白银！`,
        `🏴‍☠️ All-Out Melee! ${ship.name} swarmed ${target.name}'s deck for ${boardingDmg} dmg & plundered ${stolen} taels!`,
      )
    : trilingual(
        `⚔️ ${ship.name} 發動接舷白刃戰！重創 ${target.name} 並劫掠 ${stolen} 兩白銀！`,
        `⚔️ ${ship.name} 发动接舷白刃战！重创 ${target.name} 并劫掠 ${stolen} 两白银！`,
        `⚔️ ${ship.name} boarded ${target.name}! Heavy melee damage & plundered ${stolen} taels!`,
      );
  world.pendingEvents.push({
    type: 'boarding_clash',
    x: ship.x,
    y: 3.5,
    z: ship.z,
    shipId: ship.id,
    targetId: target.id,
    targetX: target.x,
    targetZ: target.z,
    amount: stolen,
    text: clashText.en,
    textI18n: clashText,
    ...(duelResult ? { duelResult } : {}),
    ...(duelTextI18n ? { duelText: duelTextI18n.en, duelTextI18n } : {}),
    ...(sectStyle ? { sectStyle } : {}),
    ...(duelChampName ? { duelChampName } : {}),
    ...(duelChampIcon ? { duelChampIcon } : {}),
    ...(duelChampMartial !== undefined ? { duelChampMartial } : {}),
    ...(duelEnemyName ? { duelEnemyName } : {}),
    ...(duelEnemyMartial !== undefined ? { duelEnemyMartial } : {}),
    ...(duelArtName ? { duelArtName } : {}),
    meleeDamage: boardingDmg,
  });
  callbacks.onCaptainStateChanged?.(ship);
  return true;
}

export function activateSectSkill(
  world: WorldState,
  ship: ShipState,
  callbacks: SimCallbacks = {},
): { ok: boolean; error?: string } {
  if (!ship.alive) return { ok: false, error: 'Ship is sunk.' };
  if (!ship.sectSkill) return { ok: false, error: 'No active sect skill equipped.' };

  const skill = SECT_SKILLS[ship.sectSkill];
  if (!skill || skill.passive) return { ok: false, error: 'Selected sect skill is passive.' };
  if (ship.skillCooldown > 0) return { ok: false, error: 'Sect skill is on cooldown.' };

  const officerBonuses = getCombinedOfficerBonuses(ship);
  const cabinBonuses = getCombinedCabinBonuses(
    ship.shipCabins,
    ship.cabinOfficers,
    ship.officerStars,
  );
  const sectTier = getSectAffinityTier(ship.sectAffinity[ship.sectSkill] ?? 0);
  const marqueCdReduction = getMarqueBonuses(ship)?.skillCdReduction ?? 0;
  const skillCdMult = Math.max(
    0.25,
    1 -
      officerBonuses.skillCdBonus -
      cabinBonuses.skillCdBonus -
      sectTier.cdReduction -
      marqueCdReduction,
  );
  ship.skillCooldown = skill.cooldown * skillCdMult;
  const vetMult = veteranMultiplier(ship);
  const powerMult = 1 + sectTier.powerBonus;
  adjustSectAffinity(ship, ship.sectSkill, 2);

  let eventX = ship.x;
  let eventZ = ship.z;
  let targetId: string | undefined;
  let totalDmg = 0;

  switch (ship.sectSkill) {
    case 'tiangong_volley': {
      const target = findNearestEnemy(world, ship, 210);
      if (target) {
        eventX = target.x;
        eventZ = target.z;
        targetId = target.id;
        totalDmg = applyDirectDamage(world, ship, target, 45 * vetMult * powerMult, callbacks);
      }
      break;
    }
    case 'shushan_thunder': {
      const target = findNearestEnemy(world, ship, 220);
      if (target) {
        eventX = target.x;
        eventZ = target.z;
        targetId = target.id;
        totalDmg = applyDirectDamage(world, ship, target, 55 * vetMult * powerMult, callbacks);
      }
      break;
    }
    case 'qimen_wind': {
      ship.windBuffTimer = 6.0 * powerMult;
      break;
    }
    case 'kagemoon_slash': {
      const target = findNearestEnemy(world, ship, 155);
      if (target) {
        eventX = target.x;
        eventZ = target.z;
        targetId = target.id;
        target.speed *= 0.35;
        totalDmg = applyDirectDamage(world, ship, target, 60 * vetMult * powerMult, callbacks);
      }
      break;
    }
    case 'thunderbolt_blast': {
      const rangeSq = 165 * 165;
      for (const other of world.ships.values()) {
        if (!other.alive || other.id === ship.id || other.inSafeHarbor) continue;
        const dx = other.x - ship.x;
        const dz = other.z - ship.z;
        if (dx * dx + dz * dz <= rangeSq) {
          totalDmg += applyDirectDamage(world, ship, other, 50 * vetMult * powerMult, callbacks);
        }
      }
      break;
    }
    case 'blacktide_fury': {
      ship.portCooldown = 0;
      ship.starboardCooldown = 0;
      ship.hp = Math.min(ship.maxHp, ship.hp + Math.round(28 * powerMult));
      const rangeSq = 130 * 130;
      for (const other of world.ships.values()) {
        if (!other.alive || other.id === ship.id || other.inSafeHarbor) continue;
        const dx = other.x - ship.x;
        const dz = other.z - ship.z;
        if (dx * dx + dz * dz <= rangeSq) {
          totalDmg += applyDirectDamage(world, ship, other, 32 * vetMult * powerMult, callbacks);
        }
      }
      break;
    }
    default:
      break;
  }

  world.pendingEvents.push({
    type: 'sect_skill',
    x: eventX,
    y: 4,
    z: eventZ,
    shipId: ship.id,
    targetId,
    skillId: ship.sectSkill,
    amount: totalDmg > 0 ? totalDmg : undefined,
    text: skill.name.en,
    textI18n: skill.name,
  });

  return { ok: true };
}

function chooseAutoSide(world: WorldState, ship: ShipState): BroadsideSide {
  let nearestDist = Infinity;
  let chosen: BroadsideSide = ship.starboardCooldown <= ship.portCooldown ? 'starboard' : 'port';
  const star = starboardVector(ship.heading);
  for (const other of world.ships.values()) {
    if (other.id === ship.id || !other.alive || other.inSafeHarbor) continue;
    const dx = other.x - ship.x;
    const dz = other.z - ship.z;
    const d2 = dx * dx + dz * dz;
    if (d2 < nearestDist && d2 < 420 * 420) {
      nearestDist = d2;
      const dotStar = dx * star.x + dz * star.z;
      const desired: BroadsideSide = dotStar >= 0 ? 'starboard' : 'port';
      if (desired === 'starboard' && ship.starboardCooldown <= 0) chosen = 'starboard';
      else if (desired === 'port' && ship.portCooldown <= 0) chosen = 'port';
      else chosen = desired;
    }
  }
  return chosen;
}

// ---------------------------------------------------------------------------
// Port Economy, Shipyard, Crew, Sect NPCs & Commissions
// ---------------------------------------------------------------------------

export function applyUpgrade(
  ship: ShipState,
  kind: UpgradeKind,
): { ok: boolean; cost: number; level: number; error?: string } {
  const current =
    kind === 'hull' ? ship.hullUpgrade : kind === 'cannon' ? ship.cannonUpgrade : ship.sailUpgrade;
  if (current >= UPGRADE_MAX_LEVEL) {
    return { ok: false, cost: 0, level: current, error: 'Already at max level (5).' };
  }
  const cost = upgradeCost(current);
  if (ship.treasuryGold < cost) {
    return { ok: false, cost, level: current, error: `Need ${cost} taels silver.` };
  }
  ship.treasuryGold -= cost;
  const next = current + 1;
  if (kind === 'hull') {
    ship.hullUpgrade = next;
    ship.maxHp = maxHpForShip(
      ship.shipClass,
      next,
      ship.activeFigureheadId,
      ship.shipCabins,
      ship.cabinOfficers,
      ship.officerStars,
      ship.escorts,
      ship.marqueKingdom,
    );
    ship.hp = Math.min(ship.maxHp, ship.hp + HP_PER_HULL_LVL);
  } else if (kind === 'cannon') {
    ship.cannonUpgrade = next;
  } else {
    ship.sailUpgrade = next;
  }
  return { ok: true, cost, level: next };
}

export function triggerGatherSupplies(
  world: WorldState,
  shipId: string,
  _nowMs: number = Date.now(),
): { ok: boolean; gained?: number; messageI18n?: LocalizedText } {
  const ship = world.ships.get(shipId);
  if (!ship || !ship.alive || ship.kind !== 'player') {
    return {
      ok: false,
      messageI18n: trilingual('無法採集補給。', '无法采集补给。', 'Cannot forage supplies.'),
    };
  }
  if (ship.supplyGatherCooldown > 0) {
    const rem = Math.ceil(ship.supplyGatherCooldown);
    return {
      ok: false,
      messageI18n: trilingual(
        `海上採集冷卻中（尚餘 ${rem} 秒）。`,
        `海上采集冷却中（尚余 ${rem} 秒）。`,
        `Sea foraging on cooldown (${rem}s remaining).`,
      ),
    };
  }
  const isWetWeather = world.weather === 'monsoon' || world.weather === 'storm';
  const baseGain = isWetWeather ? 40 : 25;
  ship.maxSupplies = getShipMaxSupplies(ship);
  const before = ship.supplies;
  ship.supplies = Math.min(ship.maxSupplies, ship.supplies + baseGain);
  const gained = Math.round(ship.supplies - before);
  ship.supplyGatherCooldown = SUPPLY_GATHER_COOLDOWN;

  const messageI18n = isWetWeather
    ? trilingual(
        `🌧️ 趁著風雨收集雨水並捕獲海魚，艦隊補給 +${gained}！`,
        `🌧️ 趁着风雨收集雨水并捕获海鱼，舰队补给 +${gained}！`,
        `🌧️ Harvested rainwater & storm catch! Fleet supplies +${gained}!`,
      )
    : trilingual(
        `🎣 艦隊於海上垂釣採集淡水，補給 +${gained}！`,
        `🎣 舰队于海上垂钓采集淡水，补给 +${gained}！`,
        `🎣 Foraged fish & fresh water at sea! Fleet supplies +${gained}!`,
      );

  world.pendingEvents.push({
    type: 'supplies_gathered',
    x: ship.x,
    y: 4,
    z: ship.z,
    shipId: ship.id,
    amount: gained,
    text: messageI18n.en,
    textI18n: messageI18n,
  });

  return { ok: true, gained, messageI18n };
}

export function applyPortAction(
  world: WorldState,
  ship: ShipState,
  payload: PortActionPayload,
  callbacks: SimCallbacks = {},
  nowMs: number = Date.now(),
): PortActionResult {
  if (payload.action === 'set_formation') {
    const f = payload.formation;
    if (f !== 'line' && f !== 'wedge' && f !== 'crane') {
      return { ok: false, error: 'Invalid fleet formation.' };
    }
    ship.formation = f;
    const messageI18n =
      f === 'line'
        ? trilingual(
            '已切換艦隊陣型：【一字長蛇陣】（航速 +12%）',
            '已切换舰队阵型：【一字长蛇阵】（航速 +12%）',
            'Fleet formation set: Line Astern (+12% Speed)',
          )
        : f === 'wedge'
          ? trilingual(
              '已切換艦隊陣型：【鋒矢突擊陣】（砲火傷害 +15%，航速 -8%）',
              '已切换舰队阵型：【锋矢突击阵】（炮火伤害 +15%，航速 -8%）',
              'Fleet formation set: Wedge Assault (+15% Cannon DMG, -8% Speed)',
            )
          : trilingual(
              '已切換艦隊陣型：【鶴翼防禦陣】（減傷 +15%，航速 -6%）',
              '已切换舰队阵型：【鹤翼防御阵】（减伤 +15%，航速 -6%）',
              'Fleet formation set: Crane Wing (+15% DMG Reduction, -6% Speed)',
            );
    return { ok: true, messageI18n };
  }

  const port = findNearestDockablePort(ship.x, ship.z, world.ports);

  switch (payload.action) {
    case 'buy_good': {
      if (!port) return { ok: false, error: 'Must be docked at a port to trade.' };
      const goodId = payload.goodId;
      const good = goodId ? TRADE_GOODS[goodId] : undefined;
      if (!goodId || !good) return { ok: false, error: 'Unknown trade good.' };

      const qty = Math.floor(payload.qty ?? 1);
      if (!Number.isFinite(qty) || qty < 1 || qty > ship.cargoCap) {
        return { ok: false, error: 'Invalid trade quantity.' };
      }
      if (cargoUsedCount(ship.cargoItems) + qty > ship.cargoCap) {
        return { ok: false, error: 'Insufficient cargo hold space.' };
      }
      const portRep = ship.kingdomRep[port.kingdom] ?? 0;
      const portInvestLv = ship.portInvestments[port.id] ?? 0;
      const isOccupier = world.portForts.get(port.id)?.occupiedByShipId === ship.id;
      const baseBuyUnit = getPortBuyPrice(port, goodId, portRep, portInvestLv);
      const rawBuyAffMod =
        getAffinityTier(ship.portAffinity[port.id] ?? 0).priceMod +
        getAffinityTier(ship.kingdomAffinity[port.kingdom] ?? 0).priceMod * 0.5;
      const buyAffMod = isOccupier ? Math.max(0, rawBuyAffMod) : rawBuyAffMod;
      const affBuyUnit =
        buyAffMod !== 0 ? Math.max(1, Math.round(baseBuyUnit * (1 - buyAffMod))) : baseBuyUnit;
      const unitBuyPrice = isOccupier ? Math.max(1, Math.round(affBuyUnit * 0.85)) : affBuyUnit;
      const total = unitBuyPrice * qty;
      if (ship.treasuryGold < total) {
        return { ok: false, error: `Need ${total} taels silver.` };
      }
      ship.treasuryGold -= total;
      ship.cargoItems[goodId] = (ship.cargoItems[goodId] ?? 0) + qty;
      adjustPortAffinity(ship, port.id, 2);
      adjustKingdomAffinity(ship, port.kingdom, 1);
      return {
        ok: true,
        messageI18n: trilingual(
          `以 ${total} 兩購得【${good.name['zh-TW']}】×${qty}`,
          `以 ${total} 两购得【${good.name['zh-CN']}】×${qty}`,
          `Bought ${good.name.en} ×${qty} for ${total} taels`,
        ),
      };
    }

    case 'sell_good': {
      if (!port) return { ok: false, error: 'Must be docked at a port to trade.' };
      const goodId = payload.goodId;
      const good = goodId ? TRADE_GOODS[goodId] : undefined;
      if (!goodId || !good) return { ok: false, error: 'Unknown trade good.' };

      const owned = ship.cargoItems[goodId] ?? 0;
      if (owned <= 0) return { ok: false, error: 'You do not carry this trade good.' };

      const reqQty = payload.qty ?? 1;
      const sellQty = reqQty >= 999 ? owned : Math.min(owned, Math.max(1, Math.floor(reqQty)));
      const hasWealthAura = ship.learnedSkills.includes('wealth_aura');
      const portRep = ship.kingdomRep[port.kingdom] ?? 0;
      const officerSellBonus = getCombinedOfficerBonuses(ship).tradeSellBonus;
      const figureheadSellBonus = getActiveFigurehead(ship)?.tradeSellBonus ?? 0;
      const marqueSellBonus = getMarqueBonuses(ship)?.tradeSellBonus ?? 0;
      const totalSellBonus = officerSellBonus + figureheadSellBonus + marqueSellBonus;
      const portInvestLv = ship.portInvestments[port.id] ?? 0;
      const isOccupier = world.portForts.get(port.id)?.occupiedByShipId === ship.id;
      const baseSellUnit = getPortSellPrice(
        port,
        goodId,
        hasWealthAura,
        world.marketEvent,
        portRep,
        totalSellBonus,
        portInvestLv,
      );
      const rawSellAffMod =
        getAffinityTier(ship.portAffinity[port.id] ?? 0).priceMod +
        getAffinityTier(ship.kingdomAffinity[port.kingdom] ?? 0).priceMod * 0.5;
      const sellAffMod = isOccupier ? Math.max(0, rawSellAffMod) : rawSellAffMod;
      const affSellUnit =
        sellAffMod !== 0 ? Math.max(1, Math.round(baseSellUnit * (1 + sellAffMod))) : baseSellUnit;
      const unitSellPrice = isOccupier ? Math.max(1, Math.round(affSellUnit * 1.2)) : affSellUnit;
      const total = unitSellPrice * sellQty;
      const renownGain = Math.floor(total / 25);
      const repGain = Math.max(1, Math.min(8, sellQty));

      ship.treasuryGold += total;
      const remaining = owned - sellQty;
      if (remaining <= 0) delete ship.cargoItems[goodId];
      else ship.cargoItems[goodId] = remaining;
      ship.notoriety += renownGain;
      ship.kingdomRep[port.kingdom] = (ship.kingdomRep[port.kingdom] ?? 0) + repGain;
      adjustPortAffinity(ship, port.id, 2);
      adjustKingdomAffinity(ship, port.kingdom, 1);

      if (ship.activeQuestId) {
        const quest = QUEST_BY_ID[ship.activeQuestId];
        if (
          quest &&
          quest.kind === 'trade' &&
          quest.targetPortId === port.id &&
          quest.goodId === goodId
        ) {
          const needed = quest.goodQty ?? 1;
          ship.questProgress = Math.min(needed, ship.questProgress + sellQty);
        }
      }

      return {
        ok: true,
        messageI18n: trilingual(
          `售出【${good.name['zh-TW']}】×${sellQty}，獲銀 ${total} 兩${renownGain > 0 ? `（聲望 +${renownGain}）` : ''}`,
          `售出【${good.name['zh-CN']}】×${sellQty}，获银 ${total} 两${renownGain > 0 ? `（声望 +${renownGain}）` : ''}`,
          `Sold ${good.name.en} ×${sellQty} for ${total} taels${renownGain > 0 ? ` (+${renownGain} Renown)` : ''}`,
        ),
      };
    }

    case 'buy_ship': {
      if (!port) return { ok: false, error: 'Must be docked at a port with a shipyard.' };
      if (!portHasShipyard(port.id)) {
        return { ok: false, error: 'This port does not have a shipyard.' };
      }
      const nextClass = payload.shipClass;
      const newDef = nextClass ? SHIP_CLASSES[nextClass] : undefined;
      if (!nextClass || !newDef) return { ok: false, error: 'Invalid ship class.' };
      if (ship.shipClass === nextClass) {
        return { ok: false, error: 'You already command this vessel class.' };
      }
      const nextCabins = ship.shipCabins.slice(0, newDef.cabinSlots);
      const nextCabinOfficers = ship.cabinOfficers.slice(0, nextCabins.length);
      const nextCargoCap = cargoCapForShip(
        newDef.id,
        ship.escorts,
        ship.activeOfficerId,
        ship.officerDeck,
        ship.officerStars,
        nextCabins,
        nextCabinOfficers,
      );
      if (cargoUsedCount(ship.cargoItems) > nextCargoCap) {
        return { ok: false, error: 'Current cargo exceeds the new vessel capacity.' };
      }
      const tradeIn = Math.round(SHIP_CLASSES[ship.shipClass].cost * 0.5);
      const netCost = Math.max(0, newDef.cost - tradeIn);
      if (ship.treasuryGold < netCost) {
        return { ok: false, error: `Need ${netCost} taels silver (after trade-in).` };
      }

      ship.treasuryGold -= netCost;
      ship.shipClass = newDef.id;
      ship.shipCabins = nextCabins;
      ship.cabinOfficers = nextCabinOfficers;
      ship.cargoCap = nextCargoCap;
      ship.crewCap = getShipCrewCap(ship);
      if (ship.crew.length > ship.crewCap) {
        ship.crew = ship.crew.slice(0, ship.crewCap);
      }
      ship.maxHp = maxHpForShip(
        newDef.id,
        ship.hullUpgrade,
        ship.activeFigureheadId,
        ship.shipCabins,
        ship.cabinOfficers,
        ship.officerStars,
        ship.escorts,
        ship.marqueKingdom,
      );
      ship.hp = ship.maxHp;
      ship.maxSupplies = getShipMaxSupplies(ship);
      ship.supplies = Math.min(ship.maxSupplies, ship.supplies);

      const msg = trilingual(
        `已換購新艦【${newDef.name['zh-TW']}】（淨付 ${netCost} 兩）`,
        `已换购新舰【${newDef.name['zh-CN']}】（净付 ${netCost} 两）`,
        `Commissioned ${newDef.name.en} (net ${netCost} taels)`,
      );
      const event: WorldEvent = {
        type: 'upgrade',
        x: ship.x,
        y: 4,
        z: ship.z,
        shipId: ship.id,
        amount: netCost,
        text: msg.en,
        textI18n: msg,
      };
      world.pendingEvents.push(event);
      return { ok: true, messageI18n: msg, event };
    }

    case 'upgrade': {
      if (!port && !ship.inSafeHarbor) {
        return { ok: false, error: 'Must be in a safe harbor or docked port to upgrade.' };
      }
      const kind = payload.upgradeKind;
      if (kind !== 'hull' && kind !== 'cannon' && kind !== 'sail') {
        return { ok: false, error: 'Invalid upgrade kind.' };
      }
      const res = applyUpgrade(ship, kind);
      if (!res.ok) return { ok: false, error: res.error };

      const msg = trilingual(
        `船艦強化完成（Lv.${res.level}，花費 ${res.cost} 兩）`,
        `船舰强化完成（Lv.${res.level}，花费 ${res.cost} 两）`,
        `Ship upgraded to Lv.${res.level} (${res.cost} taels)`,
      );
      const event: WorldEvent = {
        type: 'upgrade',
        x: ship.x,
        y: 4,
        z: ship.z,
        shipId: ship.id,
        amount: res.cost,
        text: msg.en,
        textI18n: msg,
      };
      world.pendingEvents.push(event);
      return { ok: true, messageI18n: msg, event };
    }

    case 'repair_hull': {
      if (!port) return { ok: false, error: 'Must be docked at a port to repair hull.' };
      if (ship.hp >= ship.maxHp) {
        return { ok: false, error: 'Hull is already at full integrity.' };
      }
      const isOccupier = world.portForts.get(port.id)?.occupiedByShipId === ship.id;
      const freeRepair =
        isOccupier ||
        getKingdomRank(ship.kingdomRep[port.kingdom] ?? 0).freeRepair ||
        (ship.portInvestments[port.id] ?? 0) >= MAX_PORT_INVEST_LEVEL;
      const cost = repairHullCost(ship, freeRepair);
      if (ship.treasuryGold < cost) {
        return { ok: false, error: 'Not enough silver in treasury.' };
      }
      ship.treasuryGold -= cost;
      ship.hp = ship.maxHp;

      const msg = trilingual(
        `船體已於 ${port.name['zh-TW']} 修補完好！`,
        `船体已于 ${port.name['zh-CN']} 修补完好！`,
        `Hull fully repaired at ${port.name.en}!`,
      );
      const event: WorldEvent = {
        type: 'upgrade',
        x: ship.x,
        y: 4,
        z: ship.z,
        shipId: ship.id,
        amount: cost,
        text: msg.en,
        textI18n: msg,
      };
      world.pendingEvents.push(event);
      return { ok: true, messageI18n: msg, event };
    }

    case 'hire_crew': {
      if (!port) return { ok: false, error: 'Must be docked at a port to recruit crew.' };
      const crewId = payload.crewId;
      const def = crewId ? CREW_DEFS[crewId] : undefined;
      if (!crewId || !def) return { ok: false, error: 'Unknown crew specialty.' };
      if (def.onlyPortId && port.id !== def.onlyPortId) {
        return { ok: false, error: 'This crew can only be recruited at their home port.' };
      }
      ship.crewCap = getShipCrewCap(ship);
      if (ship.crew.length >= ship.crewCap) {
        return { ok: false, error: 'Crew quarters are full.' };
      }
      if (ship.treasuryGold < def.cost) {
        return { ok: false, error: `Need ${def.cost} taels silver.` };
      }
      ship.treasuryGold -= def.cost;
      ship.crew.push(def.id);
      return {
        ok: true,
        messageI18n: trilingual(
          `已招募【${def.name['zh-TW']}】（${def.bonusLabel['zh-TW']}）`,
          `已招募【${def.name['zh-CN']}】（${def.bonusLabel['zh-CN']}）`,
          `Recruited ${def.name.en} (${def.bonusLabel.en})`,
        ),
      };
    }

    case 'dismiss_crew': {
      if (!port) return { ok: false, error: 'Must be docked at a port to dismiss crew.' };
      const crewId = payload.crewId;
      const def = crewId ? CREW_DEFS[crewId] : undefined;
      if (!crewId || !def) return { ok: false, error: 'Unknown crew specialty.' };
      const idx = ship.crew.indexOf(crewId);
      if (idx < 0) return { ok: false, error: 'No crew member of that type aboard.' };

      ship.crew.splice(idx, 1);
      const refund = Math.round(def.cost * 0.4);
      ship.treasuryGold += refund;
      return {
        ok: true,
        messageI18n: trilingual(
          `已遣散【${def.name['zh-TW']}】，退回遣散銀 ${refund} 兩`,
          `已遣散【${def.name['zh-CN']}】，退回遣散银 ${refund} 两`,
          `Dismissed ${def.name.en}, refunded ${refund} taels`,
        ),
      };
    }

    case 'recruit_officer': {
      if (!port) return { ok: false, error: 'Must be docked at a port to recruit an officer.' };
      const officerId = payload.officerId;
      const officer = officerId ? OFFICER_DEFS[officerId] : undefined;
      if (!officerId || !officer) return { ok: false, error: 'Unknown naval officer.' };
      if (port.id !== officer.homePortId) {
        const homePort = PORT_BY_ID[officer.homePortId];
        const homeLabel = homePort ? homePort.name.en : officer.homePortId;
        return {
          ok: false,
          error: `${officer.name.en} can only be recruited at ${homeLabel}.`,
        };
      }
      if (ship.recruitedOfficers.includes(officer.id)) {
        return { ok: false, error: 'This naval officer has already been recruited.' };
      }
      const unlockStatus = checkOfficerUnlock(ship, officer);
      if (!unlockStatus.unlocked) {
        return {
          ok: false,
          error: 'You must complete this officer’s unlock trial first.',
          messageI18n: {
            'zh-TW': '🔒 尚未通過此名將的解鎖試煉，無法招募！',
            'zh-CN': '🔒 尚未通过此名将的解锁试炼，无法招募！',
            en: '🔒 Complete this officer’s unlock quest before recruiting!',
          },
        };
      }
      if (ship.treasuryGold < officer.cost) {
        return { ok: false, error: `Need ${officer.cost} taels silver.` };
      }
      ship.treasuryGold -= officer.cost;
      ship.recruitedOfficers.push(officer.id);
      ship.officerStars[officer.id] = 1;
      const emptySlot = OFFICER_SLOTS.find((slot) => ship.officerDeck[slot] === null);
      if (emptySlot) {
        ship.officerDeck[emptySlot] = officer.id;
      }
      ship.activeOfficerId = syncActiveOfficerId(ship.officerDeck);
      ship.cargoCap = getShipCargoCapacity(ship);
      callbacks.onCaptainStateChanged?.(ship);
      return {
        ok: true,
        messageI18n: emptySlot
          ? trilingual(
              `已招募名將副官【${officer.name['zh-TW']}・${officer.title['zh-TW']}】並任命至${OFFICER_SLOT_LABELS[emptySlot]['zh-TW']}（${officer.perkLabel['zh-TW']}）`,
              `已招募名将副官【${officer.name['zh-CN']}・${officer.title['zh-CN']}】并任命至${OFFICER_SLOT_LABELS[emptySlot]['zh-CN']}（${officer.perkLabel['zh-CN']}）`,
              `Recruited & assigned Naval Officer ${officer.name.en} to ${OFFICER_SLOT_LABELS[emptySlot].en} (${officer.perkLabel.en})`,
            )
          : trilingual(
              `已招募名將副官【${officer.name['zh-TW']}・${officer.title['zh-TW']}】入帳候命（三席已滿，可於名將錄調度）`,
              `已招募名将副官【${officer.name['zh-CN']}・${officer.title['zh-CN']}】入帐候命（三席已满，可于名将录调度）`,
              `Recruited Naval Officer ${officer.name.en} (${officer.title.en}) to reserve roster (bridge full)`,
            ),
      };
    }

    case 'assign_officer': {
      if (!port) return { ok: false, error: 'Must be docked at a port to assign an officer.' };
      const slot: OfficerSlotId =
        payload.officerSlot && OFFICER_SLOTS.includes(payload.officerSlot)
          ? payload.officerSlot
          : 'navigator';
      const slotLabel = OFFICER_SLOT_LABELS[slot];
      if (payload.officerId === null) {
        ship.officerDeck[slot] = null;
        ship.activeOfficerId = syncActiveOfficerId(ship.officerDeck);
        ship.cargoCap = getShipCargoCapacity(ship);
        callbacks.onCaptainStateChanged?.(ship);
        return {
          ok: true,
          messageI18n: trilingual(
            `已解除${slotLabel['zh-TW']}副官任命`,
            `已解除${slotLabel['zh-CN']}副官任命`,
            `Cleared ${slotLabel.en} officer assignment`,
          ),
        };
      }
      const officerId = payload.officerId;
      const officer = officerId ? OFFICER_DEFS[officerId] : undefined;
      if (!officerId || !officer) return { ok: false, error: 'Unknown naval officer.' };
      if (!ship.recruitedOfficers.includes(officer.id)) {
        return { ok: false, error: 'You have not recruited this naval officer yet.' };
      }
      for (const s of OFFICER_SLOTS) {
        if (ship.officerDeck[s] === officer.id) {
          ship.officerDeck[s] = null;
        }
      }
      ship.officerDeck[slot] = officer.id;
      ship.activeOfficerId = syncActiveOfficerId(ship.officerDeck);
      ship.cargoCap = getShipCargoCapacity(ship);
      callbacks.onCaptainStateChanged?.(ship);
      return {
        ok: true,
        messageI18n: trilingual(
          `已任命【${officer.name['zh-TW']}・${officer.title['zh-TW']}】入主${slotLabel['zh-TW']}（${officer.perkLabel['zh-TW']}）`,
          `已任命【${officer.name['zh-CN']}・${officer.title['zh-CN']}】入主${slotLabel['zh-CN']}（${officer.perkLabel['zh-CN']}）`,
          `Assigned ${officer.name.en} (${officer.title.en}) to ${slotLabel.en} (${officer.perkLabel.en})`,
        ),
      };
    }

    case 'promote_officer': {
      if (!port) return { ok: false, error: 'Must be docked at a port to promote an officer.' };
      const officerId = payload.officerId;
      const officer = officerId ? OFFICER_DEFS[officerId] : undefined;
      if (!officerId || !officer) return { ok: false, error: 'Unknown naval officer.' };
      if (!ship.recruitedOfficers.includes(officer.id)) {
        return { ok: false, error: 'You have not recruited this naval officer yet.' };
      }
      const curStars = clampNumber(
        Math.floor(ship.officerStars[officer.id] ?? 1),
        1,
        MAX_OFFICER_STARS,
      );
      const cost = getOfficerPromoteCost(officer, curStars);
      if (!cost) {
        return { ok: false, error: 'This officer has already reached maximum star rank (★3).' };
      }
      if (ship.treasuryGold < cost.silver) {
        return { ok: false, error: `Need ${cost.silver} taels silver.` };
      }
      if (ship.demonCores < cost.cores) {
        return { ok: false, error: `Need ${cost.cores} Demon Core(s).` };
      }
      ship.treasuryGold -= cost.silver;
      ship.demonCores -= cost.cores;
      const nextStars = curStars + 1;
      const prevMaxHp = ship.maxHp;
      ship.officerStars[officer.id] = nextStars;
      ship.maxHp = maxHpForShip(
        ship.shipClass,
        ship.hullUpgrade,
        ship.activeFigureheadId,
        ship.shipCabins,
        ship.cabinOfficers,
        ship.officerStars,
        ship.escorts,
        ship.marqueKingdom,
      );
      const hpDelta = ship.maxHp - prevMaxHp;
      if (hpDelta > 0) {
        ship.hp = Math.min(ship.maxHp, ship.hp + hpDelta);
      } else {
        ship.hp = Math.min(ship.maxHp, ship.hp);
      }
      ship.cargoCap = getShipCargoCapacity(ship);
      ship.crewCap = getShipCrewCap(ship);
      callbacks.onCaptainStateChanged?.(ship);
      const multPct = Math.round(getOfficerStarMultiplier(nextStars) * 100);
      return {
        ok: true,
        messageI18n: trilingual(
          `⭐ 名將升星成功！【${officer.name['zh-TW']}】晉升 ★${nextStars}（特性倍率 ${multPct}%）`,
          `⭐ 名将升星成功！【${officer.name['zh-CN']}】晋升 ★${nextStars}（特性倍率 ${multPct}%）`,
          `⭐ Officer Promoted! ${officer.name.en} reached ★${nextStars} (${multPct}% perk power)`,
        ),
      };
    }

    case 'gift_officer': {
      const officerId = payload.officerId;
      const officer = officerId ? OFFICER_DEFS[officerId] : undefined;
      if (!officerId || !officer) {
        return { ok: false, error: 'Unknown naval officer.' };
      }
      if (!ship.recruitedOfficers.includes(officer.id)) {
        return { ok: false, error: 'You have not recruited this naval officer yet.' };
      }
      const cur = clampNumber(Math.floor(ship.officerBonds[officer.id] ?? 0), 0, 100);
      if (cur >= 100) {
        return {
          ok: false,
          error: 'Bond with this officer is already maxed!',
          messageI18n: trilingual(
            '與該名將羈絆已達圓滿！',
            '与该名将羁绊已达圆满！',
            'Bond with this officer is already maxed!',
          ),
        };
      }
      if (ship.treasuryGold < OFFICER_GIFT_COST) {
        return {
          ok: false,
          error: `Need ${OFFICER_GIFT_COST} taels silver.`,
          messageI18n: trilingual(
            `銀兩不足，贈禮佳釀需 ${OFFICER_GIFT_COST} 兩。`,
            `银两不足，赠礼佳酿需 ${OFFICER_GIFT_COST} 两。`,
            `Not enough silver — officer gift costs ${OFFICER_GIFT_COST} taels.`,
          ),
        };
      }
      ship.treasuryGold -= OFFICER_GIFT_COST;
      const nextBond = Math.min(100, cur + OFFICER_GIFT_BOND_GAIN);
      ship.officerBonds[officer.id] = nextBond;
      ship.cargoCap = getShipCargoCapacity(ship);
      callbacks.onCaptainStateChanged?.(ship);
      const nextTier = getOfficerBondTier(nextBond);
      return {
        ok: true,
        messageI18n: trilingual(
          `🎁 贈與名酒珍禮！【${officer.name['zh-TW']}】羈絆升至 ${nextBond}/100（${nextTier.label['zh-TW']}）`,
          `🎁 赠与名酒珍礼！【${officer.name['zh-CN']}】羁绊升至 ${nextBond}/100（${nextTier.label['zh-CN']}）`,
          `🎁 Fine gift presented! ${officer.name.en}'s bond rose to ${nextBond}/100 (${nextTier.label.en})`,
        ),
      };
    }

    case 'spar_officer': {
      const officerId = payload.officerId;
      const officer = officerId ? OFFICER_DEFS[officerId] : undefined;
      if (!officerId || !officer) {
        return { ok: false, error: 'Unknown naval officer.' };
      }
      if (!ship.recruitedOfficers.includes(officer.id)) {
        return { ok: false, error: 'You have not recruited this naval officer yet.' };
      }
      const cur = clampNumber(Math.floor(ship.officerBonds[officer.id] ?? 0), 0, 100);
      const martialProfile = getOfficerMartialProfile(officer);
      const captainPower =
        52 + Math.min(35, Math.floor(ship.notoriety / 15)) + Math.floor(cur / 8);
      const officerPower = martialProfile.martialPower;
      let duelResult: 'win' | 'draw' | 'loss';
      if (captainPower >= officerPower + 2) {
        duelResult = 'win';
      } else if (captainPower <= officerPower - 8) {
        duelResult = 'loss';
      } else {
        duelResult = 'draw';
      }

      const nextBond = Math.min(100, cur + OFFICER_SPAR_BOND_GAIN);
      ship.officerBonds[officer.id] = nextBond;
      const renownGain = duelResult === 'win' ? 15 : 5;
      const sectAffinityGain = duelResult === 'win' ? 5 : 3;
      ship.notoriety += renownGain;
      adjustSectAffinity(ship, martialProfile.sectStyle, sectAffinityGain);
      ship.cargoCap = getShipCargoCapacity(ship);

      const duelTextI18n =
        duelResult === 'win'
          ? trilingual(
              `⚔️ 甲板切磋！船長（武力 ${captainPower}）破開【${officer.name['zh-TW']}】的「${martialProfile.duelArtName['zh-TW']}」勝出一籌！羈絆 +${OFFICER_SPAR_BOND_GAIN}、名聲 +${renownGain}、門派親和 +${sectAffinityGain}！`,
              `⚔️ 甲板切磋！船长（武力 ${captainPower}）破开【${officer.name['zh-CN']}】的「${martialProfile.duelArtName['zh-CN']}」胜出一筹！羁绊 +${OFFICER_SPAR_BOND_GAIN}、名声 +${renownGain}、门派亲和 +${sectAffinityGain}！`,
              `⚔️ Deck Spar! Captain (${captainPower}) bested ${officer.name.en}'s ${martialProfile.duelArtName.en}! Bond +${OFFICER_SPAR_BOND_GAIN}, Renown +${renownGain}, Sect Affinity +${sectAffinityGain}!`,
            )
          : duelResult === 'draw'
            ? trilingual(
                `⚔️ 甲板切磋！船長（武力 ${captainPower}）與【${officer.name['zh-TW']}】的「${martialProfile.duelArtName['zh-TW']}」旗鼓相當，惺惺相惜！羈絆 +${OFFICER_SPAR_BOND_GAIN}、名聲 +${renownGain}、門派親和 +${sectAffinityGain}！`,
                `⚔️ 甲板切磋！船长（武力 ${captainPower}）与【${officer.name['zh-CN']}】的「${martialProfile.duelArtName['zh-CN']}」旗鼓相当，惺惺相惜！羁绊 +${OFFICER_SPAR_BOND_GAIN}、名声 +${renownGain}、门派亲和 +${sectAffinityGain}！`,
                `⚔️ Deck Spar! Captain (${captainPower}) fought ${officer.name.en}'s ${martialProfile.duelArtName.en} to a spirited draw! Bond +${OFFICER_SPAR_BOND_GAIN}, Renown +${renownGain}, Sect Affinity +${sectAffinityGain}!`,
              )
            : trilingual(
                `⚔️ 甲板切磋！【${officer.name['zh-TW']}】（武力 ${officerPower}）以「${martialProfile.duelArtName['zh-TW']}」點到為止，船長獲益匪淺！羈絆 +${OFFICER_SPAR_BOND_GAIN}、名聲 +${renownGain}、門派親和 +${sectAffinityGain}！`,
                `⚔️ 甲板切磋！【${officer.name['zh-CN']}】（武力 ${officerPower}）以「${martialProfile.duelArtName['zh-CN']}」点到为止，船长获益匪浅！羁绊 +${OFFICER_SPAR_BOND_GAIN}、名声 +${renownGain}、门派亲和 +${sectAffinityGain}！`,
                `⚔️ Deck Spar! ${officer.name.en} (${officerPower}) showcased ${martialProfile.duelArtName.en} with masterly restraint — valuable lesson! Bond +${OFFICER_SPAR_BOND_GAIN}, Renown +${renownGain}, Sect Affinity +${sectAffinityGain}!`,
              );

      const sparEvent: WorldEvent = {
        type: 'officer_spar',
        x: ship.x,
        y: 3.5,
        z: ship.z,
        shipId: ship.id,
        officerId: officer.id,
        duelResult,
        sectStyle: martialProfile.sectStyle,
        duelText: duelTextI18n.en,
        duelTextI18n,
        text: duelTextI18n.en,
        textI18n: duelTextI18n,
        duelChampName: officer.name,
        duelChampIcon: officer.icon,
        duelChampMartial: captainPower,
        duelEnemyName: officer.name.en,
        duelEnemyMartial: officerPower,
        duelArtName: martialProfile.duelArtName,
      };
      world.pendingEvents.push(sparEvent);
      callbacks.onCaptainStateChanged?.(ship);
      return {
        ok: true,
        messageI18n: duelTextI18n,
        event: sparEvent,
      };
    }

    case 'buy_figurehead': {
      if (!port) return { ok: false, error: 'Must be docked at a port to forge a figurehead.' };
      const figureheadId = payload.figureheadId;
      const fh = figureheadId ? FIGUREHEAD_DEFS[figureheadId] : undefined;
      if (!figureheadId || !fh) return { ok: false, error: 'Unknown legendary figurehead.' };
      if (ship.ownedFigureheads.includes(fh.id)) {
        return { ok: false, error: 'You already own this figurehead.' };
      }
      if (ship.treasuryGold < fh.costSilver) {
        return { ok: false, error: `Need ${fh.costSilver} taels silver.` };
      }
      if (ship.demonCores < fh.costCores) {
        return { ok: false, error: `Need ${fh.costCores} Demon Core(s).` };
      }
      ship.treasuryGold -= fh.costSilver;
      ship.demonCores -= fh.costCores;
      ship.ownedFigureheads.push(fh.id);
      const prevMaxHp = ship.maxHp;
      ship.activeFigureheadId = fh.id;
      ship.maxHp = maxHpForShip(
        ship.shipClass,
        ship.hullUpgrade,
        ship.activeFigureheadId,
        ship.shipCabins,
        ship.cabinOfficers,
        ship.officerStars,
        ship.escorts,
        ship.marqueKingdom,
      );
      const hpDelta = ship.maxHp - prevMaxHp;
      if (hpDelta > 0) {
        ship.hp = Math.min(ship.maxHp, ship.hp + hpDelta);
      } else {
        ship.hp = Math.min(ship.maxHp, ship.hp);
      }
      callbacks.onCaptainStateChanged?.(ship);
      return {
        ok: true,
        messageI18n: trilingual(
          `已鍛造並安裝傳奇船首像【${fh.name['zh-TW']}】（${fh.perkLabel['zh-TW']}）`,
          `已锻造并安装传奇船首像【${fh.name['zh-CN']}】（${fh.perkLabel['zh-CN']}）`,
          `Forged & mounted Legendary Figurehead: ${fh.name.en} (${fh.perkLabel.en})`,
        ),
      };
    }

    case 'equip_figurehead': {
      if (!port) return { ok: false, error: 'Must be docked at a port to equip a figurehead.' };
      if (payload.figureheadId === null) {
        ship.activeFigureheadId = null;
        ship.maxHp = maxHpForShip(
          ship.shipClass,
          ship.hullUpgrade,
          null,
          ship.shipCabins,
          ship.cabinOfficers,
          ship.officerStars,
          ship.escorts,
          ship.marqueKingdom,
        );
        ship.hp = Math.min(ship.hp, ship.maxHp);
        callbacks.onCaptainStateChanged?.(ship);
        return {
          ok: true,
          messageI18n: trilingual(
            '已卸下當前傳奇船首像',
            '已卸下当前传奇船首像',
            'Unequipped active ship figurehead',
          ),
        };
      }
      const figureheadId = payload.figureheadId;
      const fh = figureheadId ? FIGUREHEAD_DEFS[figureheadId] : undefined;
      if (!figureheadId || !fh) return { ok: false, error: 'Unknown legendary figurehead.' };
      if (!ship.ownedFigureheads.includes(fh.id)) {
        return { ok: false, error: 'You have not forged this figurehead yet.' };
      }
      ship.activeFigureheadId = fh.id;
      ship.maxHp = maxHpForShip(
        ship.shipClass,
        ship.hullUpgrade,
        ship.activeFigureheadId,
        ship.shipCabins,
        ship.cabinOfficers,
        ship.officerStars,
        ship.escorts,
        ship.marqueKingdom,
      );
      ship.hp = Math.min(ship.hp, ship.maxHp);
      callbacks.onCaptainStateChanged?.(ship);
      return {
        ok: true,
        messageI18n: trilingual(
          `已安裝傳奇船首像【${fh.name['zh-TW']}】（${fh.perkLabel['zh-TW']}）`,
          `已安装传奇船首像【${fh.name['zh-CN']}】（${fh.perkLabel['zh-CN']}）`,
          `Mounted Legendary Figurehead: ${fh.name.en} (${fh.perkLabel.en})`,
        ),
      };
    }

    case 'install_cabin': {
      if (!port) return { ok: false, error: 'Must be docked at a port to refit ship cabins.' };
      const cabinId = payload.cabinId;
      const cabin = cabinId ? CABIN_DEFS[cabinId] : undefined;
      if (!cabinId || !cabin) return { ok: false, error: 'Unknown ship cabin module.' };
      const maxSlots = SHIP_CLASSES[ship.shipClass].cabinSlots;
      const requestedIdx =
        payload.cabinSlotIndex !== undefined
          ? Math.floor(payload.cabinSlotIndex)
          : ship.shipCabins.length;
      if (!Number.isFinite(requestedIdx) || requestedIdx < 0 || requestedIdx >= maxSlots) {
        return {
          ok: false,
          error: `Cabin slot out of range (max ${maxSlots} slots on this vessel).`,
        };
      }
      if (ship.treasuryGold < cabin.cost) {
        return { ok: false, error: `Need ${cabin.cost} taels silver.` };
      }
      const targetIdx = Math.min(requestedIdx, ship.shipCabins.length);
      ship.treasuryGold -= cabin.cost;
      const prevMaxHp = ship.maxHp;
      ship.shipCabins[targetIdx] = cabin.id;
      while (ship.cabinOfficers.length < ship.shipCabins.length) {
        ship.cabinOfficers.push(null);
      }
      ship.maxHp = maxHpForShip(
        ship.shipClass,
        ship.hullUpgrade,
        ship.activeFigureheadId,
        ship.shipCabins,
        ship.cabinOfficers,
        ship.officerStars,
        ship.escorts,
        ship.marqueKingdom,
      );
      const hpDelta = ship.maxHp - prevMaxHp;
      if (hpDelta > 0) {
        ship.hp = Math.min(ship.maxHp, ship.hp + hpDelta);
      } else {
        ship.hp = Math.min(ship.maxHp, ship.hp);
      }
      ship.cargoCap = getShipCargoCapacity(ship);
      ship.crewCap = getShipCrewCap(ship);
      if (ship.crew.length > ship.crewCap) {
        ship.crew = ship.crew.slice(0, ship.crewCap);
      }
      ship.maxSupplies = getShipMaxSupplies(ship);
      ship.supplies = Math.min(ship.maxSupplies, ship.supplies);
      callbacks.onCaptainStateChanged?.(ship);
      return {
        ok: true,
        messageI18n: trilingual(
          `🔧 已改裝第 ${targetIdx + 1} 號船艙為【${cabin.name['zh-TW']}】（${cabin.perkLabel['zh-TW']}，花費 ${cabin.cost} 兩）`,
          `🔧 已改装第 ${targetIdx + 1} 号船舱为【${cabin.name['zh-CN']}】（${cabin.perkLabel['zh-CN']}，花费 ${cabin.cost} 两）`,
          `🔧 Refitted Cabin #${targetIdx + 1} to ${cabin.name.en} (${cabin.perkLabel.en}, ${cabin.cost} taels)`,
        ),
      };
    }

    case 'assign_cabin_officer': {
      if (!port) return { ok: false, error: 'Must be docked at a port to assign cabin officers.' };
      const slotIdx = Math.floor(payload.cabinSlotIndex ?? 0);
      if (
        !Number.isFinite(slotIdx) ||
        slotIdx < 0 ||
        slotIdx >= ship.shipCabins.length ||
        !ship.shipCabins[slotIdx]
      ) {
        return { ok: false, error: 'No installed cabin in this slot.' };
      }
      while (ship.cabinOfficers.length < ship.shipCabins.length) {
        ship.cabinOfficers.push(null);
      }
      const cabin = CABIN_DEFS[ship.shipCabins[slotIdx]];
      const prevMaxHp = ship.maxHp;

      if (payload.officerId === null || payload.officerId === undefined) {
        ship.cabinOfficers[slotIdx] = null;
        ship.maxHp = maxHpForShip(
          ship.shipClass,
          ship.hullUpgrade,
          ship.activeFigureheadId,
          ship.shipCabins,
          ship.cabinOfficers,
          ship.officerStars,
          ship.escorts,
          ship.marqueKingdom,
        );
        ship.hp = Math.min(ship.maxHp, ship.hp);
        ship.cargoCap = getShipCargoCapacity(ship);
        ship.crewCap = getShipCrewCap(ship);
        if (ship.crew.length > ship.crewCap) {
          ship.crew = ship.crew.slice(0, ship.crewCap);
        }
        callbacks.onCaptainStateChanged?.(ship);
        return {
          ok: true,
          messageI18n: trilingual(
            `已撤回第 ${slotIdx + 1} 號船艙【${cabin.name['zh-TW']}】的駐艙副官`,
            `已撤回第 ${slotIdx + 1} 号船舱【${cabin.name['zh-CN']}】的驻舱副官`,
            `Unassigned officer from Cabin #${slotIdx + 1} (${cabin.name.en})`,
          ),
        };
      }

      const officerId = payload.officerId;
      const officer = OFFICER_DEFS[officerId];
      if (!officer || !ship.recruitedOfficers.includes(officerId)) {
        return { ok: false, error: 'You have not recruited this naval officer yet.' };
      }
      for (let i = 0; i < ship.cabinOfficers.length; i++) {
        if (ship.cabinOfficers[i] === officerId) {
          ship.cabinOfficers[i] = null;
        }
      }
      ship.cabinOfficers[slotIdx] = officerId;
      ship.maxHp = maxHpForShip(
        ship.shipClass,
        ship.hullUpgrade,
        ship.activeFigureheadId,
        ship.shipCabins,
        ship.cabinOfficers,
        ship.officerStars,
        ship.escorts,
        ship.marqueKingdom,
      );
      const hpDelta = ship.maxHp - prevMaxHp;
      if (hpDelta > 0) {
        ship.hp = Math.min(ship.maxHp, ship.hp + hpDelta);
      } else {
        ship.hp = Math.min(ship.maxHp, ship.hp);
      }
      ship.cargoCap = getShipCargoCapacity(ship);
      ship.crewCap = getShipCrewCap(ship);
      if (ship.crew.length > ship.crewCap) {
        ship.crew = ship.crew.slice(0, ship.crewCap);
      }
      const stars = clampNumber(
        Math.floor(ship.officerStars[officerId] ?? 1),
        1,
        MAX_OFFICER_STARS,
      );
      const synergyPct = Math.round((0.5 + (stars - 1) * 0.15) * 100);
      callbacks.onCaptainStateChanged?.(ship);
      return {
        ok: true,
        messageI18n: trilingual(
          `🚢 已指派【${officer.name['zh-TW']}】駐守第 ${slotIdx + 1} 號艙【${cabin.name['zh-TW']}】（艙房效能 +${synergyPct}%）`,
          `🚢 已指派【${officer.name['zh-CN']}】驻守第 ${slotIdx + 1} 号舱【${cabin.name['zh-CN']}】（舱房效能 +${synergyPct}%）`,
          `🚢 Stationed ${officer.name.en} in Cabin #${slotIdx + 1} (${cabin.name.en}, +${synergyPct}% room synergy)`,
        ),
      };
    }

    case 'buy_escort': {
      if (!port) return { ok: false, error: 'Must be docked at a port with a shipyard.' };
      if (!portHasShipyard(port.id)) {
        return { ok: false, error: 'This port does not have a shipyard.' };
      }
      const escortKind = payload.escortKind;
      const def =
        escortKind && Object.prototype.hasOwnProperty.call(ESCORT_DEFS, escortKind)
          ? ESCORT_DEFS[escortKind]
          : undefined;
      if (!escortKind || !def) return { ok: false, error: 'Invalid escort vessel type.' };
      if (ship.escorts.length >= MAX_ESCORTS) {
        return { ok: false, error: `Escort fleet is full (max ${MAX_ESCORTS}).` };
      }
      if (ship.treasuryGold < def.cost) {
        return { ok: false, error: `Need ${def.cost} taels silver.` };
      }
      ship.treasuryGold -= def.cost;
      const prevMaxHp = ship.maxHp;
      ship.escorts.push(escortKind);
      ship.escortCooldowns.push(0);
      ship.cargoCap = getShipCargoCapacity(ship);
      ship.maxHp = maxHpForShip(
        ship.shipClass,
        ship.hullUpgrade,
        ship.activeFigureheadId,
        ship.shipCabins,
        ship.cabinOfficers,
        ship.officerStars,
        ship.escorts,
        ship.marqueKingdom,
      );
      const hpDelta = ship.maxHp - prevMaxHp;
      if (hpDelta > 0) {
        ship.hp = Math.min(ship.maxHp, ship.hp + hpDelta);
      }

      const msg = trilingual(
        `已編入護航艦【${def.name['zh-TW']}】（艙容 +${def.cargoBonus}，花費 ${def.cost} 兩）`,
        `已编入护航舰【${def.name['zh-CN']}】（舱容 +${def.cargoBonus}，花费 ${def.cost} 两）`,
        `Commissioned ${def.name.en} (+${def.cargoBonus} hold, ${def.cost} taels)`,
      );
      const event: WorldEvent = {
        type: 'upgrade',
        x: ship.x,
        y: 4,
        z: ship.z,
        shipId: ship.id,
        amount: def.cost,
        text: msg.en,
        textI18n: msg,
      };
      world.pendingEvents.push(event);
      return { ok: true, messageI18n: msg, event };
    }

    case 'dismiss_escort': {
      if (!port) return { ok: false, error: 'Must be docked at a port to dismiss an escort.' };
      if (ship.escorts.length === 0) {
        return { ok: false, error: 'No escort vessels in your fleet.' };
      }
      const idx =
        payload.escortIndex !== undefined
          ? Math.floor(payload.escortIndex)
          : ship.escorts.length - 1;
      if (!Number.isFinite(idx) || idx < 0 || idx >= ship.escorts.length) {
        return { ok: false, error: 'Invalid escort index.' };
      }
      const removedKind = ship.escorts[idx];
      const def = ESCORT_DEFS[removedKind];
      ship.escorts.splice(idx, 1);
      ship.escortCooldowns.splice(idx, 1);
      ship.cargoCap = getShipCargoCapacity(ship);
      ship.maxHp = maxHpForShip(
        ship.shipClass,
        ship.hullUpgrade,
        ship.activeFigureheadId,
        ship.shipCabins,
        ship.cabinOfficers,
        ship.officerStars,
        ship.escorts,
        ship.marqueKingdom,
      );
      ship.hp = Math.min(ship.hp, ship.maxHp);
      const refund = Math.floor(def.cost * 0.4);
      ship.treasuryGold += refund;

      return {
        ok: true,
        messageI18n: trilingual(
          `已解編護航艦【${def.name['zh-TW']}】，退回折價銀 ${refund} 兩`,
          `已解编护航舰【${def.name['zh-CN']}】，退回折价银 ${refund} 两`,
          `Dismissed ${def.name.en}, refunded ${refund} taels`,
        ),
      };
    }

    case 'interact_npc': {
      if (!port) return { ok: false, error: 'Must be docked at a port to visit NPCs.' };
      const building = port.buildings.find((b) => b.id === payload.buildingId);
      const choice = building?.choices.find((c) => c.id === payload.choiceId);
      if (!building || !choice) {
        return { ok: false, error: 'Building or interaction choice not found.' };
      }
      const visitKey = `${port.id}:${building.id}:${choice.id}`;

      switch (choice.effect) {
        case 'learn_skill': {
          const skillId = choice.skillId;
          const skill = skillId ? SECT_SKILLS[skillId] : undefined;
          if (!skillId || !skill) {
            return { ok: false, error: 'Missing sect skill definition.' };
          }
          if (ship.learnedSkills.includes(skillId)) {
            return {
              ok: true,
              messageI18n: trilingual(
                `已精通${skill.name['zh-TW']}，無需重複繳納銀兩。`,
                `已精通${skill.name['zh-CN']}，无需重复缴纳银两。`,
                `Already mastered ${skill.name.en} — no repeat fee charged.`,
              ),
            };
          }
          const cost = choice.costGold ?? 0;
          if (ship.treasuryGold < cost) {
            return { ok: false, error: `Need ${cost} taels silver.` };
          }
          ship.treasuryGold -= cost;
          ship.learnedSkills.push(skillId);
          if (!skill.passive) {
            ship.sectSkill = skillId;
          }
          ship.notoriety += choice.rewardRenown ?? 10;
          adjustSectAffinity(ship, skillId, 15);

          const event: WorldEvent = {
            type: 'sect_skill',
            x: ship.x,
            y: 4,
            z: ship.z,
            shipId: ship.id,
            skillId,
            text: skill.name.en,
            textI18n: skill.name,
          };
          world.pendingEvents.push(event);
          return { ok: true, messageI18n: choice.resultText, event };
        }

        case 'heal_blessing': {
          const cost = choice.costGold ?? 0;
          if (ship.treasuryGold < cost) {
            return { ok: false, error: `Need ${cost} taels silver.` };
          }
          ship.treasuryGold -= cost;
          ship.hp = ship.maxHp;
          ship.windBuffTimer = Math.max(ship.windBuffTimer, 15);
          ship.notoriety += choice.rewardRenown ?? 0;
          return { ok: true, messageI18n: choice.resultText };
        }

        case 'exchange_core': {
          if (ship.demonCores > 0) {
            ship.demonCores -= 1;
          } else if ((ship.cargoItems['demon_core_good'] ?? 0) > 0) {
            const rem = ship.cargoItems['demon_core_good'] - 1;
            if (rem <= 0) delete ship.cargoItems['demon_core_good'];
            else ship.cargoItems['demon_core_good'] = rem;
          } else {
            return {
              ok: false,
              error: '需要寒北妖核（擊沉北溟妖艦或採購寒北妖核） / Requires a Northern Demon Core.',
            };
          }
          ship.treasuryGold += choice.rewardGold ?? 220;
          ship.notoriety += choice.rewardRenown ?? 35;
          return { ok: true, messageI18n: choice.resultText };
        }

        case 'intel_gold': {
          if (!ship.visitedEvents.includes(visitKey)) {
            ship.visitedEvents.push(visitKey);
            ship.treasuryGold += choice.rewardGold ?? 0;
            ship.notoriety += choice.rewardRenown ?? 0;
          }
          return { ok: true, messageI18n: choice.resultText };
        }

        case 'lore': {
          if (!ship.visitedEvents.includes(visitKey)) {
            ship.visitedEvents.push(visitKey);
            ship.notoriety += choice.rewardRenown ?? 0;
          }
          return { ok: true, messageI18n: choice.resultText };
        }

        case 'wager': {
          const cost = choice.costGold ?? 0;
          if (ship.treasuryGold < cost) {
            return { ok: false, error: `Need ${cost} taels silver to wager.` };
          }
          ship.treasuryGold -= cost;
          if (Math.random() < 0.62) {
            ship.treasuryGold += choice.rewardGold ?? 0;
            ship.notoriety += choice.rewardRenown ?? 0;
            return { ok: true, messageI18n: choice.resultText };
          }
          return {
            ok: true,
            messageI18n: trilingual(
              `這回風向欠佳，輸了 ${cost} 兩賭注！莊家笑納碎銀：「下個潮頭再來翻本！」`,
              `这回风向欠佳，输了 ${cost} 两赌注！庄家笑纳碎银：「下个潮头再来翻本！」`,
              `Rough luck—you lost ${cost} taels! The house grins: "Try again on the next tide!"`,
            ),
          };
        }

        default:
          return { ok: false, error: 'Unsupported NPC choice effect.' };
      }
    }

    case 'equip_skill': {
      const skillId = payload.skillId;
      const skill = skillId ? SECT_SKILLS[skillId] : undefined;
      if (!skillId || !skill) return { ok: false, error: 'Unknown sect skill.' };
      if (!ship.learnedSkills.includes(skillId)) {
        return { ok: false, error: 'You have not learned this sect skill yet.' };
      }
      if (skill.passive) {
        return { ok: false, error: 'Passive sect skills are always active and cannot be equipped.' };
      }
      ship.sectSkill = skillId;
      return {
        ok: true,
        messageI18n: trilingual(
          `已裝備絕學${skill.name['zh-TW']}`,
          `已装备绝学${skill.name['zh-CN']}`,
          `Equipped ${skill.name.en}`,
        ),
      };
    }

    case 'accept_quest': {
      const questId = payload.questId;
      const quest = questId ? QUEST_BY_ID[questId] : undefined;
      if (!questId || !quest) return { ok: false, error: 'Unknown maritime commission.' };
      ship.activeQuestId = quest.id;
      if (
        quest.kind === 'discovery' &&
        quest.targetPortId &&
        ship.discoveries.includes(quest.targetPortId)
      ) {
        ship.questProgress = 1;
      } else {
        ship.questProgress = 0;
      }
      return {
        ok: true,
        messageI18n: trilingual(
          `已接下委託【${quest.title['zh-TW']}】`,
          `已接下委托【${quest.title['zh-CN']}】`,
          `Accepted commission: ${quest.title.en}`,
        ),
      };
    }

    case 'claim_quest': {
      const activeId = payload.questId ?? ship.activeQuestId;
      if (!ship.activeQuestId || ship.activeQuestId !== activeId) {
        return { ok: false, error: 'No matching active commission.' };
      }
      const quest = QUEST_BY_ID[ship.activeQuestId];
      if (!quest) return { ok: false, error: 'Commission definition missing.' };

      const target =
        quest.kind === 'trade'
          ? (quest.goodQty ?? 1)
          : quest.kind === 'bounty'
            ? (quest.targetCount ?? 1)
            : 1;
      if (ship.questProgress < target) {
        return { ok: false, error: 'Commission objectives are not yet complete.' };
      }

      ship.treasuryGold += quest.rewardGold;
      ship.notoriety += quest.rewardRenown;
      const repKingdom: KingdomId = port?.kingdom ?? PORT_BY_ID[quest.originPortId]?.kingdom ?? 'republic';
      ship.kingdomRep[repKingdom] = (ship.kingdomRep[repKingdom] ?? 0) + 12;
      const questPortId = port?.id ?? quest.originPortId;
      if (questPortId && PORT_BY_ID[questPortId]) {
        adjustPortAffinity(ship, questPortId, 12);
      }
      adjustKingdomAffinity(ship, repKingdom, 8);
      if (!ship.completedQuests.includes(quest.id)) {
        ship.completedQuests.push(quest.id);
      }
      ship.activeQuestId = null;
      ship.questProgress = 0;
      callbacks.onCaptainStateChanged?.(ship);
      return {
        ok: true,
        messageI18n: trilingual(
          `委託【${quest.title['zh-TW']}】完成！獲賞銀 ${quest.rewardGold} 兩、聲望 +${quest.rewardRenown}`,
          `委托【${quest.title['zh-CN']}】完成！获赏银 ${quest.rewardGold} 两、声望 +${quest.rewardRenown}`,
          `Completed ${quest.title.en}! Earned ${quest.rewardGold} taels & +${quest.rewardRenown} Renown`,
        ),
      };
    }

    case 'advance_story': {
      const storyId = payload.storyId;
      const chain = storyId ? STORY_CHAIN_BY_ID[storyId] : undefined;
      if (!storyId || !chain) {
        return { ok: false, error: 'Unknown story chain.' };
      }
      const stage = ship.storyProgress[storyId] ?? 0;
      if (stage >= chain.chapters.length) {
        return { ok: false, error: 'Story chain already completed.' };
      }
      const chapter = chain.chapters[stage];
      const targetPort = PORT_BY_ID[chapter.targetPortId];
      const atTargetPort =
        ship.dockedPortId === chapter.targetPortId ||
        port?.id === chapter.targetPortId ||
        (targetPort
          ? Math.hypot(ship.x - targetPort.x, ship.z - targetPort.z) <= targetPort.harborRadius
          : false);
      if (!atTargetPort) {
        const portLabel = targetPort ? targetPort.name.en : chapter.targetPortId;
        return { ok: false, error: `Must be at ${portLabel} to advance this chapter.` };
      }

      ship.storyProgress[storyId] = stage + 1;
      ship.treasuryGold += chapter.rewardGold;
      ship.kingdomRep[chain.kingdom] =
        (ship.kingdomRep[chain.kingdom] ?? 0) + chapter.rewardRep;
      ship.notoriety += chapter.rewardNotoriety;
      if (chapter.rewardDemonCores && chapter.rewardDemonCores > 0) {
        ship.demonCores += chapter.rewardDemonCores;
      }

      const coreSuffixTW = chapter.rewardDemonCores ? `、妖核 ×${chapter.rewardDemonCores}` : '';
      const coreSuffixCN = chapter.rewardDemonCores ? `、妖核 ×${chapter.rewardDemonCores}` : '';
      const coreSuffixEN = chapter.rewardDemonCores
        ? `, +${chapter.rewardDemonCores} Demon Cores`
        : '';
      const msg = trilingual(
        `${chain.title['zh-TW']}・${chapter.title['zh-TW']}完成！獲得 ${chapter.rewardGold} 兩、勢力聲望 +${chapter.rewardRep}、名聲 +${chapter.rewardNotoriety}${coreSuffixTW}`,
        `${chain.title['zh-CN']}・${chapter.title['zh-CN']}完成！获得 ${chapter.rewardGold} 两、势力声望 +${chapter.rewardRep}、名声 +${chapter.rewardNotoriety}${coreSuffixCN}`,
        `${chain.title.en} — ${chapter.title.en} complete! +${chapter.rewardGold} taels, +${chapter.rewardRep} Rep, +${chapter.rewardNotoriety} Renown${coreSuffixEN}`,
      );
      const event: WorldEvent = {
        type: 'discovery',
        x: ship.x,
        y: 5,
        z: ship.z,
        shipId: ship.id,
        portId: chapter.targetPortId,
        amount: chapter.rewardGold,
        text: msg.en,
        textI18n: msg,
      };
      world.pendingEvents.push(event);
      return { ok: true, messageI18n: msg, event };
    }

    case 'hear_rumor': {
      if (!port) {
        return { ok: false, error: 'Must be docked at a port to hear tavern rumors.' };
      }
      const rumors = PORT_RUMORS[port.id];
      if (!rumors || rumors.length === 0) {
        return { ok: false, error: 'No tavern rumors available at this port.' };
      }
      const rumor = rumors[world.tick % rumors.length];
      const rumorKey = `rumor:${port.id}`;
      if (!ship.visitedEvents.includes(rumorKey)) {
        ship.visitedEvents.push(rumorKey);
        ship.notoriety += 5;
        ship.kingdomRep[port.kingdom] = (ship.kingdomRep[port.kingdom] ?? 0) + 3;
      }
      return { ok: true, messageI18n: rumor };
    }

    case 'treat_crew': {
      if (!port) {
        return { ok: false, error: 'Must be docked at a port to treat the crew.' };
      }
      if (ship.treasuryGold < TAVERN_FEAST_COST) {
        return { ok: false, error: 'Not enough silver to treat the crew.' };
      }
      ship.treasuryGold -= TAVERN_FEAST_COST;
      ship.hp = Math.min(ship.maxHp, ship.hp + TAVERN_FEAST_HEAL_HP);
      ship.supplies = Math.min(ship.maxSupplies, ship.supplies + 25);
      ship.crewFeastTimer = TAVERN_FEAST_DURATION_SEC;
      adjustPortAffinity(ship, port.id, 5);
      return {
        ok: true,
        messageI18n: trilingual(
          '🍻 全艦水手豪飲歡呼！士氣如虹（航速 +12%、裝填 +15%、搶修 +20%，持續 3 分鐘）',
          '🍻 全舰水手豪饮欢呼！士气如虹（航速 +12%、装填 +15%、抢修 +20%，持续 3 分钟）',
          '🍻 The crew feasts and cheers! High Morale (+12% Speed, +15% Reload, +20% Brace Heal for 3 min)',
        ),
      };
    }

    case 'invest_port': {
      if (!port) {
        return { ok: false, error: 'Must be docked at a port to invest.' };
      }
      const curLv = ship.portInvestments[port.id] ?? 0;
      if (curLv >= MAX_PORT_INVEST_LEVEL) {
        return { ok: false, error: 'Port is already at maximum prosperity.' };
      }
      const cost = getNextPortInvestCost(curLv);
      if (cost === null) {
        return { ok: false, error: 'Port is already at maximum prosperity.' };
      }
      if (ship.treasuryGold < cost) {
        return { ok: false, error: 'Not enough silver to invest in this port.' };
      }
      ship.treasuryGold -= cost;
      const nextLv = curLv + 1;
      ship.portInvestments[port.id] = nextLv;
      if (
        port.kingdom === 'republic' ||
        port.kingdom === 'shuntian' ||
        port.kingdom === 'moonrise' ||
        port.kingdom === 'changfeng'
      ) {
        ship.kingdomRep[port.kingdom] =
          (ship.kingdomRep[port.kingdom] ?? 0) + PORT_INVEST_REP_REWARD;
      }
      adjustPortAffinity(ship, port.id, 14);
      adjustKingdomAffinity(ship, port.kingdom, 8);
      ship.notoriety += PORT_INVEST_NOTORIETY_REWARD;
      callbacks.onCaptainStateChanged?.(ship);

      const messageI18n =
        nextLv >= MAX_PORT_INVEST_LEVEL
          ? trilingual(
              `👑 港埠商主加冕！於【${port.name['zh-TW']}】投資達滿級 Lv.${nextLv}（花費 ${cost} 兩）！享買貨 -20%、賣貨 +15%、免費船體修繕與每分鐘商會分紅！`,
              `👑 港埠商主加冕！于【${port.name['zh-CN']}】投资达满级 Lv.${nextLv}（花费 ${cost} 两）！享买货 -20%、卖货 +15%、免费船体修缮与每分钟商会分红！`,
              `👑 Port Patron Crowned! ${port.name.en} reached max Investment Lv.${nextLv} (${cost} taels)! Enjoy -20% buy, +15% sell, FREE hull repairs & periodic guild dividends!`,
            )
          : trilingual(
              `🏛️ 已投資【${port.name['zh-TW']}】升至商會 Lv.${nextLv}（花費 ${cost} 兩，聲望 +${PORT_INVEST_NOTORIETY_REWARD}）！買貨折扣 -${nextLv * 4}%、賣貨溢價 +${nextLv * 3}%`,
              `🏛️ 已投资【${port.name['zh-CN']}】升至商会 Lv.${nextLv}（花费 ${cost} 两，声望 +${PORT_INVEST_NOTORIETY_REWARD}）！买货折扣 -${nextLv * 4}%、卖货溢价 +${nextLv * 3}%`,
              `🏛️ Invested in ${port.name.en} to Lv.${nextLv} (${cost} taels, +${PORT_INVEST_NOTORIETY_REWARD} Renown)! Buy -${nextLv * 4}%, Sell +${nextLv * 3}%`,
            );
      return { ok: true, messageI18n };
    }

    case 'buy_treasure_map': {
      if (!port) {
        return { ok: false, error: 'Must be docked at a port to buy a treasure map.' };
      }
      if (ship.activeTreasureMap) {
        return { ok: false, error: 'You already hold an active treasure map!' };
      }
      if (ship.treasuryGold < TREASURE_MAP_COST) {
        return { ok: false, error: `Need ${TREASURE_MAP_COST} taels silver.` };
      }
      ship.treasuryGold -= TREASURE_MAP_COST;
      const rolled = rollTreasureMap();
      ship.activeTreasureMap = rolled;
      callbacks.onCaptainStateChanged?.(ship);

      const rarityTw =
        rolled.rarity === 'legendary' ? '傳說' : rolled.rarity === 'epic' ? '史詩' : '稀有';
      const rarityCn =
        rolled.rarity === 'legendary' ? '传说' : rolled.rarity === 'epic' ? '史诗' : '稀有';
      const rarityEn =
        rolled.rarity === 'legendary'
          ? 'Legendary'
          : rolled.rarity === 'epic'
            ? 'Epic'
            : 'Rare';

      return {
        ok: true,
        messageI18n: trilingual(
          `🗺️ 已購入【${rarityTw}藏寶圖・${rolled.name['zh-TW']}】（花費 ${TREASURE_MAP_COST} 兩）！${rolled.clue['zh-TW']}`,
          `🗺️ 已购入【${rarityCn}藏宝图・${rolled.name['zh-CN']}】（花费 ${TREASURE_MAP_COST} 两）！${rolled.clue['zh-CN']}`,
          `🗺️ Purchased ${rarityEn} Treasure Map: ${rolled.name.en} (${TREASURE_MAP_COST} taels)! ${rolled.clue.en}`,
        ),
      };
    }

    case 'bombard_port': {
      if (!ship.alive) return { ok: false, error: 'Ship is sunk.' };
      let targetPort: PortDef | null = null;
      if (payload.portId) {
        targetPort = world.ports.find((p) => p.id === payload.portId) ?? null;
      } else {
        let bestDistSq = LONG_SHOT_RANGE * LONG_SHOT_RANGE;
        for (const p of world.ports) {
          const dx = p.x - ship.x;
          const dz = p.z - ship.z;
          const dSq = dx * dx + dz * dz;
          if (dSq <= bestDistSq) {
            bestDistSq = dSq;
            targetPort = p;
          }
        }
      }
      if (!targetPort) {
        return { ok: false, error: 'No port within bombardment range (520u).' };
      }
      const dist = Math.hypot(ship.x - targetPort.x, ship.z - targetPort.z);
      if (dist > LONG_SHOT_RANGE) {
        return { ok: false, error: 'Target port is out of artillery range (520u).' };
      }
      const fort = world.portForts.get(targetPort.id);
      if (!fort) {
        return { ok: false, error: 'Target port fort not found.' };
      }
      if (fort.occupiedByShipId === ship.id) {
        return { ok: false, error: 'You already occupy this port.' };
      }
      if (ship.longShotCd > 0) {
        return { ok: false, error: 'Long-range artillery is reloading.' };
      }

      const officerBonuses = getCombinedOfficerBonuses(ship);
      const figurehead = getActiveFigurehead(ship);
      const cabinBonuses = getCombinedCabinBonuses(
        ship.shipCabins,
        ship.cabinOfficers,
        ship.officerStars,
      );
      const reloadBonus =
        officerBonuses.reloadBonus +
        (figurehead?.reloadBonus ?? 0) +
        cabinBonuses.reloadBonus +
        (ship.crewFeastTimer > 0 ? 0.15 : 0);
      ship.longShotCd = LONG_SHOT_COOLDOWN / (1 + reloadBonus);

      const siegeDmg = Math.max(
        1,
        Math.round(cannonDamageForShip(ship) * 2.2 * getFormationModifiers(ship.formation).dmgMult),
      );
      world.pendingEvents.push({
        type: 'fire',
        x: ship.x,
        y: 4.5,
        z: ship.z,
        shipId: ship.id,
        portId: targetPort.id,
      });
      damagePortFort(world, targetPort.id, ship, siegeDmg, callbacks);
      const occupiedNow = fort.occupiedByShipId === ship.id;
      return {
        ok: true,
        messageI18n: occupiedNow
          ? trilingual(
              `🏴 已攻克【${targetPort.name['zh-TW']}】並展開 5 分鐘限時佔領！`,
              `🏴 已攻克【${targetPort.name['zh-CN']}】并展开 5 分钟限时占领！`,
              `🏴 Captured ${targetPort.name.en} for 5 minutes!`,
            )
          : trilingual(
              `⚔️ 砲擊【${targetPort.name['zh-TW']}】要塞造成 ${siegeDmg} 傷害！（剩餘防禦 ${Math.round(fort.fortHp)}/${fort.maxFortHp}）`,
              `⚔️ 炮击【${targetPort.name['zh-CN']}】要塞造成 ${siegeDmg} 伤害！（剩余防御 ${Math.round(fort.fortHp)}/${fort.maxFortHp}）`,
              `⚔️ Bombarded ${targetPort.name.en} fort for ${siegeDmg} DMG! (Fort HP ${Math.round(fort.fortHp)}/${fort.maxFortHp})`,
            ),
      };
    }

    case 'donate_port': {
      if (!port) {
        return { ok: false, error: 'Must be docked at a port to make a diplomatic donation.' };
      }
      if (ship.treasuryGold < PORT_DONATE_COST) {
        return { ok: false, error: `Need ${PORT_DONATE_COST} taels silver.` };
      }
      ship.treasuryGold -= PORT_DONATE_COST;
      const newPortAff = adjustPortAffinity(ship, port.id, 18);
      const newKingdomAff = adjustKingdomAffinity(ship, port.kingdom, 8);
      const wasHostile = (ship.hostilePorts[port.id] ?? 0) > 0;
      delete ship.hostilePorts[port.id];
      callbacks.onCaptainStateChanged?.(ship);

      const portTier = getAffinityTier(newPortAff);
      const kName = KINGDOM_NAMES[port.kingdom];
      const peaceTw = wasHostile ? '並解除敵對通緝！' : '';
      const peaceCn = wasHostile ? '并解除敌对通缉！' : '';
      const peaceEn = wasHostile ? ' & cleared port hostility!' : '';
      return {
        ok: true,
        messageI18n: trilingual(
          `🕊️ 捐銀 ${PORT_DONATE_COST} 兩賑濟【${port.name['zh-TW']}】！港埠友好度 +18（${newPortAff}・${portTier.label['zh-TW']}）、${kName['zh-TW']}友好度 +8（${newKingdomAff}）${peaceTw}`,
          `🕊️ 捐银 ${PORT_DONATE_COST} 两赈济【${port.name['zh-CN']}】！港埠友好度 +18（${newPortAff}・${portTier.label['zh-CN']}）、${kName['zh-CN']}友好度 +8（${newKingdomAff}）${peaceCn}`,
          `🕊️ Donated ${PORT_DONATE_COST} taels to ${port.name.en}! Port Affinity +18 (${newPortAff}, ${portTier.label.en}), ${kName.en} Affinity +8 (${newKingdomAff})${peaceEn}`,
        ),
      };
    }

    case 'donate_sect': {
      if (!port) {
        return { ok: false, error: 'Must be docked at a port to offer sect tribute.' };
      }
      let skillId: SectSkillId | undefined = payload.skillId;
      if (!skillId) {
        for (const b of port.buildings) {
          const found = b.choices.find((c) => c.effect === 'learn_skill' && c.skillId);
          if (found?.skillId) {
            skillId = found.skillId;
            break;
          }
        }
      }
      const skill = skillId ? SECT_SKILLS[skillId] : undefined;
      if (!skillId || !skill) {
        return { ok: false, error: 'Unknown sect skill.' };
      }
      if (ship.treasuryGold < SECT_DONATE_COST) {
        return { ok: false, error: `Need ${SECT_DONATE_COST} taels silver.` };
      }
      ship.treasuryGold -= SECT_DONATE_COST;
      const newSectAff = adjustSectAffinity(ship, skillId, 20);
      callbacks.onCaptainStateChanged?.(ship);

      const sectTier = getSectAffinityTier(newSectAff);
      return {
        ok: true,
        messageI18n: trilingual(
          `⛩️ 敬獻 ${SECT_DONATE_COST} 兩香火銀予【${skill.sectName['zh-TW']}】！門派友好度 +20（${newSectAff}・${sectTier.label['zh-TW']}）`,
          `⛩️ 敬献 ${SECT_DONATE_COST} 两香火银予【${skill.sectName['zh-CN']}】！门派友好度 +20（${newSectAff}・${sectTier.label['zh-CN']}）`,
          `⛩️ Offered ${SECT_DONATE_COST} taels tribute to ${skill.sectName.en}! Sect Affinity +20 (${newSectAff}, ${sectTier.label.en})`,
        ),
      };
    }

    case 'dispatch_trade_route': {
      if (!port) {
        return { ok: false, error: 'Must be docked at a port to dispatch a trade convoy.' };
      }
      const route = TRADE_ROUTE_BY_ID[payload.routeId ?? ''];
      if (!route) {
        return { ok: false, error: 'Unknown trade route.' };
      }
      if (ship.activeTradeRoutes.length >= MAX_ACTIVE_TRADE_ROUTES) {
        return {
          ok: false,
          error: `Maximum ${MAX_ACTIVE_TRADE_ROUTES} active trade convoys at once.`,
        };
      }
      if (ship.activeTradeRoutes.some((r) => r.routeId === route.id)) {
        return { ok: false, error: 'A convoy is already sailing this trade route.' };
      }
      const assignedOfficerId: OfficerId | null = payload.officerId ? payload.officerId : null;
      if (assignedOfficerId) {
        if (
          !OFFICER_DEFS[assignedOfficerId] ||
          !ship.recruitedOfficers.includes(assignedOfficerId)
        ) {
          return { ok: false, error: 'You have not recruited this naval officer yet.' };
        }
        if (ship.activeTradeRoutes.some((r) => r.officerId === assignedOfficerId)) {
          return {
            ok: false,
            error: 'This officer is already commanding another active trade convoy.',
          };
        }
      }
      if (ship.treasuryGold < route.costSilver) {
        return { ok: false, error: `Need ${route.costSilver} taels silver.` };
      }
      ship.treasuryGold -= route.costSilver;
      const expectedSilver = computeTradeRouteExpectedSilver(route, ship, assignedOfficerId);
      ship.activeTradeRoutes.push({
        routeId: route.id,
        officerId: assignedOfficerId,
        remainingSec: route.durationSec,
        totalSec: route.durationSec,
        expectedSilver,
      });
      callbacks.onCaptainStateChanged?.(ship);
      const envoy = assignedOfficerId ? OFFICER_DEFS[assignedOfficerId] : undefined;
      const envoyTw = envoy ? `，特使【${envoy.name['zh-TW']}】押運` : '';
      const envoyCn = envoy ? `，特使【${envoy.name['zh-CN']}】押运` : '';
      const envoyEn = envoy ? ` with envoy ${envoy.name.en}` : '';
      return {
        ok: true,
        messageI18n: trilingual(
          `⛵ 已派遣商隊航行【${route.name['zh-TW']}】${envoyTw}！投入 ${route.costSilver} 兩，預計 ${route.durationSec} 秒後回航獲利 ${expectedSilver} 兩`,
          `⛵ 已派遣商队航行【${route.name['zh-CN']}】${envoyCn}！投入 ${route.costSilver} 两，预计 ${route.durationSec} 秒后回航获利 ${expectedSilver} 两`,
          `⛵ Dispatched convoy on ${route.name.en}${envoyEn}! Invested ${route.costSilver} taels; est. return ${expectedSilver} taels in ${route.durationSec}s`,
        ),
      };
    }

    case 'claim_title': {
      const def = CAPTAIN_TITLE_BY_ID[payload.titleId ?? ''];
      if (!def) {
        return { ok: false, error: 'Unknown captain title.' };
      }
      if (ship.claimedTitles.includes(def.id)) {
        return { ok: false, error: 'This captain title has already been claimed.' };
      }
      const status = checkTitleUnlocked(ship, def);
      if (!status.unlocked) {
        return {
          ok: false,
          error: `Title requirements not met (${status.current}/${status.target}).`,
        };
      }
      ship.claimedTitles.push(def.id);
      ship.treasuryGold += def.rewardSilver;
      ship.notoriety += def.rewardNotoriety;
      const coreGain = def.rewardDemonCores ?? 0;
      if (coreGain > 0) {
        ship.demonCores += coreGain;
      }
      if (!ship.activeTitleId) {
        ship.activeTitleId = def.id;
      }
      callbacks.onCaptainStateChanged?.(ship);
      const coreTw = coreGain > 0 ? `、+${coreGain} 妖核` : '';
      const coreCn = coreGain > 0 ? `、+${coreGain} 妖核` : '';
      const coreEn = coreGain > 0 ? `, +${coreGain} Demon Core` : '';
      return {
        ok: true,
        messageI18n: trilingual(
          `${def.icon} 達成傳奇成就【${def.name['zh-TW']}】！領賞 +${def.rewardSilver} 兩、+${def.rewardNotoriety} 威名${coreTw}`,
          `${def.icon} 达成传奇成就【${def.name['zh-CN']}】！领赏 +${def.rewardSilver} 两、+${def.rewardNotoriety} 威名${coreCn}`,
          `${def.icon} Claimed Milestone Title [${def.name.en}]! +${def.rewardSilver} taels, +${def.rewardNotoriety} renown${coreEn}`,
        ),
      };
    }

    case 'equip_title': {
      const nextId = payload.titleId ?? null;
      if (nextId === null) {
        ship.activeTitleId = null;
        callbacks.onCaptainStateChanged?.(ship);
        return {
          ok: true,
          messageI18n: trilingual(
            '已卸下船長浮空稱號。',
            '已卸下船长浮空称号。',
            'Unequipped captain floating title.',
          ),
        };
      }
      const def = CAPTAIN_TITLE_BY_ID[nextId];
      if (!def || !ship.claimedTitles.includes(def.id)) {
        return { ok: false, error: 'You have not claimed this captain title yet.' };
      }
      ship.activeTitleId = def.id;
      callbacks.onCaptainStateChanged?.(ship);
      return {
        ok: true,
        messageI18n: trilingual(
          `${def.icon} 已佩戴傳奇稱號：【${def.name['zh-TW']}】！`,
          `${def.icon} 已佩戴传奇称号：【${def.name['zh-CN']}】！`,
          `${def.icon} Equipped Captain Title: [${def.name.en}]!`,
        ),
      };
    }

    case 'resupply_fleet': {
      if (!port) {
        return { ok: false, error: 'Must be docked at a port to resupply the fleet.' };
      }
      ship.maxSupplies = getShipMaxSupplies(ship);
      const missing = Math.ceil(ship.maxSupplies - ship.supplies);
      if (missing <= 0) {
        return {
          ok: false,
          error: 'Fleet supplies are already full.',
          messageI18n: trilingual(
            '艦隊口糧與淡水已滿倉。',
            '舰队口粮与淡水已满仓。',
            'Fleet supplies are already full.',
          ),
        };
      }
      const portInvestLv = ship.portInvestments[port.id] ?? 0;
      const isOccupier = world.portForts.get(port.id)?.occupiedByShipId === ship.id;
      const kingdomTier = getKingdomRank(ship.kingdomRep[port.kingdom] ?? 0).tier;
      const isFree = portInvestLv >= 5 || isOccupier || kingdomTier >= 2;
      const cost = isFree ? 0 : Math.max(5, Math.ceil(missing / 3));
      if (ship.treasuryGold < cost) {
        return {
          ok: false,
          error: 'Not enough silver to resupply the fleet.',
          messageI18n: trilingual(
            `銀兩不足，補給艦隊需 ${cost} 兩。`,
            `银两不足，补给舰队需 ${cost} 两。`,
            `Not enough silver — resupplying costs ${cost} taels.`,
          ),
        };
      }
      ship.treasuryGold -= cost;
      ship.supplies = ship.maxSupplies;
      callbacks.onCaptainStateChanged?.(ship);
      return {
        ok: true,
        messageI18n: isFree
          ? trilingual(
              `🍞 已免費補足艦隊淡水與口糧（+${missing}，滿倉 ${ship.maxSupplies}）！`,
              `🍞 已免费补足舰队淡水与口粮（+${missing}，满仓 ${ship.maxSupplies}）！`,
              `🍞 Fleet supplies fully restocked for FREE (+${missing}, ${ship.maxSupplies}/${ship.maxSupplies})!`,
            )
          : trilingual(
              `🍞 已花費 ${cost} 兩補足艦隊淡水與口糧（+${missing}，滿倉 ${ship.maxSupplies}）！`,
              `🍞 已花费 ${cost} 两补足舰队淡水与口粮（+${missing}，满仓 ${ship.maxSupplies}）！`,
              `🍞 Restocked fleet supplies for ${cost} taels (+${missing}, ${ship.maxSupplies}/${ship.maxSupplies})!`,
            ),
      };
    }

    case 'bank_deposit': {
      if (!port) {
        return { ok: false, error: 'Must be docked at a port to use the maritime bank.' };
      }
      const amt = Math.floor(payload.amount ?? 0);
      if (!Number.isFinite(amt) || amt <= 0) {
        return { ok: false, error: 'Invalid deposit amount.' };
      }
      if (ship.treasuryGold < amt) {
        return {
          ok: false,
          error: 'Not enough silver to deposit.',
          messageI18n: trilingual(
            '隨身銀兩不足，無法存入銀號。',
            '随身银两不足，无法存入银号。',
            'Not enough silver on hand to deposit.',
          ),
        };
      }
      ship.treasuryGold -= amt;
      ship.bankSilver += amt;
      callbacks.onCaptainStateChanged?.(ship);
      return {
        ok: true,
        messageI18n: trilingual(
          `🏦 已存入四國海商銀號 ${amt} 兩（金庫餘額 ${ship.bankSilver} 兩）。`,
          `🏦 已存入四国海商银号 ${amt} 两（金库余额 ${ship.bankSilver} 两）。`,
          `🏦 Deposited ${amt} taels into Four-Kingdom Bank (Vault: ${ship.bankSilver} taels).`,
        ),
      };
    }

    case 'bank_withdraw': {
      if (!port) {
        return { ok: false, error: 'Must be docked at a port to use the maritime bank.' };
      }
      const amt = Math.floor(payload.amount ?? 0);
      if (!Number.isFinite(amt) || amt <= 0) {
        return { ok: false, error: 'Invalid withdrawal amount.' };
      }
      if (ship.bankSilver < amt) {
        return {
          ok: false,
          error: 'Not enough silver in bank vault.',
          messageI18n: trilingual(
            '銀號金庫餘額不足，無法提領。',
            '银号金库余额不足，无法提领。',
            'Not enough silver in the bank vault to withdraw.',
          ),
        };
      }
      ship.bankSilver -= amt;
      ship.treasuryGold += amt;
      callbacks.onCaptainStateChanged?.(ship);
      return {
        ok: true,
        messageI18n: trilingual(
          `🏦 已自四國海商銀號提領 ${amt} 兩（金庫餘額 ${ship.bankSilver} 兩）。`,
          `🏦 已自四国海商银号提领 ${amt} 两（金库余额 ${ship.bankSilver} 两）。`,
          `🏦 Withdrew ${amt} taels from Four-Kingdom Bank (Vault: ${ship.bankSilver} taels).`,
        ),
      };
    }

    case 'buy_insurance': {
      if (!port) {
        return { ok: false, error: 'Must be docked at a port to purchase cargo insurance.' };
      }
      if (ship.treasuryGold < INSURANCE_COST) {
        return {
          ok: false,
          error: 'Not enough silver to purchase cargo insurance.',
          messageI18n: trilingual(
            `銀兩不足，投保海商貨運險需 ${INSURANCE_COST} 兩。`,
            `银两不足，投保海商货运险需 ${INSURANCE_COST} 两。`,
            `Not enough silver — cargo insurance costs ${INSURANCE_COST} taels.`,
          ),
        };
      }
      ship.treasuryGold -= INSURANCE_COST;
      ship.insuranceUntil = Math.min(
        nowMs + INSURANCE_MAX_DURATION_MS,
        Math.max(nowMs, ship.insuranceUntil) + INSURANCE_DURATION_MS,
      );
      callbacks.onCaptainStateChanged?.(ship);
      const minsLeft = Math.max(1, Math.round((ship.insuranceUntil - nowMs) / 60000));
      return {
        ok: true,
        messageI18n: trilingual(
          `🛡️ 已投保四國海商貨運險（花費 ${INSURANCE_COST} 兩，保障尚餘 ${minsLeft} 分鐘，沉船可獲 80% 貨損理賠入銀號）！`,
          `🛡️ 已投保四国海商货运险（花费 ${INSURANCE_COST} 两，保障尚余 ${minsLeft} 分钟，沉船可获 80% 货损理赔入银号）！`,
          `🛡️ Cargo Insurance active (${INSURANCE_COST} taels, ${minsLeft} min coverage — 80% loss payout to bank on sink)!`,
        ),
      };
    }

    case 'sign_marque': {
      if (!port) {
        return { ok: false, error: 'Must be docked at a port to sign a Letter of Marque.' };
      }
      if (!isMarqueKingdom(port.kingdom)) {
        return {
          ok: false,
          error: 'Only the Four Kingdoms issue Royal Letters of Marque.',
          messageI18n: trilingual(
            '僅商業共和、順天王朝、月出帝國、長峰民國四國港口可簽署王室私掠特許狀。',
            '仅商业共和、顺天王朝、月出帝国、长峰民国四国港口可签署王室私掠特许状。',
            'Only ports of the Four Kingdoms issue Royal Letters of Marque.',
          ),
        };
      }
      const targetKingdom = port.kingdom;
      if (ship.marqueKingdom === targetKingdom) {
        return {
          ok: false,
          error: 'You already hold this kingdom’s Letter of Marque.',
          messageI18n: trilingual(
            `您已持有【${LETTERS_OF_MARQUE[targetKingdom].name['zh-TW']}】。`,
            `您已持有【${LETTERS_OF_MARQUE[targetKingdom].name['zh-CN']}】。`,
            `You already hold the ${LETTERS_OF_MARQUE[targetKingdom].name.en}.`,
          ),
        };
      }
      const affinity = ship.kingdomAffinity[targetKingdom] ?? 0;
      const cost = affinity >= 40 ? 0 : LETTER_OF_MARQUE_COST;
      if (ship.treasuryGold < cost) {
        return {
          ok: false,
          error: `Need ${cost} taels silver to sign this Letter of Marque.`,
          messageI18n: trilingual(
            `銀兩不足，簽署特許狀需 ${cost} 兩（或將本國好感提升至 40 以上免銀簽署）。`,
            `银两不足，签署特许状需 ${cost} 两（或将本国好感提升至 40 以上免银签署）。`,
            `Not enough silver — signing costs ${cost} taels (or reach 40+ Kingdom Affinity to sign free).`,
          ),
        };
      }
      ship.treasuryGold -= cost;
      ship.marqueKingdom = targetKingdom;
      const prevMaxHp = ship.maxHp;
      ship.maxHp = maxHpForShip(
        ship.shipClass,
        ship.hullUpgrade,
        ship.activeFigureheadId,
        ship.shipCabins,
        ship.cabinOfficers,
        ship.officerStars,
        ship.escorts,
        ship.marqueKingdom,
      );
      const hpDelta = ship.maxHp - prevMaxHp;
      if (hpDelta > 0) {
        ship.hp = Math.min(ship.maxHp, ship.hp + hpDelta);
      } else {
        ship.hp = Math.min(ship.maxHp, ship.hp);
      }
      callbacks.onCaptainStateChanged?.(ship);
      const def = LETTERS_OF_MARQUE[targetKingdom];
      const costLabelTw = cost === 0 ? '友好免銀敕封' : `花費 ${cost} 兩`;
      const costLabelCn = cost === 0 ? '友好免银敕封' : `花费 ${cost} 两`;
      const costLabelEn = cost === 0 ? 'waived via 40+ Affinity' : `${cost} taels`;
      return {
        ok: true,
        messageI18n: trilingual(
          `${def.icon} 已簽署【${def.name['zh-TW']}】（${costLabelTw}）：${def.perkLabel['zh-TW']}`,
          `${def.icon} 已签署【${def.name['zh-CN']}】（${costLabelCn}）：${def.perkLabel['zh-CN']}`,
          `${def.icon} Signed ${def.name.en} (${costLabelEn}): ${def.perkLabel.en}`,
        ),
      };
    }

    case 'revoke_marque': {
      if (!ship.marqueKingdom) {
        return {
          ok: false,
          error: 'You do not currently hold a Letter of Marque.',
          messageI18n: trilingual(
            '目前尚未簽署任何王室私掠特許狀。',
            '目前尚未签署任何王室私掠特许状。',
            'You do not currently hold a Letter of Marque.',
          ),
        };
      }
      const prevDef = LETTERS_OF_MARQUE[ship.marqueKingdom];
      ship.marqueKingdom = null;
      ship.maxHp = maxHpForShip(
        ship.shipClass,
        ship.hullUpgrade,
        ship.activeFigureheadId,
        ship.shipCabins,
        ship.cabinOfficers,
        ship.officerStars,
        ship.escorts,
        null,
      );
      ship.hp = Math.min(ship.maxHp, ship.hp);
      callbacks.onCaptainStateChanged?.(ship);
      return {
        ok: true,
        messageI18n: trilingual(
          `📜 已繳還【${prevDef.name['zh-TW']}】，恢復自由航商身分。`,
          `📜 已缴还【${prevDef.name['zh-CN']}】，恢复自由航商身分。`,
          `📜 Revoked ${prevDef.name.en} — restored independent captain status.`,
        ),
      };
    }

    default:
      return { ok: false, error: 'Unknown port action.' };
  }
}

// ---------------------------------------------------------------------------
// AI Steering
// ---------------------------------------------------------------------------

function updateAiShip(world: WorldState, ship: ShipState, dt: number): void {
  ship.aiTimer -= dt;
  const input = ship.input;
  input.firePort = false;
  input.fireStarboard = false;
  input.fireAuto = false;
  input.brace = false;
  input.useSkill = false;
  input.sailStepDelta = 0;

  const home = AI_FLEET_BY_ID.get(ship.id);
  let target: ShipState | null = null;
  let bestDist = ship.kind === 'merchant' ? 280 : 400;

  for (const other of world.ships.values()) {
    if (other.id === ship.id || !other.alive || other.inSafeHarbor) continue;
    if (ship.kind === 'merchant' && other.id !== ship.lastAttackerId) continue;
    if (ship.kind === 'pirate' && (other.kind === 'pirate' || other.kind === 'demon')) continue;
    if (ship.kind === 'demon' && (other.kind === 'demon' || other.kind === 'pirate')) continue;
    if (ship.kind === 'demon' && !ship.isSeaSerpent && other.z > DEMON_MIN_PATROL_Z + 40) continue;

    const d = Math.hypot(other.x - ship.x, other.z - ship.z);
    if (d < bestDist) {
      bestDist = d;
      target = other;
    }
  }

  if (target) {
    ship.aiState = bestDist < 150 ? 'broadside' : 'chase';
    const dx = target.x - ship.x;
    const dz = target.z - ship.z;
    const angleToTarget = Math.atan2(dx, dz);

    if (ship.aiState === 'broadside') {
      const desiredA = normalizeAngle(angleToTarget + Math.PI / 2);
      const desiredB = normalizeAngle(angleToTarget - Math.PI / 2);
      const errA = Math.abs(normalizeAngle(desiredA - ship.heading));
      const errB = Math.abs(normalizeAngle(desiredB - ship.heading));
      const goal = errA <= errB ? desiredA : desiredB;
      const err = normalizeAngle(goal - ship.heading);
      input.rudder = clampNumber(err * 2.2, -1, 1);
      ship.sailLevel = 1;

      const star = starboardVector(ship.heading);
      const dotStar = (dx * star.x + dz * star.z) / Math.max(1, bestDist);
      if (Math.abs(dotStar) > 0.72) {
        if (dotStar > 0 && ship.starboardCooldown <= 0) input.fireStarboard = true;
        if (dotStar < 0 && ship.portCooldown <= 0) input.firePort = true;
      }
      if (ship.hp < ship.maxHp * 0.4 && ship.braceCooldown <= 0) {
        input.brace = true;
      }
    } else {
      const err = normalizeAngle(angleToTarget - ship.heading);
      input.rudder = clampNumber(err * 2.0, -1, 1);
      ship.sailLevel = 2;
    }
  } else {
    ship.aiState = 'patrol';
    ship.sailLevel = ship.kind === 'merchant' ? 1 : 2;
    if (ship.aiTimer <= 0 || Math.hypot(ship.aiTargetX - ship.x, ship.aiTargetZ - ship.z) < 120) {
      ship.aiTimer = 10 + Math.random() * 10;
      const wantedHome = ship.wantedBountyId
        ? WANTED_BOUNTY_BY_ID[ship.wantedBountyId]
        : undefined;
      const hx = ship.isSeaSerpent
        ? SEA_SERPENT_HOME_X
        : ship.isBoss
          ? DEMON_BOSS_HOME_X
          : wantedHome
            ? wantedHome.patrolX
            : (home?.homeX ?? gridToWorldX(30));
      const hz = ship.isSeaSerpent
        ? SEA_SERPENT_HOME_Z
        : ship.isBoss
          ? DEMON_BOSS_HOME_Z
          : wantedHome
            ? wantedHome.patrolZ
            : (home?.homeZ ?? gridToWorldZ(25));
      const pr = ship.isSeaSerpent
        ? 1100
        : ship.isBoss || wantedHome
          ? 900
          : (home?.patrolRadius ?? 1200);
      for (let t = 0; t < 32; t++) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.random() * pr;
        const tx = clampNumber(hx + Math.sin(a) * r, -WORLD_CLAMP_X + 180, WORLD_CLAMP_X - 180);
        let tz = clampNumber(hz + Math.cos(a) * r, -WORLD_CLAMP_Z + 180, WORLD_CLAMP_Z - 180);
        if (ship.kind === 'demon' && !ship.isSeaSerpent) {
          tz = Math.min(tz, DEMON_MAX_WAYPOINT_Z);
        }
        if (!isLandWorld(tx, tz) && isClearOfPorts(tx, tz, 60, world.ports)) {
          ship.aiTargetX = tx;
          ship.aiTargetZ = tz;
          break;
        }
      }
    }
    const desired = Math.atan2(ship.aiTargetX - ship.x, ship.aiTargetZ - ship.z);
    const err = normalizeAngle(desired - ship.heading);
    input.rudder = clampNumber(err * 1.6, -1, 1);
  }

  // Keep northern demon warships in 寒北/北溟 waters (Sea Serpent patrols southwest)
  if (ship.kind === 'demon' && !ship.isSeaSerpent && ship.z > DEMON_MIN_PATROL_Z) {
    const northErr = normalizeAngle(Math.PI - ship.heading);
    input.rudder = clampNumber(northErr * 2.8, -1, 1);
    ship.sailLevel = 2;
  }

  // Proactively steer away from Fantatopia coastlines ahead
  const fwdAi = forwardVector(ship.heading);
  if (isLandWorld(ship.x + fwdAi.x * 180, ship.z + fwdAi.z * 180)) {
    const leftClear = !isLandWorld(
      ship.x + Math.sin(ship.heading + 0.75) * 200,
      ship.z + Math.cos(ship.heading + 0.75) * 200,
    );
    input.rudder = leftClear ? 1 : -1;
  }

  // Avoid all ports & landmarks proactively
  for (const port of world.ports) {
    const dx = port.x - ship.x;
    const dz = port.z - ship.z;
    const d = Math.hypot(dx, dz);
    const avoidR = port.radius + 60;
    if (d < avoidR) {
      const away = Math.atan2(-dx, -dz);
      const err = normalizeAngle(away - ship.heading);
      input.rudder = clampNumber(err * 3.0, -1, 1);
      break;
    }
  }
}

// ---------------------------------------------------------------------------
// Main Fixed-Step Simulation
// ---------------------------------------------------------------------------

export function stepSimulation(
  world: WorldState,
  dt: number,
  callbacks: SimCallbacks = {},
): WorldEvent[] {
  const clampedDt = Math.min(Math.max(dt, 0), 0.1);
  world.tick += 1;
  world.time += clampedDt;

  // Slowly shifting monsoon winds
  world.windAngle = normalizeAngle(world.windAngle + Math.sin(world.time * 0.065) * 0.045 * clampedDt);
  world.windSpeed = 12 + Math.sin(world.time * 0.11) * 3.5;

  // Continuous 6-minute day/night cycle
  world.timeOfDay = (world.timeOfDay + clampedDt / 360) % 1;

  // Dynamic sea weather transitions
  world.weatherTimer -= clampedDt;
  if (world.weatherTimer <= 0) {
    world.weather = pickNextWeather(world.weather);
    world.weatherTimer = 75 + Math.random() * 35;
    world.pendingEvents.push({
      type: 'weather_change',
      x: 0,
      y: 0,
      z: 0,
      text: world.weather,
      textI18n: WEATHER_ANNOUNCEMENTS[world.weather],
    });
  }

  // Dynamic Four-Kingdom market boom rotation
  world.marketEventTimer -= clampedDt;
  if (world.marketEvent) {
    world.marketEvent.remainingSec = Math.max(0, Math.ceil(world.marketEventTimer));
  }
  if (world.marketEventTimer <= 0) {
    rotateMarketEvent(world);
  }

  // Dynamic open-sea encounter rotation
  world.seaEncounterTimer -= clampedDt;
  if (world.seaEncounter) {
    world.seaEncounter.remainingSec = Math.max(0, Math.ceil(world.seaEncounterTimer));
  }
  if (world.seaEncounterTimer <= 0) {
    spawnSeaEncounter(world);
  }

  // World Boss respawn timer
  if (world.bossRespawnTimer > 0) {
    world.bossRespawnTimer = Math.max(0, world.bossRespawnTimer - clampedDt);
    if (world.bossRespawnTimer <= 0 && !world.ships.has(DEMON_BOSS_ID)) {
      const boss = spawnDemonBoss(world);
      const spawnText = trilingual(
        '北溟寒潮湧動！【玄冰七尾妖母艦】再度現身北方海域！',
        '北溟寒潮涌动！【玄冰七尾妖母舰】再度现身北方海域！',
        'Northern frost surges! The Frost-Tail Dreadnought has returned to the northern sea!',
      );
      world.pendingEvents.push({
        type: 'boss_spawn',
        x: boss.x,
        y: 4,
        z: boss.z,
        shipId: boss.id,
        text: spawnText.en,
        textI18n: spawnText,
      });
    }
  }

  // Legendary Sea Serpent respawn timer
  if (world.serpentRespawnTimer > 0) {
    world.serpentRespawnTimer = Math.max(0, world.serpentRespawnTimer - clampedDt);
    if (world.serpentRespawnTimer <= 0 && !world.ships.has(SEA_SERPENT_ID)) {
      const serpent = spawnSeaSerpent(world);
      const spawnText = trilingual(
        '西南深海暗潮翻湧！【滄海玄蛟・萬洋玄鱗】再度浮出萬洋海域！',
        '西南深海暗潮翻涌！【沧海玄蛟・万洋玄鳞】再度浮出万洋海域！',
        'Deep currents surge in the southwest! The Abyssal Sea Serpent has resurfaced!',
      );
      world.pendingEvents.push({
        type: 'boss_spawn',
        x: serpent.x,
        y: 4,
        z: serpent.z,
        shipId: serpent.id,
        text: spawnText.en,
        textI18n: spawnText,
      });
    }
  }

  // Wanted Pirate Lord replacement timers (maintain MAX_ACTIVE_WANTED_LORDS active lords)
  if (world.wantedRespawnTimers.length > 0) {
    for (let i = world.wantedRespawnTimers.length - 1; i >= 0; i--) {
      world.wantedRespawnTimers[i] -= clampedDt;
      if (world.wantedRespawnTimers[i] <= 0) {
        world.wantedRespawnTimers.splice(i, 1);
        let activeWantedCount = 0;
        for (const s of world.ships.values()) {
          if (s.alive && s.wantedBountyId) activeWantedCount += 1;
        }
        if (activeWantedCount < MAX_ACTIVE_WANTED_LORDS) {
          spawnWantedPirateLord(world);
        }
      }
    }
  }

  const weatherWindDelta =
    world.weather === 'monsoon'
      ? 0.2
      : world.weather === 'storm'
        ? 0.1
        : world.weather === 'frost_mist'
          ? -0.06
          : 0;

  // Update ships
  for (const ship of world.ships.values()) {
    if (!ship.alive) {
      if (ship.isBoss || ship.wantedBountyId) continue;
      ship.respawnTimer -= clampedDt;
      if (ship.respawnTimer <= 0) {
        let spawn: { x: number; z: number; heading: number };
        if (ship.kind === 'player') {
          spawn = findSpawnPointAtPort(STARTER_PORT_ID);
        } else {
          const home = AI_FLEET_BY_ID.get(ship.id);
          const hx = home?.homeX ?? gridToWorldX(30);
          const hz = home?.homeZ ?? gridToWorldZ(25);
          const pr = home?.patrolRadius ?? 1100;
          const fallbackNudged = nudgeClearOfPorts(
            hx,
            ship.kind === 'demon' ? Math.min(hz, DEMON_MAX_WAYPOINT_Z) : hz,
            55,
            world.ports,
          );
          const fallback = findNearestWater(fallbackNudged.x, fallbackNudged.z);
          spawn = { x: fallback.x, z: fallback.z, heading: Math.random() * Math.PI * 2 };
          for (let tries = 0; tries < 28; tries++) {
            const a = Math.random() * Math.PI * 2;
            const r = Math.random() * (pr * 0.7);
            const tx = clampNumber(hx + Math.sin(a) * r, -WORLD_CLAMP_X + 140, WORLD_CLAMP_X - 140);
            let tz = clampNumber(hz + Math.cos(a) * r, -WORLD_CLAMP_Z + 140, WORLD_CLAMP_Z - 140);
            if (ship.kind === 'demon') tz = Math.min(tz, DEMON_MAX_WAYPOINT_Z);
            if (!isLandWorld(tx, tz) && isClearOfPorts(tx, tz, 55, world.ports)) {
              spawn = { x: tx, z: tz, heading: a };
              break;
            }
          }
          ship.cargoGold = defaultAiCargoGold(ship.kind);
          ship.sailLevel = 2;
        }
        ship.x = spawn.x;
        ship.z = spawn.z;
        ship.heading = spawn.heading;
        ship.speed = 0;
        ship.turnVel = 0;
        ship.heel = 0;
        ship.hp = ship.maxHp;
        ship.alive = true;
        ship.lastAttackerId = null;
        ship.portCooldown = 0;
        ship.starboardCooldown = 0;
        ship.longShotCd = 0;
        ship.boardingCd = 0;
        ship.braceCooldown = 0;
        ship.braceTimer = 0;
        ship.skillCooldown = 0;
        ship.windBuffTimer = 0;
        ship.crewFeastTimer = 0;
        ship.burnTimer = 0;
        ship.sailCrippleTimer = 0;
        ship.escortCooldowns = ship.escorts.map(() => 0);
        if (ship.kind === 'player') {
          ship.maxSupplies = getShipMaxSupplies(ship);
          ship.supplies = ship.maxSupplies;
          ship.supplyGatherCooldown = 0;
        }
        ship.inSafeHarbor = isInsideSafeHarbor(ship.x, ship.z, world.ports);
        ship.dockedPortId = findNearestDockablePort(ship.x, ship.z, world.ports)?.id ?? null;
      }
      continue;
    }

    ship.portCooldown = Math.max(0, ship.portCooldown - clampedDt);
    ship.starboardCooldown = Math.max(0, ship.starboardCooldown - clampedDt);
    ship.longShotCd = Math.max(0, ship.longShotCd - clampedDt);
    ship.boardingCd = Math.max(0, ship.boardingCd - clampedDt);
    for (const pid of Object.keys(ship.hostilePorts)) {
      const rem = ship.hostilePorts[pid] - clampedDt;
      if (rem <= 0) delete ship.hostilePorts[pid];
      else ship.hostilePorts[pid] = rem;
    }
    ship.braceCooldown = Math.max(0, ship.braceCooldown - clampedDt);
    ship.braceTimer = Math.max(0, ship.braceTimer - clampedDt);
    ship.skillCooldown = Math.max(0, ship.skillCooldown - clampedDt);
    ship.windBuffTimer = Math.max(0, ship.windBuffTimer - clampedDt);
    ship.crewFeastTimer = Math.max(0, ship.crewFeastTimer - clampedDt);
    ship.sailCrippleTimer = Math.max(0, ship.sailCrippleTimer - clampedDt);

    if (ship.inSafeHarbor) {
      ship.burnTimer = 0;
    } else if (ship.burnTimer > 0) {
      const activeBurnDt = Math.min(ship.burnTimer, clampedDt);
      ship.burnTimer = Math.max(0, ship.burnTimer - clampedDt);
      const burnDps = ship.isBoss || ship.kind === 'demon' ? 12 : FIRE_SHOT_DPS;
      const burnDmg = burnDps * activeBurnDt;
      ship.hp = Math.max(0, ship.hp - burnDmg);
      const burnAttacker = ship.lastAttackerId
        ? (world.ships.get(ship.lastAttackerId) ?? null)
        : null;
      if (ship.isSeaSerpent && burnAttacker) {
        world.serpentDamageByShip[burnAttacker.id] =
          (world.serpentDamageByShip[burnAttacker.id] ?? 0) + burnDmg;
      } else if (ship.isBoss && burnAttacker) {
        world.bossDamageByShip[burnAttacker.id] =
          (world.bossDamageByShip[burnAttacker.id] ?? 0) + burnDmg;
      }
      if (ship.hp <= 0) {
        handleShipSunk(world, burnAttacker, ship, callbacks);
        continue;
      }
    }

    const activeFigurehead = getActiveFigurehead(ship);
    const cabinBonuses = getCombinedCabinBonuses(
      ship.shipCabins,
      ship.cabinOfficers,
      ship.officerStars,
    );
    const totalRegenPerSec = (activeFigurehead?.regenPerSec ?? 0) + cabinBonuses.regenPerSec;
    if (totalRegenPerSec > 0 && ship.alive && ship.hp < ship.maxHp && ship.burnTimer <= 0) {
      ship.hp = Math.min(ship.maxHp, ship.hp + totalRegenPerSec * clampedDt);
    }

    // Open-Sea Fleet Supplies & Well-Provisioned Hull Recovery (player captains)
    let supplyRatio = 1;
    if (ship.kind === 'player') {
      ship.maxSupplies = getShipMaxSupplies(ship);
      ship.supplies = Math.min(ship.supplies, ship.maxSupplies);
      ship.supplyGatherCooldown = Math.max(0, ship.supplyGatherCooldown - clampedDt);
      if (!ship.inSafeHarbor && ship.sailLevel > 0) {
        const cabinInfirmaryCount = ship.shipCabins.filter((c) => c === 'infirmary').length;
        const supplyDrain =
          0.28 * (ship.sailLevel / 2) * (1 - Math.min(0.4, cabinInfirmaryCount * 0.12));
        ship.supplies = Math.max(0, ship.supplies - supplyDrain * clampedDt);
      }
      supplyRatio = ship.supplies / Math.max(1, ship.maxSupplies);
      if (
        supplyRatio >= 0.6 &&
        !ship.inSafeHarbor &&
        ship.sailLevel > 0 &&
        ship.burnTimer <= 0 &&
        ship.portCooldown <= 0 &&
        ship.starboardCooldown <= 0 &&
        ship.hp < ship.maxHp
      ) {
        ship.hp = Math.min(ship.maxHp, ship.hp + 1.2 * clampedDt);
      }
    }

    // Periodic Maritime Trade Guild Dividends & Four-Kingdom Bank Interest for player captains
    if (ship.kind === 'player') {
      const totalInvestLv = getTotalInvestLevels(ship.portInvestments);
      if (totalInvestLv > 0 || ship.bankSilver >= 50) {
        ship.dividendTimer -= clampedDt;
        if (ship.dividendTimer <= 0) {
          ship.dividendTimer = 60;
          if (totalInvestLv > 0) {
            const payout = totalInvestLv * PORT_INVEST_DIVIDEND_PER_LV;
            ship.treasuryGold += payout;
            const divText = trilingual(
              `💰 萬洋商會分紅入帳！投資總級數 Lv.${totalInvestLv}，獲利 +${payout} 兩`,
              `💰 万洋商会分红入账！投资总级数 Lv.${totalInvestLv}，获利 +${payout} 两`,
              `💰 Maritime Guild dividend paid! Total Invest Lv.${totalInvestLv} earned +${payout} taels`,
            );
            world.pendingEvents.push({
              type: 'dividend_payout',
              x: ship.x,
              y: 4,
              z: ship.z,
              shipId: ship.id,
              amount: payout,
              text: divText.en,
              textI18n: divText,
            });
            callbacks.onCaptainStateChanged?.(ship);
          }
          if (ship.bankSilver >= 50) {
            const rate = 0.02 + (ship.officerDeck?.quartermaster ? 0.005 : 0);
            const interest = Math.min(120, Math.max(1, Math.floor(ship.bankSilver * rate)));
            ship.bankSilver += interest;
            const intText = trilingual(
              `🏦 四國海商銀號計息入帳！金庫利息 +${interest} 兩（餘額 ${ship.bankSilver} 兩）`,
              `🏦 四国海商银号计息入账！金库利息 +${interest} 两（余额 ${ship.bankSilver} 两）`,
              `🏦 Four-Kingdom Bank interest credited! +${interest} taels (Vault: ${ship.bankSilver} taels)`,
            );
            world.pendingEvents.push({
              type: 'bank_interest',
              x: ship.x,
              y: 4,
              z: ship.z,
              shipId: ship.id,
              amount: interest,
              text: intText.en,
              textI18n: intText,
            });
            callbacks.onCaptainStateChanged?.(ship);
          }
        }
      }

      // Autonomous Trade Convoy Dispatch timers & completion payouts
      if (ship.activeTradeRoutes.length > 0) {
        const remainingRoutes: ActiveTradeRoute[] = [];
        for (const r of ship.activeTradeRoutes) {
          r.remainingSec -= clampedDt;
          if (r.remainingSec > 0) {
            remainingRoutes.push(r);
            continue;
          }
          const route = TRADE_ROUTE_BY_ID[r.routeId];
          ship.treasuryGold += r.expectedSilver;
          ship.convoysCompleted += 1;
          const renownGain = route?.rewardNotoriety ?? 0;
          const affinityGain = route?.rewardAffinity ?? 0;
          const coresGain = route?.rewardDemonCores ?? 0;
          if (renownGain > 0) {
            ship.notoriety += renownGain;
          }
          if (coresGain > 0) {
            ship.demonCores += coresGain;
          }
          if (route && affinityGain > 0) {
            adjustPortAffinity(ship, route.fromPortId, affinityGain);
            adjustKingdomAffinity(ship, route.kingdom, affinityGain);
          }
          const routeNameTw = route?.name['zh-TW'] ?? r.routeId;
          const routeNameCn = route?.name['zh-CN'] ?? r.routeId;
          const routeNameEn = route?.name.en ?? r.routeId;
          const off = r.officerId ? OFFICER_DEFS[r.officerId] : undefined;
          const envoyTw = off ? `（押運特使：${off.name['zh-TW']}）` : '';
          const envoyCn = off ? `（押运特使：${off.name['zh-CN']}）` : '';
          const envoyEn = off ? ` (Envoy: ${off.name.en})` : '';
          const coreTw = coresGain > 0 ? `、寒北妖核 ×${coresGain}` : '';
          const coreCn = coresGain > 0 ? `、寒北妖核 ×${coresGain}` : '';
          const coreEn = coresGain > 0 ? `, +${coresGain} Demon Core` : '';
          const convoyText = trilingual(
            `⛵ 商隊凱旋【${routeNameTw}】${envoyTw}！獲利 +${r.expectedSilver} 兩、聲望 +${renownGain}、友好 +${affinityGain}${coreTw}`,
            `⛵ 商队凯旋【${routeNameCn}】${envoyCn}！获利 +${r.expectedSilver} 两、声望 +${renownGain}、友好 +${affinityGain}${coreCn}`,
            `⛵ Trade convoy returned from ${routeNameEn}${envoyEn}! +${r.expectedSilver} taels, +${renownGain} Renown, +${affinityGain} Affinity${coreEn}`,
          );
          world.pendingEvents.push({
            type: 'trade_route_complete',
            x: ship.x,
            y: 4,
            z: ship.z,
            shipId: ship.id,
            portId: route?.fromPortId,
            amount: r.expectedSilver,
            text: convoyText.en,
            textI18n: convoyText,
          });
          callbacks.onCaptainStateChanged?.(ship);
        }
        ship.activeTradeRoutes = remainingRoutes;
      }
    }

    if (ship.kind !== 'player') {
      updateAiShip(world, ship, clampedDt);
    }

    // World Bosses: Frost-Wave Pulse (Demon Dreadnought) & Tidal Surge (Sea Serpent)
    if (ship.isBoss && ship.alive) {
      let playerNearby = false;
      for (const other of world.ships.values()) {
        if (other.kind !== 'player' || !other.alive || other.inSafeHarbor) continue;
        if (Math.hypot(other.x - ship.x, other.z - ship.z) <= 170) {
          playerNearby = true;
          break;
        }
      }
      if (playerNearby) {
        const defaultCd = ship.isSeaSerpent ? 12 : 10;
        ship.bossPulseCooldown = (ship.bossPulseCooldown ?? defaultCd) - clampedDt;
        if (ship.bossPulseCooldown <= 0) {
          const pulseDmg = ship.isSeaSerpent ? 32 : 36;
          ship.bossPulseCooldown = ship.isSeaSerpent ? 15 : 14;
          const pulseText = ship.isSeaSerpent
            ? trilingual(
                '滄海玄蛟掀動萬洋狂潮！',
                '沧海玄蛟掀动万洋狂潮！',
                'Abyssal Sea Serpent unleashes a Tidal Surge!',
              )
            : trilingual(
                '玄冰七尾妖母艦釋放寒溟凍浪！',
                '玄冰七尾妖母舰释放寒溟冻浪！',
                'Frost-Tail Dreadnought unleashes a Glacial Shockwave!',
              );
          world.pendingEvents.push({
            type: 'boss_pulse',
            x: ship.x,
            y: 2,
            z: ship.z,
            shipId: ship.id,
            amount: pulseDmg,
            text: pulseText.en,
            textI18n: pulseText,
          });
          for (const other of world.ships.values()) {
            if (other.kind !== 'player' || !other.alive || other.inSafeHarbor) continue;
            if (Math.hypot(other.x - ship.x, other.z - ship.z) <= 165) {
              applyDirectDamage(world, ship, other, pulseDmg, callbacks);
            }
          }
        }
      }
    }

    const input = ship.input;
    if (input.ammoType === 'round' || input.ammoType === 'chain' || input.ammoType === 'fire') {
      ship.ammoType = input.ammoType;
    }
    if (input.sailLevelTarget !== undefined) {
      ship.sailLevel = input.sailLevelTarget;
      input.sailLevelTarget = undefined;
    }
    if (input.sailStepDelta !== 0) {
      ship.sailLevel = clampNumber(ship.sailLevel + input.sailStepDelta, 0, 2) as 0 | 1 | 2;
      input.sailStepDelta = 0;
    }

    if (input.useSkill) {
      activateSectSkill(world, ship, callbacks);
      input.useSkill = false;
    }

    if (input.brace && ship.braceCooldown <= 0) {
      ship.braceCooldown = BRACE_COOLDOWN;
      ship.braceTimer = BRACE_DURATION;
      const officerBonuses = getCombinedOfficerBonuses(ship);
      const moraleHealMult = ship.crewFeastTimer > 0 ? 1.2 : 1;
      const officerBraceMult = 1 + officerBonuses.braceHealBonus;
      const cabinBraceMult = 1 + cabinBonuses.braceHealBonus;
      const heal = Math.round(
        ship.maxHp * BRACE_HEAL_RATIO * moraleHealMult * officerBraceMult * cabinBraceMult,
      );
      ship.hp = Math.min(ship.maxHp, ship.hp + heal);
      world.pendingEvents.push({
        type: 'brace',
        x: ship.x,
        y: 2,
        z: ship.z,
        shipId: ship.id,
        amount: heal,
      });
    }
    input.brace = false;

    if (input.firePort) {
      fireBroadside(world, ship, 'port');
      input.firePort = false;
    }
    if (input.fireStarboard) {
      fireBroadside(world, ship, 'starboard');
      input.fireStarboard = false;
    }
    if (input.fireAuto) {
      const side = chooseAutoSide(world, ship);
      fireBroadside(world, ship, side);
      input.fireAuto = false;
    }
    if (input.fireLongShot) {
      fireLongShot(world, ship, callbacks);
      input.fireLongShot = false;
    }
    if (input.boardNearest) {
      attemptBoarding(world, ship, callbacks);
      input.boardNearest = false;
    }

    // Sail + wind + weather + crew + Qimen buff physics
    const baseWindMult =
      ship.windBuffTimer > 0
        ? 1.65
        : computeWindMultiplier(ship.heading, world.windAngle);
    const windMult = clampNumber(baseWindMult + weatherWindDelta, 0.35, 1.85);
    ship.windMult = windMult;

    const classDef = SHIP_CLASSES[ship.shipClass];
    const baseMax = classDef.baseSpeed + (ship.sailUpgrade - 1) * SPEED_PER_SAIL_LVL;
    const throttle = SAIL_THROTTLE[ship.sailLevel];
    const formationMod = getFormationModifiers(ship.formation);
    const moraleSpeedMult = ship.crewFeastTimer > 0 ? 1.12 : 1;
    const officerSpeedMult = 1 + getCombinedOfficerBonuses(ship).speedBonus;
    const figureheadSpeedMult = 1 + (activeFigurehead?.speedBonus ?? 0);
    const cabinSpeedMult = 1 + cabinBonuses.speedBonus;
    const escortSpeedMult = 1 + getCombinedEscortBonuses(ship.escorts).speedBonus;
    const marqueSpeedMult = 1 + (getMarqueBonuses(ship)?.speedBonus ?? 0);
    const sailCrippleMult = ship.sailCrippleTimer > 0 ? CHAIN_SHOT_SLOW_MULT : 1;
    const supplySpeedMult =
      ship.kind !== 'player'
        ? 1
        : ship.supplies <= 0
          ? 0.78
          : supplyRatio < 0.25
            ? 0.9
            : supplyRatio >= 0.6
              ? 1.05
              : 1;
    const targetSpeed =
      baseMax *
      throttle *
      windMult *
      sailorSpeedMultiplier(ship) *
      formationMod.speedMult *
      moraleSpeedMult *
      officerSpeedMult *
      figureheadSpeedMult *
      cabinSpeedMult *
      escortSpeedMult *
      marqueSpeedMult *
      sailCrippleMult *
      supplySpeedMult;

    const accelRate = targetSpeed > ship.speed ? 1.15 : 1.45;
    ship.speed += (targetSpeed - ship.speed) * (1 - Math.exp(-accelRate * clampedDt));

    const baseTurn =
      ship.sailLevel === 0
        ? TURN_RATE_FURLED
        : ship.sailLevel === 1
          ? TURN_RATE_BATTLE
          : TURN_RATE_FULL;
    const figureheadTurnMult = 1 + (activeFigurehead?.turnBonus ?? 0);
    const maxTurn = Math.max(0.45, (baseTurn + classDef.turnBonus) * figureheadTurnMult);
    const targetTurnVel = clampNumber(input.rudder, -1, 1) * maxTurn;
    ship.turnVel += (targetTurnVel - ship.turnVel) * (1 - Math.exp(-5.0 * clampedDt));
    ship.heading = normalizeAngle(ship.heading + ship.turnVel * clampedDt);

    const fwd = forwardVector(ship.heading);
    ship.x += fwd.x * ship.speed * clampedDt;
    ship.z += fwd.z * ship.speed * clampedDt;

    // Whirlpool vortex pull, spin, and inner hull strain
    for (const w of world.whirlpools) {
      const dx = w.x - ship.x;
      const dz = w.z - ship.z;
      const dist = Math.hypot(dx, dz);
      if (dist < w.radius) {
        const t = 1 - dist / w.radius;
        const rx = dist > 0.001 ? dx / dist : 1;
        const rz = dist > 0.001 ? dz / dist : 0;
        const tx = -rz;
        const tz = rx;
        const pull = w.strength * (0.35 + 0.65 * t) * clampedDt;
        ship.x += (rx * 0.42 + tx * 0.92) * pull;
        ship.z += (rz * 0.42 + tz * 0.92) * pull;
        ship.heading = normalizeAngle(ship.heading + 0.55 * t * clampedDt);

        if (dist < w.radius * 0.55 && !ship.inSafeHarbor) {
          ship.hp = Math.max(0, ship.hp - 3.5 * clampedDt);
          if (ship.hp <= 0) {
            handleShipSunk(world, null, ship, callbacks);
            break;
          }
        }
      }
    }
    if (!ship.alive) continue;

    // Ocean heel from turning + crosswind
    const windRel = normalizeAngle(world.windAngle - ship.heading);
    const targetHeel = ship.turnVel * -0.14 + Math.sin(windRel) * 0.08 * throttle;
    ship.heel += (targetHeel - ship.heel) * (1 - Math.exp(-4.5 * clampedDt));

    // Fantatopia continent & island coastline collision (smooth glide along shore & beach slope)
    const landHit = resolveLandCollision(ship.x, ship.z, COAST_COLLISION_RADIUS);
    if (landHit.collided) {
      ship.x = landHit.x;
      ship.z = landHit.z;
      ship.speed *= 0.82;
    }

    // Port & landmark island collision pushback
    for (const port of world.ports) {
      const dx = ship.x - port.x;
      const dz = ship.z - port.z;
      const dist = Math.hypot(dx, dz);
      const minDist = port.radius + SHIP_RADIUS;
      if (dist < minDist) {
        const nx = dist > 0.001 ? dx / dist : 1;
        const nz = dist > 0.001 ? dz / dist : 0;
        ship.x = port.x + nx * minDist;
        ship.z = port.z + nz * minDist;
        ship.speed *= 0.65;
      }
    }

    // World edge clamp
    if (
      ship.x > WORLD_CLAMP_X ||
      ship.x < -WORLD_CLAMP_X ||
      ship.z > WORLD_CLAMP_Z ||
      ship.z < -WORLD_CLAMP_Z
    ) {
      ship.x = clampNumber(ship.x, -WORLD_CLAMP_X, WORLD_CLAMP_X);
      ship.z = clampNumber(ship.z, -WORLD_CLAMP_Z, WORLD_CLAMP_Z);
      ship.speed *= 0.8;
    }

    // Discovery landmark check
    if (ship.kind === 'player') {
      for (const port of world.ports) {
        if (!port.isDiscoveryOnly || ship.discoveries.includes(port.id)) continue;
        const dx = ship.x - port.x;
        const dz = ship.z - port.z;
        if (dx * dx + dz * dz <= port.harborRadius * port.harborRadius) {
          ship.discoveries.push(port.id);
          const rewardGold = port.discoveryGold ?? 100;
          const rewardRenown = port.discoveryRenown ?? 30;
          ship.treasuryGold += rewardGold;
          ship.notoriety += rewardRenown;
          if (ship.activeQuestId) {
            const quest = QUEST_BY_ID[ship.activeQuestId];
            if (quest && quest.kind === 'discovery' && quest.targetPortId === port.id) {
              ship.questProgress = 1;
            }
          }
          const discoveryText =
            port.discoveryText ??
            trilingual(
              `發現萬洋秘境【${port.name['zh-TW']}】！賞銀 ${rewardGold} 兩、聲望 +${rewardRenown}`,
              `发现万洋秘境【${port.name['zh-CN']}】！赏银 ${rewardGold} 两、声望 +${rewardRenown}`,
              `Discovered ${port.name.en}! +${rewardGold} taels, +${rewardRenown} Renown`,
            );
          world.pendingEvents.push({
            type: 'discovery',
            x: ship.x,
            y: 5,
            z: ship.z,
            shipId: ship.id,
            portId: port.id,
            amount: rewardGold,
            text: discoveryText.en,
            textI18n: discoveryText,
          });
          callbacks.onCaptainStateChanged?.(ship);
        }
      }

      // Open-sea wonders discovery check
      for (const w of SEA_WONDERS) {
        if (ship.discoveries.includes(w.id)) continue;
        if (Math.hypot(ship.x - w.x, ship.z - w.z) <= w.discoveryRadius) {
          ship.discoveries.push(w.id);
          ship.treasuryGold += w.rewardSilver;
          ship.notoriety += w.rewardNotoriety;
          if (w.rewardDemonCores) {
            ship.demonCores += w.rewardDemonCores;
          }

          const allWondersCharted = SEA_WONDERS.every((item) => ship.discoveries.includes(item.id));
          let totalSilver = w.rewardSilver;
          if (allWondersCharted) {
            ship.treasuryGold += 400;
            ship.notoriety += 60;
            totalSilver += 400;
          }

          const coreNoteTw = w.rewardDemonCores ? `、寒北妖核 ×${w.rewardDemonCores}` : '';
          const coreNoteCn = w.rewardDemonCores ? `、寒北妖核 ×${w.rewardDemonCores}` : '';
          const coreNoteEn = w.rewardDemonCores ? `, +${w.rewardDemonCores} Demon Core` : '';

          const wonderText = allWondersCharted
            ? trilingual(
                `發現萬洋奇觀【${w.name['zh-TW']}】！賞銀 ${w.rewardSilver} 兩、聲望 +${w.rewardNotoriety}${coreNoteTw}！★全八大奇觀制霸！大航海家加贈 400 兩與聲望 +60！`,
                `发现万洋奇观【${w.name['zh-CN']}】！赏银 ${w.rewardSilver} 两、声望 +${w.rewardNotoriety}${coreNoteCn}！★全八大奇观制霸！大航海家加赠 400 两与声望 +60！`,
                `Discovered Sea Wonder: ${w.name.en}! +${w.rewardSilver} taels, +${w.rewardNotoriety} Renown${coreNoteEn}! ★ All 8 Wonders Charted! Grand Explorer Bonus: +400 taels & +60 Renown!`,
              )
            : trilingual(
                `發現萬洋奇觀【${w.name['zh-TW']}】！賞銀 ${w.rewardSilver} 兩、聲望 +${w.rewardNotoriety}${coreNoteTw}`,
                `发现万洋奇观【${w.name['zh-CN']}】！赏银 ${w.rewardSilver} 两、声望 +${w.rewardNotoriety}${coreNoteCn}`,
                `Discovered Sea Wonder: ${w.name.en}! +${w.rewardSilver} taels, +${w.rewardNotoriety} Renown${coreNoteEn}`,
              );

          world.pendingEvents.push({
            type: 'wonder_discovered',
            x: w.x,
            y: 5,
            z: w.z,
            shipId: ship.id,
            wonderId: w.id,
            amount: totalSilver,
            text: wonderText.en,
            textI18n: wonderText,
          });
          callbacks.onCaptainStateChanged?.(ship);
        }
      }

      // Active legendary treasure map salvage check
      if (ship.activeTreasureMap) {
        const m = ship.activeTreasureMap;
        if (Math.hypot(ship.x - m.x, ship.z - m.z) <= 145) {
          const finalSilver = Math.round(m.rewardSilver * plunderMultiplier(ship));
          ship.treasuryGold += finalSilver;
          ship.notoriety += m.rewardNotoriety;
          if (m.rewardDemonCores > 0) {
            ship.demonCores += m.rewardDemonCores;
          }
          ship.treasuresFound += 1;
          ship.activeTreasureMap = null;

          const coreTw = m.rewardDemonCores > 0 ? `、寒北妖核 ×${m.rewardDemonCores}` : '';
          const coreCn = m.rewardDemonCores > 0 ? `、寒北妖核 ×${m.rewardDemonCores}` : '';
          const coreEn = m.rewardDemonCores > 0 ? `, +${m.rewardDemonCores} Demon Core${m.rewardDemonCores > 1 ? 's' : ''}` : '';

          const treasureText = trilingual(
            `💎 成功打撈傳奇沉寶【${m.name['zh-TW']}】！獲得 ${finalSilver} 兩、聲望 +${m.rewardNotoriety}${coreTw}！`,
            `💎 成功打捞传奇沉宝【${m.name['zh-CN']}】！获得 ${finalSilver} 两、声望 +${m.rewardNotoriety}${coreCn}！`,
            `💎 Salvaged Legendary Treasure: ${m.name.en}! +${finalSilver} taels, +${m.rewardNotoriety} Renown${coreEn}!`,
          );

          world.pendingEvents.push({
            type: 'treasure_found',
            x: m.x,
            y: 5,
            z: m.z,
            shipId: ship.id,
            amount: finalSilver,
            text: treasureText.en,
            textI18n: treasureText,
          });
          callbacks.onCaptainStateChanged?.(ship);
        }
      }
    }

    // Safe harbor & docking checks
    ship.inSafeHarbor = isInsideSafeHarbor(ship.x, ship.z, world.ports);
    const dockPort = findNearestDockablePort(ship.x, ship.z, world.ports);
    ship.dockedPortId = dockPort?.id ?? null;

    if (ship.inSafeHarbor) {
      ship.burnTimer = 0;
      const hostileToDock = Boolean(dockPort && (ship.hostilePorts[dockPort.id] ?? 0) > 0);
      if (ship.hp < ship.maxHp && !hostileToDock) {
        if (
          ship.kind === 'player' &&
          dockPort &&
          dockPort.isSafeHarbor &&
          (world.portForts.get(dockPort.id)?.occupiedByShipId === ship.id ||
            getKingdomRank(ship.kingdomRep[dockPort.kingdom] ?? 0).freeRepair ||
            (ship.portInvestments[dockPort.id] ?? 0) >= MAX_PORT_INVEST_LEVEL)
        ) {
          ship.hp = ship.maxHp;
        } else {
          ship.hp = Math.min(ship.maxHp, ship.hp + HARBOR_REPAIR_RATE * clampedDt);
        }
      }
      if (ship.kind === 'player' && ship.cargoGold > 0) {
        const banked = Math.floor(ship.cargoGold);
        if (banked > 0) {
          const notorietyGain = Math.max(1, Math.floor(banked / 2));
          ship.cargoGold = 0;
          ship.treasuryGold += banked;
          ship.notoriety += notorietyGain;
          const bankMsg = dockPort
            ? trilingual(
                `於【${dockPort.name['zh-TW']}】結算打撈銀 ${banked} 兩（聲望 +${notorietyGain}）`,
                `于【${dockPort.name['zh-CN']}】结算打捞银 ${banked} 两（声望 +${notorietyGain}）`,
                `Banked ${banked} taels at ${dockPort.name.en} (+${notorietyGain} Renown)`,
              )
            : trilingual(
                `結算打撈銀 ${banked} 兩（聲望 +${notorietyGain}）`,
                `结算打捞银 ${banked} 两（声望 +${notorietyGain}）`,
                `Banked ${banked} taels (+${notorietyGain} Renown)`,
              );
          world.pendingEvents.push({
            type: 'bank',
            x: ship.x,
            y: 4,
            z: ship.z,
            shipId: ship.id,
            portId: dockPort?.id,
            amount: banked,
            text: bankMsg.en,
            textI18n: bankMsg,
          });
          callbacks.onCargoBanked?.(ship, banked, notorietyGain);
        }
      }
    }

    // Escort fleet auto-broadside support (alive player ships outside safe harbor)
    if (ship.kind === 'player' && !ship.inSafeHarbor && ship.escorts.length > 0) {
      while (ship.escortCooldowns.length < ship.escorts.length) {
        ship.escortCooldowns.push(0);
      }
      if (ship.escortCooldowns.length > ship.escorts.length) {
        ship.escortCooldowns.length = ship.escorts.length;
      }

      const star = starboardVector(ship.heading);
      const fwdEsc = forwardVector(ship.heading);
      for (let ei = 0; ei < ship.escorts.length; ei++) {
        ship.escortCooldowns[ei] = Math.max(0, ship.escortCooldowns[ei] - clampedDt);
        if (ship.escortCooldowns[ei] > 0) continue;

        const escortDef = ESCORT_DEFS[ship.escorts[ei]];
        if (!escortDef) continue;
        const engageRange = escortDef.range ?? 165;

        let nearestHostile: ShipState | null = null;
        let bestDistSq = engageRange * engageRange;
        for (const other of world.ships.values()) {
          if (!other.alive || other.inSafeHarbor) continue;
          if (other.kind !== 'pirate' && other.kind !== 'demon') continue;
          const dx = other.x - ship.x;
          const dz = other.z - ship.z;
          const dSq = dx * dx + dz * dz;
          if (dSq <= bestDistSq) {
            bestDistSq = dSq;
            nearestHostile = other;
          }
        }

        if (nearestHostile) {
          ship.escortCooldowns[ei] = escortDef.fireInterval;
          const lateralOffset = ei === 0 ? -14 : ei === 1 ? 14 : 0;
          const rearOffset = ei === 2 ? 20 : 10;
          const ex = ship.x + star.x * lateralOffset - fwdEsc.x * rearOffset;
          const ez = ship.z + star.z * lateralOffset - fwdEsc.z * rearOffset;
          const dx = nearestHostile.x - ex;
          const dz = nearestHostile.z - ez;
          const dist = Math.max(1, Math.hypot(dx, dz));
          const escortBallSpeed = 115;
          const flightTime = dist / escortBallSpeed;
          const escortVy = Math.max(5, 0.5 * BALL_GRAVITY * flightTime);
          const projAmmoType: AmmoType | undefined =
            escortDef.inflictsBurnSec && escortDef.inflictsBurnSec > 0 ? 'fire' : undefined;

          world.projectiles.push({
            id: world.nextProjectileId++,
            ownerId: ship.id,
            x: ex,
            y: 2.8,
            z: ez,
            vx: (dx / dist) * escortBallSpeed,
            vy: escortVy,
            vz: (dz / dist) * escortBallSpeed,
            damage: Math.round(
              escortDef.cannonDmg *
                (1 +
                  getCombinedOfficerBonuses(ship).cannonDmgBonus +
                  (activeFigurehead?.cannonDmgBonus ?? 0)) *
                getFormationModifiers(ship.formation).dmgMult,
            ),
            life: Math.max(2.2, engageRange / escortBallSpeed + 0.45),
            ammoType: projAmmoType,
          });
          world.pendingEvents.push({
            type: 'fire',
            x: ex,
            y: 2.8,
            z: ez,
            shipId: ship.id,
            side: lateralOffset < 0 ? 'port' : 'starboard',
          });
        }
      }
    }

    // Flotsam chest pickups
    if (ship.kind === 'player') {
      for (let i = world.chests.length - 1; i >= 0; i--) {
        const c = world.chests[i];
        const dx = ship.x - c.x;
        const dz = ship.z - c.z;
        if (dx * dx + dz * dz <= CHEST_PICKUP_RADIUS * CHEST_PICKUP_RADIUS) {
          // Plunder chests already include sink-time plunderBonus; relics & regular flotsam apply officer & figurehead plunderBonus
          const officerPlunder = getCombinedOfficerBonuses(ship).plunderBonus;
          const figureheadPlunder = activeFigurehead?.plunderBonus ?? 0;
          const cabinPlunder = cabinBonuses.plunderBonus;
          const marquePlunder = getMarqueBonuses(ship)?.plunderBonus ?? 0;
          const gainedGold = c.isPlunder
            ? c.gold
            : c.isRelic
              ? Math.round(
                  c.gold * (1 + officerPlunder + figureheadPlunder + cabinPlunder + marquePlunder),
                )
              : Math.round(c.gold * plunderMultiplier(ship));
          ship.cargoGold += gainedGold;
          if (c.isRelic) {
            ship.notoriety += 15;
            ship.hp = Math.min(ship.maxHp, ship.hp + 35);
            ship.supplies = Math.min(ship.maxSupplies, ship.supplies + 15);
            ship.windBuffTimer = Math.max(ship.windBuffTimer, 12);
            callbacks.onCaptainStateChanged?.(ship);
          }
          if (c.isDemonCore) {
            ship.demonCores += 1;
            callbacks.onCaptainStateChanged?.(ship);
          }
          if (
            c.goodId &&
            TRADE_GOODS[c.goodId] &&
            cargoUsedCount(ship.cargoItems) < ship.cargoCap
          ) {
            ship.cargoItems[c.goodId] = (ship.cargoItems[c.goodId] ?? 0) + 1;
          }
          world.chests.splice(i, 1);

          const pickupText = c.isRelic
            ? trilingual(
                `發現萬洋秘寶！獲得 ${gainedGold} 兩、船體修補與順風加護！`,
                `发现万洋秘宝！获得 ${gainedGold} 两、船体修补与顺风加护！`,
                `Discovered Myriad Sea Relic! +${gainedGold} taels, hull repaired & tailwind blessing!`,
              )
            : c.isDemonCore
              ? trilingual(
                  `打撈【寒北妖核】×1 與戰利品 ${gainedGold} 兩！`,
                  `打捞【寒北妖核】×1 与战利品 ${gainedGold} 两！`,
                  `Recovered Northern Demon Core & ${gainedGold} taels plunder!`,
                )
              : c.isPlunder
                ? trilingual(
                    `打撈戰利品 +${gainedGold} 兩`,
                    `打捞战利品 +${gainedGold} 两`,
                    `+${gainedGold} taels plunder salvage`,
                  )
                : trilingual(
                    `拾獲漂流寶箱 +${gainedGold} 兩`,
                    `拾获漂流宝箱 +${gainedGold} 两`,
                    `+${gainedGold} taels salvage`,
                  );

          world.pendingEvents.push({
            type: 'pickup',
            x: c.x,
            y: 1.5,
            z: c.z,
            shipId: ship.id,
            amount: gainedGold,
            text: pickupText.en,
            textI18n: pickupText,
          });
        }
      }

      // Open-sea encounter completion check
      if (world.seaEncounter) {
        const enc = world.seaEncounter;
        const dx = ship.x - enc.x;
        const dz = ship.z - enc.z;
        if (dx * dx + dz * dz <= 135 * 135) {
          ship.treasuryGold += enc.rewardGold;
          ship.kingdomRep[enc.kingdom] = (ship.kingdomRep[enc.kingdom] ?? 0) + enc.rewardRep;
          ship.notoriety += 12;
          ship.hp = Math.min(ship.maxHp, ship.hp + 40);

          const clearText = trilingual(
            `${ship.name} 完成了海域奇遇！獲得賞銀 ${enc.rewardGold} 兩、勢力聲望 +${enc.rewardRep} 與船體修補！`,
            `${ship.name} 完成了海域奇遇！获得赏银 ${enc.rewardGold} 两、势力声望 +${enc.rewardRep} 与船体修补！`,
            `${ship.name} cleared the sea encounter! +${enc.rewardGold} taels, +${enc.rewardRep} Kingdom Rep & hull repair!`,
          );
          world.pendingEvents.push({
            type: 'encounter_clear',
            x: enc.x,
            y: 3,
            z: enc.z,
            shipId: ship.id,
            amount: enc.rewardGold,
            text: clearText.en,
            textI18n: clearText,
          });
          world.seaEncounter = null;
          world.seaEncounterTimer = 35;
          callbacks.onCaptainStateChanged?.(ship);
        }
      }
    }
  }

  // Replenish open-sea flotsam & relic chests
  const regularChests = world.chests.filter((c) => !c.isPlunder).length;
  const relicChests = world.chests.filter((c) => !c.isPlunder && c.isRelic).length;
  if (relicChests < MIN_RELIC_CHESTS && regularChests < MAX_FLOTSAM_CHESTS) {
    spawnRelicChest(world);
  } else if (regularChests < MAX_FLOTSAM_CHESTS) {
    spawnFlotsamChest(world);
  }

  // Ship-to-ship gentle bounce separation
  const aliveShips = Array.from(world.ships.values()).filter((s) => s.alive);
  for (let i = 0; i < aliveShips.length; i++) {
    for (let j = i + 1; j < aliveShips.length; j++) {
      const a = aliveShips[i];
      const b = aliveShips[j];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const d = Math.hypot(dx, dz);
      const minD = SHIP_RADIUS * 1.9;
      if (d > 0.001 && d < minD) {
        const push = (minD - d) * 0.5;
        const nx = dx / d;
        const nz = dz / d;
        a.x -= nx * push;
        a.z -= nz * push;
        b.x += nx * push;
        b.z += nz * push;
        const hitA = resolveLandCollision(a.x, a.z, COAST_COLLISION_RADIUS);
        if (hitA.collided) {
          a.x = hitA.x;
          a.z = hitA.z;
        }
        const hitB = resolveLandCollision(b.x, b.z, COAST_COLLISION_RADIUS);
        if (hitB.collided) {
          b.x = hitB.x;
          b.z = hitB.z;
        }
      }
    }
  }

  // Port Fort occupation timers, passive repair & harbor shore-battery defense
  for (const fort of world.portForts.values()) {
    const port = world.ports.find((p) => p.id === fort.portId);
    if (!port) continue;

    if (fort.occupyRemainingSec > 0) {
      fort.occupyRemainingSec = Math.max(0, fort.occupyRemainingSec - clampedDt);
      if (fort.occupyRemainingSec <= 0) {
        fort.occupiedByShipId = null;
        fort.occupiedByName = null;
        fort.fortHp = fort.maxFortHp;
      }
    } else if (fort.fortHp < fort.maxFortHp) {
      fort.fortHp = Math.min(fort.maxFortHp, fort.fortHp + 4 * clampedDt);
    }

    fort.batteryCd = Math.max(0, fort.batteryCd - clampedDt);
    if (fort.batteryCd <= 0) {
      let batteryTarget: ShipState | null = null;
      let bestDistSq = PORT_BATTERY_RANGE * PORT_BATTERY_RANGE;

      // 1) Hostile Shore Fire: fire at any alive ship hostile to this port within PORT_BATTERY_RANGE
      for (const s of world.ships.values()) {
        if (!s.alive) continue;
        if (fort.occupiedByShipId === s.id) continue;
        const isHostile =
          (s.hostilePorts[port.id] ?? 0) > 0 || (s.portAffinity[port.id] ?? 0) <= -35;
        if (!isHostile) continue;
        const dx = s.x - port.x;
        const dz = s.z - port.z;
        const dSq = dx * dx + dz * dz;
        if (dSq <= bestDistSq) {
          bestDistSq = dSq;
          batteryTarget = s;
        }
      }

      // 2) Friendly Shore Cover: defend harbor against nearby pirate or demon AI ships
      if (!batteryTarget) {
        bestDistSq = PORT_BATTERY_RANGE * PORT_BATTERY_RANGE;
        for (const s of world.ships.values()) {
          if (!s.alive) continue;
          if (s.kind !== 'pirate' && s.kind !== 'demon') continue;
          const dx = s.x - port.x;
          const dz = s.z - port.z;
          const dSq = dx * dx + dz * dz;
          if (dSq <= bestDistSq) {
            bestDistSq = dSq;
            batteryTarget = s;
          }
        }
      }

      if (batteryTarget) {
        fort.batteryCd = 3.2;
        const dx = batteryTarget.x - port.x;
        const dz = batteryTarget.z - port.z;
        const dist = Math.max(1, Math.hypot(dx, dz));
        const shellSpeed = 280;
        const tFlight = clampNumber(dist / shellSpeed, 0.25, 2.0);
        const startY = Math.max(8, port.height * 0.65);
        const vy = (3.0 - startY + 0.5 * BALL_GRAVITY * tFlight * tFlight) / tFlight;
        const ttl = 2.2;

        world.projectiles.push({
          id: world.nextProjectileId++,
          ownerId: `port:${port.id}`,
          x: port.x + (dx / dist) * Math.min(port.radius * 0.5, dist * 0.25),
          y: startY,
          z: port.z + (dz / dist) * Math.min(port.radius * 0.5, dist * 0.25),
          vx: (dx / dist) * shellSpeed,
          vy,
          vz: (dz / dist) * shellSpeed,
          damage: 22,
          life: ttl,
          maxLife: ttl,
          ammoType: 'fire',
          isHighArc: true,
          fromPortId: port.id,
          arcProgress: 0,
        });

        const salvoText = trilingual(
          `🔥 【${port.name['zh-TW']}】岸防要塞砲台開火迎擊 ${batteryTarget.name}！`,
          `🔥 【${port.name['zh-CN']}】岸防要塞炮台开火迎击 ${batteryTarget.name}！`,
          `🔥 ${port.name.en} shore battery fires a defense salvo at ${batteryTarget.name}!`,
        );
        world.pendingEvents.push({
          type: 'fort_salvo',
          x: port.x,
          y: startY,
          z: port.z,
          portId: port.id,
          targetId: batteryTarget.id,
          targetX: batteryTarget.x,
          targetZ: batteryTarget.z,
          amount: 22,
          text: salvoText.en,
          textI18n: salvoText,
        });
      }
    }
  }

  // Update projectiles (with segment-to-circle anti-tunnelling check)
  for (let i = world.projectiles.length - 1; i >= 0; i--) {
    const p = world.projectiles[i];
    const prevX = p.x;
    const prevZ = p.z;
    p.life -= clampedDt;
    if (p.isHighArc) {
      const maxLife = p.maxLife ?? 2.2;
      p.arcProgress = clampNumber(1 - p.life / maxLife, 0, 1);
    }
    p.vy -= BALL_GRAVITY * clampedDt;
    p.x += p.vx * clampedDt;
    p.y += p.vy * clampedDt;
    p.z += p.vz * clampedDt;

    let hitSomething = false;

    // High-arc artillery targeting a port fort
    if (p.targetPortId) {
      const targetPort = world.ports.find((pt) => pt.id === p.targetPortId);
      if (
        targetPort &&
        distSqPointToSegment2D(targetPort.x, targetPort.z, prevX, prevZ, p.x, p.z) <= 85 * 85
      ) {
        hitSomething = true;
        const attacker = world.ships.get(p.ownerId) ?? null;
        if (attacker) {
          damagePortFort(world, p.targetPortId, attacker, p.damage * 1.4, callbacks);
        }
      }
    }

    // Port island rock impact
    if (!hitSomething) {
      for (const port of world.ports) {
        if (p.fromPortId === port.id || p.targetPortId === port.id) continue;
        const dx = p.x - port.x;
        const dz = p.z - port.z;
        if (dx * dx + dz * dz < port.radius * port.radius && p.y < port.height) {
          hitSomething = true;
          world.pendingEvents.push({ type: 'splash', x: p.x, y: Math.max(0.5, p.y), z: p.z });
          break;
        }
      }
    }

    // Ship hit check
    if (!hitSomething && p.y <= 9.5 && p.y >= -1.0) {
      const hitRadiusSq = SHIP_HIT_RADIUS * SHIP_HIT_RADIUS;
      for (const ship of world.ships.values()) {
        if (!ship.alive || ship.id === p.ownerId) continue;
        if (distSqPointToSegment2D(ship.x, ship.z, prevX, prevZ, p.x, p.z) <= hitRadiusSq) {
          hitSomething = true;
          const bypassSafeHarbor = Boolean(
            p.fromPortId &&
              ((ship.hostilePorts[p.fromPortId] ?? 0) > 0 ||
                ((ship.portAffinity[p.fromPortId] ?? 0) <= -35 &&
                  world.portForts.get(p.fromPortId)?.occupiedByShipId !== ship.id) ||
                ship.kind === 'pirate' ||
                ship.kind === 'demon'),
          );
          if (ship.inSafeHarbor && !bypassSafeHarbor) {
            world.pendingEvents.push({ type: 'splash', x: p.x, y: Math.max(0.8, p.y), z: p.z });
            break;
          }
          const attacker = world.ships.get(p.ownerId) ?? null;
          const attackerOfficerBonuses = attacker ? getCombinedOfficerBonuses(attacker) : null;
          const attackerFigurehead = attacker ? getActiveFigurehead(attacker) : null;
          const attackerMarqueBossBonus = attacker
            ? (getMarqueBonuses(attacker)?.longShotBossBonus ?? 0)
            : 0;
          const totalBossBonus =
            (attackerOfficerBonuses?.bossDmgBonus ?? 0) +
            (attackerFigurehead?.bossDmgBonus ?? 0) +
            attackerMarqueBossBonus;
          const bossMult =
            (ship.isBoss || ship.kind === 'demon') && totalBossBonus > 0
              ? 1 + totalBossBonus
              : 1;
          const totalRed = damageReductionForShip(ship);
          const finalDmg = Math.max(1, Math.round(p.damage * bossMult * (1 - totalRed)));
          ship.hp = Math.max(0, ship.hp - finalDmg);
          ship.lastAttackerId = p.ownerId;
          if (p.ammoType === 'chain') {
            ship.sailCrippleTimer = Math.max(ship.sailCrippleTimer, CHAIN_SHOT_CRIPPLE_SEC);
          } else if (p.ammoType === 'fire') {
            ship.burnTimer = Math.max(ship.burnTimer, FIRE_SHOT_BURN_SEC);
          }
          if (ship.isSeaSerpent && attacker) {
            world.serpentDamageByShip[attacker.id] =
              (world.serpentDamageByShip[attacker.id] ?? 0) + finalDmg;
          } else if (ship.isBoss && attacker) {
            world.bossDamageByShip[attacker.id] =
              (world.bossDamageByShip[attacker.id] ?? 0) + finalDmg;
          }
          world.pendingEvents.push({
            type: 'hit',
            x: p.x,
            y: Math.max(1.8, p.y),
            z: p.z,
            shipId: p.ownerId,
            targetId: ship.id,
            amount: finalDmg,
          });
          if (ship.hp <= 0) {
            handleShipSunk(world, attacker, ship, callbacks);
          }
          break;
        }
      }
    }

    // Water splash
    if (!hitSomething && (p.y <= 0 || p.life <= 0)) {
      hitSomething = true;
      world.pendingEvents.push({ type: 'splash', x: p.x, y: 0.2, z: p.z });
    }

    if (hitSomething) {
      world.projectiles.splice(i, 1);
    }
  }

  return world.pendingEvents.splice(0, world.pendingEvents.length);
}

// ---------------------------------------------------------------------------
// Snapshot Serialization
// ---------------------------------------------------------------------------

export function serializeWorld(world: WorldState, events: WorldEvent[]): WorldSnapshot {
  let onlineCaptains = 0;
  const ships: SerializedShip[] = Array.from(world.ships.values()).map((s) => {
    if (s.kind === 'player') onlineCaptains += 1;
    return {
      id: s.id,
      uid: s.uid,
      name: s.name,
      kind: s.kind,
      shipClass: s.shipClass,
      kingdom: s.kingdom,
      color: s.color,
      x: Math.round(s.x * 100) / 100,
      z: Math.round(s.z * 100) / 100,
      heading: Math.round(s.heading * 1000) / 1000,
      speed: Math.round(s.speed * 10) / 10,
      heel: Math.round(s.heel * 1000) / 1000,
      sailLevel: s.sailLevel,
      hp: Math.round(s.hp),
      maxHp: s.maxHp,
      cargoGold: s.cargoGold,
      treasuryGold: s.treasuryGold,
      cargoItems: { ...s.cargoItems },
      cargoUsed: cargoUsedCount(s.cargoItems),
      cargoCap: s.cargoCap,
      crew: [...s.crew],
      crewCap: s.crewCap,
      recruitedOfficers: [...s.recruitedOfficers],
      activeOfficerId: s.activeOfficerId,
      officerDeck: { ...s.officerDeck },
      officerStars: { ...s.officerStars },
      officerBonds: { ...s.officerBonds },
      ownedFigureheads: [...s.ownedFigureheads],
      activeFigureheadId: s.activeFigureheadId,
      shipCabins: [...s.shipCabins],
      cabinOfficers: [...s.cabinOfficers],
      sectSkill: s.sectSkill,
      learnedSkills: [...s.learnedSkills],
      skillCooldown: Math.round(s.skillCooldown * 100) / 100,
      windBuffTimer: Math.round(s.windBuffTimer * 100) / 100,
      crewFeastTimer: Number(s.crewFeastTimer.toFixed(1)),
      notoriety: s.notoriety,
      shipsSunk: s.shipsSunk,
      hullUpgrade: s.hullUpgrade,
      cannonUpgrade: s.cannonUpgrade,
      sailUpgrade: s.sailUpgrade,
      portCooldown: Math.round(s.portCooldown * 100) / 100,
      starboardCooldown: Math.round(s.starboardCooldown * 100) / 100,
      longShotCd: Math.round(s.longShotCd * 100) / 100,
      boardingCd: Math.round(s.boardingCd * 100) / 100,
      hostilePorts: Object.fromEntries(
        Object.entries(s.hostilePorts).map(([pid, sec]) => [pid, Math.round(sec * 10) / 10]),
      ),
      braceCooldown: Math.round(s.braceCooldown * 100) / 100,
      braceTimer: Math.round(s.braceTimer * 100) / 100,
      ammoType: s.ammoType,
      burnTimer: Number(s.burnTimer.toFixed(1)),
      sailCrippleTimer: Number(s.sailCrippleTimer.toFixed(1)),
      inSafeHarbor: s.inSafeHarbor,
      dockedPortId: s.dockedPortId,
      discoveries: [...s.discoveries],
      activeQuestId: s.activeQuestId,
      questProgress: s.questProgress,
      completedQuests: [...s.completedQuests],
      visitedEvents: [...s.visitedEvents],
      demonCores: s.demonCores,
      alive: s.alive,
      respawnTimer: Math.round(s.respawnTimer * 10) / 10,
      windMult: Math.round(s.windMult * 100) / 100,
      isBoss: !!s.isBoss,
      isSeaSerpent: !!s.isSeaSerpent,
      ...(s.wantedBountyId ? { wantedBountyId: s.wantedBountyId } : {}),
      escorts: [...s.escorts],
      formation: s.formation,
      kingdomRep: { ...s.kingdomRep },
      portAffinity: { ...s.portAffinity },
      sectAffinity: { ...s.sectAffinity },
      kingdomAffinity: { ...s.kingdomAffinity },
      storyProgress: { ...s.storyProgress },
      portInvestments: { ...s.portInvestments },
      activeTreasureMap: s.activeTreasureMap ? { ...s.activeTreasureMap } : null,
      treasuresFound: s.treasuresFound,
      activeTradeRoutes: s.activeTradeRoutes.map((r) => ({
        routeId: r.routeId,
        officerId: r.officerId,
        remainingSec: Math.round(r.remainingSec * 10) / 10,
        totalSec: r.totalSec,
        expectedSilver: r.expectedSilver,
      })),
      convoysCompleted: s.convoysCompleted,
      claimedTitles: [...s.claimedTitles],
      activeTitleId: s.activeTitleId,
      supplies: Math.round(s.supplies * 10) / 10,
      maxSupplies: s.maxSupplies,
      supplyGatherCooldown: Math.round(s.supplyGatherCooldown * 10) / 10,
      bankSilver: s.bankSilver,
      insuranceUntil: s.insuranceUntil,
      marqueKingdom: s.marqueKingdom,
    };
  });

  const wantedBounties: SerializedWantedBounty[] = [];
  for (const s of world.ships.values()) {
    if (!s.alive || !s.wantedBountyId) continue;
    const def = WANTED_BOUNTY_BY_ID[s.wantedBountyId];
    if (!def) continue;
    wantedBounties.push({
      bountyId: def.id,
      shipId: s.id,
      name: def.name,
      title: def.title,
      kingdom: def.kingdom,
      x: Math.round(s.x * 100) / 100,
      z: Math.round(s.z * 100) / 100,
      hp: Math.round(s.hp),
      maxHp: s.maxHp,
      martialPower: def.martialPower,
      rewardSilver: def.rewardSilver,
      rewardNotoriety: def.rewardNotoriety,
      rewardDemonCores: def.rewardDemonCores,
    });
  }

  return {
    tick: world.tick,
    time: Math.round(world.time * 100) / 100,
    windAngle: Math.round(world.windAngle * 1000) / 1000,
    windSpeed: Math.round(world.windSpeed * 10) / 10,
    weather: world.weather,
    timeOfDay: Math.round(world.timeOfDay * 10000) / 10000,
    marketEvent: world.marketEvent
      ? {
          ...world.marketEvent,
          goodIds: [...world.marketEvent.goodIds],
        }
      : null,
    seaEncounter: world.seaEncounter ? { ...world.seaEncounter } : null,
    onlineCaptains,
    ships,
    projectiles: world.projectiles.map((p) => ({
      id: p.id,
      x: Math.round(p.x * 10) / 10,
      y: Math.round(p.y * 10) / 10,
      z: Math.round(p.z * 10) / 10,
      vx: Math.round(p.vx * 10) / 10,
      vy: Math.round(p.vy * 10) / 10,
      vz: Math.round(p.vz * 10) / 10,
      ammoType: p.ammoType ?? 'round',
      ...(p.isHighArc ? { isHighArc: true } : {}),
      ...(p.fromPortId ? { fromPortId: p.fromPortId } : {}),
      ...(p.targetPortId ? { targetPortId: p.targetPortId } : {}),
      ...(p.arcProgress !== undefined
        ? { arcProgress: Math.round(p.arcProgress * 1000) / 1000 }
        : {}),
    })),
    chests: world.chests.map((c) => ({ ...c })),
    portForts: Array.from(world.portForts.values()).map((f): SerializedPortFort => ({
      portId: f.portId,
      fortHp: Math.round(f.fortHp),
      maxFortHp: f.maxFortHp,
      occupiedByShipId: f.occupiedByShipId,
      occupiedByName: f.occupiedByName,
      occupyRemainingSec: Math.round(f.occupyRemainingSec * 10) / 10,
    })),
    wantedBounties,
    events,
  };
}
