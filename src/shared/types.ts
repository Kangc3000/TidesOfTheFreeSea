export type LangCode = 'zh-TW' | 'zh-CN' | 'en';
export type LocalizedText = Record<LangCode, string>;

export type ShipKind = 'player' | 'merchant' | 'pirate' | 'demon';
export type WeatherKind = 'clear' | 'monsoon' | 'storm' | 'frost_mist';
export type TimePhase = 'dawn' | 'day' | 'dusk' | 'night';
export type ShipClassId =
  | 'skiff'
  | 'sloop'
  | 'caravel'
  | 'junk'
  | 'brigantine'
  | 'merchant_galleon'
  | 'ironclad'
  | 'crimson_frigate'
  | 'treasure'
  | 'dragon_dreadnought';
export type KingdomId = 'republic' | 'shuntian' | 'moonrise' | 'changfeng' | 'coalition' | 'outlaw';
export type MarqueKingdomId = 'republic' | 'shuntian' | 'moonrise' | 'changfeng';
export type ArchStyle = 'republic' | 'shuntian' | 'moonrise' | 'changfeng' | 'coalition' | 'outlaw' | 'jianchao' | 'yingqian';

export interface LetterOfMarqueDef {
  kingdom: MarqueKingdomId;
  icon: string;
  name: LocalizedText;
  perkLabel: LocalizedText;
  tradeSellBonus?: number;
  convoyPayoutBonus?: number;
  cannonDmgBonus?: number;
  maxHpBonus?: number;
  speedBonus?: number;
  skillCdReduction?: number;
  longShotBossBonus?: number;
  plunderBonus?: number;
}

export type SectSkillId =
  | 'wealth_aura'
  | 'tiangong_volley'
  | 'shushan_thunder'
  | 'qimen_wind'
  | 'kagemoon_slash'
  | 'thunderbolt_blast'
  | 'blacktide_fury';

export type CrewId = 'sailor' | 'guard' | 'veteran' | 'pcrew';
export type OfficerId = string;
export type OfficerRarity = 'regular' | 'rare' | 'super' | 'legendary';
export type OfficerSlotId = 'navigator' | 'gunner' | 'quartermaster';

export interface OfficerDeck {
  navigator: OfficerId | null;
  gunner: OfficerId | null;
  quartermaster: OfficerId | null;
}

export interface OfficerMartialProfile {
  martialPower: number; // 38..98
  sectStyle: SectSkillId;
  duelArtName: LocalizedText;
}

export type OfficerUnlockReq =
  | { kind: 'quest_done'; questId: string; label: LocalizedText }
  | { kind: 'story_done'; storyId: string; label: LocalizedText }
  | { kind: 'sunk_min'; count: number; label: LocalizedText }
  | { kind: 'wonders_min'; count: number; label: LocalizedText }
  | { kind: 'treasures_min'; count: number; label: LocalizedText }
  | { kind: 'kingdom_rep'; kingdom: KingdomId; minRep: number; label: LocalizedText }
  | { kind: 'port_invest'; portId: string; minLevel: number; label: LocalizedText }
  | { kind: 'total_invest'; minLevels: number; label: LocalizedText }
  | { kind: 'demon_cores_min'; count: number; label: LocalizedText }
  | { kind: 'notoriety_min'; count: number; label: LocalizedText };
export type FigureheadId =
  | 'golden_tripod'
  | 'azure_dragon'
  | 'sakura_phoenix'
  | 'jade_qilin'
  | 'boreal_leviathan';
export type EscortKind =
  | 'trade_escort'
  | 'war_escort'
  | 'fast_clipper'
  | 'fire_frigate'
  | 'iron_bastion';
export type FleetFormation = 'line' | 'wedge' | 'crane';
export type UpgradeKind = 'hull' | 'cannon' | 'sail';
export type BroadsideSide = 'port' | 'starboard';
export type AmmoType = 'round' | 'chain' | 'fire';
export type BuildingType = 'market' | 'sect' | 'hall' | 'tavern' | 'shipyard' | 'shrine';

export interface EscortDef {
  id: EscortKind;
  name: LocalizedText;
  desc: LocalizedText;
  cost: number;
  cargoBonus: number;
  cannonDmg: number;
  fireInterval: number;
  range?: number;
  speedBonus?: number;
  maxHpBonus?: number;
  dmgReduction?: number;
  inflictsBurnSec?: number;
}

export interface MarketEventState {
  id: string;
  portId: string;
  goodIds: string[];
  multiplier: number;
  labelI18n: LocalizedText;
  remainingSec: number;
}

export interface SeaEncounterState {
  id: string;
  kind: 'distress' | 'bounty';
  kingdom: KingdomId;
  x: number;
  z: number;
  rewardGold: number;
  rewardRep: number;
  titleI18n: LocalizedText;
  remainingSec: number;
}

export interface StoryChapterDef {
  title: LocalizedText;
  narrative: LocalizedText;
  objective: LocalizedText;
  targetPortId: string;
  rewardGold: number;
  rewardRep: number;
  rewardNotoriety: number;
  rewardDemonCores?: number;
}

export interface StoryChainDef {
  id: string;
  kingdom: KingdomId;
  title: LocalizedText;
  subtitle: LocalizedText;
  chapters: StoryChapterDef[];
}

export interface ShipClassDef {
  id: ShipClassId;
  name: LocalizedText;
  blurb: LocalizedText;
  maxHp: number;
  cargoCap: number;
  crewCap: number;
  baseSpeed: number;
  cannonsPerSide: number;
  dmgReduction: number; // 0..0.3
  cost: number;
  turnBonus: number;
  masts: number;
  cabinSlots: number;
}

export type CabinId =
  | 'cargo_hold'
  | 'gun_deck'
  | 'crew_quarters'
  | 'armor_bulkhead'
  | 'infirmary'
  | 'crows_nest';

export interface CabinDef {
  id: CabinId;
  icon: string;
  cost: number;
  name: LocalizedText;
  desc: LocalizedText;
  perkLabel: LocalizedText;
  cargoBonus?: number;
  cannonDmgBonus?: number;
  reloadBonus?: number;
  crewCapBonus?: number;
  plunderBonus?: number;
  maxHpBonus?: number;
  dmgReduction?: number;
  regenPerSec?: number;
  braceHealBonus?: number;
  speedBonus?: number;
  skillCdBonus?: number;
}

export interface CrewDef {
  id: CrewId;
  name: LocalizedText;
  desc: LocalizedText;
  bonusLabel: LocalizedText;
  cost: number;
  onlyPortId?: string;
}

export interface OfficerDef {
  id: OfficerId;
  rarity: OfficerRarity;
  icon: string;
  homePortId: string;
  kingdom: KingdomId;
  cost: number;
  unlockReq?: OfficerUnlockReq;
  name: LocalizedText;
  title: LocalizedText;
  role: LocalizedText;
  quote: LocalizedText;
  perkLabel: LocalizedText;
  speedBonus?: number;
  cannonDmgBonus?: number;
  bossDmgBonus?: number;
  reloadBonus?: number;
  skillCdBonus?: number;
  braceHealBonus?: number;
  dmgReduction?: number;
  tradeSellBonus?: number;
  holdBonus?: number;
  plunderBonus?: number;
}

export interface FigureheadDef {
  id: FigureheadId;
  icon: string;
  costSilver: number;
  costCores: number;
  accentColor: number;
  name: LocalizedText;
  desc: LocalizedText;
  perkLabel: LocalizedText;
  tradeSellBonus?: number;
  plunderBonus?: number;
  speedBonus?: number;
  turnBonus?: number;
  cannonDmgBonus?: number;
  reloadBonus?: number;
  maxHpBonus?: number;
  regenPerSec?: number;
  bossDmgBonus?: number;
  dmgReduction?: number;
}

export interface SectSkillDef {
  id: SectSkillId;
  name: LocalizedText;
  sectName: LocalizedText;
  desc: LocalizedText;
  cooldown: number; // 0 for passive
  passive: boolean;
  color: string;
}

export interface TradeGoodDef {
  id: string;
  name: LocalizedText;
  desc: LocalizedText;
  basePrice: number;
  originKingdom: KingdomId;
  category: 'provision' | 'luxury' | 'ore' | 'relic';
  icon: string;
}

export interface TradeRouteDef {
  id: string;
  name: LocalizedText;
  desc: LocalizedText;
  fromPortId: string;
  toPortId: string;
  kingdom: KingdomId;
  costSilver: number;
  durationSec: number;
  baseRewardSilver: number;
  rewardNotoriety: number;
  rewardAffinity: number;
  rewardDemonCores: number;
}

export interface ActiveTradeRoute {
  routeId: string;
  officerId: OfficerId | null;
  remainingSec: number;
  totalSec: number;
  expectedSilver: number;
}

export type TitleReqKind =
  | 'ports_visited'
  | 'treasury_or_convoy'
  | 'total_invest'
  | 'wonders_min'
  | 'treasures_min'
  | 'officers_min'
  | 'escorts_min'
  | 'sunk_min'
  | 'notoriety_min'
  | 'sect_affinity_min'
  | 'demon_cores_min'
  | 'titles_min';

export interface CaptainTitleDef {
  id: string;
  icon: string;
  name: LocalizedText;
  desc: LocalizedText;
  reqKind: TitleReqKind;
  reqTarget: number;
  rewardSilver: number;
  rewardNotoriety: number;
  rewardDemonCores?: number;
}

export interface BuildingChoiceDef {
  id: string;
  label: LocalizedText;
  resultText: LocalizedText;
  effect: 'learn_skill' | 'heal_blessing' | 'intel_gold' | 'exchange_core' | 'lore' | 'wager';
  skillId?: SectSkillId;
  costGold?: number;
  rewardGold?: number;
  rewardRenown?: number;
}

export interface PortBuildingDef {
  id: string;
  type: BuildingType;
  name: LocalizedText;
  sectName?: LocalizedText;
  npcName: LocalizedText;
  npcTitle: LocalizedText;
  npcAvatar: string; // emoji/seal glyph
  npcColor: string;
  greeting: LocalizedText;
  loreNote: LocalizedText;
  choices: BuildingChoiceDef[];
}

export interface PortDef {
  id: string;
  name: LocalizedText;
  kingdom: KingdomId;
  kingdomName: LocalizedText;
  x: number;
  z: number;
  radius: number;
  harborRadius: number;
  height: number;
  archStyle: ArchStyle;
  isDiscoveryOnly?: boolean;
  isSafeHarbor: boolean;
  isCapital?: boolean;
  tagline: LocalizedText;
  discoveryText?: LocalizedText;
  discoveryRenown?: number;
  discoveryGold?: number;
  specialtyGoods: string[];
  demandGoods: string[];
  buildings: PortBuildingDef[];
}

export interface WhirlpoolDef {
  id: string;
  name: LocalizedText;
  x: number;
  z: number;
  radius: number;
  strength: number;
}

export type SeaWonderKind =
  | 'golden_buoy'
  | 'shuntian_arch'
  | 'jade_torii'
  | 'frost_spire'
  | 'sunken_galleon'
  | 'coral_atoll'
  | 'sword_pillar'
  | 'abyssal_arch';

export interface SeaWonderDef {
  id: string;
  kind: SeaWonderKind;
  name: LocalizedText;
  region: LocalizedText;
  lore: LocalizedText;
  x: number;
  z: number;
  discoveryRadius: number;
  rewardSilver: number;
  rewardNotoriety: number;
  rewardDemonCores?: number;
  accentColor: number;
}

export type TreasureRarity = 'rare' | 'epic' | 'legendary';

export interface TreasureMapTemplate {
  id: string;
  rarity: TreasureRarity;
  name: LocalizedText;
  clue: LocalizedText;
  x: number;
  z: number;
  rewardSilver: number;
  rewardNotoriety: number;
  rewardDemonCores?: number;
}

export interface ActiveTreasureMap {
  id: string;
  rarity: TreasureRarity;
  name: LocalizedText;
  clue: LocalizedText;
  x: number;
  z: number;
  rewardSilver: number;
  rewardNotoriety: number;
  rewardDemonCores: number;
}

export interface WantedBountyDef {
  id: string;
  name: LocalizedText;
  title: LocalizedText;
  lore: LocalizedText;
  kingdom: KingdomId;
  shipClass: ShipClassId;
  maxHp: number;
  martialPower: number;
  rewardSilver: number;
  rewardNotoriety: number;
  rewardDemonCores: number;
  patrolX: number;
  patrolZ: number;
}

export interface SerializedWantedBounty {
  bountyId: string;
  shipId: string;
  name: LocalizedText;
  title: LocalizedText;
  kingdom: KingdomId;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  martialPower: number;
  rewardSilver: number;
  rewardNotoriety: number;
  rewardDemonCores: number;
}

export interface QuestDef {
  id: string;
  kind: 'trade' | 'bounty' | 'discovery';
  title: LocalizedText;
  desc: LocalizedText;
  originPortId: string;
  targetPortId?: string;
  goodId?: string;
  goodQty?: number;
  targetShipKind?: 'pirate' | 'demon';
  targetCount?: number;
  rewardGold: number;
  rewardRenown: number;
}

export interface ShipInput {
  rudder: number; // -1 right (starboard), +1 left (port)
  sailStepDelta: number;
  sailLevelTarget?: 0 | 1 | 2;
  firePort: boolean;
  fireStarboard: boolean;
  fireAuto: boolean;
  brace: boolean;
  useSkill: boolean;
  ammoType?: AmmoType;
  fireLongShot?: boolean;
  boardNearest?: boolean;
}

export interface ShipState {
  id: string;
  uid: string | null;
  name: string;
  kind: ShipKind;
  shipClass: ShipClassId;
  kingdom: KingdomId;
  color: string;
  x: number;
  z: number;
  heading: number; // radians; 0 = +Z forward, +rad turns left (+X)
  speed: number;
  turnVel: number;
  heel: number;
  sailLevel: 0 | 1 | 2;
  hp: number;
  maxHp: number;
  cargoGold: number; // unbanked salvage silver carried at sea
  treasuryGold: number; // spendable silver (兩)
  cargoItems: Record<string, number>;
  cargoCap: number;
  crew: CrewId[];
  crewCap: number;
  recruitedOfficers: OfficerId[];
  activeOfficerId: OfficerId | null;
  officerDeck: OfficerDeck;
  officerStars: Record<string, number>;
  officerBonds: Record<string, number>;
  ownedFigureheads: FigureheadId[];
  activeFigureheadId: FigureheadId | null;
  shipCabins: CabinId[];
  cabinOfficers: (OfficerId | null)[];
  sectSkill: SectSkillId | null;
  learnedSkills: SectSkillId[];
  skillCooldown: number;
  windBuffTimer: number;
  crewFeastTimer: number;
  notoriety: number;
  shipsSunk: number;
  hullUpgrade: number; // 1..5
  cannonUpgrade: number; // 1..5
  sailUpgrade: number; // 1..5
  portCooldown: number;
  starboardCooldown: number;
  longShotCd: number;
  boardingCd: number;
  hostilePorts: Record<string, number>;
  braceCooldown: number;
  braceTimer: number;
  ammoType: AmmoType;
  burnTimer: number;
  sailCrippleTimer: number;
  inSafeHarbor: boolean;
  dockedPortId: string | null;
  discoveries: string[];
  activeQuestId: string | null;
  questProgress: number;
  completedQuests: string[];
  visitedEvents: string[];
  demonCores: number;
  alive: boolean;
  respawnTimer: number;
  lastAttackerId: string | null;
  aiTimer: number;
  aiTargetX: number;
  aiTargetZ: number;
  aiState: 'patrol' | 'chase' | 'broadside';
  windMult: number;
  isBoss?: boolean;
  isSeaSerpent?: boolean;
  wantedBountyId?: string;
  bossPulseCooldown?: number;
  escorts: EscortKind[];
  escortCooldowns: number[];
  formation: FleetFormation;
  kingdomRep: Record<KingdomId, number>;
  portAffinity: Record<string, number>;
  sectAffinity: Record<SectSkillId, number>;
  kingdomAffinity: Record<KingdomId, number>;
  storyProgress: Record<string, number>;
  portInvestments: Record<string, number>;
  dividendTimer: number;
  activeTreasureMap: ActiveTreasureMap | null;
  treasuresFound: number;
  activeTradeRoutes: ActiveTradeRoute[];
  convoysCompleted: number;
  claimedTitles: string[];
  activeTitleId: string | null;
  supplies: number;
  maxSupplies: number;
  supplyGatherCooldown: number;
  bankSilver: number;
  insuranceUntil: number;
  marqueKingdom: MarqueKingdomId | null;
  input: ShipInput;
}

export interface ProjectileState {
  id: number;
  ownerId: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  damage: number;
  life: number;
  maxLife?: number;
  ammoType?: AmmoType;
  isHighArc?: boolean;
  fromPortId?: string;
  targetPortId?: string;
  arcProgress?: number;
}

export interface ChestState {
  id: number;
  x: number;
  z: number;
  gold: number;
  isPlunder: boolean;
  isDemonCore?: boolean;
  isRelic?: boolean;
  goodId?: string;
  bobPhase: number;
}

export type WorldEventKind =
  | 'fire'
  | 'hit'
  | 'splash'
  | 'sink'
  | 'pickup'
  | 'bank'
  | 'brace'
  | 'upgrade'
  | 'sect_skill'
  | 'discovery'
  | 'callout'
  | 'boss_spawn'
  | 'boss_pulse'
  | 'boss_defeat'
  | 'weather_change'
  | 'market_boom'
  | 'sea_encounter'
  | 'encounter_clear'
  | 'wonder_discovered'
  | 'dividend_payout'
  | 'treasure_found'
  | 'boarding_clash'
  | 'port_bombard'
  | 'port_captured'
  | 'fort_salvo'
  | 'bounty_claimed'
  | 'trade_route_complete'
  | 'supplies_gathered'
  | 'bank_interest'
  | 'insurance_payout'
  | 'officer_spar';

export interface WorldEvent {
  type: WorldEventKind;
  x: number;
  y: number;
  z: number;
  shipId?: string;
  targetId?: string;
  targetX?: number;
  targetZ?: number;
  side?: BroadsideSide;
  skillId?: SectSkillId;
  portId?: string;
  wonderId?: string;
  officerId?: OfficerId;
  amount?: number;
  text?: string;
  textI18n?: LocalizedText;
  duelResult?: 'win' | 'draw' | 'loss';
  duelText?: string;
  duelTextI18n?: LocalizedText;
  sectStyle?: SectSkillId;
  duelChampName?: LocalizedText;
  duelChampIcon?: string;
  duelChampMartial?: number;
  duelEnemyName?: string;
  duelEnemyMartial?: number;
  duelArtName?: LocalizedText;
  meleeDamage?: number;
}

export interface PortFortState {
  portId: string;
  fortHp: number;
  maxFortHp: number;
  occupiedByShipId: string | null;
  occupiedByName: string | null;
  occupyRemainingSec: number;
  batteryCd: number;
}

export interface SerializedPortFort {
  portId: string;
  fortHp: number;
  maxFortHp: number;
  occupiedByShipId: string | null;
  occupiedByName: string | null;
  occupyRemainingSec: number;
}

export interface WorldState {
  tick: number;
  time: number;
  windAngle: number;
  windSpeed: number;
  weather: WeatherKind;
  weatherTimer: number;
  timeOfDay: number; // 0..1 continuous day/night cycle (0.25 = noon, 0.75 = midnight)
  bossRespawnTimer: number;
  bossDamageByShip: Record<string, number>;
  serpentRespawnTimer: number;
  serpentDamageByShip: Record<string, number>;
  wantedRespawnTimers: number[];
  marketEvent: MarketEventState | null;
  marketEventTimer: number;
  seaEncounter: SeaEncounterState | null;
  seaEncounterTimer: number;
  ports: PortDef[];
  portForts: Map<string, PortFortState>;
  whirlpools: WhirlpoolDef[];
  ships: Map<string, ShipState>;
  projectiles: ProjectileState[];
  chests: ChestState[];
  nextProjectileId: number;
  nextChestId: number;
  pendingEvents: WorldEvent[];
}

export interface SerializedShip {
  id: string;
  uid: string | null;
  name: string;
  kind: ShipKind;
  shipClass: ShipClassId;
  kingdom: KingdomId;
  color: string;
  x: number;
  z: number;
  heading: number;
  speed: number;
  heel: number;
  sailLevel: 0 | 1 | 2;
  hp: number;
  maxHp: number;
  cargoGold: number;
  treasuryGold: number;
  cargoItems: Record<string, number>;
  cargoUsed: number;
  cargoCap: number;
  crew: CrewId[];
  crewCap: number;
  recruitedOfficers: OfficerId[];
  activeOfficerId: OfficerId | null;
  officerDeck: OfficerDeck;
  officerStars: Record<string, number>;
  officerBonds: Record<string, number>;
  ownedFigureheads: FigureheadId[];
  activeFigureheadId: FigureheadId | null;
  shipCabins: CabinId[];
  cabinOfficers: (OfficerId | null)[];
  sectSkill: SectSkillId | null;
  learnedSkills: SectSkillId[];
  skillCooldown: number;
  windBuffTimer: number;
  crewFeastTimer: number;
  notoriety: number;
  shipsSunk: number;
  hullUpgrade: number;
  cannonUpgrade: number;
  sailUpgrade: number;
  portCooldown: number;
  starboardCooldown: number;
  longShotCd: number;
  boardingCd: number;
  hostilePorts: Record<string, number>;
  braceCooldown: number;
  braceTimer: number;
  ammoType: AmmoType;
  burnTimer: number;
  sailCrippleTimer: number;
  inSafeHarbor: boolean;
  dockedPortId: string | null;
  discoveries: string[];
  activeQuestId: string | null;
  questProgress: number;
  completedQuests: string[];
  visitedEvents: string[];
  demonCores: number;
  alive: boolean;
  respawnTimer: number;
  windMult: number;
  isBoss?: boolean;
  isSeaSerpent?: boolean;
  wantedBountyId?: string;
  escorts: EscortKind[];
  formation: FleetFormation;
  kingdomRep: Record<KingdomId, number>;
  portAffinity: Record<string, number>;
  sectAffinity: Record<SectSkillId, number>;
  kingdomAffinity: Record<KingdomId, number>;
  storyProgress: Record<string, number>;
  portInvestments: Record<string, number>;
  activeTreasureMap: ActiveTreasureMap | null;
  treasuresFound: number;
  activeTradeRoutes: ActiveTradeRoute[];
  convoysCompleted: number;
  claimedTitles: string[];
  activeTitleId: string | null;
  supplies: number;
  maxSupplies: number;
  supplyGatherCooldown: number;
  bankSilver: number;
  insuranceUntil: number;
  marqueKingdom: MarqueKingdomId | null;
}

export interface SerializedProjectile {
  id: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  ammoType?: AmmoType;
  isHighArc?: boolean;
  fromPortId?: string;
  targetPortId?: string;
  arcProgress?: number;
}

export interface WorldSnapshot {
  tick: number;
  time: number;
  windAngle: number;
  windSpeed: number;
  weather: WeatherKind;
  timeOfDay: number;
  marketEvent: MarketEventState | null;
  seaEncounter: SeaEncounterState | null;
  onlineCaptains: number;
  ships: SerializedShip[];
  projectiles: SerializedProjectile[];
  chests: ChestState[];
  portForts: SerializedPortFort[];
  wantedBounties: SerializedWantedBounty[];
  events: WorldEvent[];
}

export interface CaptainProfileData {
  uid: string;
  captainName: string;
  shipColor: string;
  treasuryGold: number;
  notoriety: number;
  shipsSunk: number;
  hullLevel: number;
  cannonLevel: number;
  sailLevel: number;
  recruitedOfficers?: OfficerId[];
  activeOfficerId?: OfficerId | null;
  officerDeck?: OfficerDeck;
  officerStars?: Record<string, number>;
  officerBonds?: Record<string, number>;
  ownedFigureheads?: FigureheadId[];
  activeFigureheadId?: FigureheadId | null;
  shipCabins?: CabinId[];
  cabinOfficers?: (OfficerId | null)[];
  portInvestments?: Record<string, number>;
  portAffinity?: Record<string, number>;
  sectAffinity?: Partial<Record<SectSkillId, number>>;
  kingdomAffinity?: Partial<Record<KingdomId, number>>;
  claimedTitles?: string[];
  activeTitleId?: string | null;
  supplies?: number;
  bankSilver?: number;
  insuranceUntil?: number;
  marqueKingdom?: MarqueKingdomId | null;
}

export interface CaptainExtendedSave {
  shipClass: ShipClassId;
  cargoItems: Record<string, number>;
  crew: CrewId[];
  recruitedOfficers?: OfficerId[];
  activeOfficerId?: OfficerId | null;
  officerDeck?: OfficerDeck;
  officerStars?: Record<string, number>;
  officerBonds?: Record<string, number>;
  ownedFigureheads?: FigureheadId[];
  activeFigureheadId?: FigureheadId | null;
  shipCabins?: CabinId[];
  cabinOfficers?: (OfficerId | null)[];
  escorts?: EscortKind[];
  kingdomRep?: Partial<Record<KingdomId, number>>;
  portAffinity?: Record<string, number>;
  sectAffinity?: Partial<Record<SectSkillId, number>>;
  kingdomAffinity?: Partial<Record<KingdomId, number>>;
  storyProgress?: Record<string, number>;
  portInvestments?: Record<string, number>;
  sectSkill: SectSkillId | null;
  learnedSkills: SectSkillId[];
  discoveries: string[];
  completedQuests?: string[];
  visitedEvents: string[];
  demonCores: number;
  claimedTitles?: string[];
  activeTitleId?: string | null;
  supplies?: number;
  bankSilver?: number;
  insuranceUntil?: number;
  marqueKingdom?: MarqueKingdomId | null;
}

export interface PortActionPayload {
  action:
    | 'buy_good'
    | 'sell_good'
    | 'buy_ship'
    | 'upgrade'
    | 'repair_hull'
    | 'hire_crew'
    | 'dismiss_crew'
    | 'recruit_officer'
    | 'assign_officer'
    | 'promote_officer'
    | 'gift_officer'
    | 'spar_officer'
    | 'buy_escort'
    | 'dismiss_escort'
    | 'set_formation'
    | 'advance_story'
    | 'hear_rumor'
    | 'treat_crew'
    | 'interact_npc'
    | 'equip_skill'
    | 'accept_quest'
    | 'claim_quest'
    | 'invest_port'
    | 'buy_treasure_map'
    | 'buy_figurehead'
    | 'equip_figurehead'
    | 'install_cabin'
    | 'assign_cabin_officer'
    | 'bombard_port'
    | 'donate_port'
    | 'donate_sect'
    | 'dispatch_trade_route'
    | 'claim_title'
    | 'equip_title'
    | 'resupply_fleet'
    | 'bank_deposit'
    | 'bank_withdraw'
    | 'buy_insurance'
    | 'sign_marque'
    | 'revoke_marque';
  portId?: string;
  goodId?: string;
  qty?: number;
  amount?: number;
  shipClass?: ShipClassId;
  upgradeKind?: UpgradeKind;
  crewId?: CrewId;
  officerId?: OfficerId | null;
  officerSlot?: OfficerSlotId;
  figureheadId?: FigureheadId | null;
  cabinSlotIndex?: number;
  cabinId?: CabinId;
  escortKind?: EscortKind;
  escortIndex?: number;
  formation?: FleetFormation;
  storyId?: string;
  buildingId?: string;
  choiceId?: string;
  skillId?: SectSkillId;
  questId?: string;
  routeId?: string;
  titleId?: string | null;
}

export const DEFAULT_SHIP_COLORS = [
  '#c83e32', // 朱砂紅 Cinnabar
  '#236ea8', // 靛海藍 Ocean Indigo
  '#c9962a', // 金鼎黃 Sovereign Gold
  '#248a6b', // 青玉綠 Jade Green
  '#7d4996', // 紫宸紫 Imperial Violet
  '#2e343c', // 玄鐵墨 Blacktide Ink
] as const;

export const UPGRADE_LABELS: Record<UpgradeKind, LocalizedText> = {
  hull: { 'zh-TW': '船體包鐵', 'zh-CN': '船体包铁', en: 'Hull Plating' },
  cannon: { 'zh-TW': '火砲鍛造', 'zh-CN': '火炮锻造', en: 'Heavy Broadsides' },
  sail: { 'zh-TW': '風帆索具', 'zh-CN': '风帆索具', en: 'Storm Rigging' },
};
