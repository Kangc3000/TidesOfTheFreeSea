import type { User } from 'firebase/auth';
import {
  DEFAULT_LANG,
  loc,
  t,
} from '../shared/i18n';
import {
  BOARDING_COOLDOWN,
  BOARDING_RANGE,
  BRACE_COOLDOWN,
  LONG_SHOT_COOLDOWN,
  MAX_OFFICER_STARS,
  OFFICER_GIFT_COST,
  OFFICER_SLOTS,
  RELOAD_BASE,
  RELOAD_MIN,
  RELOAD_STEP,
  UPGRADE_MAX_LEVEL,
  cargoUsedCount,
  checkOfficerUnlock,
  checkTitleUnlocked,
  computeTradeRouteExpectedSilver,
  findNearestDockablePort,
  getCombinedOfficerBonuses,
  getOfficerBondTier,
  getOfficerPromoteCost,
  getOfficerStarMultiplier,
  getShipCrewCap,
  getTimePhase,
  normalizeAngle,
  reloadTimeForLevel,
  repairHullCost,
  upgradeCost,
} from '../shared/sim';
import {
  DEFAULT_SHIP_COLORS,
  UPGRADE_LABELS,
  type AmmoType,
  type CabinId,
  type CaptainProfileData,
  type CrewId,
  type EscortDef,
  type FigureheadId,
  type FleetFormation,
  type KingdomId,
  type LangCode,
  type LocalizedText,
  type MarqueKingdomId,
  type OfficerId,
  type OfficerRarity,
  type OfficerSlotId,
  type PortActionPayload,
  type PortBuildingDef,
  type PortDef,
  type QuestDef,
  type SeaWonderDef,
  type SectSkillId,
  type SerializedShip,
  type ShipClassId,
  type TimePhase,
  type UpgradeKind,
  type WeatherKind,
  type WorldEvent,
  type WorldSnapshot,
} from '../shared/types';
import {
  CABIN_DEFS,
  CABIN_LIST,
  CAPTAIN_TITLES,
  CAPTAIN_TITLE_BY_ID,
  CREW_LIST,
  ESCORT_DEFS,
  ESCORT_LIST,
  FIGUREHEAD_DEFS,
  FIGUREHEAD_LIST,
  KINGDOM_NAMES,
  LETTERS_OF_MARQUE,
  LETTER_OF_MARQUE_COST,
  MAX_ACTIVE_TRADE_ROUTES,
  MAX_ESCORTS,
  MAX_PORT_INVEST_LEVEL,
  OFFICER_DEFS,
  OFFICER_LIST,
  PORT_BY_ID,
  PORT_DONATE_COST,
  PORT_INVEST_BUY_DISCOUNT_PER_LV,
  PORT_INVEST_DIVIDEND_PER_LV,
  PORT_INVEST_SELL_BONUS_PER_LV,
  PORTS,
  QUEST_BY_ID,
  QUESTS,
  SEA_WONDER_BY_ID,
  SEA_WONDERS,
  SECT_DONATE_COST,
  SECT_SKILLS,
  SHIP_CLASSES,
  SHIP_CLASS_ORDER,
  STORY_CHAINS,
  TRADE_GOOD_LIST,
  TRADE_GOODS,
  TRADE_ROUTE_BY_ID,
  TRADE_ROUTES,
  TREASURE_MAP_COST,
  WANTED_BOUNTY_BY_ID,
  WHIRLPOOLS,
  getAffinityTier,
  getKingdomRank,
  getNextPortInvestCost,
  getOfficerMartialProfile,
  getPortBuyPrice,
  getPortSellPrice,
  getSectAffinityTier,
  getTotalInvestLevels,
  portHasShipyard,
} from '../shared/worldData';
import {
  getBuildingNpcPortrait,
  getEnemyDuelPortrait,
  getOfficerPortrait,
  getWantedBountyPortrait,
  type PortraitAsset,
} from '../shared/portraits';
import {
  FANTATOPIA_LAND_GRID,
  FANTATOPIA_REEF_CELLS,
  MAP_CELL_SIZE,
  MAP_COLS,
  MAP_HALF_X,
  MAP_HALF_Z,
  MAP_ROWS,
  isLandCell,
  isLandWorld,
} from '../shared/fantatopiaMap';
import { NavalAudio } from './audio';
import {
  createTavernPost,
  ensureCaptainProfile,
  getStandaloneUrlString,
  isEmbeddedPreview,
  normalizeLocalhostRedirect,
  removeTavernPost,
  saveCaptainCustomization,
  signInWithGoogle,
  signOutCaptain,
  subscribeLeaderboard,
  subscribeTavernPosts,
  watchAuth,
  type TavernPostRecord,
} from './firebase';
import { GamepadPoller } from './gamepad';
import { OceanScene, type GraphicsQuality } from './oceanScene';

if (normalizeLocalhostRedirect()) {
  throw new Error('Redirecting to localhost for sign-in compatibility');
}

// ---------------------------------------------------------------------------
// Types & Constants
// ---------------------------------------------------------------------------

type PortTabId = 'town' | 'market' | 'shipyard' | 'crew' | 'quests' | 'tavern';

interface PortActionResponse {
  ok: boolean;
  action?: PortActionPayload['action'];
  error?: string;
  messageI18n?: LocalizedText;
  eventSeq?: number;
  snapshot?: WorldSnapshot;
}

const STORAGE_LANG = 'tides_lang';
const STORAGE_NAME = 'tides_captain_name';
const STORAGE_COLOR = 'tides_ship_color';
const STORAGE_SHAKE = 'tides_shake';
const STORAGE_FLASH = 'tides_reduce_flash';
const STORAGE_VOLUME = 'tides_volume';
const STORAGE_QUALITY = 'tides_quality';
const STORAGE_TRANSLUCENT = 'tides_hud_translucent';

const KINGDOM_MINIMAP_COLOR: Record<KingdomId, string> = {
  republic: '#f0b942',
  shuntian: '#e05545',
  moonrise: '#b07df0',
  changfeng: '#34d399',
  coalition: '#58d5ff',
  outlaw: '#f43f5e',
};

const PORT_SHORT_LABELS: Record<string, LocalizedText> = {
  jinding: { 'zh-TW': '金鼎', 'zh-CN': '金鼎', en: 'Jinding' },
  qingzhou: { 'zh-TW': '青州', 'zh-CN': '青州', en: 'Qingzhou' },
  longbei: { 'zh-TW': '龍北', 'zh-CN': '龙北', en: 'Longbei' },
  tsukikyo: { 'zh-TW': '月京', 'zh-CN': '月京', en: 'Tsukikyo' },
  chunyu: { 'zh-TW': '春雨', 'zh-CN': '春雨', en: 'Chunyu' },
  jingbei: { 'zh-TW': '靖北', 'zh-CN': '靖北', en: 'Jingbei' },
  blacktide: { 'zh-TW': '黑潮', 'zh-CN': '黑潮', en: 'Blacktide' },
  jianchao: { 'zh-TW': '劍潮', 'zh-CN': '剑潮', en: 'Sword' },
  yingqian: { 'zh-TW': '影錢', 'zh-CN': '影钱', en: 'Coin' },
};

const CATEGORY_LABELS: Record<'provision' | 'luxury' | 'ore' | 'relic', LocalizedText> = {
  provision: { 'zh-TW': '糧藥酒食', 'zh-CN': '粮药酒食', en: 'Provisions' },
  luxury: { 'zh-TW': '珍品華服', 'zh-CN': '珍品华服', en: 'Luxury' },
  ore: { 'zh-TW': '礦產玄鐵', 'zh-CN': '矿产玄铁', en: 'Ore & Bullion' },
  relic: { 'zh-TW': '奇珍異寶', 'zh-CN': '奇珍异宝', en: 'Relic' },
};

const PORT_TAB_IDS: PortTabId[] = ['town', 'market', 'shipyard', 'crew', 'quests', 'tavern'];

// ---------------------------------------------------------------------------
// DOM References
// ---------------------------------------------------------------------------

function reqEl<T extends HTMLElement = HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing required element: #${id}`);
  return el as T;
}

const canvas = reqEl<HTMLCanvasElement>('game-canvas');
canvas.tabIndex = -1;
const cinematicVignette = reqEl('cinematic-vignette');
const launchOverlay = reqEl('launch-overlay');
const launchCrest = reqEl('launch-crest');
const launchTitle = reqEl('launch-title');
const launchSubtitle = reqEl('launch-subtitle');
const launchLore = reqEl('launch-lore');
const featTrade = reqEl('feat-trade');
const featSects = reqEl('feat-sects');
const featShips = reqEl('feat-ships');
const labelCaptainName = reqEl('label-captain-name');
const captainNameInput = reqEl<HTMLInputElement>('captain-name-input');
const labelShipColor = reqEl('label-ship-color');
const colorSwatchesEl = reqEl('color-swatches');
const setSailBtn = reqEl<HTMLButtonElement>('set-sail-btn');
const launchSignInBtn = reqEl<HTMLButtonElement>('launch-signin-btn');
const launchAuthStatus = reqEl('launch-auth-status');
const authFallbackBanner = reqEl('auth-fallback-banner');
const openBrowserLink = reqEl<HTMLAnchorElement>('open-browser-link');
const launchControlsStrip = reqEl('launch-controls-strip');
const launchCodexLink = reqEl<HTMLAnchorElement>('launch-codex-link');

const hud = reqEl('hud');
const hudTlPanel = hud.querySelector('.hud-tl') as HTMLElement;
const hudTlToggle = reqEl<HTMLButtonElement>('hud-tl-toggle');
const hudCompactSilver = reqEl('hud-compact-silver');
const hudCompactHold = reqEl('hud-compact-hold');
const hudName = reqEl('hud-captain-name');
const hudShipClass = reqEl('hud-ship-class');
const hudEscortChip = reqEl('hud-escort-chip');
const hudHarborBadge = reqEl('hud-harbor-badge');
const hudHpFill = reqEl('hud-hp-fill');
const hudHpText = reqEl('hud-hp-text');
const lblTreasury = reqEl('lbl-treasury');
const hudTreasury = reqEl('hud-treasury');
const lblCargo = reqEl('lbl-cargo');
const hudCargo = reqEl('hud-cargo');
const lblHold = reqEl('lbl-hold');
const hudCargoHold = reqEl('hud-cargo-hold');
const lblCores = reqEl('lbl-cores');
const hudDemonCores = reqEl('hud-demon-cores');
const lblNotoriety = reqEl('lbl-notoriety');
const hudNotoriety = reqEl('hud-notoriety');
const lblSunk = reqEl('lbl-sunk');
const hudSunk = reqEl('hud-sunk');
const hudQuestChip = reqEl<HTMLButtonElement>('hud-quest-chip');
const hudOnlinePill = reqEl('hud-online-pill');
const hudConnPill = reqEl('hud-conn-pill');
const hudWeatherPill = reqEl('hud-weather-pill');
const hudMoralePill = reqEl('hud-morale-pill');
const hudOfficerChip = reqEl('hud-officer-chip');
const hudTreasurePill = reqEl<HTMLButtonElement>('hud-treasure-pill');
const hudConvoyPill = reqEl('hud-convoy-pill');
const hudSuppliesPill = reqEl<HTMLButtonElement>('hud-supplies-pill');
const hudInsurancePill = reqEl('hud-insurance-pill');
const hudMarquePill = reqEl('hud-marque-pill');
const hudMarketTicker = reqEl<HTMLButtonElement>('hud-market-ticker');
const hudEncounterTicker = reqEl<HTMLButtonElement>('hud-encounter-ticker');
const floatingFxLayer = reqEl('floating-fx-layer');
const bossBanner = reqEl('boss-banner');
const bossBannerTitle = reqEl('boss-banner-title');
const bossCourseBtn = reqEl<HTMLButtonElement>('boss-course-btn');
const bossMinBtn = reqEl<HTMLButtonElement>('boss-min-btn');
const bossHpFill = reqEl('boss-hp-fill');
const bossHpText = reqEl('boss-hp-text');
const bossRewardHint = reqEl('boss-reward-hint');
const enterPortBtn = reqEl<HTMLButtonElement>('enter-port-btn');
const autoSailBanner = reqEl('autosail-banner');
const autoSailText = reqEl('autosail-text');
const autoSailCancelBtn = reqEl<HTMLButtonElement>('autosail-cancel-btn');
const windArrow = reqEl('wind-arrow');
const headingNeedle = reqEl('heading-needle');
const lblWind = reqEl('lbl-wind');
const hudWindMult = reqEl('hud-wind-mult');
const hudSpeed = reqEl('hud-speed');
const hudSailState = reqEl('hud-sail-state');
const minimapCanvas = reqEl<HTMLCanvasElement>('minimap-canvas');
const minimapCtx = minimapCanvas.getContext('2d')!;
const hudLightBtn = reqEl<HTMLButtonElement>('hud-light-btn');
const hudFullscreenBtn = reqEl<HTMLButtonElement>('hud-fullscreen-btn');
const hudOpacityBtn = reqEl<HTMLButtonElement>('hud-opacity-btn');
const hudMenuToggle = reqEl<HTMLButtonElement>('hud-menu-toggle');
const hudTrDrawer = reqEl('hud-tr-drawer');
const seaChartBtn = reqEl<HTMLButtonElement>('sea-chart-btn');
const formationBtn = reqEl<HTMLButtonElement>('formation-btn');
const drawerToggleBtn = reqEl<HTMLButtonElement>('drawer-toggle-btn');
const muteBtn = reqEl<HTMLButtonElement>('mute-btn');
const accountBtn = reqEl<HTMLButtonElement>('account-btn');
const hudCodexLink = reqEl<HTMLAnchorElement>('hud-codex-link');
const calloutFeed = reqEl('callout-feed');
const duelClashBanner = reqEl('duel-clash-banner');
const duelLeftPortrait = reqEl('duel-left-portrait');
const duelLeftName = reqEl('duel-left-name');
const duelLeftStat = reqEl('duel-left-stat');
const duelResultStamp = reqEl('duel-result-stamp');
const duelRightPortrait = reqEl('duel-right-portrait');
const duelRightName = reqEl('duel-right-name');
const duelRightStat = reqEl('duel-right-stat');
const duelArtLine = reqEl('duel-art-line');
const duelMeleeLine = reqEl('duel-melee-line');
let duelBannerTimer: number | null = null;
const portraitLightbox = reqEl('portrait-lightbox');
const portraitLightboxClose = reqEl<HTMLButtonElement>('portrait-lightbox-close');
const portraitLightboxImg = reqEl<HTMLImageElement>('portrait-lightbox-img');
const portraitLightboxBadge = reqEl('portrait-lightbox-badge');
const portraitLightboxName = reqEl('portrait-lightbox-name');
const portraitLightboxTitle = reqEl('portrait-lightbox-title');
const portraitLightboxQuote = reqEl('portrait-lightbox-quote');
const respawnBanner = reqEl('respawn-banner');
const respawnTitle = reqEl('respawn-title');
const respawnTimerEl = reqEl('respawn-timer');
const hudCombatLock = reqEl('hud-combat-lock');

const ammoBtnRound = reqEl<HTMLButtonElement>('ammo-btn-round');
const lblAmmoRound = reqEl('lbl-ammo-round');
const ammoBtnChain = reqEl<HTMLButtonElement>('ammo-btn-chain');
const lblAmmoChain = reqEl('lbl-ammo-chain');
const ammoBtnFire = reqEl<HTMLButtonElement>('ammo-btn-fire');
const lblAmmoFire = reqEl('lbl-ammo-fire');
const btnPort = reqEl<HTMLButtonElement>('btn-port');
const lblBtnPort = reqEl('lbl-btn-port');
const cdPortFill = reqEl('cd-port-fill');
const btnSailDown = reqEl<HTMLButtonElement>('btn-sail-down');
const btnSailUp = reqEl<HTMLButtonElement>('btn-sail-up');
const btnBrace = reqEl<HTMLButtonElement>('btn-brace');
const lblBtnBrace = reqEl('lbl-btn-brace');
const cdBraceFill = reqEl('cd-brace-fill');
const btnSkill = reqEl<HTMLButtonElement>('btn-skill');
const lblBtnSkill = reqEl('lbl-btn-skill');
const cdSkillFill = reqEl('cd-skill-fill');
const btnLongShot = reqEl<HTMLButtonElement>('btn-long-shot');
const lblBtnLong = reqEl('lbl-btn-long');
const cdLongFill = reqEl('cd-long-fill');
const btnBoarding = reqEl<HTMLButtonElement>('btn-boarding');
const lblBtnBoard = reqEl('lbl-btn-board');
const cdBoardFill = reqEl('cd-board-fill');
const btnStarboard = reqEl<HTMLButtonElement>('btn-starboard');
const lblBtnStarboard = reqEl('lbl-btn-starboard');
const cdStarboardFill = reqEl('cd-starboard-fill');
const touchSailUp = reqEl<HTMLButtonElement>('touch-sail-up');
const touchSailDown = reqEl<HTMLButtonElement>('touch-sail-down');
const touchLeft = reqEl<HTMLButtonElement>('touch-left');
const touchRight = reqEl<HTMLButtonElement>('touch-right');
const touchBrace = reqEl<HTMLButtonElement>('touch-brace');
const lblTouchBrace = reqEl('lbl-touch-brace');
const touchCdBraceFill = reqEl('touch-cd-brace-fill');
const touchSkill = reqEl<HTMLButtonElement>('touch-skill');
const lblTouchSkill = reqEl('lbl-touch-skill');
const touchCdSkillFill = reqEl('touch-cd-skill-fill');
const touchLongShot = reqEl<HTMLButtonElement>('touch-long-shot');
const lblTouchLong = reqEl('lbl-touch-long');
const touchCdLongFill = reqEl('touch-cd-long-fill');
const touchBoard = reqEl<HTMLButtonElement>('touch-board');
const lblTouchBoard = reqEl('lbl-touch-board');
const touchCdBoardFill = reqEl('touch-cd-board-fill');
const touchAmmoBtn = reqEl<HTMLButtonElement>('touch-ammo-btn');
const touchChart = reqEl<HTMLButtonElement>('touch-chart');
const touchFire = reqEl<HTMLButtonElement>('touch-fire');
const lblTouchFire = reqEl('lbl-touch-fire');
const touchCdFireFill = reqEl('touch-cd-fire-fill');

// Port Town & Captain's Log Modal
const portModal = reqEl('port-modal');
const portModalKingdom = reqEl('port-modal-kingdom');
const portModalName = reqEl('port-modal-name');
const portModalTagline = reqEl('port-modal-tagline');
const portRepBadge = reqEl('port-rep-badge');
const portModalTreasury = reqEl('port-modal-treasury');
const portModalCargo = reqEl('port-modal-cargo');
const portModalCores = reqEl('port-modal-cores');
const portResupplyBtn = reqEl<HTMLButtonElement>('port-resupply-btn');
const leavePortBtn = reqEl<HTMLButtonElement>('leave-port-btn');
const portTabsNav = reqEl('port-tabs');

const portBuildingList = reqEl('port-building-list');
const hearRumorBtn = reqEl<HTMLButtonElement>('hear-rumor-btn');
const portRumorOutput = reqEl('port-rumor-output');
const npcHeader = reqEl('npc-header');
const npcGreeting = reqEl('npc-greeting');
const npcLore = reqEl('npc-lore');
const npcResultBox = reqEl('npc-result-box');
const npcChoices = reqEl('npc-choices');
const learnedSkillsBar = reqEl('learned-skills-bar');

const marketPortSummary = reqEl('market-port-summary');
const marketGoodsList = reqEl('market-goods-list');
const bankInsuranceSection = document.createElement('section');
bankInsuranceSection.className = 'bank-insurance-section';
marketPortSummary.insertAdjacentElement('afterend', bankInsuranceSection);
bankInsuranceSection.addEventListener('click', (e) => {
  const target = e.target as HTMLElement | null;
  if (!target) return;
  const me = lastSelfShip;
  if (!me) return;

  const depBtn = target.closest<HTMLButtonElement>('[data-bank-deposit]');
  if (depBtn && !depBtn.disabled) {
    const raw = depBtn.dataset.bankDeposit;
    const amt = raw === 'half' ? Math.floor(me.treasuryGold / 2) : Number(raw);
    if (Number.isFinite(amt) && amt > 0) {
      audio.unlock();
      void sendPortAction({ action: 'bank_deposit', amount: amt });
      audio.playBankChime();
      triggerHaptic(14);
    }
    return;
  }

  const wdBtn = target.closest<HTMLButtonElement>('[data-bank-withdraw]');
  if (wdBtn && !wdBtn.disabled) {
    const raw = wdBtn.dataset.bankWithdraw;
    const amt = raw === 'all' ? Math.floor(me.bankSilver ?? 0) : Number(raw);
    if (Number.isFinite(amt) && amt > 0) {
      audio.unlock();
      void sendPortAction({ action: 'bank_withdraw', amount: amt });
      audio.playBankChime();
      triggerHaptic(14);
    }
    return;
  }

  const insBtn = target.closest<HTMLButtonElement>('[data-buy-insurance]');
  if (insBtn && !insBtn.disabled) {
    audio.unlock();
    void sendPortAction({ action: 'buy_insurance' });
    audio.playBankChime();
    triggerHaptic(18);
  }
});
const convoySection = document.createElement('section');
convoySection.className = 'convoy-section';
bankInsuranceSection.insertAdjacentElement('afterend', convoySection);
const selectedConvoyEnvoy: Record<string, string> = {};

const shipyardClassList = reqEl('shipyard-class-list');
const upgradeList = reqEl('upgrade-list');
const lblProfileTitle = reqEl('lbl-profile-title');
const lblProfileName = reqEl('lbl-profile-name');
const profileNameInput = reqEl<HTMLInputElement>('profile-name-input');
const profileSwatchesEl = reqEl('profile-swatches');
const saveProfileBtn = reqEl<HTMLButtonElement>('save-profile-btn');
const profileMsg = reqEl('profile-msg');

const crewSlotsSummary = reqEl('crew-slots-summary');
const crewListEl = reqEl('crew-list');
const officersSection = document.createElement('section');
officersSection.className = 'officers-section';
crewSlotsSummary.insertAdjacentElement('beforebegin', officersSection);

// Phase 34 (v3.4): Single delegated click listener for officer gift & deck sparring actions
officersSection.addEventListener('click', (e) => {
  const target = e.target as HTMLElement | null;
  if (!target) return;
  const giftBtn = target.closest<HTMLButtonElement>('[data-officer-gift]');
  if (giftBtn && !giftBtn.disabled) {
    const officerId = giftBtn.dataset.officerGift;
    if (officerId) {
      audio.unlock();
      void sendPortAction({ action: 'gift_officer', officerId });
      audio.playInvestChime();
      triggerHaptic(14);
    }
    return;
  }
  const sparBtn = target.closest<HTMLButtonElement>('[data-officer-spar]');
  if (sparBtn && !sparBtn.disabled) {
    const officerId = sparBtn.dataset.officerSpar;
    if (officerId) {
      audio.unlock();
      void sendPortAction({ action: 'spar_officer', officerId });
      audio.playBoardingClash();
      triggerHaptic(22);
    }
  }
});

const portPanelQuests = reqEl('port-panel-quests');
const bountyBoardSection = document.createElement('section');
bountyBoardSection.className = 'bounty-board-section';
portPanelQuests.prepend(bountyBoardSection);
const activeQuestBox = reqEl('active-quest-box');
const storySectionTitle = reqEl('story-section-title');
const storyChainsList = reqEl('story-chains-list');
const questListEl = reqEl('quest-list');

const tavernPanel = reqEl('port-panel-tavern');
const codexSummaryTitle = reqEl('codex-summary-title');
const lblCodexPorts = reqEl('lbl-codex-ports');
const codexPortsVal = reqEl('codex-ports-val');
const lblCodexSects = reqEl('lbl-codex-sects');
const codexSectsVal = reqEl('codex-sects-val');
const lblCodexFleet = reqEl('lbl-codex-fleet');
const codexFleetVal = reqEl('codex-fleet-val');
const codexAchTitle = reqEl('codex-ach-title');
const codexAchievementsEl = reqEl('codex-achievements');
const lblLbTitle = reqEl('lbl-lb-title');
const leaderboardNote = reqEl('leaderboard-note');
const lbSignInBtn = reqEl<HTMLButtonElement>('lb-signin-btn');
const leaderboardList = reqEl('leaderboard-list');
const lblTavernTitle = reqEl('lbl-tavern-title');
const tavernForm = reqEl<HTMLFormElement>('tavern-form');
const tavernInput = reqEl<HTMLTextAreaElement>('tavern-input');
const tavernPostBtn = reqEl<HTMLButtonElement>('tavern-post-btn');
const tavernMsg = reqEl('tavern-msg');
const tavernList = reqEl('tavern-list');
const lblSettingsTitle = reqEl('lbl-settings-title');
const lblQuality = reqEl('lbl-quality');
const qualitySelect = reqEl<HTMLSelectElement>('quality-select');
const optQualityLow = reqEl<HTMLOptionElement>('opt-quality-low');
const optQualityMedium = reqEl<HTMLOptionElement>('opt-quality-medium');
const optQualityHigh = reqEl<HTMLOptionElement>('opt-quality-high');
const optQualityUltra = reqEl<HTMLOptionElement>('opt-quality-ultra');
const lblShake = reqEl('lbl-shake');
const shakeSlider = reqEl<HTMLInputElement>('shake-slider');
const shakeVal = reqEl('shake-val');
const reduceFlashCb = reqEl<HTMLInputElement>('reduce-flash-cb');
const lblReduceFlash = reqEl('lbl-reduce-flash');
const lblVolume = reqEl('lbl-volume');
const volSlider = reqEl<HTMLInputElement>('vol-slider');
const volVal = reqEl('vol-val');
const drawerSignOutBtn = reqEl<HTMLButtonElement>('drawer-signout-btn');

// Interactive Parchment Sea Chart Modal
const seaChartModal = reqEl('sea-chart-modal');
const seaChartTitle = reqEl('sea-chart-title');
const seaChartSubtitle = reqEl('sea-chart-subtitle');
const seaChartCloseBtn = reqEl<HTMLButtonElement>('sea-chart-close-btn');
const seaChartCanvas = reqEl<HTMLCanvasElement>('sea-chart-canvas');
const seaChartCtx = seaChartCanvas.getContext('2d')!;
const seaChartLegend = reqEl('sea-chart-legend');
const seaChartEmptyHint = reqEl('sea-chart-empty-hint');
const seaChartDetail = reqEl('sea-chart-detail');
const chartPortName = reqEl('chart-port-name');
const chartPortKingdom = reqEl('chart-port-kingdom');
const chartPortBlurb = reqEl('chart-port-blurb');
const chartPortDist = reqEl('chart-port-dist');
const chartProfitBox = reqEl('chart-profit-box');
const chartGoodsSections = reqEl('chart-goods-sections');
const seaChartSailBtn = reqEl<HTMLButtonElement>('sea-chart-sail-btn');
const seaChartCancelBtn = reqEl<HTMLButtonElement>('sea-chart-cancel-btn');

// Compact dynamically-inserted discoveries tracker card inside Tavern tab
const discoveriesCard = document.createElement('div');
discoveriesCard.className = 'modal-card';
tavernPanel.insertBefore(discoveriesCard, tavernPanel.firstChild);

// Phase 30 (v3.0): Captain Achievements & Equipable Titles Showcase inside Tavern tab
const titlesCodexSection = document.createElement('section');
titlesCodexSection.className = 'titles-codex-section';
discoveriesCard.insertAdjacentElement('afterend', titlesCodexSection);

titlesCodexSection.addEventListener('click', (ev) => {
  const target = ev.target as HTMLElement | null;
  if (!target) return;
  const claimBtn = target.closest<HTMLButtonElement>('[data-title-claim]');
  if (claimBtn && !claimBtn.disabled) {
    const titleId = claimBtn.dataset.titleClaim;
    if (titleId) {
      void sendPortAction({ action: 'claim_title', titleId });
      audio.playDiscoveryFanfare();
      triggerHaptic(22);
    }
    return;
  }
  const equipBtn = target.closest<HTMLButtonElement>('[data-title-equip]');
  if (equipBtn && !equipBtn.disabled) {
    const titleId = equipBtn.dataset.titleEquip;
    if (titleId) {
      void sendPortAction({ action: 'equip_title', titleId });
      audio.playInvestChime();
      triggerHaptic(14);
    }
  }
});

// Phase 14 (v1.4): Myriad Sea Wonders Codex section inside Tavern tab
const wondersCodexSection = document.createElement('section');
wondersCodexSection.className = 'wonders-codex-section';
titlesCodexSection.insertAdjacentElement('afterend', wondersCodexSection);

// Phase 13 (v1.3): Tavern Crew Feast card at top of Tavern tab
const tavernFeastCard = document.createElement('div');
tavernFeastCard.className = 'tavern-feast-card';
tavernPanel.insertBefore(tavernFeastCard, tavernPanel.firstChild);

// Phase 17 (v1.7): Legendary Treasure Map card right below Tavern Crew Feast
const treasureMapCard = document.createElement('div');
treasureMapCard.className = 'treasure-map-card';
tavernFeastCard.insertAdjacentElement('afterend', treasureMapCard);

// Phase 4: Escort Fleet section inside Shipyard tab (below upgrades)
const escortSection = document.createElement('div');
escortSection.className = 'escort-section hidden';
upgradeList.insertAdjacentElement('afterend', escortSection);

// Phase 10 (v1.0): Shipyard Emergency Hull Repair card at top of Shipyard tab
const shipyardPanel = reqEl('port-panel-shipyard');
const repairCard = document.createElement('div');
repairCard.className = 'repair-card';
shipyardPanel.insertBefore(repairCard, shipyardClassList);

// Phase 22 (v2.2): Custom Ship Cabins section inside Shipyard tab (right below repair card, above figureheads)
const cabinsSection = document.createElement('section');
cabinsSection.className = 'cabins-section';
repairCard.insertAdjacentElement('afterend', cabinsSection);

// Phase 19 (v1.9): Legendary Bow Figureheads section inside Shipyard tab (right below cabins)
const figureheadsSection = document.createElement('section');
figureheadsSection.className = 'figureheads-section';
cabinsSection.insertAdjacentElement('afterend', figureheadsSection);

// Phase 16 (v1.6): Port Guild Investment card at top of Town tab
const townPanel = reqEl('port-panel-town');
const portInvestCard = document.createElement('div');
portInvestCard.className = 'invest-card hidden';
townPanel.insertBefore(portInvestCard, townPanel.firstChild);

// Phase 24 (v2.4): Port Fortifications & Siege Card right below .invest-card
const portSiegeCard = document.createElement('div');
portSiegeCard.className = 'port-siege-card hidden';
portInvestCard.insertAdjacentElement('afterend', portSiegeCard);

// Phase 25 (v2.5): Port Support & Kingdom Diplomacy Card right below .port-siege-card
const portAffinityCard = document.createElement('div');
portAffinityCard.className = 'affinity-card hidden';
portSiegeCard.insertAdjacentElement('afterend', portAffinityCard);

// Phase 25 (v2.5): Seven Sects Affinity Strip right below .affinity-card
const sectAffinityStrip = document.createElement('div');
sectAffinityStrip.className = 'sect-affinity-strip hidden';
portAffinityCard.insertAdjacentElement('afterend', sectAffinityStrip);

// Phase 36 (v3.6): Four-Kingdom Letters of Marque Card right below .sect-affinity-strip
const marqueSection = document.createElement('section');
marqueSection.className = 'marque-section hidden';
sectAffinityStrip.insertAdjacentElement('afterend', marqueSection);
marqueSection.addEventListener('click', (ev) => {
  const target = ev.target as HTMLElement | null;
  if (!target) return;
  const signBtn = target.closest<HTMLButtonElement>('[data-marque-sign]');
  if (signBtn && !signBtn.disabled) {
    audio.unlock();
    void sendPortAction({ action: 'sign_marque' });
    audio.playInvestChime();
    triggerHaptic(18);
    return;
  }
  const revokeBtn = target.closest<HTMLButtonElement>('[data-marque-revoke]');
  if (revokeBtn && !revokeBtn.disabled) {
    audio.unlock();
    void sendPortAction({ action: 'revoke_marque' });
    audio.playInvestChime();
    triggerHaptic(12);
  }
});

// ---------------------------------------------------------------------------
// Utility Helpers
// ---------------------------------------------------------------------------

function readStoredLang(): LangCode {
  try {
    const raw = localStorage.getItem(STORAGE_LANG);
    if (raw === 'zh-TW' || raw === 'zh-CN' || raw === 'en') return raw;
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_LANG;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Phase 33 (v3.3): Fantatopia Canon NPC Standing Portraits (立繪) & Lightbox
function renderPortraitImg(portrait: PortraitAsset, alt: string, extraAttrs = ''): string {
  const attrs = extraAttrs ? ` ${extraAttrs.trim()}` : '';
  return `<img src="${escapeHtml(portrait.url)}" alt="${escapeHtml(alt)}" loading="lazy" decoding="async" data-fallback="${escapeHtml(portrait.fallbackUrl)}" onerror="if(this.dataset.fallback && this.src!==this.dataset.fallback){this.src=this.dataset.fallback;this.removeAttribute('data-fallback');}"${attrs} />`;
}

interface PortraitLightboxOptions {
  url: string;
  fallbackUrl: string;
  name: string;
  title: string;
  badge: string;
  quote: string;
}

function createPortraitButton(
  portrait: PortraitAsset,
  opts: {
    frameClass: string;
    alt: string;
    name: string;
    title: string;
    badge: string;
    quote: string;
  },
): HTMLButtonElement {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = `npc-portrait-frame ${opts.frameClass}`.trim();
  btn.dataset.portraitOpen = '1';
  btn.dataset.pUrl = portrait.url;
  btn.dataset.pFallback = portrait.fallbackUrl;
  btn.dataset.pName = opts.name;
  btn.dataset.pTitle = opts.title;
  btn.dataset.pBadge = opts.badge;
  btn.dataset.pQuote = opts.quote;
  btn.title = opts.name;
  btn.setAttribute('aria-label', opts.name);
  btn.innerHTML = renderPortraitImg(portrait, opts.alt);
  return btn;
}

function isPortraitLightboxOpen(): boolean {
  return !portraitLightbox.classList.contains('hidden');
}

function closePortraitLightbox(): void {
  portraitLightbox.classList.add('hidden');
}

function openPortraitLightbox(opts: PortraitLightboxOptions): void {
  portraitLightboxImg.dataset.fallback = opts.fallbackUrl;
  portraitLightboxImg.onerror = () => {
    const fb = portraitLightboxImg.dataset.fallback;
    if (fb && portraitLightboxImg.src !== fb) {
      portraitLightboxImg.src = fb;
      portraitLightboxImg.removeAttribute('data-fallback');
    }
  };
  portraitLightboxImg.src = opts.url;
  portraitLightboxImg.alt = opts.name;
  portraitLightboxBadge.textContent = opts.badge;
  portraitLightboxBadge.classList.toggle('hidden', !opts.badge);
  portraitLightboxName.textContent = opts.name;
  portraitLightboxTitle.textContent = opts.title;
  portraitLightboxTitle.classList.toggle('hidden', !opts.title);
  portraitLightboxQuote.textContent = opts.quote;
  portraitLightboxQuote.classList.toggle('hidden', !opts.quote);
  portraitLightbox.classList.remove('hidden');
}

portraitLightboxClose.addEventListener('click', () => {
  closePortraitLightbox();
});

portraitLightbox.addEventListener('click', (e) => {
  if (e.target === portraitLightbox) {
    closePortraitLightbox();
  }
});

document.addEventListener('click', (e) => {
  const trigger = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-portrait-open]');
  if (!trigger) return;
  const url = trigger.dataset.pUrl ?? '';
  if (!url) return;
  e.stopPropagation();
  openPortraitLightbox({
    url,
    fallbackUrl: trigger.dataset.pFallback ?? '',
    name: trigger.dataset.pName ?? '',
    title: trigger.dataset.pTitle ?? '',
    badge: trigger.dataset.pBadge ?? '',
    quote: trigger.dataset.pQuote ?? '',
  });
});

function sanitizeUiError(err: unknown, fallback: string): string {
  const msg = err instanceof Error ? err.message : typeof err === 'string' ? err : '';
  if (!msg) return fallback;
  if (/firebase|firestore|websocket|cloud run|http|auth\/|{"error":/i.test(msg)) {
    return fallback;
  }
  return msg.slice(0, 120);
}

function stripKeySuffix(label: string): string {
  return label.replace(/\s+(Q|E|F|Space|Shift)$/i, '').trim();
}

function formatTael(n: number): string {
  return `${Math.round(n)} ${t(currentLang, 'unit_tael')}`;
}

// ---------------------------------------------------------------------------
// App State
// ---------------------------------------------------------------------------

let currentLang: LangCode = readStoredLang();

function lt(zhTW: string, zhCN: string, en: string): string {
  if (currentLang === 'zh-CN') return zhCN;
  if (currentLang === 'en') return en;
  return zhTW;
}

function getAppBaseUrl(): URL {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  if (!url.pathname.endsWith('/') && !/\.[a-z0-9]+$/i.test(url.pathname)) {
    url.pathname = `${url.pathname}/`;
  }
  return new URL('./', url);
}

function apiUrl(relPath: string): string {
  return new URL(relPath.replace(/^\/+/, ''), getAppBaseUrl()).toString();
}

function wsEndpointUrl(): string {
  const u = new URL('ws', getAppBaseUrl());
  u.protocol = u.protocol === 'https:' ? 'wss:' : 'ws:';
  return u.toString();
}

let selectedColor: string = DEFAULT_SHIP_COLORS[0];
let currentUser: User | null = null;
let myPlayerId: string | null = null;
let lastSelfShip: SerializedShip | null = null;
let lastSnapshot: WorldSnapshot | null = null;
let ws: WebSocket | null = null;
let hasLaunched = false;
let transportMode: 'ws' | 'http' = 'ws';
let connState: 'connecting' | 'live' | 'http' | 'offline' = 'connecting';
let httpPollTimer: number | null = null;
let httpEventSeq = 0;
let unsubLeaderboard: (() => void) | null = null;
let unsubTavern: (() => void) | null = null;
let cachedLeaderboard: CaptainProfileData[] = [];
let cachedTavernPosts: TavernPostRecord[] = [];

// Port modal & UI state
let activePortTab: PortTabId = 'town';
let activeOfficerFilter: 'here' | 'all' | OfficerRarity | 'recruited' = 'here';
let selectedCabinSlot = 0;
let selectedBuildingId: string | null = null;
let lastNpcResult: { text: string; ok: boolean; seq: number } | null = null;
let npcResultSeq = 0;
let lastPortRenderSig = '';
let lastPreviewPortId: string | null = null;
let lastRumorPortId: string | null = null;
let lastAuthStatusMode: 'guest' | 'signed' | 'custom' = 'guest';

// Phase 3, 6, 9 & 14: Auto-Sail, Sea Chart & Weather HUD State
type AutoSailTarget =
  | { kind: 'port'; portId: string }
  | { kind: 'wonder'; wonderId: string }
  | { kind: 'treasure' }
  | { kind: 'boss' }
  | { kind: 'serpent' }
  | { kind: 'encounter' }
  | { kind: 'bounty'; bountyId: string };
let autoSailTarget: AutoSailTarget | null = null;
let selectedChartTarget: AutoSailTarget | null = null;
let activeBossBannerTarget: 'boss' | 'serpent' = 'boss';
let lastSeaChartDrawAt = 0;
let lastWeatherPillSig = '';
let lastAchSig = '';
let hudTlCollapsed = window.innerWidth <= 1024 || window.innerHeight <= 500;
let hudTlUserToggled = false;
let hudTranslucent = false;

function createFallbackSnapshot(): WorldSnapshot {
  return {
    tick: 0,
    time: 0,
    windAngle: Math.PI * 0.28,
    windSpeed: 14,
    weather: 'clear',
    timeOfDay: 0.18,
    marketEvent: null,
    seaEncounter: null,
    onlineCaptains: 1,
    ships: [],
    projectiles: [],
    chests: [],
    portForts: [],
    wantedBounties: [],
    events: [],
  };
}

// Input state
type InputMode = 'keyboard' | 'touch' | 'gamepad';
type LightPreviewMode = 'auto' | 'night' | 'dusk' | 'day';

const LIGHT_MODE_CYCLE: readonly LightPreviewMode[] = ['auto', 'night', 'dusk', 'day'];
const LIGHT_MODE_ICONS: Record<LightPreviewMode, string> = {
  auto: '🌓',
  night: '🌙',
  dusk: '🌅',
  day: '☀️',
};
const LIGHT_MODE_KEYS: Record<LightPreviewMode, string> = {
  auto: 'lightAuto',
  night: 'lightNight',
  dusk: 'lightDusk',
  day: 'lightDay',
};

const keys = new Set<string>();
const gamepadPoller = new GamepadPoller();
let touchRudder = 0;
let gamepadRudder: -1 | 0 | 1 = 0;
let wasGamepadConnected = false;
let currentLightMode: LightPreviewMode = 'auto';
let lastVignetteAlpha = '';
let inputMode: InputMode =
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(hover: none) and (pointer: coarse)').matches
    ? 'touch'
    : 'keyboard';
document.body.dataset.inputMode = inputMode;

const AMMO_CYCLE: readonly AmmoType[] = ['round', 'chain', 'fire'];
const AMMO_ICONS: Record<AmmoType, string> = {
  round: '💣',
  chain: '⛓️',
  fire: '🔥',
};
const AMMO_LABEL_KEYS: Record<AmmoType, string> = {
  round: 'ammoRound',
  chain: 'ammoChain',
  fire: 'ammoFire',
};
const AMMO_DESC_KEYS: Record<AmmoType, string> = {
  round: 'ammoRoundDesc',
  chain: 'ammoChainDesc',
  fire: 'ammoFireDesc',
};

let selectedAmmo: AmmoType = 'round';
let pendingUseSkill = false;
let lastHttpRudderSent = 0;
let lastHttpInputAt = 0;
let lastSkillToastAt = 0;

function syncAmmoButtons(): void {
  lblAmmoRound.textContent = t(currentLang, 'ammoRound');
  lblAmmoChain.textContent = t(currentLang, 'ammoChain');
  lblAmmoFire.textContent = t(currentLang, 'ammoFire');
  ammoBtnRound.title = `${t(currentLang, 'ammoRoundDesc')} (1)`;
  ammoBtnChain.title = `${t(currentLang, 'ammoChainDesc')} (2)`;
  ammoBtnFire.title = `${t(currentLang, 'ammoFireDesc')} (3)`;

  ammoBtnRound.classList.toggle('active', selectedAmmo === 'round');
  ammoBtnChain.classList.toggle('active', selectedAmmo === 'chain');
  ammoBtnFire.classList.toggle('active', selectedAmmo === 'fire');
  ammoBtnRound.setAttribute('aria-checked', String(selectedAmmo === 'round'));
  ammoBtnChain.setAttribute('aria-checked', String(selectedAmmo === 'chain'));
  ammoBtnFire.setAttribute('aria-checked', String(selectedAmmo === 'fire'));

  touchAmmoBtn.classList.remove('ammo-round', 'ammo-chain', 'ammo-fire');
  touchAmmoBtn.classList.add(`ammo-${selectedAmmo}`);
  touchAmmoBtn.dataset.ammo = selectedAmmo;
  touchAmmoBtn.textContent = `${AMMO_ICONS[selectedAmmo]} ${t(currentLang, AMMO_LABEL_KEYS[selectedAmmo])}`;
  touchAmmoBtn.title = t(currentLang, AMMO_DESC_KEYS[selectedAmmo]);
}

function setAmmoType(next: AmmoType, announce = true): void {
  selectedAmmo = next;
  syncAmmoButtons();
  sendInput({ ammoType: next });
  if (announce) {
    pushCallout(`${AMMO_ICONS[next]} ${t(currentLang, AMMO_DESC_KEYS[next])}`, 'info');
  }
}

function cycleAmmoType(): void {
  const nextIdx = (AMMO_CYCLE.indexOf(selectedAmmo) + 1) % AMMO_CYCLE.length;
  setAmmoType(AMMO_CYCLE[nextIdx], true);
}

function triggerHaptic(ms = 12): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(ms);
    } catch {
      // Ignore unsupported or blocked haptics
    }
  }
}

function renderLaunchControlsStrip(): void {
  if (inputMode === 'touch') {
    launchControlsStrip.innerHTML = t(currentLang, 'launchTouchControlsHtml');
    return;
  }
  if (inputMode === 'gamepad') {
    launchControlsStrip.innerHTML = t(currentLang, 'launchGamepadControlsHtml');
    return;
  }
  launchControlsStrip.innerHTML = [
    `<span><kbd>W</kbd>/<kbd>S</kbd> ${lt('升降風帆', '升降风帆', 'Sails')}</span>`,
    `<span><kbd>A</kbd>/<kbd>D</kbd> ${lt('操舵轉向', '操舵转向', 'Steer')}</span>`,
    `<span><kbd>Q</kbd>/<kbd>E</kbd> ${lt('左右舷齊射', '左右舷齐射', 'Broadsides')}</span>`,
    `<span><kbd>Shift</kbd> ${lt('護舷搶修', '护舷抢修', 'Brace')}</span>`,
    `<span><kbd>F</kbd> ${lt('門派絕學', '门派绝学', 'Sect Art')}</span>`,
  ].join('');
}

function setInputMode(next: InputMode): void {
  if (inputMode === next) return;
  inputMode = next;
  document.body.dataset.inputMode = inputMode;
  renderLaunchControlsStrip();
}

function updateLightButton(): void {
  hudLightBtn.textContent = LIGHT_MODE_ICONS[currentLightMode];
  hudLightBtn.title = t(currentLang, LIGHT_MODE_KEYS[currentLightMode]);
  hudLightBtn.classList.toggle('active', currentLightMode !== 'auto');
}

const fullscreenSupported =
  typeof document !== 'undefined' &&
  typeof document.documentElement?.requestFullscreen === 'function';
if (!fullscreenSupported) {
  hudFullscreenBtn.classList.add('hidden');
}

function updateFullscreenButton(): void {
  if (!fullscreenSupported) return;
  const isFs = Boolean(document.fullscreenElement);
  hudFullscreenBtn.classList.toggle('active', isFs);
  hudFullscreenBtn.title = t(currentLang, isFs ? 'fullscreenExit' : 'fullscreenEnter');
  hudFullscreenBtn.setAttribute('aria-pressed', String(isFs));
}

openBrowserLink.href = getStandaloneUrlString();

// Restore saved customization & settings
try {
  const savedColor = localStorage.getItem(STORAGE_COLOR);
  if (savedColor && (DEFAULT_SHIP_COLORS as readonly string[]).includes(savedColor)) {
    selectedColor = savedColor;
  }
  const savedName = localStorage.getItem(STORAGE_NAME);
  if (savedName && savedName.trim()) {
    captainNameInput.value = savedName.trim().slice(0, 32);
  } else {
    const num = Math.floor(100 + Math.random() * 899);
    captainNameInput.value = `${lt('海商浪人', '海商浪人', 'Free Captain')} ${num}`;
  }
  profileNameInput.value = captainNameInput.value;

  const savedShake = localStorage.getItem(STORAGE_SHAKE);
  if (savedShake !== null) {
    const v = Math.max(0, Math.min(100, Number(savedShake)));
    if (Number.isFinite(v)) {
      shakeSlider.value = String(v);
      shakeVal.textContent = String(v);
    }
  }
  const savedFlash = localStorage.getItem(STORAGE_FLASH);
  if (savedFlash === '1') {
    reduceFlashCb.checked = true;
  }
  const savedVol = localStorage.getItem(STORAGE_VOLUME);
  if (savedVol !== null) {
    const v = Math.max(0, Math.min(100, Number(savedVol)));
    if (Number.isFinite(v)) {
      volSlider.value = String(v);
      volVal.textContent = String(v);
    }
  }
  const savedQuality = localStorage.getItem(STORAGE_QUALITY);
  if (
    savedQuality === 'low' ||
    savedQuality === 'medium' ||
    savedQuality === 'high' ||
    savedQuality === 'ultra'
  ) {
    qualitySelect.value = savedQuality;
  }
  const savedTranslucent = localStorage.getItem(STORAGE_TRANSLUCENT);
  if (savedTranslucent === '1' || savedTranslucent === 'true') {
    hudTranslucent = true;
  }
} catch {
  captainNameInput.value = `Free Captain ${Math.floor(100 + Math.random() * 899)}`;
  profileNameInput.value = captainNameInput.value;
}
hud.classList.toggle('hud-translucent', hudTranslucent);
hudOpacityBtn.classList.toggle('active', hudTranslucent);

// ---------------------------------------------------------------------------
// Callouts, Audio & 3D Ocean Scene Setup
// ---------------------------------------------------------------------------

function pushCallout(text: string, kind = 'info'): void {
  const el = document.createElement('div');
  el.className = `callout-toast ${kind}`;
  el.textContent = text;
  calloutFeed.appendChild(el);
  while (calloutFeed.children.length > 3) {
    calloutFeed.removeChild(calloutFeed.firstChild!);
  }
  window.setTimeout(() => el.remove(), 4200);
}

const audio = new NavalAudio();
audio.setVolume(Number(volSlider.value) / 100);

const oceanScene = new OceanScene(canvas, PORTS, WHIRLPOOLS, {
  onCallout: (text, kind) => pushCallout(text, kind),
  onLightning: () => audio.playThunder(),
});
oceanScene.setAudio(audio);
oceanScene.setGraphicsQuality(qualitySelect.value as GraphicsQuality);
oceanScene.setAccessibility({
  shakeStrength: Number(shakeSlider.value) / 100,
  reduceFlash: reduceFlashCb.checked,
});
oceanScene.setLanguage(currentLang);

// ---------------------------------------------------------------------------
// Color Swatch Pickers
// ---------------------------------------------------------------------------

function renderSwatches(container: HTMLElement, onSelect: (hex: string) => void): void {
  container.innerHTML = '';
  for (const hex of DEFAULT_SHIP_COLORS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `swatch${hex === selectedColor ? ' selected' : ''}`;
    b.style.background = hex;
    b.setAttribute('aria-label', hex);
    b.addEventListener('click', () => {
      selectedColor = hex;
      try {
        localStorage.setItem(STORAGE_COLOR, hex);
      } catch {
        // Ignore
      }
      syncAllSwatches();
      onSelect(hex);
    });
    container.appendChild(b);
  }
}

function syncAllSwatches(): void {
  for (const root of [colorSwatchesEl, profileSwatchesEl]) {
    const btns = Array.from(root.querySelectorAll('.swatch')) as HTMLButtonElement[];
    btns.forEach((btn, idx) => {
      btn.classList.toggle('selected', DEFAULT_SHIP_COLORS[idx] === selectedColor);
    });
  }
}

renderSwatches(colorSwatchesEl, () => {});
renderSwatches(profileSwatchesEl, () => {});

// ---------------------------------------------------------------------------
// Trilingual Language System
// ---------------------------------------------------------------------------

function getConnLabel(): string {
  if (connState === 'live') return t(currentLang, 'conn_live');
  if (connState === 'http') return t(currentLang, 'conn_http');
  if (connState === 'offline') return t(currentLang, 'conn_offline');
  return t(currentLang, 'conn_connecting');
}

function updateAuthLabels(): void {
  const shortName = currentUser?.displayName?.split(' ')[0] || lt('船長', '船长', 'Captain');
  if (!currentUser) {
    accountBtn.textContent = lt('登入', '登录', 'Sign In');
    launchSignInBtn.textContent = t(currentLang, 'launch_google_signin');
    lbSignInBtn.textContent = lt('以 Google 帳號登入', '以 Google 账号登录', 'Sign in with Google');
    lbSignInBtn.classList.remove('hidden');
    drawerSignOutBtn.classList.add('hidden');
    leaderboardNote.textContent = lt(
      '登入 Google 帳號即可查看跨海名人堂並保存航海聲望。',
      '登录 Google 账号即可查看跨海名人堂并保存航海声望。',
      'Sign in with Google to view the persistent Hall of Fame and save your renown.',
    );
    if (lastAuthStatusMode === 'guest') {
      launchAuthStatus.textContent = t(currentLang, 'launch_guest_notice');
    }
  } else {
    accountBtn.textContent = shortName;
    launchSignInBtn.textContent = t(currentLang, 'launch_signed_in_as', { name: shortName });
    lbSignInBtn.classList.add('hidden');
    drawerSignOutBtn.classList.remove('hidden');
    leaderboardNote.textContent = lt(
      '萬洋四國即時風雲名人堂：',
      '万洋四国即时风云名人堂：',
      'Live Hall of Fame across the Myriad Sea:',
    );
    if (lastAuthStatusMode === 'signed') {
      launchAuthStatus.textContent = lt(
        '航海進度將自動保存至雲端船籍。',
        '航海进度将自动保存至云端船籍。',
        'Voyage progress saves automatically to your cloud registry.',
      );
    }
  }
}

function updateMuteLabel(): void {
  muteBtn.textContent = audio.isMuted()
    ? t(currentLang, 'setting_audio_mute')
    : lt('音效開', '音效开', 'Sound On');
}

function applyHudTlCollapsed(): void {
  hudTlPanel.classList.toggle('is-collapsed', hudTlCollapsed);
  hudTlToggle.textContent = hudTlCollapsed ? '▾' : '▴';
  hudTlToggle.setAttribute('aria-expanded', String(!hudTlCollapsed));
  hudTlToggle.title = t(currentLang, hudTlCollapsed ? 'hudExpand' : 'hudMinimize');
}

function closeHudTrDrawer(): void {
  hudTrDrawer.classList.remove('is-open');
  hudMenuToggle.setAttribute('aria-expanded', 'false');
}

function applyLanguage(): void {
  document.documentElement.lang =
    currentLang === 'zh-TW' ? 'zh-Hant' : currentLang === 'zh-CN' ? 'zh-Hans' : 'en';
  document.title = `${t(currentLang, 'game_title')} — ${lt('幻想國度大航海', '幻想国度大航海', 'Fantatopia')}`;

  document.querySelectorAll<HTMLButtonElement>('.lang-btn[data-lang]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.lang === currentLang);
  });

  // Launch Overlay
  launchCrest.textContent = lt(
    '⚓ 幻想國度・萬洋四國',
    '⚓ 幻想国度・万洋四国',
    '⚓ Fantatopia・Four Kingdoms',
  );
  launchTitle.textContent = t(currentLang, 'game_title');
  launchSubtitle.textContent = t(currentLang, 'game_subtitle');
  launchLore.textContent = t(currentLang, 'world_lore_intro');
  featTrade.textContent = t(currentLang, 'launch_feature_trade');
  featSects.textContent = t(currentLang, 'launch_feature_sects');
  featShips.textContent = t(currentLang, 'launch_feature_ships');
  labelCaptainName.textContent = t(currentLang, 'launch_captain_name');
  captainNameInput.placeholder = t(currentLang, 'launch_captain_placeholder');
  labelShipColor.textContent = t(currentLang, 'launch_ship_color');
  setSailBtn.textContent = t(currentLang, 'launch_set_sail');
  launchCodexLink.textContent = t(currentLang, 'launch_codex_link');
  renderLaunchControlsStrip();

  const fallbackSpan = authFallbackBanner.querySelector('span');
  if (fallbackSpan) {
    fallbackSpan.textContent = lt(
      '此內嵌視窗無法開啟登入視窗，請於獨立瀏覽器分頁登入。',
      '此内嵌窗口无法开启登录窗口，请于独立浏览器分页登录。',
      'Sign-in popups are unavailable in this embedded frame. Open in a standalone browser tab to sign in.',
    );
  }
  openBrowserLink.textContent = lt(
    '於瀏覽器開啟並登入',
    '于浏览器开启并登录',
    'Open in browser tab',
  );

  // HUD static labels
  lblTreasury.textContent = t(currentLang, 'hud_treasury');
  lblCargo.textContent = t(currentLang, 'hud_salvage_silver');
  lblHold.textContent = t(currentLang, 'hud_cargo_hold');
  lblCores.textContent = t(currentLang, 'hud_demon_cores');
  lblNotoriety.textContent = t(currentLang, 'hud_renown');
  lblSunk.textContent = t(currentLang, 'hud_ships_sunk');
  lblWind.textContent = t(currentLang, 'hud_wind');
  hudMenuToggle.textContent = `☰ ${t(currentLang, 'hudMenu')}`;
  hudOpacityBtn.title = t(currentLang, 'hudClearView');
  updateLightButton();
  updateFullscreenButton();
  applyHudTlCollapsed();
  seaChartBtn.textContent = `🗺️ ${t(currentLang, 'btnSeaChart')}`;
  drawerToggleBtn.textContent = lt('航海日誌', '航海日志', "Captain's Log");
  hudCodexLink.textContent = lt('圖鑑', '图鉴', 'Codex');
  respawnTitle.textContent = lt('座艦沉沒！', '座舰沉没！', 'Vessel Sunk!');
  hudConnPill.textContent = `● ${getConnLabel()}`;
  hudEscortChip.textContent = `⚓ ${t(currentLang, 'escortHudLabel')} ${lastSelfShip?.escorts?.length ?? 0}/${MAX_ESCORTS}`;
  hudEscortChip.title = `${t(currentLang, 'escortArmadaSummary')} (${lastSelfShip?.escorts?.length ?? 0}/${MAX_ESCORTS})`;

  // Phase 3: Boss Banner, Auto-Sail, Weather Pill & Sea Chart labels
  bossBannerTitle.textContent = t(currentLang, 'bossBannerTitle');
  bossCourseBtn.textContent = t(currentLang, 'bossSetCourse');
  bossMinBtn.title = t(
    currentLang,
    bossBanner.classList.contains('is-minimized') ? 'hudExpand' : 'hudMinimize',
  );
  bossRewardHint.textContent = t(currentLang, 'bossRewardHint');
  autoSailCancelBtn.textContent = lt('取消', '取消', 'Cancel');
  seaChartTitle.textContent = t(currentLang, 'seaChartTitle');
  seaChartSubtitle.textContent = t(currentLang, 'seaChartSubtitle');
  seaChartEmptyHint.textContent = t(currentLang, 'seaChartClickPort');
  seaChartCancelBtn.textContent = t(currentLang, 'seaChartCancelAuto');
  updateWeatherHudPill(lastSnapshot?.timeOfDay ?? 0.18, lastSnapshot?.weather ?? 'clear', true);
  if (autoSailTarget) {
    updateAutoSailBanner();
  }

  // Bottom controls & touch labels
  lblBtnPort.textContent = stripKeySuffix(t(currentLang, 'ctrl_port_fire'));
  lblBtnStarboard.textContent = stripKeySuffix(t(currentLang, 'ctrl_starboard_fire'));
  lblBtnBrace.textContent = stripKeySuffix(t(currentLang, 'ctrl_brace'));
  btnPort.title = t(currentLang, 'ctrl_port_fire');
  btnStarboard.title = t(currentLang, 'ctrl_starboard_fire');
  btnBrace.title = t(currentLang, 'ctrl_brace');
  btnSailUp.title = lt('揚帆加速 (W)', '扬帆加速 (W)', 'Raise Sails (W)');
  btnSailDown.title = lt('收帆減速 (S)', '收帆减速 (S)', 'Lower Sails (S)');
  touchSailUp.textContent = `▲ ${t(currentLang, 'touchSailUp')}`;
  touchSailDown.textContent = `▼ ${t(currentLang, 'touchSailDown')}`;
  lblTouchBrace.textContent = `🛡️ ${t(currentLang, 'touchBrace')}`;
  touchChart.textContent = `🗺️ ${t(currentLang, 'touchChart')}`;
  lblTouchFire.textContent = `💥 ${lt('齊射', '齐射', 'Fire')}`;
  lblTouchSkill.textContent = `⚡ ${lt('絕學', '绝学', 'Skill')}`;
  lblBtnLong.textContent = t(currentLang, 'btnLongShot');
  lblBtnBoard.textContent = t(currentLang, 'btnBoarding');
  btnLongShot.title = `${t(currentLang, 'btnLongShot')} (G)`;
  btnBoarding.title = `${t(currentLang, 'btnBoarding')} (B)`;
  lblTouchLong.textContent = t(currentLang, 'touchLongShot');
  lblTouchBoard.textContent = t(currentLang, 'touchBoard');
  syncAmmoButtons();

  // Port modal tabs & headers
  leavePortBtn.textContent = `⚓ ${t(currentLang, 'btn_leave_port')}`;
  hearRumorBtn.textContent = t(currentLang, 'btnHearRumor');
  storySectionTitle.textContent = t(currentLang, 'storySectionTitle');
  for (const tabId of PORT_TAB_IDS) {
    const btn = document.getElementById(`tab-btn-${tabId}`);
    if (btn) btn.textContent = t(currentLang, `tab_${tabId}`);
  }

  // Shipyard profile card
  lblProfileTitle.textContent = lt('船長名籍與旗幟', '船长名籍与旗帜', 'Captain Registry & Flag');
  lblProfileName.textContent = t(currentLang, 'launch_captain_name');
  saveProfileBtn.textContent = lt('保存船籍設定', '保存船籍设定', 'Save Registry');

  // Tavern, Codex Summary & Settings labels
  codexSummaryTitle.textContent = t(currentLang, 'codexSummaryTitle');
  lblCodexPorts.textContent = t(currentLang, 'codexPortsVisited');
  lblCodexSects.textContent = t(currentLang, 'codexSectsLearned');
  lblCodexFleet.textContent = t(currentLang, 'codexFleetSize');
  codexAchTitle.textContent = t(currentLang, 'achTitle');
  updateFormationButton(lastSelfShip?.formation ?? 'line');
  renderMaritimeHonors(lastSelfShip);
  lblLbTitle.textContent = t(currentLang, 'tavern_leaderboard_title');
  lblTavernTitle.textContent = lt('酒館情報榜', '酒馆情报榜', 'Tavern Rumor Board');
  tavernInput.placeholder = lt(
    '在酒館情報榜留下航路見聞或商訊…',
    '在酒馆情报榜留下航路见闻或商讯…',
    'Share sailing sightings, trade rumors, or bounties…',
  );
  tavernPostBtn.textContent = lt('張貼海事情報', '张贴海事情报', 'Post Dispatch');
  lblSettingsTitle.textContent = t(currentLang, 'settings_title');
  lblQuality.textContent = t(currentLang, 'setting_quality');
  qualitySelect.setAttribute('aria-label', t(currentLang, 'setting_quality'));
  optQualityLow.textContent = lt('省電 (1.25×)', '省电 (1.25×)', 'Low (1.25×)');
  optQualityMedium.textContent = lt('標準 (1.75×)', '标准 (1.75×)', 'Medium (1.75×)');
  optQualityHigh.textContent = lt('高畫質 (2.5× 高清)', '高画质 (2.5× 高清)', 'High (2.5× HD)');
  optQualityUltra.textContent = lt('極致 (原生 3× Ultra)', '极致 (原生 3× Ultra)', 'Ultra (3× Ultra)');
  lblShake.textContent = t(currentLang, 'setting_camera_shake');
  lblReduceFlash.textContent = t(currentLang, 'setting_reduce_flash');
  lblVolume.textContent = t(currentLang, 'setting_audio_volume');
  drawerSignOutBtn.textContent = t(currentLang, 'launch_signout');

  updateAuthLabels();
  updateMuteLabel();

  if (cachedLeaderboard.length > 0 || currentUser) {
    renderLeaderboard(cachedLeaderboard);
  }
  if (cachedTavernPosts.length > 0 || currentUser) {
    renderTavern(cachedTavernPosts);
  }

  oceanScene.setLanguage(currentLang);
  lastPortRenderSig = '';
  if (lastSnapshot) {
    updateHud(lastSnapshot);
  } else {
    drawMinimap(createFallbackSnapshot(), null);
  }
  if (!portModal.classList.contains('hidden')) {
    renderPortModalIfDirty(true);
  }
  if (isSeaChartOpen()) {
    renderSeaChartLegend();
    renderSeaChartInspector();
    drawSeaChart(lastSnapshot ?? createFallbackSnapshot(), lastSelfShip);
  }
}

document.querySelectorAll<HTMLButtonElement>('.lang-btn[data-lang]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const next = btn.dataset.lang;
    if (next !== 'zh-TW' && next !== 'zh-CN' && next !== 'en') return;
    currentLang = next;
    try {
      localStorage.setItem(STORAGE_LANG, next);
    } catch {
      // Ignore
    }
    applyLanguage();
  });
});

// ---------------------------------------------------------------------------
// Auth, Cloud Registry, Leaderboard & Tavern
// ---------------------------------------------------------------------------

function showAuthFallback(msg?: string): void {
  if (isEmbeddedPreview() || msg) {
    authFallbackBanner.classList.remove('hidden');
  }
  if (msg) {
    lastAuthStatusMode = 'custom';
    launchAuthStatus.textContent = msg;
  }
}

async function handleSignInClick(): Promise<void> {
  lastAuthStatusMode = 'custom';
  launchAuthStatus.textContent = lt(
    '正在開啟 Google 登入視窗…',
    '正在开启 Google 登录窗口…',
    'Opening Google Sign-In…',
  );
  const res = await signInWithGoogle();
  if (res.needsExternalBrowser) {
    showAuthFallback(
      lt(
        '請在獨立瀏覽器分頁開啟本遊戲以完成 Google 登入。',
        '请在独立浏览器分页开启本游戏以完成 Google 登录。',
        'Open this game in a standalone browser tab to complete Google Sign-In.',
      ),
    );
    return;
  }
  if (!res.user && res.errorMessage) {
    launchAuthStatus.textContent = sanitizeUiError(
      res.errorMessage,
      lt('登入已取消。', '登录已取消。', 'Sign-in cancelled.'),
    );
  }
}

launchSignInBtn.addEventListener('click', () => void handleSignInClick());
lbSignInBtn.addEventListener('click', () => void handleSignInClick());
accountBtn.addEventListener('click', () => {
  closeHudTrDrawer();
  if (currentUser) {
    openPortModal('tavern');
  } else {
    void handleSignInClick();
  }
});
drawerSignOutBtn.addEventListener('click', () => void signOutCaptain());

watchAuth(async (user) => {
  currentUser = user;
  unsubLeaderboard?.();
  unsubLeaderboard = null;
  unsubTavern?.();
  unsubTavern = null;

  if (!user) {
    lastAuthStatusMode = 'guest';
    cachedLeaderboard = [];
    cachedTavernPosts = [];
    leaderboardList.innerHTML = '';
    tavernList.innerHTML = '';
    updateAuthLabels();
    return;
  }

  lastAuthStatusMode = 'signed';
  authFallbackBanner.classList.add('hidden');
  updateAuthLabels();

  try {
    const profile = await ensureCaptainProfile(user, captainNameInput.value, selectedColor);
    if (profile) {
      captainNameInput.value = profile.captainName;
      if (document.activeElement !== profileNameInput) {
        profileNameInput.value = profile.captainName;
      }
      selectedColor = profile.shipColor;
      syncAllSwatches();
      try {
        localStorage.setItem(STORAGE_NAME, profile.captainName);
        localStorage.setItem(STORAGE_COLOR, profile.shipColor);
      } catch {
        // Ignore
      }
    }
    const idToken = await user.getIdToken();
    const syncRes = await fetch(apiUrl('api/captain/sync'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        captainName: captainNameInput.value,
        shipColor: selectedColor,
      }),
    });
    if (syncRes.ok && ws && ws.readyState === WebSocket.OPEN && hasLaunched) {
      ws.send(
        JSON.stringify({
          type: 'join',
          name: captainNameInput.value,
          color: selectedColor,
          idToken,
        }),
      );
    } else if (syncRes.ok && transportMode === 'http' && hasLaunched) {
      void joinViaHttp();
    }
  } catch {
    // Profile sync will retry on next launch/action
  }

  try {
    unsubLeaderboard = subscribeLeaderboard(
      (entries) => {
        cachedLeaderboard = entries;
        renderLeaderboard(entries);
      },
      () => {
        leaderboardList.innerHTML = `<li class="rank-item muted">${escapeHtml(
          lt('暫無法載入名人堂。', '暂无法加载名人堂。', 'Hall of Fame is temporarily unavailable.'),
        )}</li>`;
      },
    );
  } catch {
    // Ignore sync error
  }

  try {
    unsubTavern = subscribeTavernPosts(
      (posts) => {
        cachedTavernPosts = posts;
        renderTavern(posts);
      },
      () => {
        tavernList.innerHTML = `<li class="tavern-item muted">${escapeHtml(
          lt('暫無法載入酒館情報。', '暂无法加载酒馆情报。', 'Tavern board is temporarily unavailable.'),
        )}</li>`;
      },
    );
  } catch {
    // Ignore sync error
  }
});

function renderLeaderboard(entries: CaptainProfileData[]): void {
  leaderboardList.innerHTML = '';
  if (!currentUser) return;
  if (entries.length === 0) {
    leaderboardList.innerHTML = `<li class="rank-item muted">${escapeHtml(
      lt('尚無船長名錄。', '尚无船长名录。', 'No captains recorded yet.'),
    )}</li>`;
    return;
  }
  entries.forEach((c, idx) => {
    const li = document.createElement('li');
    li.className = 'rank-item';
    const row = document.createElement('div');
    row.className = 'row-between';

    const left = document.createElement('strong');
    left.style.color = c.uid === currentUser?.uid ? '#6ee7b7' : '#f4eee1';
    const lbTitleDef = c.activeTitleId ? CAPTAIN_TITLE_BY_ID[c.activeTitleId] : undefined;
    if (lbTitleDef) {
      left.innerHTML = `#${idx + 1} <span class="hud-title-badge">${lbTitleDef.icon} ${escapeHtml(
        loc(lbTitleDef.name, currentLang),
      )}</span> ${escapeHtml(c.captainName)}`;
    } else {
      left.textContent = `#${idx + 1} ${c.captainName}`;
    }

    const right = document.createElement('span');
    right.style.color = '#fbbf24';
    right.textContent = `${t(currentLang, 'hud_renown')} ${c.notoriety}`;

    row.append(left, right);
    const sub = document.createElement('div');
    sub.className = 'muted small';
    sub.textContent = `${t(currentLang, 'hud_treasury')} ${formatTael(c.treasuryGold)} · ${t(
      currentLang,
      'hud_ships_sunk',
    )} ${c.shipsSunk} · ${UPGRADE_LABELS.hull[currentLang]} Lv.${c.hullLevel}`;
    li.append(row, sub);
    leaderboardList.appendChild(li);
  });
}

function renderTavern(posts: TavernPostRecord[]): void {
  tavernList.innerHTML = '';
  if (!currentUser) return;
  if (posts.length === 0) {
    tavernList.innerHTML = `<li class="tavern-item muted">${escapeHtml(
      lt(
        '酒館情報榜尚無貼文，快留下第一則航路情報！',
        '酒馆情报榜尚无贴文，快留下第一则航路情报！',
        'The Tavern board is quiet. Post the first rumor!',
      ),
    )}</li>`;
    return;
  }
  for (const post of posts) {
    const li = document.createElement('li');
    li.className = 'tavern-item';
    const head = document.createElement('div');
    head.className = 'tavern-head';

    const author = document.createElement('strong');
    author.textContent = post.authorName;
    head.appendChild(author);

    if (currentUser && post.ownerId === currentUser.uid) {
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'link-danger';
      del.textContent = lt('刪除', '删除', 'Remove');
      del.addEventListener('click', () => {
        void removeTavernPost(post.id).catch((e) => {
          tavernMsg.textContent = sanitizeUiError(
            e,
            lt('無法刪除情報。', '无法删除情报。', 'Could not remove dispatch.'),
          );
        });
      });
      head.appendChild(del);
    }

    const body = document.createElement('p');
    body.textContent = post.message;
    li.append(head, body);
    tavernList.appendChild(li);
  }
}

saveProfileBtn.addEventListener('click', async () => {
  const name = profileNameInput.value.trim().slice(0, 32);
  if (!name) {
    profileMsg.textContent = lt('請輸入船長名號。', '请输入船长名号。', 'Please enter a captain name.');
    return;
  }
  profileMsg.textContent = lt('保存中…', '保存中…', 'Saving…');
  captainNameInput.value = name;
  try {
    localStorage.setItem(STORAGE_NAME, name);
    localStorage.setItem(STORAGE_COLOR, selectedColor);
  } catch {
    // Ignore
  }

  try {
    if (currentUser) {
      await saveCaptainCustomization(name, selectedColor);
    }
    if (transportMode === 'http' && myPlayerId) {
      await fetch(apiUrl('api/mp/update-look'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: myPlayerId, name, color: selectedColor }),
      });
    } else if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'update_look', name, color: selectedColor }));
    }
    profileMsg.textContent = currentUser
      ? lt('船籍與旗幟已同步保存！', '船籍与旗帜已同步保存！', 'Captain registry saved to cloud!')
      : lt(
          '已更新本次航程名號與旗幟（登入可永久保存）。',
          '已更新本次航程名号与旗帜（登录可永久保存）。',
          'Updated name and colors for this voyage (sign in for cloud save).',
        );
  } catch (err) {
    profileMsg.textContent = sanitizeUiError(
      err,
      lt('保存失敗，請稍後再試。', '保存失败，请稍后再试。', 'Could not save captain registry.'),
    );
  }
});

tavernForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const msg = tavernInput.value.trim();
  if (!msg) return;
  tavernMsg.textContent = lt('張貼中…', '张贴中…', 'Posting…');
  try {
    const author = lastSelfShip?.name ?? captainNameInput.value;
    await createTavernPost(author, msg);
    tavernInput.value = '';
    tavernMsg.textContent = lt('已張貼海事情報！', '已张贴海事情报！', 'Dispatch posted!');
  } catch (err) {
    tavernMsg.textContent = sanitizeUiError(
      err,
      lt('請先登入 Google 帳號後再張貼情報。', '请先登录 Google 账号后再张贴情报。', 'Sign in with Google to post dispatches.'),
    );
    showAuthFallback();
  }
});

// ---------------------------------------------------------------------------
// Networking (Primary Live Channel + Seamless Sea Chart Polling Fallback)
// ---------------------------------------------------------------------------

function setConnectionState(next: typeof connState): void {
  connState = next;
  hudConnPill.textContent = `● ${getConnLabel()}`;
}

function stopHttpPoll(): void {
  if (httpPollTimer !== null) {
    window.clearInterval(httpPollTimer);
    httpPollTimer = null;
  }
}

function applySnapshotFromServer(snap: WorldSnapshot): void {
  lastSnapshot = snap;
  oceanScene.ingestSnapshot(snap);
  processSnapshotEvents(snap.events);
  updateHud(snap);
}

function handlePortActionResult(res: PortActionResponse, actionType?: PortActionPayload['action']): void {
  if (res.snapshot) {
    if (typeof res.eventSeq === 'number') httpEventSeq = res.eventSeq;
    applySnapshotFromServer(res.snapshot);
  }

  const resolvedAction = res.action ?? actionType;
  if (res.ok) {
    const msg = res.messageI18n ? loc(res.messageI18n, currentLang) : '';
    if (resolvedAction === 'hear_rumor') {
      if (msg) {
        portRumorOutput.textContent = msg;
        portRumorOutput.classList.remove('hidden');
      }
      audio.playAutoSail();
    } else if (msg) {
      if (resolvedAction === 'interact_npc' || activePortTab === 'town') {
        npcResultSeq += 1;
        lastNpcResult = { text: msg, ok: true, seq: npcResultSeq };
      }
      // Actions that already emit a world event ('buy_ship', 'upgrade', 'learn_skill')
      // still benefit from a clean immediate toast on market/crew/quest/equip/npc choices.
      if (
        resolvedAction !== 'buy_ship' &&
        resolvedAction !== 'upgrade'
      ) {
        pushCallout(
          msg,
          resolvedAction === 'sell_good' ||
            resolvedAction === 'claim_quest' ||
            resolvedAction === 'advance_story' ||
            resolvedAction === 'invest_port'
            ? 'bank'
            : 'info',
        );
      }
    }
    if (
      resolvedAction === 'buy_good' ||
      resolvedAction === 'sell_good' ||
      resolvedAction === 'hire_crew' ||
      resolvedAction === 'dismiss_crew' ||
      resolvedAction === 'accept_quest' ||
      resolvedAction === 'equip_skill'
    ) {
      audio.playPickup();
    } else if (resolvedAction === 'claim_quest' || resolvedAction === 'advance_story') {
      audio.playBank();
    }
  } else {
    const errMsg = sanitizeUiError(
      res.error,
      lt('無法執行此操作。', '无法执行此操作。', 'Action unavailable.'),
    );
    if (resolvedAction === 'interact_npc' || activePortTab === 'town') {
      npcResultSeq += 1;
      lastNpcResult = { text: errMsg, ok: false, seq: npcResultSeq };
    }
    pushCallout(errMsg, 'sink');
  }

  if (!portModal.classList.contains('hidden')) {
    renderPortModalIfDirty(true);
  }
}

async function sendPortAction(payload: PortActionPayload): Promise<void> {
  audio.unlock();
  if (!myPlayerId) {
    pushCallout(lt('尚未連入海域。', '尚未连入海域。', 'Not connected to the sea yet.'), 'info');
    return;
  }

  if (transportMode === 'ws' && ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({ type: 'port_action', payload }));
    return;
  }

  try {
    const res = await fetch(apiUrl('api/mp/action'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playerId: myPlayerId, payload }),
    });
    const data = (await res.json()) as PortActionResponse;
    handlePortActionResult(data, payload.action);
  } catch {
    pushCallout(
      lt('暫無法聯繫港務司，請稍後再試。', '暂无法联系港务司，请稍后再试。', 'Unable to reach harbor desk. Try again.'),
      'sink',
    );
  }
}

async function sendGatherSupplies(): Promise<void> {
  audio.unlock();
  if (!myPlayerId) {
    pushCallout(lt('尚未連入海域。', '尚未连入海域。', 'Not connected to the sea yet.'), 'info');
    return;
  }

  if (transportMode === 'ws' && ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({ type: 'gather_supplies' }));
    return;
  }

  try {
    const res = await fetch(apiUrl('api/mp/action'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playerId: myPlayerId, type: 'gather_supplies' }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      messageI18n?: LocalizedText;
      error?: string;
      eventSeq?: number;
      snapshot?: WorldSnapshot;
    };
    if (data.snapshot) {
      if (typeof data.eventSeq === 'number') httpEventSeq = data.eventSeq;
      applySnapshotFromServer(data.snapshot);
    }
    if (!data.ok && data.messageI18n) {
      pushCallout(loc(data.messageI18n, currentLang), 'info');
    } else if (!data.ok && data.error) {
      pushCallout(
        sanitizeUiError(
          data.error,
          lt('目前無法汲水捕魚。', '目前无法汲水捕鱼。', 'Cannot forage right now.'),
        ),
        'info',
      );
    }
  } catch {
    pushCallout(
      lt('暫無法傳達汲水指令，請稍後再試。', '暂无法传达汲水指令，请稍后再试。', 'Unable to forage right now. Try again.'),
      'sink',
    );
  }
}

async function joinViaHttp(): Promise<void> {
  transportMode = 'http';
  stopHttpPoll();
  setConnectionState('connecting');

  let idToken: string | undefined;
  if (currentUser) {
    try {
      idToken = await currentUser.getIdToken();
    } catch {
      // Guest fallback
    }
  }

  try {
    const res = await fetch(apiUrl('api/mp/join'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        playerId: myPlayerId ?? undefined,
        name: captainNameInput.value.trim() || 'Captain',
        color: selectedColor,
        idToken,
      }),
    });
    if (!res.ok) throw new Error('Join failed');
    const data = (await res.json()) as {
      playerId: string;
      eventSeq: number;
      snapshot: WorldSnapshot;
    };
    myPlayerId = data.playerId;
    httpEventSeq = data.eventSeq;
    oceanScene.setLocalPlayerId(myPlayerId);
    setConnectionState('http');
    applySnapshotFromServer(data.snapshot);

    httpPollTimer = window.setInterval(async () => {
      if (!hasLaunched || !myPlayerId) return;
      try {
        const pr = await fetch(
          apiUrl(`api/mp/state?playerId=${encodeURIComponent(myPlayerId)}&since=${httpEventSeq}`),
          { cache: 'no-store' },
        );
        if (!pr.ok) return;
        const pdata = (await pr.json()) as { eventSeq: number; snapshot: WorldSnapshot };
        httpEventSeq = pdata.eventSeq;
        setConnectionState('http');
        applySnapshotFromServer(pdata.snapshot);
      } catch {
        setConnectionState('connecting');
      }
    }, 120);
  } catch {
    setConnectionState('offline');
    if (hasLaunched && !httpPollTimer) {
      window.setTimeout(() => {
        if (hasLaunched && !myPlayerId && transportMode === 'http') {
          void joinViaHttp();
        }
      }, 900);
    }
  }
}

async function connectAndJoin(): Promise<void> {
  if (transportMode === 'http') {
    await joinViaHttp();
    return;
  }
  if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
    ws.close();
  }
  const socket = new WebSocket(wsEndpointUrl());
  ws = socket;
  let welcomed = false;
  let opened = false;
  setConnectionState('connecting');

  const fallbackTimer = window.setTimeout(() => {
    if (!welcomed && ws === socket && hasLaunched) {
      socket.close();
      void joinViaHttp();
    }
  }, 1900);

  socket.addEventListener('open', async () => {
    opened = true;
    transportMode = 'ws';
    setConnectionState('live');
    let idToken: string | undefined;
    if (currentUser) {
      try {
        idToken = await currentUser.getIdToken();
      } catch {
        // Proceed as guest
      }
    }
    socket.send(
      JSON.stringify({
        type: 'join',
        name: captainNameInput.value.trim() || 'Captain',
        color: selectedColor,
        idToken,
      }),
    );
  });

  socket.addEventListener('message', (ev) => {
    let msg: {
      type: string;
      playerId?: string;
      snapshot?: WorldSnapshot;
      ok?: boolean;
      action?: PortActionPayload['action'];
      kind?: UpgradeKind;
      level?: number;
      error?: string;
      messageI18n?: LocalizedText;
    };
    try {
      msg = JSON.parse(String(ev.data));
    } catch {
      return;
    }

    if (msg.type === 'welcome' && msg.playerId) {
      welcomed = true;
      window.clearTimeout(fallbackTimer);
      myPlayerId = msg.playerId;
      oceanScene.setLocalPlayerId(myPlayerId);
      setConnectionState('live');
    } else if (msg.type === 'snapshot' && msg.snapshot) {
      applySnapshotFromServer(msg.snapshot);
    } else if (msg.type === 'port_action_result') {
      handlePortActionResult(
        {
          ok: Boolean(msg.ok),
          action: msg.action,
          error: msg.error,
          messageI18n: msg.messageI18n,
        },
        msg.action,
      );
    } else if (msg.type === 'upgrade_result') {
      if (msg.ok && msg.kind) {
        pushCallout(
          `${UPGRADE_LABELS[msg.kind][currentLang]} Lv.${msg.level}`,
          'bank',
        );
      } else if (msg.error) {
        pushCallout(sanitizeUiError(msg.error, lt('無法強化。', '无法强化。', 'Upgrade unavailable.')), 'sink');
      }
    } else if (msg.type === 'gather_supplies_result') {
      if (!msg.ok && msg.messageI18n) {
        pushCallout(loc(msg.messageI18n, currentLang), 'info');
      } else if (!msg.ok && msg.error) {
        pushCallout(
          sanitizeUiError(
            msg.error,
            lt('目前無法汲水捕魚。', '目前无法汲水捕鱼。', 'Cannot forage right now.'),
          ),
          'info',
        );
      }
    }
  });

  socket.addEventListener('error', () => {
    if (!welcomed && ws === socket && hasLaunched) {
      window.clearTimeout(fallbackTimer);
      void joinViaHttp();
    }
  });

  socket.addEventListener('close', () => {
    window.clearTimeout(fallbackTimer);
    if (!welcomed && hasLaunched && transportMode === 'ws') {
      void joinViaHttp();
      return;
    }
    if (transportMode === 'ws' && opened) {
      setConnectionState('connecting');
      if (hasLaunched) {
        window.setTimeout(() => {
          if (ws === socket && transportMode === 'ws') void connectAndJoin();
        }, 2000);
      }
    }
  });
}

// ---------------------------------------------------------------------------
// Launch Flow
// ---------------------------------------------------------------------------

setSailBtn.addEventListener('click', () => {
  audio.unlock();
  const safeName = captainNameInput.value.trim().slice(0, 32) || lt('海商浪人', '海商浪人', 'Free Captain');
  captainNameInput.value = safeName;
  profileNameInput.value = safeName;
  try {
    localStorage.setItem(STORAGE_NAME, safeName);
    localStorage.setItem(STORAGE_COLOR, selectedColor);
  } catch {
    // Ignore
  }

  hasLaunched = true;
  launchOverlay.classList.add('hidden');
  canvas.focus({ preventScroll: true });
  hud.classList.remove('hidden');
  drawMinimap(createFallbackSnapshot(), null);
  void connectAndJoin();
});
setSailBtn.focus();

// ---------------------------------------------------------------------------
// Helm, Broadside & Sect Skill Controls
// ---------------------------------------------------------------------------

function isPortModalOpen(): boolean {
  return !portModal.classList.contains('hidden');
}

function getDockedPort(ship: SerializedShip | null): PortDef | null {
  if (!ship) return null;
  if (ship.dockedPortId && PORT_BY_ID[ship.dockedPortId] && !PORT_BY_ID[ship.dockedPortId].isDiscoveryOnly) {
    return PORT_BY_ID[ship.dockedPortId];
  }
  return findNearestDockablePort(ship.x, ship.z, PORTS);
}

function triggerSectSkillInput(): void {
  audio.unlock();
  if (!lastSelfShip || !lastSelfShip.alive) return;
  const equipped = lastSelfShip.sectSkill;
  const def = equipped ? SECT_SKILLS[equipped] : null;
  if (!def || def.passive) {
    const now = performance.now();
    if (now - lastSkillToastAt > 1200) {
      lastSkillToastAt = now;
      pushCallout(t(currentLang, 'ctrl_skill_none'), 'info');
    }
    return;
  }
  pendingUseSkill = true;
  sendInput();
}

function sendInput(extra: Record<string, unknown> = {}): void {
  if (!myPlayerId) return;

  const modalOpen = isPortModalOpen();
  const hasManualHelmKey =
    !modalOpen &&
    (keys.has('KeyA') ||
      keys.has('KeyD') ||
      keys.has('ArrowLeft') ||
      keys.has('ArrowRight') ||
      keys.has('KeyW') ||
      keys.has('KeyS') ||
      keys.has('ArrowUp') ||
      keys.has('ArrowDown') ||
      touchRudder !== 0 ||
      gamepadRudder !== 0);

  if (hasManualHelmKey && autoSailTarget) {
    cancelAutoSail(false);
  }

  let rudder = modalOpen ? 0 : touchRudder;
  if (!modalOpen) {
    if (keys.has('KeyA') || keys.has('ArrowLeft')) rudder += 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) rudder -= 1;
    if (gamepadRudder !== 0) rudder += gamepadRudder;
  }

  const autoExtra: Record<string, unknown> = {};
  if (!modalOpen && !hasManualHelmKey && autoSailTarget && lastSelfShip && lastSelfShip.alive) {
    const resolved = resolveAutoSailTarget(autoSailTarget);
    if (!resolved) {
      cancelAutoSail(true);
    } else {
      if (
        autoSailTarget.kind === 'boss' ||
        autoSailTarget.kind === 'serpent' ||
        autoSailTarget.kind === 'bounty'
      ) {
        oceanScene.setWaypoint(resolved.x, resolved.z);
      }
      const dx = resolved.x - lastSelfShip.x;
      const dz = resolved.z - lastSelfShip.z;
      const dist = Math.hypot(dx, dz);

      if (resolved.port) {
        const arrivalDist = (resolved.port.harborRadius || 120) * 0.85;
        if (dist <= arrivalDist || lastSelfShip.dockedPortId === resolved.port.id) {
          rudder = 0;
          autoExtra.sailLevelTarget = 0;
          pushCallout(t(currentLang, 'autoSailArrived', { target: resolved.name }), 'bank');
          cancelAutoSail(true);
        }
      } else if (resolved.boss && dist <= 135) {
        rudder = 0;
        pushCallout(t(currentLang, 'autoSailArrived', { target: resolved.name }), 'info');
        cancelAutoSail(true);
      } else if (autoSailTarget.kind === 'bounty' && dist <= 140) {
        rudder = 0;
        pushCallout(t(currentLang, 'autoSailArrived', { target: resolved.name }), 'info');
        cancelAutoSail(true);
      } else if (autoSailTarget.kind === 'encounter' && dist <= 115) {
        rudder = 0;
        pushCallout(t(currentLang, 'autoSailArrived', { target: resolved.name }), 'info');
        cancelAutoSail(true);
      } else if (autoSailTarget.kind === 'wonder' && dist <= 135) {
        rudder = 0;
        pushCallout(t(currentLang, 'autoSailArrived', { target: resolved.name }), 'info');
        cancelAutoSail(true);
      } else if (autoSailTarget.kind === 'treasure' && dist <= 125) {
        rudder = 0;
        pushCallout(t(currentLang, 'autoSailArrived', { target: resolved.name }), 'info');
        cancelAutoSail(true);
      }

      if (autoSailTarget && dist > 1) {
        let vx = dx / dist;
        let vz = dz / dist;

        // Gentle whirlpool avoidance while under Auto-Sail
        for (const wp of WHIRLPOOLS) {
          const wdx = lastSelfShip.x - wp.x;
          const wdz = lastSelfShip.z - wp.z;
          const wDist = Math.hypot(wdx, wdz);
          const avoidRadius = wp.radius * 1.4;
          if (wDist < avoidRadius && wDist > 0.5) {
            const push = ((avoidRadius - wDist) / avoidRadius) * 1.85;
            vx += (wdx / wDist) * push;
            vz += (wdz / wDist) * push;
          }
        }

        let desiredHeading = Math.atan2(vx, vz);

        // Gentle coastline lookahead so Auto-Sail smoothly rounds capes and islands
        const lookDist = 140;
        if (
          isLandWorld(
            lastSelfShip.x + Math.sin(desiredHeading) * lookDist,
            lastSelfShip.z + Math.cos(desiredHeading) * lookDist,
          )
        ) {
          const leftH = desiredHeading + 0.65;
          const rightH = desiredHeading - 0.65;
          const leftBlocked = isLandWorld(
            lastSelfShip.x + Math.sin(leftH) * lookDist,
            lastSelfShip.z + Math.cos(leftH) * lookDist,
          );
          const rightBlocked = isLandWorld(
            lastSelfShip.x + Math.sin(rightH) * lookDist,
            lastSelfShip.z + Math.cos(rightH) * lookDist,
          );
          if (!leftBlocked && rightBlocked) {
            desiredHeading = leftH;
          } else if (!rightBlocked && leftBlocked) {
            desiredHeading = rightH;
          } else if (!leftBlocked && !rightBlocked) {
            const dLeft = Math.abs(normalizeAngle(leftH - lastSelfShip.heading));
            const dRight = Math.abs(normalizeAngle(rightH - lastSelfShip.heading));
            desiredHeading = dLeft <= dRight ? leftH : rightH;
          } else {
            const wideLeft = desiredHeading + 1.25;
            const wideRight = desiredHeading - 1.25;
            const wideLeftBlocked = isLandWorld(
              lastSelfShip.x + Math.sin(wideLeft) * lookDist,
              lastSelfShip.z + Math.cos(wideLeft) * lookDist,
            );
            desiredHeading = !wideLeftBlocked ? wideLeft : wideRight;
          }
        }

        const diff = normalizeAngle(desiredHeading - lastSelfShip.heading);
        if (diff > 0.07) rudder = 1;
        else if (diff < -0.07) rudder = -1;
        else rudder = 0;

        if (lastSelfShip.sailLevel !== 2 && extra.sailLevelTarget === undefined) {
          autoExtra.sailLevelTarget = 2;
        }
        updateAutoSailBanner(resolved.name, dist);
      }
    }
  }

  rudder = Math.max(-1, Math.min(1, rudder));

  const useSkill = pendingUseSkill;
  pendingUseSkill = false;

  const payload: Record<string, unknown> = {
    rudder,
    useSkill,
    ammoType: selectedAmmo,
    ...autoExtra,
    ...extra,
  };

  if (transportMode === 'http') {
    const hasAction = Object.keys(extra).length > 0 || Object.keys(autoExtra).length > 0 || useSkill;
    const now = performance.now();
    if (!hasAction && rudder === lastHttpRudderSent && now - lastHttpInputAt < 100) {
      return;
    }
    if (!hasAction && rudder === lastHttpRudderSent) {
      return;
    }
    lastHttpRudderSent = rudder;
    lastHttpInputAt = now;
    void fetch(apiUrl('api/mp/input'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playerId: myPlayerId, ...payload }),
    }).catch(() => {});
    return;
  }

  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  ws.send(JSON.stringify({ type: 'input', ...payload }));
}

document.addEventListener(
  'keydown',
  (e) => {
    if (!hasLaunched) return;
    if (e.key !== 'Tab' && e.code !== 'Tab') return;
    if (isPortModalOpen()) return;
    const active = document.activeElement as HTMLElement | null;
    const tag = active?.tagName;
    if ((tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') && active?.offsetParent !== null) {
      return;
    }
    e.preventDefault();
    e.stopImmediatePropagation();
    audio.unlock();
    toggleSeaChartModal();
  },
  true,
);

window.addEventListener('keydown', (e) => {
  if (!hasLaunched) {
    if (e.code === 'Enter' && document.activeElement !== captainNameInput) {
      setSailBtn.click();
    }
    return;
  }

  if (e.code === 'Escape') {
    if (isPortraitLightboxOpen()) {
      e.preventDefault();
      closePortraitLightbox();
      return;
    }
    if (isSeaChartOpen()) {
      e.preventDefault();
      closeSeaChartModal();
      return;
    }
    if (isPortModalOpen()) {
      e.preventDefault();
      closePortModal();
      return;
    }
  }

  const tag = (document.activeElement as HTMLElement | null)?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

  if (e.code === 'KeyM' && !isPortModalOpen()) {
    e.preventDefault();
    audio.unlock();
    toggleSeaChartModal();
    return;
  }

  if (e.code === 'KeyV' && !isPortModalOpen() && !isSeaChartOpen()) {
    e.preventDefault();
    audio.unlock();
    cycleFleetFormation();
    return;
  }

  if (isPortModalOpen() || isSeaChartOpen()) {
    // Keep ship safe and steady while browsing harbor services or sea chart
    return;
  }

  if (e.code === 'Enter' || e.code === 'KeyR') {
    const docked = getDockedPort(lastSelfShip);
    if (docked) {
      e.preventDefault();
      openPortModal('town');
    }
    return;
  }

  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
    e.preventDefault();
  }

  if (!keys.has(e.code)) {
    keys.add(e.code);
    if (
      autoSailTarget &&
      (e.code === 'KeyA' ||
        e.code === 'KeyD' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight' ||
        e.code === 'KeyW' ||
        e.code === 'KeyS' ||
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown')
    ) {
      cancelAutoSail(false);
    }
    if (e.code === 'KeyW' || e.code === 'ArrowUp') sendInput({ sailStepDelta: 1 });
    else if (e.code === 'KeyS' || e.code === 'ArrowDown') sendInput({ sailStepDelta: -1 });
    else if (e.code === 'KeyQ') sendInput({ firePort: true });
    else if (e.code === 'KeyE') sendInput({ fireStarboard: true });
    else if (e.code === 'Space') sendInput({ fireAuto: true });
    else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') sendInput({ brace: true });
    else if (e.code === 'KeyF') triggerSectSkillInput();
    else if (e.code === 'KeyG') {
      audio.unlock();
      sendInput({ fireLongShot: true });
    } else if (e.code === 'KeyB') {
      audio.unlock();
      sendInput({ boardNearest: true });
    } else if (e.code === 'KeyH') {
      audio.unlock();
      void sendGatherSupplies();
    } else if (e.code === 'Digit1') {
      audio.unlock();
      setAmmoType('round');
    } else if (e.code === 'Digit2') {
      audio.unlock();
      setAmmoType('chain');
    } else if (e.code === 'Digit3') {
      audio.unlock();
      setAmmoType('fire');
    } else if (e.code === 'KeyC') {
      audio.unlock();
      cycleAmmoType();
    }
  }
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
});

window.setInterval(() => {
  if (hasLaunched && myPlayerId) {
    sendInput();
  }
}, 100);

// Action Bar & Touch Controls
btnPort.addEventListener('click', () => {
  audio.unlock();
  sendInput({ firePort: true });
});
btnStarboard.addEventListener('click', () => {
  audio.unlock();
  sendInput({ fireStarboard: true });
});
btnBrace.addEventListener('click', () => {
  audio.unlock();
  sendInput({ brace: true });
});
btnSkill.addEventListener('click', () => triggerSectSkillInput());
btnLongShot.addEventListener('click', () => {
  audio.unlock();
  sendInput({ fireLongShot: true });
});
btnBoarding.addEventListener('click', () => {
  audio.unlock();
  sendInput({ boardNearest: true });
});
btnSailUp.addEventListener('click', () => {
  audio.unlock();
  if (autoSailTarget) cancelAutoSail(false);
  sendInput({ sailStepDelta: 1 });
});
btnSailDown.addEventListener('click', () => {
  audio.unlock();
  if (autoSailTarget) cancelAutoSail(false);
  sendInput({ sailStepDelta: -1 });
});
touchFire.addEventListener('click', () => {
  audio.unlock();
  triggerHaptic(14);
  sendInput({ fireAuto: true });
});
touchSkill.addEventListener('click', () => {
  triggerHaptic(16);
  triggerSectSkillInput();
});
touchLongShot.addEventListener('click', () => {
  audio.unlock();
  triggerHaptic(14);
  sendInput({ fireLongShot: true });
});
touchBoard.addEventListener('click', () => {
  audio.unlock();
  triggerHaptic(18);
  sendInput({ boardNearest: true });
});
touchSailUp.addEventListener('click', () => btnSailUp.click());
touchSailDown.addEventListener('click', () => btnSailDown.click());
touchBrace.addEventListener('click', () => {
  triggerHaptic(10);
  btnBrace.click();
});
ammoBtnRound.addEventListener('click', () => {
  audio.unlock();
  setAmmoType('round');
});
ammoBtnChain.addEventListener('click', () => {
  audio.unlock();
  setAmmoType('chain');
});
ammoBtnFire.addEventListener('click', () => {
  audio.unlock();
  setAmmoType('fire');
});
touchAmmoBtn.addEventListener('click', () => {
  audio.unlock();
  triggerHaptic(10);
  cycleAmmoType();
});
touchChart.addEventListener('click', () => {
  audio.unlock();
  closeHudTrDrawer();
  toggleSeaChartModal();
});

const bindHold = (el: HTMLElement, val: number) => {
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    audio.unlock();
    if (autoSailTarget) cancelAutoSail(false);
    touchRudder = val;
  });
  const clear = () => {
    if (touchRudder === val) touchRudder = 0;
  };
  el.addEventListener('pointerup', clear);
  el.addEventListener('pointercancel', clear);
  el.addEventListener('pointerleave', clear);
};
bindHold(touchLeft, 1);
bindHold(touchRight, -1);

// HUD Responsive Drawer, Collapse, Lighting, Fullscreen & Translucent Controls
hudTlToggle.addEventListener('click', () => {
  hudTlUserToggled = true;
  hudTlCollapsed = !hudTlCollapsed;
  applyHudTlCollapsed();
});
window.addEventListener('resize', () => {
  drawMinimap(lastSnapshot ?? createFallbackSnapshot(), lastSelfShip);
  if (isSeaChartOpen()) {
    drawSeaChart(lastSnapshot ?? createFallbackSnapshot(), lastSelfShip);
  }
  if (hudTlUserToggled) return;
  const shouldCollapse = window.innerWidth <= 1024 || window.innerHeight <= 500;
  if (shouldCollapse !== hudTlCollapsed) {
    hudTlCollapsed = shouldCollapse;
    applyHudTlCollapsed();
  }
});
hudMenuToggle.addEventListener('click', () => {
  const isOpen = hudTrDrawer.classList.toggle('is-open');
  hudMenuToggle.setAttribute('aria-expanded', String(isOpen));
});
hudLightBtn.addEventListener('click', () => {
  audio.unlock();
  const nextIdx = (LIGHT_MODE_CYCLE.indexOf(currentLightMode) + 1) % LIGHT_MODE_CYCLE.length;
  currentLightMode = LIGHT_MODE_CYCLE[nextIdx];
  oceanScene.setTimeOverride(currentLightMode);
  updateLightButton();
  pushCallout(t(currentLang, LIGHT_MODE_KEYS[currentLightMode]), 'info');
});
hudFullscreenBtn.addEventListener('click', () => {
  if (!fullscreenSupported) return;
  audio.unlock();
  if (document.fullscreenElement) {
    document.exitFullscreen?.().catch(() => {});
  } else {
    document.documentElement.requestFullscreen?.().catch(() => {});
  }
});
document.addEventListener('fullscreenchange', updateFullscreenButton);
hudOpacityBtn.addEventListener('click', () => {
  hudTranslucent = !hudTranslucent;
  hud.classList.toggle('hud-translucent', hudTranslucent);
  hudOpacityBtn.classList.toggle('active', hudTranslucent);
  try {
    localStorage.setItem(STORAGE_TRANSLUCENT, hudTranslucent ? '1' : '0');
  } catch {
    // Ignore
  }
});
bossMinBtn.addEventListener('click', () => {
  const minimized = bossBanner.classList.toggle('is-minimized');
  bossMinBtn.textContent = minimized ? '+' : '−';
  bossMinBtn.title = t(currentLang, minimized ? 'hudExpand' : 'hudMinimize');
});

// Adaptive Input Mode & Gamepad / Vignette Animation Loop
window.addEventListener('keydown', () => setInputMode('keyboard'), { passive: true });
window.addEventListener('touchstart', () => setInputMode('touch'), { passive: true });
window.addEventListener('gamepadconnected', () => {
  setInputMode('gamepad');
  if (!wasGamepadConnected) {
    wasGamepadConnected = true;
    pushCallout(t(currentLang, 'gamepadConnected'), 'info');
  }
});

let lastClientFrameAt = performance.now();
function tickClientFrame(now: number): void {
  const dt = Math.max(0, Math.min(0.1, (now - lastClientFrameAt) / 1000));
  lastClientFrameAt = now;

  // Smoothly drive atmospheric darkness vignette from OceanScene darkness factor
  const vignetteAlpha = (0.1 + oceanScene.getDarknessFactor() * 0.34).toFixed(3);
  if (vignetteAlpha !== lastVignetteAlpha) {
    lastVignetteAlpha = vignetteAlpha;
    cinematicVignette.style.setProperty('--vignette-alpha', vignetteAlpha);
  }

  // Poll standard gamepad controller
  const gp = gamepadPoller.poll(dt);
  if (gp.connected && !wasGamepadConnected) {
    wasGamepadConnected = true;
    setInputMode('gamepad');
    pushCallout(t(currentLang, 'gamepadConnected'), 'info');
  } else if (!gp.connected) {
    wasGamepadConnected = false;
  }

  if (gp.activeThisFrame) {
    setInputMode('gamepad');
  }

  gamepadRudder = gp.steer;

  if (!hasLaunched) {
    if (gp.primaryActionPressed) {
      setSailBtn.click();
    }
  } else {
    if (gp.toggleMenuPressed) {
      audio.unlock();
      if (isSeaChartOpen()) {
        closeSeaChartModal();
      } else if (isPortModalOpen()) {
        closePortModal();
      } else {
        hudMenuToggle.click();
      }
    }

    if (gp.toggleChartPressed && !isPortModalOpen()) {
      audio.unlock();
      closeHudTrDrawer();
      toggleSeaChartModal();
    }

    if (!isPortModalOpen() && !isSeaChartOpen()) {
      if (gp.cameraYawDelta !== 0 || gp.cameraZoomDelta !== 0) {
        oceanScene.nudgeCamera(gp.cameraYawDelta, gp.cameraZoomDelta);
      }
      if (gp.steer !== 0 && autoSailTarget) {
        cancelAutoSail(false);
      }
      if (gp.sailUpPressed) {
        audio.unlock();
        if (autoSailTarget) cancelAutoSail(false);
        sendInput({ sailStepDelta: 1 });
      }
      if (gp.sailDownPressed) {
        audio.unlock();
        if (autoSailTarget) cancelAutoSail(false);
        sendInput({ sailStepDelta: -1 });
      }
      if (gp.firePortPressed) {
        audio.unlock();
        sendInput({ firePort: true });
      }
      if (gp.fireStarboardPressed) {
        audio.unlock();
        sendInput({ fireStarboard: true });
      }
      if (gp.primaryActionPressed) {
        audio.unlock();
        const docked = getDockedPort(lastSelfShip);
        if (docked) {
          openPortModal('town');
        } else {
          sendInput({ fireAuto: true });
        }
      }
      if (gp.skillPressed) {
        triggerSectSkillInput();
      }
      if (gp.bracePressed) {
        audio.unlock();
        sendInput({ brace: true });
      }
      if (gp.formationPressed) {
        audio.unlock();
        cycleFleetFormation();
      }
    }
  }

  window.requestAnimationFrame(tickClientFrame);
}
window.requestAnimationFrame(tickClientFrame);

// HUD Icon & Settings Controls
enterPortBtn.addEventListener('click', () => {
  audio.unlock();
  triggerHaptic(12);
  openPortModal('town');
});
bossCourseBtn.addEventListener('click', () => {
  audio.unlock();
  startAutoSail({ kind: activeBossBannerTarget });
});
hearRumorBtn.addEventListener('click', () => {
  audio.unlock();
  void sendPortAction({ action: 'hear_rumor' });
});
autoSailCancelBtn.addEventListener('click', () => {
  audio.unlock();
  cancelAutoSail(false);
});
seaChartBtn.addEventListener('click', () => {
  audio.unlock();
  closeHudTrDrawer();
  toggleSeaChartModal();
});
formationBtn.addEventListener('click', () => {
  audio.unlock();
  cycleFleetFormation();
});
minimapCanvas.style.cursor = 'pointer';
minimapCanvas.addEventListener('click', () => {
  audio.unlock();
  openSeaChartModal();
});
hudMarketTicker.addEventListener('click', () => {
  audio.unlock();
  const mev = lastSnapshot?.marketEvent;
  if (mev) {
    selectedChartTarget = { kind: 'port', portId: mev.portId };
  }
  openSeaChartModal();
});
hudEncounterTicker.addEventListener('click', () => {
  audio.unlock();
  startAutoSail({ kind: 'encounter' });
});
hudTreasurePill.addEventListener('click', () => {
  audio.unlock();
  if (lastSelfShip?.activeTreasureMap) {
    startAutoSail({ kind: 'treasure' });
  }
});
hudSuppliesPill.addEventListener('click', () => {
  audio.unlock();
  void sendGatherSupplies();
  triggerHaptic(14);
});
seaChartCloseBtn.addEventListener('click', () => closeSeaChartModal());
seaChartModal.addEventListener('click', (e) => {
  if (e.target === seaChartModal) {
    closeSeaChartModal();
  }
});
seaChartSailBtn.addEventListener('click', () => {
  audio.unlock();
  if (selectedChartTarget) {
    startAutoSail(selectedChartTarget);
  }
});
seaChartCancelBtn.addEventListener('click', () => {
  audio.unlock();
  cancelAutoSail(false);
});
seaChartCanvas.addEventListener('click', (e) => handleSeaChartClick(e));

drawerToggleBtn.addEventListener('click', () => {
  audio.unlock();
  closeHudTrDrawer();
  if (isPortModalOpen() && activePortTab === 'tavern') {
    closePortModal();
  } else {
    openPortModal('tavern');
  }
});
hudQuestChip.addEventListener('click', () => {
  audio.unlock();
  openPortModal('quests');
});
portResupplyBtn.addEventListener('click', () => {
  audio.unlock();
  void sendPortAction({ action: 'resupply_fleet' });
  audio.playSupplySplash();
  triggerHaptic(16);
});
leavePortBtn.addEventListener('click', () => closePortModal());

portModal.addEventListener('click', (e) => {
  const target = e.target as HTMLElement | null;
  if (target && target.classList.contains('port-modal-backdrop')) {
    closePortModal();
  }
});

portTabsNav.querySelectorAll<HTMLButtonElement>('.port-tab-btn[data-port-tab]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const tab = btn.dataset.portTab as PortTabId | undefined;
    if (tab && PORT_TAB_IDS.includes(tab)) {
      activatePortTab(tab);
    }
  });
});

muteBtn.addEventListener('click', () => {
  audio.unlock();
  audio.setMuted(!audio.isMuted());
  updateMuteLabel();
});
qualitySelect.addEventListener('change', () => {
  const q = qualitySelect.value as GraphicsQuality;
  oceanScene.setGraphicsQuality(q);
  try {
    localStorage.setItem(STORAGE_QUALITY, q);
  } catch {
    // Ignore
  }
});
shakeSlider.addEventListener('input', () => {
  shakeVal.textContent = shakeSlider.value;
  const v = Number(shakeSlider.value);
  oceanScene.setAccessibility({ shakeStrength: v / 100 });
  try {
    localStorage.setItem(STORAGE_SHAKE, String(v));
  } catch {
    // Ignore
  }
});
reduceFlashCb.addEventListener('change', () => {
  oceanScene.setAccessibility({ reduceFlash: reduceFlashCb.checked });
  try {
    localStorage.setItem(STORAGE_FLASH, reduceFlashCb.checked ? '1' : '0');
  } catch {
    // Ignore
  }
});
volSlider.addEventListener('input', () => {
  volVal.textContent = volSlider.value;
  const v = Number(volSlider.value);
  audio.setVolume(v / 100);
  try {
    localStorage.setItem(STORAGE_VOLUME, String(v));
  } catch {
    // Ignore
  }
});

// ---------------------------------------------------------------------------
// Port Town & Captain's Log Modal (6 Complete Tabs)
// ---------------------------------------------------------------------------

function openPortModal(tab: PortTabId = 'town'): void {
  closeHudTrDrawer();
  keys.clear();
  touchRudder = 0;
  sendInput({ rudder: 0 });

  const docked = getDockedPort(lastSelfShip);
  if (docked) {
    oceanScene.focusPortPreview(docked);
    lastPreviewPortId = docked.id;
    if (!selectedBuildingId || !docked.buildings.some((b) => b.id === selectedBuildingId)) {
      selectedBuildingId = docked.buildings[0]?.id ?? null;
    }
  } else {
    oceanScene.focusPortPreview(null);
    lastPreviewPortId = null;
  }

  portModal.classList.remove('hidden');
  if (lastSelfShip && document.activeElement !== profileNameInput) {
    profileNameInput.value = lastSelfShip.name;
  }
  activatePortTab(tab);
}

function closePortModal(): void {
  portModal.classList.add('hidden');
  oceanScene.focusPortPreview(null);
  lastPreviewPortId = null;
  canvas.focus({ preventScroll: true });
}

function activatePortTab(tab: PortTabId): void {
  activePortTab = tab;
  for (const id of PORT_TAB_IDS) {
    const btn = document.getElementById(`tab-btn-${id}`);
    const panel = document.getElementById(`port-panel-${id}`);
    btn?.classList.toggle('active', id === tab);
    panel?.classList.toggle('hidden', id !== tab);
  }
  renderPortModalIfDirty(true);
}

function getQuestTargetCount(q: QuestDef): number {
  if (q.kind === 'trade') return q.goodQty ?? 1;
  if (q.kind === 'bounty') return q.targetCount ?? 1;
  return 1;
}

function computePortRenderSig(me: SerializedShip | null, port: PortDef | null): string {
  if (!me) return `none|${activePortTab}|${currentLang}|${port?.id ?? ''}`;
  return [
    activePortTab,
    currentLang,
    port?.id ?? '',
    selectedBuildingId ?? '',
    Math.ceil(me.hp),
    me.maxHp,
    me.treasuryGold,
    me.cargoUsed,
    me.cargoCap,
    JSON.stringify(me.cargoItems),
    me.shipClass,
    me.hullUpgrade,
    me.cannonUpgrade,
    me.sailUpgrade,
    me.crew.join(','),
    getShipCrewCap(me),
    (me.shipCabins ?? []).join(','),
    (me.cabinOfficers ?? []).join(','),
    selectedCabinSlot,
    me.activeOfficerId ?? '',
    JSON.stringify(me.officerDeck ?? {}),
    JSON.stringify(me.officerStars ?? {}),
    JSON.stringify(me.officerBonds ?? {}),
    me.recruitedOfficers?.length ?? 0,
    (me.recruitedOfficers ?? []).join(','),
    activeOfficerFilter,
    me.completedQuests?.length ?? 0,
    me.shipsSunk ?? 0,
    me.notoriety ?? 0,
    me.activeFigureheadId ?? '',
    (me.ownedFigureheads ?? []).join(','),
    (me.escorts ?? []).join(','),
    lastSnapshot?.marketEvent?.id ?? '',
    me.sectSkill ?? '',
    me.learnedSkills.join(','),
    me.visitedEvents.join(','),
    me.activeQuestId ?? '',
    me.questProgress,
    me.discoveries?.length ?? 0,
    me.discoveries.join(','),
    me.demonCores,
    me.inSafeHarbor ? 1 : 0,
    port ? (me.kingdomRep?.[port.kingdom] ?? 0) : 0,
    JSON.stringify(me.storyProgress ?? {}),
    JSON.stringify(me.portInvestments ?? {}),
    me.activeTreasureMap?.id ?? '',
    me.treasuresFound ?? 0,
    Math.ceil(me.crewFeastTimer ?? 0),
    (() => {
      const pf = port ? lastSnapshot?.portForts?.find((f) => f.portId === port.id) : undefined;
      return pf
        ? `${Math.ceil(pf.fortHp)}:${pf.occupiedByShipId ?? ''}:${Math.ceil(pf.occupyRemainingSec)}`
        : '';
    })(),
    port ? Math.ceil(me.hostilePorts?.[port.id] ?? 0) : 0,
    port ? (me.portAffinity?.[port.id] ?? 0) : 0,
    port ? (me.kingdomAffinity?.[port.kingdom] ?? 0) : 0,
    JSON.stringify(me.sectAffinity ?? {}),
    (lastSnapshot?.wantedBounties ?? []).map((b) => `${b.bountyId}:${Math.round(b.hp)}`).join(','),
    (me.activeTradeRoutes ?? []).map((r) => `${r.routeId}:${Math.ceil(r.remainingSec)}`).join(','),
    me.convoysCompleted ?? 0,
    (me.claimedTitles ?? []).join(','),
    me.activeTitleId ?? '',
    Math.floor(me.supplies ?? 0),
    me.bankSilver ?? 0,
    (me.insuranceUntil ?? 0) > Date.now()
      ? Math.ceil(((me.insuranceUntil ?? 0) - Date.now()) / 5000)
      : 0,
    me.marqueKingdom ?? '',
    lastNpcResult?.seq ?? 0,
  ].join('|');
}

function updatePortHeaderMeta(me: SerializedShip | null, port: PortDef | null): void {
  if (port) {
    portModalKingdom.textContent = loc(port.kingdomName, currentLang);
    portModalName.textContent = `${loc(port.name, currentLang)}${
      port.kingdom === 'outlaw' ? ` · ${t(currentLang, 'badge_outlaw_cove')}` : ''
    }`;
    portModalTagline.textContent = loc(port.tagline, currentLang);

    const rep = me?.kingdomRep?.[port.kingdom] ?? 0;
    const rank = getKingdomRank(rep);
    let repText = `${t(currentLang, 'repLabel')}：${loc(rank.titleI18n, currentLang)} (${rep})`;
    if (rank.discountPct > 0) {
      repText += ` · ${t(currentLang, 'repPerkFmt')
        .replace('{disc}', String(rank.discountPct))
        .replace('{bonus}', String(rank.bonusPct))}`;
    }
    if (rank.freeRepair) {
      repText += ` · ${t(currentLang, 'repFreeRepair')}`;
    }
    portRepBadge.textContent = repText;
    portRepBadge.classList.remove('hidden');
  } else {
    portModalKingdom.textContent = lt('航海日誌', '航海日志', "Captain's Log");
    portModalName.textContent = lt('萬洋外海', '万洋外海', 'Open Myriad Sea');
    portModalTagline.textContent = lt(
      '航入任意港口光環內即可進行城內拜訪、特產交易與購艦改裝',
      '航入任意港口光环内即可进行城内拜访、特产交易与购舰改装',
      'Sail inside any harbor ring to visit sects, trade goods, or commission vessels.',
    );
    portRepBadge.textContent = '';
    portRepBadge.classList.add('hidden');
  }

  const treasury = me?.treasuryGold ?? 0;
  const used = me ? cargoUsedCount(me.cargoItems) : 0;
  const cap = me?.cargoCap ?? SHIP_CLASSES.skiff.cargoCap;
  const cores = me?.demonCores ?? 0;

  portModalTreasury.textContent = `${t(currentLang, 'hud_treasury')} ${formatTael(treasury)}`;
  portModalCargo.textContent = `${t(currentLang, 'hud_cargo_hold')} ${used} / ${cap}`;
  portModalCores.textContent = `${t(currentLang, 'hud_demon_cores')} ${cores}`;

  if (me && port) {
    portResupplyBtn.classList.remove('hidden');
    const curSupplies = me.supplies ?? 100;
    const maxSupplies = Math.max(1, me.maxSupplies ?? 100);
    const missing = Math.ceil(maxSupplies - curSupplies);
    if (missing <= 0) {
      portResupplyBtn.textContent = `${t(currentLang, 'resupplyFull')} (${Math.round(curSupplies)}/${maxSupplies})`;
      portResupplyBtn.disabled = true;
    } else {
      const portInvestLv = me.portInvestments?.[port.id] ?? 0;
      const isOccupier =
        lastSnapshot?.portForts?.find((f) => f.portId === port.id)?.occupiedByShipId === me.id;
      const kingdomTier = getKingdomRank(me.kingdomRep?.[port.kingdom] ?? 0).tier;
      const isFree = portInvestLv >= 5 || isOccupier || kingdomTier >= 2;
      const cost = isFree ? 0 : Math.max(5, Math.ceil(missing / 3));
      const costText =
        cost === 0
          ? lt('免費', '免费', 'FREE')
          : `${cost} ${t(currentLang, 'unit_tael')}`;
      portResupplyBtn.textContent = `${t(currentLang, 'resupplyBtn')} (${costText})`;
      portResupplyBtn.disabled = me.treasuryGold < cost;
    }
  } else {
    portResupplyBtn.classList.add('hidden');
  }
}

function renderPortModalIfDirty(force = false): void {
  const me = lastSelfShip;
  const port = getDockedPort(me);

  // Keep camera preview synced if player drifts out of a port while modal is open
  if ((port?.id ?? null) !== lastPreviewPortId) {
    oceanScene.focusPortPreview(port);
    lastPreviewPortId = port?.id ?? null;
  }

  // Hide harbor rumor output when switching ports or leaving harbor
  if ((port?.id ?? null) !== lastRumorPortId) {
    lastRumorPortId = port?.id ?? null;
    portRumorOutput.classList.add('hidden');
    portRumorOutput.textContent = '';
  }

  updatePortHeaderMeta(me, port);

  const sig = computePortRenderSig(me, port);
  if (!force && sig === lastPortRenderSig) return;
  lastPortRenderSig = sig;

  if (!me) {
    return;
  }

  switch (activePortTab) {
    case 'town':
      renderTownTab(me, port);
      break;
    case 'market':
      renderMarketTab(me, port);
      break;
    case 'shipyard':
      renderShipyardTab(me, port);
      break;
    case 'crew':
      renderCrewTab(me, port);
      break;
    case 'quests':
      renderQuestsTab(me, port);
      break;
    case 'tavern':
      renderTavernFeastCard(me);
      renderTreasureMapCard(me);
      renderDiscoveriesCard(me);
      renderTitlesShowcase(me);
      renderWondersCodex(me);
      break;
  }
}

function renderLearnedSkillsBar(me: SerializedShip): void {
  learnedSkillsBar.innerHTML = '';
  const heading = document.createElement('span');
  heading.className = 'muted small';
  heading.style.fontWeight = '700';
  heading.style.marginRight = '4px';
  heading.textContent = `${t(currentLang, 'town_sect_arsenal')}：`;
  learnedSkillsBar.appendChild(heading);

  if (me.learnedSkills.length === 0) {
    const none = document.createElement('span');
    none.className = 'muted small';
    none.textContent = t(currentLang, 'ctrl_skill_none');
    learnedSkillsBar.appendChild(none);
    return;
  }

  for (const skillId of me.learnedSkills) {
    const skill = SECT_SKILLS[skillId];
    if (!skill) continue;

    const btn = document.createElement('button');
    btn.type = 'button';
    const isEquipped = !skill.passive && me.sectSkill === skillId;
    btn.className = `skill-chip${isEquipped || skill.passive ? ' active' : ''}`;
    btn.style.borderColor = isEquipped || skill.passive ? skill.color : '';
    btn.title = `${loc(skill.sectName, currentLang)} — ${loc(skill.desc, currentLang)}`;

    if (skill.passive) {
      btn.textContent = `${loc(skill.name, currentLang)} · ${t(currentLang, 'skill_passive_always')}`;
      btn.disabled = true;
      btn.style.cursor = 'default';
    } else if (isEquipped) {
      btn.textContent = `✓ ${loc(skill.name, currentLang)} · ${t(currentLang, 'skill_equipped')}`;
      btn.disabled = true;
      btn.style.cursor = 'default';
    } else {
      btn.textContent = `${loc(skill.name, currentLang)} · ${t(currentLang, 'skill_equip')}`;
      btn.addEventListener('click', () => {
        void sendPortAction({ action: 'equip_skill', skillId });
      });
    }
    learnedSkillsBar.appendChild(btn);
  }
}

function renderDockRequiredNotice(container: HTMLElement): void {
  const portNames = PORTS.filter((p) => !p.isDiscoveryOnly)
    .map((p) => loc(p.name, currentLang))
    .join(currentLang === 'en' ? ', ' : '、');
  container.innerHTML = `<div class="modal-card"><p class="npc-greeting">${escapeHtml(
    lt(
      '目前航行於萬洋外海，請駛入任一港口光環內即可拜訪名勝與交易。',
      '目前航行于万洋外海，请驶入任一港口光环内即可拜访名胜与交易。',
      'You are currently at sea. Sail into any harbor ring to visit town landmarks and trade.',
    ),
  )}</p><p class="muted" style="margin-top:8px;">${escapeHtml(
    `${lt('可停泊港口', '可停泊港口', 'Dockable Ports')}：${portNames}`,
  )}</p></div>`;
}

function isMarqueKingdom(kingdom: KingdomId): kingdom is MarqueKingdomId {
  return (
    kingdom === 'republic' ||
    kingdom === 'shuntian' ||
    kingdom === 'moonrise' ||
    kingdom === 'changfeng'
  );
}

function renderMarqueSection(me: SerializedShip, port: PortDef | null): void {
  if (!port || port.isDiscoveryOnly) {
    marqueSection.classList.add('hidden');
    marqueSection.classList.remove('is-active-kingdom');
    marqueSection.innerHTML = '';
    return;
  }

  const activeDef = me.marqueKingdom ? LETTERS_OF_MARQUE[me.marqueKingdom] : null;
  const portDef = isMarqueKingdom(port.kingdom) ? LETTERS_OF_MARQUE[port.kingdom] : null;
  const isFourKingdomPort = portDef !== null;
  const isActiveKingdom = Boolean(me.marqueKingdom && me.marqueKingdom === port.kingdom);

  marqueSection.classList.remove('hidden');
  marqueSection.classList.toggle('is-active-kingdom', isActiveKingdom);

  const statusBadgeText = activeDef
    ? `${activeDef.icon} ${loc(activeDef.name, currentLang)}`
    : t(currentLang, 'marqueNoneLabel');

  let perkHtml = '';
  if (portDef) {
    perkHtml = `<p class="marque-perk-text">${escapeHtml(
      `${portDef.icon} ${loc(portDef.name, currentLang)} — ${loc(portDef.perkLabel, currentLang)}`,
    )}</p>`;
  } else if (activeDef) {
    perkHtml = `<p class="marque-perk-text">${escapeHtml(
      `${activeDef.icon} ${loc(activeDef.name, currentLang)} — ${loc(activeDef.perkLabel, currentLang)}`,
    )}</p>`;
  }

  const actionParts: string[] = [];
  if (isFourKingdomPort && me.marqueKingdom !== port.kingdom) {
    const isFree = (me.kingdomAffinity?.[port.kingdom] ?? 0) >= 40;
    const cost = isFree ? 0 : LETTER_OF_MARQUE_COST;
    const costText = isFree
      ? lt('免費', '免费', 'Free')
      : `${cost} ${t(currentLang, 'unit_tael')}`;
    actionParts.push(
      `<button type="button" class="btn btn-primary btn-sm" data-marque-sign ${
        me.treasuryGold < cost ? 'disabled' : ''
      }>${escapeHtml(t(currentLang, 'marqueSignBtn'))} (${escapeHtml(costText)})</button>`,
    );
    if (!isFree) {
      actionParts.push(
        `<span class="muted" style="font-size:11px;">${escapeHtml(
          t(currentLang, 'marqueFreeHint'),
        )}</span>`,
      );
    }
  }
  if (me.marqueKingdom) {
    actionParts.push(
      `<button type="button" class="btn btn-secondary btn-sm" data-marque-revoke>${escapeHtml(
        t(currentLang, 'marqueRevokeBtn'),
      )}</button>`,
    );
  }

  marqueSection.innerHTML = `
    <div class="marque-header">
      <h4 class="marque-title">${escapeHtml(t(currentLang, 'marqueSectionTitle'))}</h4>
      <span class="badge">${escapeHtml(statusBadgeText)}</span>
    </div>
    ${perkHtml}
    ${actionParts.length > 0 ? `<div class="marque-actions">${actionParts.join('')}</div>` : ''}
  `;
}

function renderTownTab(me: SerializedShip, port: PortDef | null): void {
  portBuildingList.innerHTML = '';
  hearRumorBtn.disabled = !port;
  npcHeader.innerHTML = '';
  npcGreeting.textContent = '';
  npcLore.textContent = '';
  npcChoices.innerHTML = '';

  // Phase 16 (v1.6): Port Guild Investment card at top of Town tab
  if (port && !port.isDiscoveryOnly) {
    const investLv = Math.max(
      0,
      Math.min(MAX_PORT_INVEST_LEVEL, me.portInvestments?.[port.id] ?? 0),
    );
    const totalLv = getTotalInvestLevels(me.portInvestments);
    const isPatron = investLv >= MAX_PORT_INVEST_LEVEL;
    const nextCost = getNextPortInvestCost(investLv);
    const buyDiscPct = Math.round(investLv * PORT_INVEST_BUY_DISCOUNT_PER_LV * 100);
    const sellBonusPct = Math.round(investLv * PORT_INVEST_SELL_BONUS_PER_LV * 100);
    const dividendPerMin = totalLv * PORT_INVEST_DIVIDEND_PER_LV;

    portInvestCard.classList.remove('hidden');
    portInvestCard.classList.toggle('is-patron', isPatron);

    let starsHtml = '';
    for (let i = 0; i < MAX_PORT_INVEST_LEVEL; i++) {
      const lit = i < investLv;
      starsHtml += `<span class="${lit ? 'star-on' : 'star-off'}">${lit ? '★' : '☆'}</span>`;
    }

    const actionsHtml =
      isPatron || nextCost === null
        ? `<span class="invest-patron-badge">${escapeHtml(t(currentLang, 'investPatronBadge'))}</span>`
        : `<button id="btn-invest-port" class="btn btn-primary btn-sm" type="button" ${
            me.treasuryGold < nextCost ? 'disabled' : ''
          }>${escapeHtml(t(currentLang, 'investBtn'))} (${nextCost} ${escapeHtml(
            t(currentLang, 'unit_tael'),
          )})</button>`;

    portInvestCard.innerHTML = `
      <div class="invest-head">
        <div>
          <div class="invest-title">${escapeHtml(t(currentLang, 'investTitle'))} · Lv ${investLv} / ${MAX_PORT_INVEST_LEVEL}</div>
          <p class="invest-subtitle">${escapeHtml(t(currentLang, 'investSubtitle'))}</p>
        </div>
        <div class="invest-stars" aria-label="Lv ${investLv} / ${MAX_PORT_INVEST_LEVEL}">${starsHtml}</div>
      </div>
      <div class="invest-metrics">
        <div><span>${escapeHtml(t(currentLang, 'investBuyDisc'))}</span><strong>-${buyDiscPct}%</strong></div>
        <div><span>${escapeHtml(t(currentLang, 'investSellBonus'))}</span><strong>+${sellBonusPct}%</strong></div>
        <div><span>${escapeHtml(t(currentLang, 'investDividendRate'))}</span><strong>+${dividendPerMin} ${escapeHtml(
          t(currentLang, 'investPerMin'),
        )}</strong></div>
      </div>
      <div class="invest-actions">${actionsHtml}</div>
    `;

    const investBtn = portInvestCard.querySelector<HTMLButtonElement>('#btn-invest-port');
    investBtn?.addEventListener('click', () => {
      audio.unlock();
      void sendPortAction({ action: 'invest_port' });
      audio.playInvestChime();
      triggerHaptic(18);
    });
  } else {
    portInvestCard.classList.add('hidden');
    portInvestCard.classList.remove('is-patron');
    portInvestCard.innerHTML = '';
  }

  // Phase 24 (v2.4): Port Fortifications & Siege Card right below .invest-card
  const fort =
    port && !port.isDiscoveryOnly
      ? lastSnapshot?.portForts?.find((f) => f.portId === port.id) ?? null
      : null;
  if (port && fort) {
    const fortHp = Math.max(0, Math.ceil(fort.fortHp));
    const maxFortHp = Math.max(1, fort.maxFortHp);
    const hpPct = Math.max(0, Math.min(100, (fort.fortHp / maxFortHp) * 100));
    const isOccupied = Boolean(fort.occupiedByShipId);
    const isOccupiedByMe = fort.occupiedByShipId === me.id;
    const hostileSec = Math.max(0, Math.ceil(me.hostilePorts?.[port.id] ?? 0));
    const isHostile = !isOccupied && hostileSec > 0;

    portSiegeCard.classList.remove('hidden');
    portSiegeCard.classList.toggle('is-occupied', isOccupied);
    portSiegeCard.classList.toggle('is-hostile', isHostile);

    let statusBadgeText: string;
    if (isOccupied) {
      const rem = Math.max(0, Math.ceil(fort.occupyRemainingSec));
      const mins = Math.floor(rem / 60);
      const secs = String(rem % 60).padStart(2, '0');
      statusBadgeText = `${t(currentLang, 'portSiegeOccupiedBy')}${fort.occupiedByName ?? ''} (${mins}:${secs})`;
    } else if (isHostile) {
      statusBadgeText = `🔥 ${lt('港口敵對交戰中', '港口敌对交战中', 'Hostile Siege')} (${hostileSec}s)`;
    } else {
      statusBadgeText = t(currentLang, 'portSiegePeaceful');
    }

    const bodyHtml = isOccupiedByMe
      ? `<p class="port-siege-perks">${escapeHtml(t(currentLang, 'portSiegePerks'))}</p>`
      : `<div class="port-siege-actions"><button id="btn-bombard-port" class="btn btn-sm btn-danger port-siege-bombard-btn" type="button">${escapeHtml(
          t(currentLang, 'portSiegeBombardBtn'),
        )}</button></div>`;

    portSiegeCard.innerHTML = `
      <div class="port-siege-head">
        <h4 class="port-siege-title">${escapeHtml(t(currentLang, 'portSiegeTitle'))}</h4>
        <span class="port-siege-badge">${escapeHtml(statusBadgeText)}</span>
      </div>
      <div class="port-siege-hp-bar">
        <div class="port-siege-hp-fill" style="width:${hpPct.toFixed(1)}%"></div>
        <span class="port-siege-hp-text">${fortHp} / ${maxFortHp}</span>
      </div>
      ${bodyHtml}
    `;

    const bombardBtn = portSiegeCard.querySelector<HTMLButtonElement>('#btn-bombard-port');
    bombardBtn?.addEventListener('click', () => {
      audio.unlock();
      audio.playCannon(1.0, 'fire');
      triggerHaptic(22);
      void sendPortAction({ action: 'bombard_port', portId: port.id });
    });
  } else {
    portSiegeCard.classList.add('hidden');
    portSiegeCard.classList.remove('is-occupied', 'is-hostile');
    portSiegeCard.innerHTML = '';
  }

  // Phase 25 (v2.5): Port Support & Kingdom Diplomacy Card right below .port-siege-card
  if (port && !port.isDiscoveryOnly) {
    const portVal = Math.max(-100, Math.min(100, Math.round(me.portAffinity?.[port.id] ?? 0)));
    const portTier = getAffinityTier(portVal);
    const portPct = Math.round(((portVal + 100) / 200) * 100);
    const portTierClass =
      portTier.id === 'hostile' || portTier.id === 'cold'
        ? 'is-hostile'
        : portTier.id === 'allied' || portTier.id === 'friendly'
          ? 'is-allied'
          : 'is-neutral';

    const kVal = Math.max(-100, Math.min(100, Math.round(me.kingdomAffinity?.[port.kingdom] ?? 0)));
    const kTier = getAffinityTier(kVal);
    const kPct = Math.round(((kVal + 100) / 200) * 100);
    const kTierClass =
      kTier.id === 'hostile' || kTier.id === 'cold'
        ? 'is-hostile'
        : kTier.id === 'allied' || kTier.id === 'friendly'
          ? 'is-allied'
          : 'is-neutral';

    portAffinityCard.classList.remove('hidden');
    portAffinityCard.classList.toggle(
      'is-hostile',
      portTierClass === 'is-hostile' || kTierClass === 'is-hostile',
    );
    portAffinityCard.classList.toggle(
      'is-allied',
      portTierClass === 'is-allied' && kTierClass !== 'is-hostile',
    );

    const fmtSigned = (v: number): string => (v > 0 ? `+${v}` : String(v));

    portAffinityCard.innerHTML = `
      <div class="affinity-head">
        <h4 class="affinity-title">${escapeHtml(t(currentLang, 'affinityTitle'))}</h4>
        <div class="affinity-actions">
          <button id="btn-donate-port" class="btn btn-xs btn-secondary affinity-donate-btn" type="button" ${
            me.treasuryGold < PORT_DONATE_COST ? 'disabled' : ''
          }>${escapeHtml(t(currentLang, 'affinityDonatePortBtn'))}</button>
        </div>
      </div>
      <div class="affinity-meters">
        <div class="affinity-meter-row ${portTierClass}">
          <div class="affinity-meter-head">
            <span class="affinity-meter-label">${escapeHtml(t(currentLang, 'affinityPortLabel'))}</span>
            <span class="affinity-meter-val">${fmtSigned(portVal)} <span class="affinity-tier-badge ${portTierClass}">${escapeHtml(
              loc(portTier.label, currentLang),
            )}</span></span>
          </div>
          <div class="affinity-bar">
            <div class="affinity-bar-fill ${portTierClass}" style="width:${portPct}%"></div>
          </div>
        </div>
        <div class="affinity-meter-row ${kTierClass}">
          <div class="affinity-meter-head">
            <span class="affinity-meter-label">${escapeHtml(
              t(currentLang, 'affinityKingdomLabel'),
            )} · ${escapeHtml(loc(KINGDOM_NAMES[port.kingdom], currentLang))}</span>
            <span class="affinity-meter-val">${fmtSigned(kVal)} <span class="affinity-tier-badge ${kTierClass}">${escapeHtml(
              loc(kTier.label, currentLang),
            )}</span></span>
          </div>
          <div class="affinity-bar">
            <div class="affinity-bar-fill ${kTierClass}" style="width:${kPct}%"></div>
          </div>
        </div>
      </div>
    `;

    const donatePortBtn = portAffinityCard.querySelector<HTMLButtonElement>('#btn-donate-port');
    donatePortBtn?.addEventListener('click', () => {
      audio.unlock();
      void sendPortAction({ action: 'donate_port', portId: port.id });
      audio.playInvestChime();
      triggerHaptic(14);
    });
  } else {
    portAffinityCard.classList.add('hidden');
    portAffinityCard.classList.remove('is-hostile', 'is-allied');
    portAffinityCard.innerHTML = '';
  }

  // Phase 25 (v2.5): Seven Sects Affinity Strip right below .affinity-card
  {
    const hostedSects = new Set<SectSkillId>();
    if (port) {
      for (const b of port.buildings) {
        for (const c of b.choices) {
          if (c.skillId) hostedSects.add(c.skillId);
        }
      }
    }

    const sectRowsHtml = (Object.keys(SECT_SKILLS) as SectSkillId[])
      .map((skillId) => {
        const skill = SECT_SKILLS[skillId];
        const val = Math.max(0, Math.min(100, Math.round(me.sectAffinity?.[skillId] ?? 0)));
        const tier = getSectAffinityTier(val);
        const isCurrent = hostedSects.has(skillId);
        const isMaxed = val >= 100;
        const isAllied = tier.id === 'elder' || tier.id === 'trusted';
        const rowClass = `sect-affinity-row${isCurrent ? ' is-current' : ''}${
          isMaxed ? ' is-maxed' : isAllied ? ' is-allied' : ''
        }`;
        const badgeClass = `sect-tier-badge${
          tier.id === 'elder' ? ' is-maxed' : tier.id === 'trusted' ? ' is-allied' : ''
        }`;
        const disabled = !port || me.treasuryGold < SECT_DONATE_COST || val >= 100;
        return `
          <div class="${rowClass}">
            <div class="sect-affinity-name">
              <span style="color:${skill.color}">●</span>
              <span>${escapeHtml(loc(skill.sectName, currentLang))} · ${escapeHtml(
                loc(skill.name, currentLang),
              )}</span>
            </div>
            <div class="sect-affinity-progress">
              <div class="sect-affinity-bar">
                <div class="sect-affinity-bar-fill" style="width:${val}%"></div>
              </div>
            </div>
            <div class="sect-affinity-meta">
              <span class="${badgeClass}">${val} / 100 · ${escapeHtml(
                loc(tier.label, currentLang),
              )}</span>
              <button class="sect-donate-btn" type="button" data-donate-sect="${skillId}" ${
                disabled ? 'disabled' : ''
              }>${escapeHtml(t(currentLang, 'sectDonateBtn'))}</button>
            </div>
          </div>
        `;
      })
      .join('');

    sectAffinityStrip.classList.remove('hidden');
    sectAffinityStrip.innerHTML = `
      <div class="sect-affinity-head">
        <h4 class="sect-affinity-title">${escapeHtml(t(currentLang, 'sectAffinityTitle'))}</h4>
      </div>
      <p class="sect-perk-hint">${escapeHtml(t(currentLang, 'sectPerkHint'))}</p>
      <div class="sect-affinity-list">${sectRowsHtml}</div>
    `;

    sectAffinityStrip
      .querySelectorAll<HTMLButtonElement>('[data-donate-sect]')
      .forEach((btn) => {
        btn.addEventListener('click', () => {
          const skillId = btn.dataset.donateSect as SectSkillId | undefined;
          if (!skillId) return;
          audio.unlock();
          void sendPortAction({ action: 'donate_sect', skillId });
          audio.playInvestChime();
          triggerHaptic(14);
        });
      });
  }

  // Phase 36 (v3.6): Four-Kingdom Letters of Marque Card
  renderMarqueSection(me, port);

  if (lastNpcResult) {
    npcResultBox.classList.remove('hidden');
    npcResultBox.textContent = lastNpcResult.text;
    npcResultBox.style.background = lastNpcResult.ok
      ? 'rgba(52, 211, 153, 0.18)'
      : 'rgba(200, 62, 50, 0.22)';
    npcResultBox.style.borderColor = lastNpcResult.ok
      ? 'rgba(52, 211, 153, 0.55)'
      : 'rgba(239, 68, 68, 0.65)';
    npcResultBox.style.color = lastNpcResult.ok ? '#d1fae5' : '#fecaca';
  } else {
    npcResultBox.classList.add('hidden');
  }

  if (!port || port.buildings.length === 0) {
    renderDockRequiredNotice(portBuildingList);
    npcGreeting.textContent = t(currentLang, 'town_select_building');
    npcLore.textContent = lt(
      '已習得的門派絕學仍可在此隨時檢視或切換裝備。',
      '已习得的门派绝学仍可在此随时检视或切换装备。',
      'You can still inspect or switch your learned sect arts below while at sea.',
    );
    renderLearnedSkillsBar(me);
    return;
  }

  if (!selectedBuildingId || !port.buildings.some((b) => b.id === selectedBuildingId)) {
    selectedBuildingId = port.buildings[0].id;
  }

  for (const b of port.buildings) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `building-card${b.id === selectedBuildingId ? ' active' : ''}`;

    const thumbPortrait = getBuildingNpcPortrait(b.npcName['zh-TW'], port.kingdom);
    const avatar = document.createElement('span');
    avatar.className = 'npc-portrait-frame';
    avatar.style.cssText = `width:38px;height:48px;border-radius:8px;flex:0 0 38px;border-color:${b.npcColor};`;
    avatar.innerHTML = renderPortraitImg(thumbPortrait, loc(b.npcName, currentLang));

    const meta = document.createElement('div');
    meta.style.cssText = 'min-width:0;display:flex;flex-direction:column;gap:2px;';

    const title = document.createElement('strong');
    title.style.cssText = 'font-size:13.5px;color:#fff6e3;';
    title.textContent = `${b.npcAvatar} ${loc(b.name, currentLang)}`;

    const sub = document.createElement('span');
    sub.className = 'muted small';
    sub.style.marginTop = '0';
    sub.textContent = b.sectName
      ? `${loc(b.sectName, currentLang)} · ${loc(b.npcName, currentLang)}`
      : `${loc(b.npcName, currentLang)} · ${loc(b.npcTitle, currentLang)}`;

    meta.append(title, sub);
    btn.append(avatar, meta);
    btn.addEventListener('click', () => {
      selectedBuildingId = b.id;
      lastNpcResult = null;
      renderPortModalIfDirty(true);
    });
    portBuildingList.appendChild(btn);
  }

  const building: PortBuildingDef =
    port.buildings.find((b) => b.id === selectedBuildingId) ?? port.buildings[0];

  const buildingPortrait = getBuildingNpcPortrait(building.npcName['zh-TW'], port.kingdom);
  const buildingNpcNameText = loc(building.npcName, currentLang);
  const buildingNpcTitleText = `${loc(building.name, currentLang)} · ${loc(building.npcTitle, currentLang)}`;
  const buildingBadgeText = building.sectName
    ? loc(building.sectName, currentLang)
    : loc(KINGDOM_NAMES[port.kingdom], currentLang);

  npcHeader.className = 'npc-header building-npc-header';
  const portraitBtn = createPortraitButton(buildingPortrait, {
    frameClass: 'is-building',
    alt: buildingNpcNameText,
    name: buildingNpcNameText,
    title: buildingNpcTitleText,
    badge: buildingBadgeText,
    quote: loc(building.greeting, currentLang),
  });
  portraitBtn.style.borderColor = building.npcColor;

  const info = document.createElement('div');
  info.style.cssText = 'display:flex;flex-direction:column;gap:3px;min-width:0;';
  const nameRow = document.createElement('div');
  nameRow.style.cssText = 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;';
  const npcNameEl = document.createElement('strong');
  npcNameEl.style.cssText = 'font-size:17px;font-family:var(--font-display);color:#fff6e3;';
  npcNameEl.textContent = `${building.npcAvatar} ${buildingNpcNameText}`;
  nameRow.appendChild(npcNameEl);

  if (building.sectName) {
    const sectPill = document.createElement('span');
    sectPill.className = 'res-pill';
    sectPill.style.borderColor = building.npcColor;
    sectPill.style.color = '#fff6e3';
    sectPill.textContent = loc(building.sectName, currentLang);
    nameRow.appendChild(sectPill);
  }

  const npcTitleEl = document.createElement('span');
  npcTitleEl.className = 'muted small';
  npcTitleEl.style.marginTop = '0';
  npcTitleEl.textContent = buildingNpcTitleText;

  info.append(nameRow, npcTitleEl);
  npcHeader.append(portraitBtn, info);

  npcGreeting.textContent = loc(building.greeting, currentLang);
  npcLore.textContent = loc(building.loreNote, currentLang);

  const totalCoresAvailable = me.demonCores + (me.cargoItems['demon_core_good'] ?? 0);

  for (const choice of building.choices) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'npc-choice-btn';

    const labelSpan = document.createElement('span');
    labelSpan.textContent = loc(choice.label, currentLang);

    const pillsWrap = document.createElement('span');
    pillsWrap.style.cssText = 'display:flex;gap:5px;flex-wrap:wrap;justify-content:flex-end;flex-shrink:0;';

    const addPill = (text: string, tone: 'gold' | 'jade' | 'danger' | 'muted') => {
      const p = document.createElement('span');
      p.style.cssText =
        'font-size:11px;font-weight:800;padding:2px 8px;border-radius:999px;white-space:nowrap;';
      if (tone === 'gold') {
        p.style.background = 'rgba(200,159,84,0.2)';
        p.style.border = '1px solid rgba(230,200,122,0.55)';
        p.style.color = '#e6c87a';
      } else if (tone === 'jade') {
        p.style.background = 'rgba(52,211,153,0.18)';
        p.style.border = '1px solid rgba(52,211,153,0.6)';
        p.style.color = '#6ee7b7';
      } else if (tone === 'danger') {
        p.style.background = 'rgba(200,62,50,0.24)';
        p.style.border = '1px solid rgba(239,68,68,0.55)';
        p.style.color = '#fca5a5';
      } else {
        p.style.background = 'rgba(167,184,198,0.12)';
        p.style.border = '1px solid rgba(167,184,198,0.35)';
        p.style.color = '#a7b8c6';
      }
      p.textContent = text;
      pillsWrap.appendChild(p);
    };

    const visitKey = `${port.id}:${building.id}:${choice.id}`;
    const alreadyVisited = me.visitedEvents.includes(visitKey);
    const costGold = choice.costGold ?? 0;

    if (choice.effect === 'learn_skill' && choice.skillId) {
      const skill = SECT_SKILLS[choice.skillId];
      const alreadyLearned = me.learnedSkills.includes(choice.skillId);
      if (alreadyLearned) {
        addPill(t(currentLang, 'skill_learned'), 'jade');
        btn.disabled = true;
      } else {
        if (skill) {
          addPill(lt(`習得${loc(skill.name, 'zh-TW')}`, `习得${loc(skill.name, 'zh-CN')}`, `Learn ${skill.name.en}`), 'gold');
        }
        if (costGold > 0) {
          addPill(`-${formatTael(costGold)}`, me.treasuryGold < costGold ? 'danger' : 'muted');
          if (me.treasuryGold < costGold) btn.disabled = true;
        }
      }
    } else if (choice.effect === 'exchange_core') {
      addPill(lt('需寒北妖核 ×1', '需寒北妖核 ×1', 'Req. Demon Core ×1'), totalCoresAvailable > 0 ? 'gold' : 'danger');
      if (choice.rewardGold) addPill(`+${formatTael(choice.rewardGold)}`, 'jade');
      if (totalCoresAvailable <= 0) btn.disabled = true;
    } else if (choice.effect === 'heal_blessing') {
      if (costGold > 0) {
        addPill(`-${formatTael(costGold)}`, me.treasuryGold < costGold ? 'danger' : 'muted');
        if (me.treasuryGold < costGold) btn.disabled = true;
      }
      addPill(lt('全滿修復・順風', '全满修复・顺风', 'Full Repair + Gale'), 'jade');
    } else if (choice.effect === 'intel_gold') {
      if (alreadyVisited) {
        addPill(t(currentLang, 'choice_visited'), 'muted');
      } else {
        if (choice.rewardGold) addPill(`+${formatTael(choice.rewardGold)}`, 'jade');
        if (choice.rewardRenown) addPill(`+${choice.rewardRenown} ${t(currentLang, 'hud_renown')}`, 'gold');
      }
    } else if (choice.effect === 'lore') {
      if (alreadyVisited) {
        addPill(t(currentLang, 'choice_visited'), 'muted');
      } else if (choice.rewardRenown) {
        addPill(`+${choice.rewardRenown} ${t(currentLang, 'hud_renown')}`, 'gold');
      }
    } else if (choice.effect === 'wager') {
      if (costGold > 0) {
        addPill(`-${formatTael(costGold)}`, me.treasuryGold < costGold ? 'danger' : 'muted');
        if (me.treasuryGold < costGold) btn.disabled = true;
      }
      if (choice.rewardGold) {
        addPill(lt(`勝 +${formatTael(choice.rewardGold)}`, `胜 +${formatTael(choice.rewardGold)}`, `Win +${formatTael(choice.rewardGold)}`), 'gold');
      }
    }

    btn.append(labelSpan, pillsWrap);
    btn.addEventListener('click', () => {
      void sendPortAction({
        action: 'interact_npc',
        buildingId: building.id,
        choiceId: choice.id,
      });
    });
    npcChoices.appendChild(btn);
  }

  renderLearnedSkillsBar(me);
}

function renderConvoySection(me: SerializedShip, port: PortDef | null): void {
  const active = me.activeTradeRoutes ?? [];
  const busyEnvoyIds = new Set<string>(
    active.map((r) => r.officerId).filter((oid): oid is OfficerId => Boolean(oid)),
  );
  const recruited = me.recruitedOfficers ?? [];
  const taelUnit = t(currentLang, 'unit_tael');
  const coreUnit = t(currentLang, 'hud_demon_cores');

  const cardsHtml = TRADE_ROUTES.map((route) => {
    const running = active.find((r) => r.routeId === route.id);
    const routeName = escapeHtml(loc(route.name, currentLang));
    const routeDesc = escapeHtml(loc(route.desc, currentLang));
    const fromPort = PORT_BY_ID[route.fromPortId];
    const toPort = PORT_BY_ID[route.toPortId];
    const routeLane =
      fromPort && toPort
        ? `${escapeHtml(loc(fromPort.name, currentLang))} ⇄ ${escapeHtml(loc(toPort.name, currentLang))}`
        : '';

    if (running) {
      const pct = Math.max(
        0,
        Math.min(
          100,
          Math.round(((running.totalSec - running.remainingSec) / Math.max(1, running.totalSec)) * 100),
        ),
      );
      const envoyOff = running.officerId ? OFFICER_DEFS[running.officerId] : undefined;
      const envoyLabel = envoyOff
        ? `${envoyOff.icon} ${escapeHtml(loc(envoyOff.name, currentLang))}`
        : escapeHtml(t(currentLang, 'convoyEnvoyNone'));
      const coreTag =
        route.rewardDemonCores > 0 ? ` · +${route.rewardDemonCores} ${escapeHtml(coreUnit)}` : '';

      return `
        <article class="convoy-card is-running">
          <div class="convoy-card-head">
            <h4 class="convoy-card-title">${routeName}</h4>
            <span class="convoy-profit-pill">⏳ ${escapeHtml(t(currentLang, 'convoyRunningLabel'))} · ${escapeHtml(
              formatCountdownMinSec(running.remainingSec),
            )}</span>
          </div>
          <p class="muted small" style="margin:0;">${routeDesc}</p>
          <div class="convoy-card-meta">
            <span class="muted small" style="margin:0;">${envoyLabel}</span>
            <span class="convoy-profit-pill">💰 +${running.expectedSilver} ${escapeHtml(taelUnit)}${coreTag}</span>
          </div>
          <div class="convoy-progress-bar" aria-label="${pct}%">
            <div class="convoy-progress-fill" style="width:${pct}%"></div>
          </div>
        </article>
      `;
    }

    let chosenOfficerId = selectedConvoyEnvoy[route.id] ?? '';
    if (chosenOfficerId && (busyEnvoyIds.has(chosenOfficerId) || !recruited.includes(chosenOfficerId))) {
      chosenOfficerId = '';
      selectedConvoyEnvoy[route.id] = '';
    }

    const availableOfficers = recruited
      .filter((oid) => !busyEnvoyIds.has(oid))
      .map((oid) => OFFICER_DEFS[oid])
      .filter((off): off is NonNullable<typeof off> => Boolean(off));

    const optionsHtml = [
      `<option value="">${escapeHtml(t(currentLang, 'convoyEnvoyNone'))}</option>`,
      ...availableOfficers.map((off) => {
        const stars = Math.max(1, Math.min(MAX_OFFICER_STARS, Math.floor(me.officerStars?.[off.id] ?? 1)));
        const sel = off.id === chosenOfficerId ? ' selected' : '';
        return `<option value="${escapeHtml(off.id)}"${sel}>${escapeHtml(off.icon)} ${escapeHtml(
          loc(off.name, currentLang),
        )} (★${stars})</option>`;
      }),
    ].join('');

    const expected = computeTradeRouteExpectedSilver(route, me, chosenOfficerId || null);
    const coreText =
      route.rewardDemonCores > 0
        ? ` +${route.rewardDemonCores} ${escapeHtml(lt('妖核', '妖核', 'Core'))}`
        : '';
    const profitText = lt(
      `投入 ${route.costSilver} 兩 → 返銀 ${expected} 兩 · ${route.durationSec}s`,
      `投入 ${route.costSilver} 两 → 返银 ${expected} 两 · ${route.durationSec}s`,
      `Invest ${route.costSilver} → Return ${expected} · ${route.durationSec}s`,
    );
    const canDispatch =
      Boolean(port) && active.length < MAX_ACTIVE_TRADE_ROUTES && me.treasuryGold >= route.costSilver;

    return `
      <article class="convoy-card">
        <div class="convoy-card-head">
          <h4 class="convoy-card-title">${routeName}</h4>
          ${routeLane ? `<span class="muted small" style="margin:0;">${routeLane}</span>` : ''}
        </div>
        <p class="muted small" style="margin:0;">${routeDesc}</p>
        <div class="convoy-card-meta">
          <span class="convoy-profit-pill">${escapeHtml(profitText)}${coreText}</span>
        </div>
        <select class="convoy-envoy-select" data-convoy-envoy="${escapeHtml(route.id)}">
          ${optionsHtml}
        </select>
        <div class="convoy-card-foot">
          <span class="muted small" style="margin:0;">+${route.rewardNotoriety} ${escapeHtml(
            t(currentLang, 'repLabel'),
          )} · +${route.rewardAffinity} ${escapeHtml(lt('好感', '好感', 'Affinity'))}</span>
          <button
            type="button"
            class="btn btn-sm btn-primary"
            data-convoy-dispatch="${escapeHtml(route.id)}"
            ${canDispatch ? '' : 'disabled'}
          >${escapeHtml(t(currentLang, 'convoyDispatchBtn'))} (${route.costSilver} ${escapeHtml(taelUnit)})</button>
        </div>
      </article>
    `;
  }).join('');

  convoySection.innerHTML = `
    <div class="convoy-card-head">
      <h3 class="convoy-section-title">${escapeHtml(t(currentLang, 'convoyTitle'))}</h3>
      <span class="convoy-profit-pill">${active.length} / ${MAX_ACTIVE_TRADE_ROUTES}</span>
    </div>
    <p class="convoy-section-subtitle">${escapeHtml(t(currentLang, 'convoySubtitle'))}</p>
    <div class="convoy-grid">${cardsHtml}</div>
  `;

  convoySection.querySelectorAll<HTMLSelectElement>('[data-convoy-envoy]').forEach((sel) => {
    sel.addEventListener('change', () => {
      const routeId = sel.dataset.convoyEnvoy;
      if (!routeId) return;
      selectedConvoyEnvoy[routeId] = sel.value;
      renderConvoySection(me, port);
    });
  });

  convoySection.querySelectorAll<HTMLButtonElement>('[data-convoy-dispatch]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const routeId = btn.dataset.convoyDispatch;
      if (!routeId) return;
      audio.unlock();
      void sendPortAction({
        action: 'dispatch_trade_route',
        routeId,
        officerId: selectedConvoyEnvoy[routeId] || null,
      });
      audio.playInvestChime();
      triggerHaptic(16);
    });
  });
}

function renderBankInsuranceSection(me: SerializedShip, port: PortDef | null): void {
  const taelUnit = t(currentLang, 'unit_tael');
  const bankSilver = Math.floor(me.bankSilver ?? 0);
  const hasQuartermaster = Boolean(me.officerDeck?.quartermaster);
  const rateTag = hasQuartermaster ? '+2.5%/min' : '+2%/min';
  const insRemainingMs = (me.insuranceUntil ?? 0) - Date.now();
  const isInsured = insRemainingMs > 0;
  const insStatusText = isInsured
    ? `${t(currentLang, 'insuranceActiveBadge')} (${formatCountdownMinSec(insRemainingMs / 1000)})`
    : t(currentLang, 'insuranceUninsured');
  const docked = Boolean(port);

  bankInsuranceSection.innerHTML = `
    <div class="convoy-card-head">
      <h3 class="bank-section-title">${escapeHtml(t(currentLang, 'bankSectionTitle'))}</h3>
      <span class="convoy-profit-pill">${escapeHtml(rateTag)}</span>
    </div>
    <p class="bank-section-subtitle">${escapeHtml(t(currentLang, 'bankSectionSubtitle'))}</p>
    <div class="bank-grid">
      <article class="bank-vault-card">
        <div class="convoy-card-head">
          <span class="muted small" style="margin:0;">${escapeHtml(t(currentLang, 'bankBalanceLabel'))}</span>
          <span class="convoy-profit-pill">${escapeHtml(rateTag)}</span>
        </div>
        <div class="bank-balance-value">${bankSilver.toLocaleString()} ${escapeHtml(taelUnit)}</div>
        <div class="bank-btn-row">
          <button type="button" class="btn btn-xs btn-secondary" data-bank-deposit="100" ${
            docked && me.treasuryGold >= 100 ? '' : 'disabled'
          }>${escapeHtml(t(currentLang, 'bankDeposit100'))}</button>
          <button type="button" class="btn btn-xs btn-secondary" data-bank-deposit="500" ${
            docked && me.treasuryGold >= 500 ? '' : 'disabled'
          }>${escapeHtml(t(currentLang, 'bankDeposit500'))}</button>
          <button type="button" class="btn btn-xs btn-secondary" data-bank-deposit="half" ${
            docked && me.treasuryGold >= 2 ? '' : 'disabled'
          }>${escapeHtml(t(currentLang, 'bankDepositHalf'))}</button>
          <button type="button" class="btn btn-xs btn-primary" data-bank-withdraw="100" ${
            docked && bankSilver >= 100 ? '' : 'disabled'
          }>${escapeHtml(t(currentLang, 'bankWithdraw100'))}</button>
          <button type="button" class="btn btn-xs btn-primary" data-bank-withdraw="all" ${
            docked && bankSilver > 0 ? '' : 'disabled'
          }>${escapeHtml(t(currentLang, 'bankWithdrawAll'))}</button>
        </div>
      </article>
      <article class="insurance-card${isInsured ? ' is-insured' : ''}">
        <div class="convoy-card-head">
          <h4 class="convoy-card-title">${escapeHtml(t(currentLang, 'insuranceTitle'))}</h4>
          <span class="convoy-profit-pill">${escapeHtml(insStatusText)}</span>
        </div>
        <div class="bank-btn-row">
          <button type="button" class="btn btn-sm btn-primary" data-buy-insurance="1" ${
            docked && me.treasuryGold >= 50 ? '' : 'disabled'
          }>${escapeHtml(t(currentLang, 'insuranceBuyBtn'))}</button>
        </div>
      </article>
    </div>
  `;
}

function renderMarketTab(me: SerializedShip, port: PortDef | null): void {
  marketPortSummary.innerHTML = '';
  marketGoodsList.innerHTML = '';
  renderBankInsuranceSection(me, port);
  renderConvoySection(me, port);

  const used = cargoUsedCount(me.cargoItems);
  const cargoFree = Math.max(0, me.cargoCap - used);
  const hasWealthAura = me.learnedSkills.includes('wealth_aura');

  const capEl = document.createElement('strong');
  capEl.style.color = '#e6c87a';
  capEl.textContent = t(currentLang, 'market_cargo_cap', { used, cap: me.cargoCap });
  marketPortSummary.appendChild(capEl);

  if (port) {
    const specNames = port.specialtyGoods
      .map((id) => TRADE_GOODS[id])
      .filter(Boolean)
      .map((g) => `${g.icon}${loc(g.name, currentLang)}`)
      .join('、');
    const demandNames = port.demandGoods
      .map((id) => TRADE_GOODS[id])
      .filter(Boolean)
      .map((g) => `${g.icon}${loc(g.name, currentLang)}`)
      .join('、');

    const routeInfo = document.createElement('span');
    routeInfo.className = 'muted';
    routeInfo.style.marginTop = '0';
    routeInfo.textContent = `${t(currentLang, 'market_specialty_badge')}：${specNames || '—'} ｜ ${t(
      currentLang,
      'market_demand_badge',
    )}：${demandNames || '—'}`;
    marketPortSummary.appendChild(routeInfo);
  } else {
    const hint = document.createElement('span');
    hint.className = 'muted';
    hint.style.marginTop = '0';
    hint.textContent = lt(
      '需停泊港口光環內方可買賣貨物（以下為參考目錄）。',
      '需停泊港口光环内方可买卖货物（以下为参考目录）。',
      'Dock inside a port harbor ring to buy or sell cargo.',
    );
    marketPortSummary.appendChild(hint);
  }

  if (hasWealthAura) {
    const bonus = document.createElement('div');
    bonus.style.cssText = 'width:100%;color:#6ee7b7;font-size:12px;font-weight:700;';
    bonus.textContent = t(currentLang, 'market_wealth_bonus_note');
    marketPortSummary.appendChild(bonus);
  }

  const goods = [...TRADE_GOOD_LIST].sort((a, b) => {
    const rank = (gid: string): number => {
      if (port?.specialtyGoods.includes(gid)) return 0;
      if (port?.demandGoods.includes(gid)) return 1;
      if ((me.cargoItems[gid] ?? 0) > 0) return 2;
      return 3;
    };
    return rank(a.id) - rank(b.id);
  });

  const activeBoom = lastSnapshot?.marketEvent ?? null;
  const portRep = port ? (me.kingdomRep?.[port.kingdom] ?? 0) : 0;
  const investLv = port ? (me.portInvestments?.[port.id] ?? 0) : 0;
  const officerSellBonus =
    getCombinedOfficerBonuses(me).tradeSellBonus +
    (me.activeFigureheadId ? (FIGUREHEAD_DEFS[me.activeFigureheadId]?.tradeSellBonus ?? 0) : 0);
  for (const good of goods) {
    const owned = me.cargoItems[good.id] ?? 0;
    const isSpec = port ? port.specialtyGoods.includes(good.id) : false;
    const isDemand = port ? port.demandGoods.includes(good.id) : false;
    const isBoom = Boolean(
      port && activeBoom && activeBoom.portId === port.id && activeBoom.goodIds.includes(good.id),
    );
    const buyPrice = port ? getPortBuyPrice(port, good.id, portRep, investLv) : good.basePrice;
    const sellPrice = port
      ? getPortSellPrice(port, good.id, hasWealthAura, activeBoom, portRep, officerSellBonus, investLv)
      : good.basePrice;

    const row = document.createElement('div');
    row.className = 'good-row';

    // Col 1: Good identity & tags
    const left = document.createElement('div');
    left.style.cssText = 'display:flex;align-items:flex-start;gap:10px;min-width:0;';
    const icon = document.createElement('span');
    icon.style.cssText = 'font-size:22px;line-height:1.1;flex-shrink:0;';
    icon.textContent = good.icon;

    const txt = document.createElement('div');
    txt.style.cssText = 'min-width:0;display:flex;flex-direction:column;gap:2px;';
    const titleRow = document.createElement('div');
    titleRow.style.cssText = 'display:flex;align-items:center;gap:6px;flex-wrap:wrap;';
    const nameEl = document.createElement('strong');
    nameEl.style.cssText = 'font-size:13.5px;color:#fff6e3;';
    nameEl.textContent = loc(good.name, currentLang);
    titleRow.appendChild(nameEl);

    if (isSpec) {
      const tag = document.createElement('span');
      tag.className = 'tag-specialty';
      tag.textContent = t(currentLang, 'market_specialty_badge');
      titleRow.appendChild(tag);
    } else if (isDemand) {
      const tag = document.createElement('span');
      tag.className = 'tag-demand';
      tag.textContent = t(currentLang, 'market_demand_badge');
      titleRow.appendChild(tag);
    }

    if (isBoom) {
      const boomBadge = document.createElement('span');
      boomBadge.className = 'market-boom-badge';
      boomBadge.textContent = t(currentLang, 'marketBoomTag');
      titleRow.appendChild(boomBadge);
    }

    const catTag = document.createElement('span');
    catTag.className = 'muted small';
    catTag.style.marginTop = '0';
    catTag.textContent = loc(CATEGORY_LABELS[good.category], currentLang);
    titleRow.appendChild(catTag);

    const descEl = document.createElement('span');
    descEl.className = 'muted small';
    descEl.style.marginTop = '0';
    descEl.textContent = loc(good.desc, currentLang);

    txt.append(titleRow, descEl);
    left.append(icon, txt);

    // Col 2: Prices & Hold qty
    const mid = document.createElement('div');
    mid.style.cssText = 'display:flex;flex-direction:column;gap:2px;font-size:12px;';
    mid.innerHTML =
      `<div>${escapeHtml(t(currentLang, 'market_buy_price'))}：<strong style="color:${
        isSpec ? '#e6c87a' : '#f3ead8'
      };">${escapeHtml(formatTael(buyPrice))}</strong></div>` +
      `<div>${escapeHtml(t(currentLang, 'market_sell_price'))}：<strong style="color:${
        isBoom ? '#ffe08a' : isDemand ? '#6ee7b7' : '#f3ead8'
      };">${escapeHtml(formatTael(sellPrice))}</strong></div>` +
      `<div class="muted small" style="margin-top:0;color:${owned > 0 ? '#fbbf24' : '#a7b8c6'};">${escapeHtml(
        t(currentLang, 'market_owned_qty', { qty: owned }),
      )}</div>`;

    // Col 3: Trade buttons
    const actions = document.createElement('div');
    actions.style.cssText = 'display:flex;gap:5px;flex-wrap:wrap;justify-content:flex-end;';

    const makeBtn = (
      label: string,
      cls: string,
      disabled: boolean,
      onClick: () => void,
    ) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `btn btn-sm ${cls}`;
      b.textContent = label;
      b.disabled = disabled;
      b.addEventListener('click', onClick);
      actions.appendChild(b);
    };

    makeBtn(
      t(currentLang, 'btn_buy_1'),
      'btn-gold',
      !port || cargoFree < 1 || me.treasuryGold < buyPrice,
      () => void sendPortAction({ action: 'buy_good', goodId: good.id, qty: 1 }),
    );
    makeBtn(
      t(currentLang, 'btn_buy_5'),
      'btn-gold',
      !port || cargoFree < 5 || me.treasuryGold < buyPrice * 5,
      () => void sendPortAction({ action: 'buy_good', goodId: good.id, qty: 5 }),
    );
    const maxBuy = Math.min(
      Math.max(0, me.cargoCap - me.cargoUsed),
      Math.floor(me.treasuryGold / buyPrice),
    );
    const buyMaxBtn = document.createElement('button');
    buyMaxBtn.type = 'button';
    buyMaxBtn.className = 'btn btn-xs btn-bulk';
    buyMaxBtn.textContent = t(currentLang, 'marketBuyMax');
    buyMaxBtn.disabled = !port || maxBuy <= 0;
    buyMaxBtn.addEventListener('click', () => {
      void sendPortAction({ action: 'buy_good', goodId: good.id, qty: maxBuy });
    });
    actions.appendChild(buyMaxBtn);

    makeBtn(
      t(currentLang, 'btn_sell_1'),
      'btn-secondary',
      !port || owned < 1,
      () => void sendPortAction({ action: 'sell_good', goodId: good.id, qty: 1 }),
    );
    makeBtn(
      t(currentLang, 'btn_sell_all'),
      'btn-primary',
      !port || owned < 1,
      () => void sendPortAction({ action: 'sell_good', goodId: good.id, qty: 999 }),
    );
    if (owned > 0) {
      const sellAllBtn = document.createElement('button');
      sellAllBtn.type = 'button';
      sellAllBtn.className = 'btn btn-xs btn-bulk';
      sellAllBtn.textContent = t(currentLang, 'marketSellAll');
      sellAllBtn.disabled = !port;
      sellAllBtn.addEventListener('click', () => {
        void sendPortAction({ action: 'sell_good', goodId: good.id, qty: owned });
      });
      actions.appendChild(sellAllBtn);
    }

    row.append(left, mid, actions);
    marketGoodsList.appendChild(row);
  }
}

function renderShipyardTab(me: SerializedShip, port: PortDef | null): void {
  repairCard.innerHTML = '';
  const repairInfo = document.createElement('div');
  repairInfo.style.cssText = 'display:flex;align-items:center;gap:10px;flex-wrap:wrap;';
  const repairTitle = document.createElement('strong');
  repairTitle.textContent = t(currentLang, 'shipyardRepairTitle');
  const repairHp = document.createElement('span');
  repairHp.className = 'ship-chip';
  repairHp.textContent = `${Math.ceil(me.hp)} / ${me.maxHp}`;
  repairInfo.append(repairTitle, repairHp);

  const repairBtn = document.createElement('button');
  repairBtn.type = 'button';
  repairBtn.className = 'btn btn-sm btn-primary';
  if (me.hp >= me.maxHp) {
    repairBtn.textContent = t(currentLang, 'shipyardHullFull');
    repairBtn.disabled = true;
  } else {
    const investLv = port ? (me.portInvestments?.[port.id] ?? 0) : 0;
    const free = port
      ? getKingdomRank(me.kingdomRep?.[port.kingdom] ?? 0).freeRepair ||
        investLv >= MAX_PORT_INVEST_LEVEL
      : false;
    const cost = repairHullCost(me, free);
    repairBtn.textContent = free
      ? t(currentLang, 'shipyardRepairFree')
      : t(currentLang, 'shipyardRepairBtn').replace('{cost}', String(cost));
    repairBtn.disabled = !port || me.treasuryGold < cost;
    repairBtn.addEventListener('click', () => {
      void sendPortAction({ action: 'repair_hull' });
    });
  }
  repairCard.append(repairInfo, repairBtn);

  // Phase 22 (v2.2): Custom Ship Cabins Refitting
  renderCabinsSection(me, port);

  // Phase 19 (v1.9): Legendary Bow Figureheads Forging & Mounting
  renderFigureheadsSection(me, port);

  shipyardClassList.innerHTML = '';
  upgradeList.innerHTML = '';

  const hasDrydock = port ? portHasShipyard(port.id) : false;
  if (!port || !hasDrydock) {
    const notice = document.createElement('div');
    notice.style.cssText =
      'grid-column:1 / -1;padding:10px 12px;border-radius:10px;background:rgba(200,159,84,0.14);border:1px solid rgba(230,200,122,0.45);font-size:12.5px;color:#e6c87a;';
    notice.textContent = t(currentLang, 'shipyard_no_dock');
    shipyardClassList.appendChild(notice);
  }

  const currentClassDef = SHIP_CLASSES[me.shipClass];
  const tradeInValue = Math.round(currentClassDef.cost * 0.5);
  const cargoUsed = cargoUsedCount(me.cargoItems);

  for (const classId of SHIP_CLASS_ORDER) {
    const def = SHIP_CLASSES[classId];
    const isCurrent = me.shipClass === classId;
    const netCost = Math.max(0, def.cost - tradeInValue);
    const cargoTooHeavy = cargoUsed > def.cargoCap;

    const card = document.createElement('div');
    card.className = `ship-card${isCurrent ? ' current' : ''}`;

    const top = document.createElement('div');
    top.style.cssText = 'display:flex;flex-direction:column;gap:6px;';

    const head = document.createElement('div');
    head.className = 'row-between';
    const title = document.createElement('strong');
    title.style.cssText = 'font-family:var(--font-display);font-size:16px;color:#fff6e3;';
    title.textContent = loc(def.name, currentLang);
    const badge = document.createElement('span');
    badge.className = isCurrent ? 'badge badge-harbor' : 'ship-chip';
    badge.textContent = isCurrent
      ? t(currentLang, 'ship_current')
      : `${def.masts} ${lt('桅', '桅', 'Masts')}`;
    head.append(title, badge);

    const blurb = document.createElement('p');
    blurb.className = 'muted';
    blurb.style.marginTop = '0';
    blurb.textContent = loc(def.blurb, currentLang);

    const stats = document.createElement('div');
    stats.className = 'ship-stat-badges';
    const statItems: { text: string; highlight?: boolean }[] = [
      { text: `❤️ ${def.maxHp}` },
      { text: `⚡ ${def.baseSpeed}` },
      { text: `👥 ${def.crewCap}` },
      { text: `💥 ${def.cannonsPerSide}×2` },
      { text: `📦 ${def.cargoCap}` },
      { text: `🛡️ ${Math.round(def.dmgReduction * 100)}%` },
      { text: `🏗️ ${def.cabinSlots}`, highlight: true },
    ];
    for (const st of statItems) {
      const pill = document.createElement('span');
      pill.className = `ship-stat-badge${st.highlight ? ' is-highlight' : ''}`;
      pill.textContent = st.text;
      stats.appendChild(pill);
    }

    top.append(head, blurb, stats);

    if (!isCurrent && tradeInValue > 0 && def.cost > 0) {
      const tradeNote = document.createElement('div');
      tradeNote.className = 'muted small';
      tradeNote.style.marginTop = '0';
      tradeNote.textContent = lt(
        `原艦折抵 ${formatTael(tradeInValue)}（原價 ${formatTael(def.cost)}）`,
        `原舰折抵 ${formatTael(tradeInValue)}（原价 ${formatTael(def.cost)}）`,
        `Trade-in credit: ${formatTael(tradeInValue)} (Base ${formatTael(def.cost)})`,
      );
      top.appendChild(tradeNote);
    }

    const buyBtn = document.createElement('button');
    buyBtn.type = 'button';
    buyBtn.className = `btn btn-sm btn-block ${isCurrent ? 'btn-secondary' : 'btn-gold'}`;
    if (isCurrent) {
      buyBtn.textContent = t(currentLang, 'ship_current');
      buyBtn.disabled = true;
    } else if (cargoTooHeavy) {
      buyBtn.textContent = lt(
        `貨艙超重（${cargoUsed} / ${def.cargoCap}）`,
        `货舱超重（${cargoUsed} / ${def.cargoCap}）`,
        `Cargo exceeds hold (${cargoUsed}/${def.cargoCap})`,
      );
      buyBtn.disabled = true;
    } else {
      buyBtn.textContent =
        netCost === 0
          ? t(currentLang, 'ship_free_switch')
          : t(currentLang, 'ship_purchase', { cost: netCost });
      buyBtn.disabled = !hasDrydock || me.treasuryGold < netCost;
      buyBtn.addEventListener('click', () => {
        void sendPortAction({ action: 'buy_ship', shipClass: classId as ShipClassId });
      });
    }

    card.append(top, buyBtn);
    shipyardClassList.appendChild(card);
  }

  // Permanent Hull / Cannon / Sail Upgrades (Lv.1-5)
  const canUpgrade = Boolean(port || me.inSafeHarbor);
  const upgDefs: { kind: UpgradeKind; lvl: number; descKey: string }[] = [
    { kind: 'hull', lvl: me.hullUpgrade, descKey: 'upgrade_desc_hull' },
    { kind: 'cannon', lvl: me.cannonUpgrade, descKey: 'upgrade_desc_cannon' },
    { kind: 'sail', lvl: me.sailUpgrade, descKey: 'upgrade_desc_sail' },
  ];

  for (const item of upgDefs) {
    const row = document.createElement('div');
    row.className = 'upgrade-row';

    const info = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = `${UPGRADE_LABELS[item.kind][currentLang]} · ${t(currentLang, 'upgrade_level_fmt', {
      lvl: item.lvl,
    })}`;
    const desc = document.createElement('span');
    desc.textContent = t(currentLang, item.descKey);
    info.append(title, desc);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-sm btn-primary';
    if (item.lvl >= UPGRADE_MAX_LEVEL) {
      btn.textContent = t(currentLang, 'upgrade_maxed');
      btn.disabled = true;
    } else {
      const cost = upgradeCost(item.lvl);
      btn.textContent = t(currentLang, 'upgrade_btn_fmt', { next: item.lvl + 1, cost });
      btn.disabled = !canUpgrade || me.treasuryGold < cost;
      btn.addEventListener('click', () => {
        void sendPortAction({ action: 'upgrade', upgradeKind: item.kind });
      });
    }

    row.append(info, btn);
    upgradeList.appendChild(row);
  }

  // Phase 4 & Phase 28 (v2.8): Shipyard 4-Ship Armada Escort Fleet Section (3 slots, 5 classes)
  escortSection.innerHTML = '';
  if (port && hasDrydock) {
    escortSection.classList.remove('hidden');
    const escorts = me.escorts ?? [];

    const buildEscortStatBadges = (def: EscortDef): HTMLElement => {
      const badges = document.createElement('div');
      badges.className = 'ship-stat-badges';
      const items: { text: string; highlight?: boolean }[] = [
        { text: `📦 +${def.cargoBonus} ${t(currentLang, 'hud_cargo_hold')}` },
        { text: `💥 ${lt('砲傷', '炮伤', 'DMG')} ${def.cannonDmg}` },
      ];
      if (def.range) {
        items.push({ text: `🎯 ${lt('射程', '射程', 'Range')} ${def.range}` });
      }
      if (def.speedBonus) {
        items.push({
          text: `⚡ +${Math.round(def.speedBonus * 100)}% ${lt('航速', '航速', 'Speed')}`,
          highlight: true,
        });
      }
      if (def.inflictsBurnSec) {
        items.push({
          text: `🔥 ${lt('火油燃燒彈', '火油燃烧弹', 'Fire-Shot Burn')} (${def.inflictsBurnSec}s)`,
          highlight: true,
        });
      }
      if (def.maxHpBonus || def.dmgReduction) {
        const hpPart = def.maxHpBonus ? `+${def.maxHpBonus} ${lt('耐久', '耐久', 'HP')}` : '';
        const drPart = def.dmgReduction
          ? `-${Math.round(def.dmgReduction * 100)}% ${lt('減傷', '减伤', 'DMG')}`
          : '';
        items.push({
          text: `🛡️ ${[hpPart, drPart].filter(Boolean).join(' / ')}`,
          highlight: true,
        });
      }
      for (const st of items) {
        const pill = document.createElement('span');
        pill.className = `ship-stat-badge${st.highlight ? ' is-highlight' : ''}`;
        pill.textContent = st.text;
        badges.appendChild(pill);
      }
      return badges;
    };

    const header = document.createElement('div');
    header.style.cssText = 'display:flex;flex-direction:column;gap:4px;';
    const headerRow = document.createElement('div');
    headerRow.className = 'row-between';
    headerRow.style.cssText = 'gap:8px;flex-wrap:wrap;align-items:center;';
    const title = document.createElement('h3');
    title.textContent = `${t(currentLang, 'escortSectionTitle')} (${escorts.length}/${MAX_ESCORTS})`;
    const armadaPill = document.createElement('span');
    armadaPill.className = escorts.length >= MAX_ESCORTS ? 'badge badge-harbor' : 'ship-chip';
    armadaPill.textContent = t(currentLang, 'escortArmadaSummary');
    headerRow.append(title, armadaPill);

    const hint = document.createElement('p');
    hint.className = 'muted small';
    hint.style.marginTop = '0';
    hint.textContent = `${t(currentLang, 'escortSectionHint')} ${t(currentLang, 'escortArmadaClassesHint')}`;
    header.append(headerRow, hint);
    escortSection.appendChild(header);

    // Current commissioned escort roster (all MAX_ESCORTS = 3 active slots)
    const roster = document.createElement('div');
    roster.className = 'escort-roster';
    for (let i = 0; i < MAX_ESCORTS; i++) {
      const kind = escorts[i];
      const def = kind ? ESCORT_DEFS[kind] : undefined;
      const card = document.createElement('div');

      if (def) {
        card.className = 'escort-card active';

        const top = document.createElement('div');
        top.style.cssText = 'display:flex;flex-direction:column;gap:5px;';
        const head = document.createElement('div');
        head.className = 'row-between';
        const nameEl = document.createElement('strong');
        nameEl.style.cssText = 'font-size:14px;color:#fff6e3;';
        nameEl.textContent = `⚓ ${loc(def.name, currentLang)}`;
        const slotBadge = document.createElement('span');
        slotBadge.className = 'badge badge-harbor';
        slotBadge.textContent = t(currentLang, 'escortSlotFmt', { slot: i + 1 });
        head.append(nameEl, slotBadge);

        top.append(head, buildEscortStatBadges(def));

        const dismissBtn = document.createElement('button');
        dismissBtn.type = 'button';
        dismissBtn.className = 'btn btn-sm btn-secondary';
        dismissBtn.textContent = t(currentLang, 'escortDismissBtn');
        dismissBtn.addEventListener('click', () => {
          void sendPortAction({ action: 'dismiss_escort', escortIndex: i });
        });

        card.append(top, dismissBtn);
      } else {
        card.className = 'escort-card';
        card.style.borderStyle = 'dashed';
        card.style.opacity = '0.78';

        const head = document.createElement('div');
        head.className = 'row-between';
        const slotTitle = document.createElement('strong');
        slotTitle.style.cssText = 'font-size:13.5px;color:#cbd5e1;';
        slotTitle.textContent = `⚓ ${t(currentLang, 'escortSlotFmt', { slot: i + 1 })}`;
        const openBadge = document.createElement('span');
        openBadge.className = 'ship-chip';
        openBadge.textContent = lt('空缺', '空缺', 'Open');
        head.append(slotTitle, openBadge);

        const emptyNote = document.createElement('p');
        emptyNote.className = 'muted small';
        emptyNote.style.marginTop = '0';
        emptyNote.textContent = escorts.length === 0 && i === 0
          ? t(currentLang, 'escortNone')
          : lt('可於下方編組任一護航副艦', '可于下方编组任一护航副舰', 'Select an escort class below to fill this slot');

        card.append(head, emptyNote);
      }

      roster.appendChild(card);
    }
    escortSection.appendChild(roster);

    // Commissionable escort cards (all 5 escort classes)
    const grid = document.createElement('div');
    grid.className = 'escort-grid';
    for (const def of ESCORT_LIST) {
      const card = document.createElement('div');
      card.className = 'escort-card';

      const top = document.createElement('div');
      top.style.cssText = 'display:flex;flex-direction:column;gap:5px;';

      const head = document.createElement('div');
      head.className = 'row-between';
      const nameEl = document.createElement('strong');
      nameEl.style.cssText = 'font-family:var(--font-display);font-size:15px;color:#fff6e3;';
      nameEl.textContent = loc(def.name, currentLang);
      const costBadge = document.createElement('span');
      costBadge.className = 'ship-chip';
      costBadge.textContent = `${def.cost} ${t(currentLang, 'unit_tael')}`;
      head.append(nameEl, costBadge);

      const desc = document.createElement('p');
      desc.className = 'muted small';
      desc.style.marginTop = '0';
      desc.textContent = loc(def.desc, currentLang);

      top.append(head, desc, buildEscortStatBadges(def));

      const buyBtn = document.createElement('button');
      buyBtn.type = 'button';
      buyBtn.className = 'btn btn-sm btn-gold btn-block';
      buyBtn.textContent = t(currentLang, 'escortBuyBtn');
      const isFull = escorts.length >= MAX_ESCORTS;
      buyBtn.disabled = isFull || me.treasuryGold < def.cost;
      if (isFull) {
        buyBtn.title = t(currentLang, 'escortFull');
      }
      buyBtn.addEventListener('click', () => {
        void sendPortAction({ action: 'buy_escort', escortKind: def.id });
      });

      card.append(top, buyBtn);
      grid.appendChild(card);
    }
    escortSection.appendChild(grid);
  } else {
    escortSection.classList.add('hidden');
  }
}

function renderCabinsSection(me: SerializedShip, port: PortDef | null): void {
  const cls = SHIP_CLASSES[me.shipClass];
  const maxSlots = Math.max(1, cls.cabinSlots);
  selectedCabinSlot = Math.max(0, Math.min(selectedCabinSlot, maxSlots - 1));
  const installed = (me.shipCabins ?? []).slice(0, maxSlots);
  const installedCount = installed.filter(Boolean).length;

  cabinsSection.innerHTML = '';

  const header = document.createElement('div');
  header.className = 'row-between';
  header.style.cssText = 'align-items:flex-start;gap:8px;flex-wrap:wrap;';

  const titleWrap = document.createElement('div');
  titleWrap.style.cssText = 'display:flex;flex-direction:column;gap:4px;';
  const h3 = document.createElement('h3');
  h3.className = 'cabins-section-title';
  h3.textContent = t(currentLang, 'cabinsTitle');
  const subtitle = document.createElement('p');
  subtitle.className = 'cabins-section-subtitle';
  subtitle.textContent = t(currentLang, 'cabinsSubtitle');
  titleWrap.append(h3, subtitle);

  const counterBadge = document.createElement('span');
  counterBadge.className = installedCount === maxSlots ? 'badge badge-harbor' : 'ship-chip';
  counterBadge.textContent = `${installedCount} / ${maxSlots}`;

  header.append(titleWrap, counterBadge);
  cabinsSection.appendChild(header);

  const slotsStrip = document.createElement('div');
  slotsStrip.className = 'cabin-slots-strip';

  for (let idx = 0; idx < maxSlots; idx++) {
    const cabinId = installed[idx];
    const cabinDef = cabinId ? CABIN_DEFS[cabinId] : undefined;
    const isSelected = idx === selectedCabinSlot;

    const slotCard = document.createElement('div');
    slotCard.setAttribute('role', 'button');
    slotCard.tabIndex = 0;
    slotCard.className = `cabin-slot-card ${cabinDef ? 'is-filled' : 'is-empty'}${
      isSelected ? ' is-selected' : ''
    }`;
    slotCard.dataset.cabinSlot = String(idx);

    const slotLabel = document.createElement('span');
    slotLabel.className = 'cabin-slot-label';
    slotLabel.textContent = `${t(currentLang, 'cabinSlotLabel')} ${idx + 1}`;

    const slotName = document.createElement('div');
    slotName.className = 'cabin-slot-name';
    slotName.textContent = cabinDef
      ? `${cabinDef.icon} ${loc(cabinDef.name, currentLang)}`
      : t(currentLang, 'cabinEmpty');

    slotCard.append(slotLabel, slotName);

    if (cabinDef) {
      const slotPerk = document.createElement('div');
      slotPerk.className = 'cabin-slot-perk';
      slotPerk.textContent = loc(cabinDef.perkLabel, currentLang);
      slotCard.appendChild(slotPerk);

      const assignedOfficerId = me.cabinOfficers?.[idx] ?? null;
      if (assignedOfficerId) {
        const stars = Math.max(1, Math.min(3, me.officerStars?.[assignedOfficerId] ?? 1));
        const synergyPct = Math.round((0.5 + (stars - 1) * 0.15) * 100);
        const synergyBadge = document.createElement('span');
        synergyBadge.className = 'cabin-synergy-badge';
        synergyBadge.textContent = `+${synergyPct}%`;
        slotCard.appendChild(synergyBadge);
      }

      const sel = document.createElement('select');
      sel.className = 'cabin-officer-select';
      sel.dataset.cabinOfficerSelect = String(idx);
      sel.setAttribute('aria-label', t(currentLang, 'cabinOfficerLabel'));

      const emptyOpt = document.createElement('option');
      emptyOpt.value = '';
      emptyOpt.textContent = t(currentLang, 'cabinOfficerEmpty');
      sel.appendChild(emptyOpt);

      for (const oid of me.recruitedOfficers ?? []) {
        const off = OFFICER_DEFS[oid];
        if (!off) continue;
        const mp = getOfficerMartialProfile(off);
        const st = Math.max(1, Math.min(3, me.officerStars?.[oid] ?? 1));
        const opt = document.createElement('option');
        opt.value = oid;
        opt.textContent = `${off.icon} ${loc(off.name, currentLang)} (⚔️${mp.martialPower} · ★${st})`;
        if (oid === assignedOfficerId) {
          opt.selected = true;
        }
        sel.appendChild(opt);
      }
      sel.value = assignedOfficerId ?? '';

      sel.addEventListener('click', (e) => {
        e.stopPropagation();
      });
      sel.addEventListener('mousedown', (e) => {
        e.stopPropagation();
      });
      sel.addEventListener('keydown', (e) => {
        e.stopPropagation();
      });
      sel.addEventListener('change', () => {
        audio.unlock();
        void sendPortAction({
          action: 'assign_cabin_officer',
          cabinSlotIndex: idx,
          officerId: sel.value ? sel.value : null,
        });
        audio.playOfficerRecruit();
        triggerHaptic(14);
      });

      slotCard.appendChild(sel);
    }

    const selectSlot = () => {
      selectedCabinSlot = idx;
      lastPortRenderSig = computePortRenderSig(me, port);
      renderCabinsSection(me, port);
    };
    slotCard.addEventListener('click', selectSlot);
    slotCard.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        selectSlot();
      }
    });

    slotsStrip.appendChild(slotCard);
  }
  cabinsSection.appendChild(slotsStrip);

  const catalogGrid = document.createElement('div');
  catalogGrid.className = 'cabin-catalog-grid';

  for (const cab of CABIN_LIST) {
    const isInstalledInSelected = installed[selectedCabinSlot] === cab.id;
    const countInstalled = installed.filter((id) => id === cab.id).length;

    const card = document.createElement('article');
    card.className = `cabin-module-card${isInstalledInSelected ? ' is-installed' : ''}`;

    const head = document.createElement('div');
    head.className = 'cabin-module-head';

    const titleWrapCard = document.createElement('div');
    titleWrapCard.className = 'cabin-module-title-wrap';

    const iconEl = document.createElement('span');
    iconEl.className = 'cabin-module-icon';
    iconEl.textContent = cab.icon;

    const nameEl = document.createElement('strong');
    nameEl.className = 'cabin-module-name';
    nameEl.textContent = loc(cab.name, currentLang);

    titleWrapCard.append(iconEl, nameEl);

    const costPill = document.createElement('span');
    costPill.className = countInstalled > 0 ? 'badge badge-harbor' : 'ship-chip';
    costPill.textContent = `${cab.cost} ${t(currentLang, 'unit_tael')}${
      countInstalled > 0 ? ` · ×${countInstalled}` : ''
    }`;

    head.append(titleWrapCard, costPill);

    const desc = document.createElement('p');
    desc.className = 'cabin-module-desc';
    desc.textContent = loc(cab.desc, currentLang);

    const perk = document.createElement('span');
    perk.className = 'cabin-module-perk';
    perk.textContent = loc(cab.perkLabel, currentLang);

    const foot = document.createElement('div');
    foot.className = 'cabin-module-foot';

    const installBtn = document.createElement('button');
    installBtn.type = 'button';
    installBtn.className = 'btn btn-xs btn-primary';
    installBtn.dataset.cabinInstall = cab.id;
    installBtn.disabled = !port || me.treasuryGold < cab.cost;
    installBtn.textContent = `${t(currentLang, 'cabinInstallBtn')} → ${t(
      currentLang,
      'cabinSlotLabel',
    )} ${selectedCabinSlot + 1} (${cab.cost} ${t(currentLang, 'unit_tael')})`;
    installBtn.addEventListener('click', () => {
      audio.unlock();
      void sendPortAction({
        action: 'install_cabin',
        cabinId: cab.id as CabinId,
        cabinSlotIndex: selectedCabinSlot,
      });
      audio.playInvestChime();
      triggerHaptic(16);
    });

    foot.appendChild(installBtn);
    card.append(head, desc, perk, foot);
    catalogGrid.appendChild(card);
  }

  cabinsSection.appendChild(catalogGrid);
}

function renderFigureheadsSection(me: SerializedShip, port: PortDef | null): void {
  const ownedSet = new Set<FigureheadId>(me.ownedFigureheads ?? []);
  const ownedCount = ownedSet.size;

  figureheadsSection.innerHTML = '';

  const header = document.createElement('div');
  header.className = 'row-between';
  header.style.cssText = 'align-items:flex-start;gap:8px;flex-wrap:wrap;';

  const titleWrap = document.createElement('div');
  titleWrap.style.cssText = 'display:flex;flex-direction:column;gap:4px;';
  const h3 = document.createElement('h3');
  h3.className = 'figureheads-section-title';
  h3.textContent = t(currentLang, 'figureheadsTitle');
  const subtitle = document.createElement('p');
  subtitle.className = 'figureheads-section-subtitle';
  subtitle.textContent = t(currentLang, 'figureheadsSubtitle');
  titleWrap.append(h3, subtitle);

  const counterBadge = document.createElement('span');
  counterBadge.className =
    ownedCount === FIGUREHEAD_LIST.length ? 'badge badge-harbor' : 'ship-chip';
  counterBadge.textContent = `${ownedCount} / ${FIGUREHEAD_LIST.length}`;

  header.append(titleWrap, counterBadge);
  figureheadsSection.appendChild(header);

  const grid = document.createElement('div');
  grid.className = 'figureheads-grid';

  for (const fh of FIGUREHEAD_LIST) {
    const isActive = me.activeFigureheadId === fh.id;
    const isOwned = ownedSet.has(fh.id);

    const card = document.createElement('article');
    card.className = `figurehead-card ${
      isActive ? 'is-active' : isOwned ? 'is-owned' : 'is-locked'
    }`;

    const head = document.createElement('div');
    head.className = 'figurehead-head';

    const headLeft = document.createElement('div');
    headLeft.style.cssText = 'display:flex;align-items:center;gap:10px;min-width:0;';

    const emblem = document.createElement('div');
    emblem.className = 'figurehead-emblem';
    emblem.textContent = fh.icon;

    const nameEl = document.createElement('strong');
    nameEl.style.cssText =
      'font-family:var(--font-display);font-size:14.5px;color:#fff6e3;line-height:1.25;';
    nameEl.textContent = loc(fh.name, currentLang);

    headLeft.append(emblem, nameEl);

    const costPill = document.createElement('span');
    costPill.className = 'ship-chip';
    costPill.textContent = `${fh.costSilver} ${t(currentLang, 'unit_tael')}${
      fh.costCores > 0 ? ` · ${fh.costCores} ${lt('妖核', '妖核', 'Cores')}` : ''
    }`;

    head.append(headLeft, costPill);

    const desc = document.createElement('p');
    desc.className = 'figurehead-desc';
    desc.textContent = loc(fh.desc, currentLang);

    const perk = document.createElement('span');
    perk.className = 'figurehead-perk';
    perk.textContent = loc(fh.perkLabel, currentLang);

    const foot = document.createElement('div');
    foot.className = 'figurehead-foot';

    if (isActive) {
      const badge = document.createElement('span');
      badge.className = 'badge badge-gold';
      badge.textContent = t(currentLang, 'figureheadActiveBadge');
      foot.appendChild(badge);
    } else if (isOwned) {
      const equipBtn = document.createElement('button');
      equipBtn.type = 'button';
      equipBtn.className = 'btn btn-sm btn-secondary';
      equipBtn.dataset.figureheadEquip = fh.id;
      equipBtn.disabled = !port;
      equipBtn.textContent = t(currentLang, 'figureheadEquipBtn');
      equipBtn.addEventListener('click', () => {
        audio.unlock();
        void sendPortAction({ action: 'equip_figurehead', figureheadId: fh.id });
        audio.playInvestChime();
        triggerHaptic(14);
      });
      foot.appendChild(equipBtn);
    } else {
      const buyBtn = document.createElement('button');
      buyBtn.type = 'button';
      buyBtn.className = 'btn btn-sm btn-primary';
      buyBtn.dataset.figureheadBuy = fh.id;
      buyBtn.disabled =
        !port || me.treasuryGold < fh.costSilver || me.demonCores < fh.costCores;
      buyBtn.textContent = t(currentLang, 'figureheadForgeBtn');
      buyBtn.addEventListener('click', () => {
        audio.unlock();
        void sendPortAction({ action: 'buy_figurehead', figureheadId: fh.id });
        audio.playOfficerRecruit();
        triggerHaptic(22);
      });
      foot.appendChild(buyBtn);
    }

    card.append(head, desc, perk, foot);
    grid.appendChild(card);
  }

  figureheadsSection.appendChild(grid);
}

const OFFICER_RARITY_ORDER: Record<OfficerRarity, number> = {
  legendary: 0,
  super: 1,
  rare: 2,
  regular: 3,
};

const OFFICER_RARITY_LABEL_KEY: Record<OfficerRarity, string> = {
  regular: 'officerRarityRegular',
  rare: 'officerRarityRare',
  super: 'officerRaritySuper',
  legendary: 'officerRarityLegendary',
};

const OFFICER_SLOT_LABEL_KEY: Record<OfficerSlotId, string> = {
  navigator: 'officerSlotNavigator',
  gunner: 'officerSlotGunner',
  quartermaster: 'officerSlotQuartermaster',
};

const OFFICER_SLOT_ICON: Record<OfficerSlotId, string> = {
  navigator: '🧭',
  gunner: '⚔️',
  quartermaster: '⚖️',
};

function getOfficerStars(me: SerializedShip, officerId: OfficerId): number {
  const raw = Math.floor(me.officerStars?.[officerId] ?? 1);
  return Math.max(1, Math.min(MAX_OFFICER_STARS, raw));
}

function renderOfficersSection(me: SerializedShip, port: PortDef | null): void {
  const recruitedSet = new Set<OfficerId>(me.recruitedOfficers ?? []);
  const recruitedCount = recruitedSet.size;

  const assignedSlotByOfficer = new Map<OfficerId, OfficerSlotId>();
  if (me.officerDeck) {
    for (const slot of OFFICER_SLOTS) {
      const oid = me.officerDeck[slot];
      if (oid) assignedSlotByOfficer.set(oid, slot);
    }
  } else if (me.activeOfficerId) {
    assignedSlotByOfficer.set(me.activeOfficerId, 'navigator');
  }

  const hereCount = port ? OFFICER_LIST.filter((o) => o.homePortId === port.id).length : 0;
  const regCount = OFFICER_LIST.filter((o) => o.rarity === 'regular').length;
  const rareCount = OFFICER_LIST.filter((o) => o.rarity === 'rare').length;
  const superCount = OFFICER_LIST.filter((o) => o.rarity === 'super').length;
  const legCount = OFFICER_LIST.filter((o) => o.rarity === 'legendary').length;

  officersSection.innerHTML = '';

  const header = document.createElement('div');
  header.className = 'row-between';
  header.style.cssText = 'align-items:flex-start;gap:8px;flex-wrap:wrap;';

  const titleWrap = document.createElement('div');
  titleWrap.style.cssText = 'display:flex;flex-direction:column;gap:4px;';
  const h3 = document.createElement('h3');
  h3.className = 'officers-section-title';
  h3.textContent = t(currentLang, 'officersSectionTitle');
  const subtitle = document.createElement('p');
  subtitle.className = 'officers-section-subtitle';
  subtitle.textContent = t(currentLang, 'officersSectionSubtitle');
  titleWrap.append(h3, subtitle);

  const counterBadge = document.createElement('span');
  counterBadge.className =
    recruitedCount === OFFICER_LIST.length ? 'badge badge-harbor' : 'ship-chip';
  counterBadge.textContent = `${recruitedCount} / ${OFFICER_LIST.length}`;

  header.append(titleWrap, counterBadge);
  officersSection.appendChild(header);

  // Phase 21 (v2.1): 3-Slot Flagship Bridge Strip
  const bridgeHeader = document.createElement('div');
  bridgeHeader.className = 'officer-deck-slot-role';
  bridgeHeader.style.cssText = 'margin-top:4px;font-size:12.5px;';
  bridgeHeader.textContent = t(currentLang, 'officerDeckTitle');
  officersSection.appendChild(bridgeHeader);

  const deckStrip = document.createElement('div');
  deckStrip.className = 'officer-deck-strip';

  for (const slot of OFFICER_SLOTS) {
    const officerId =
      me.officerDeck?.[slot] ?? (slot === 'navigator' && !me.officerDeck ? me.activeOfficerId : null);
    const off = officerId ? OFFICER_DEFS[officerId] : undefined;

    const slotCard = document.createElement('div');
    slotCard.className = `officer-deck-slot ${off ? 'is-filled' : 'is-empty'}`;

    const roleEl = document.createElement('div');
    roleEl.className = 'officer-deck-slot-role';
    roleEl.textContent = t(currentLang, OFFICER_SLOT_LABEL_KEY[slot]);
    slotCard.appendChild(roleEl);

    if (off) {
      const stars = getOfficerStars(me, off.id);
      const deckPortrait = getOfficerPortrait(off);
      const rawDeckQuote = loc(off.quote, currentLang).trim();
      const deckQuote = rawDeckQuote.startsWith('「') ? rawDeckQuote : `「${rawDeckQuote}」`;

      const deckRow = document.createElement('div');
      deckRow.style.cssText = 'display:flex;align-items:center;gap:8px;min-width:0;';

      const deckPortraitBtn = createPortraitButton(deckPortrait, {
        frameClass: `officer-deck-portrait rarity-${off.rarity}`,
        alt: loc(off.name, currentLang),
        name: loc(off.name, currentLang),
        title: `${loc(off.title, currentLang)} · ${loc(off.role, currentLang)}`,
        badge: `${t(currentLang, OFFICER_RARITY_LABEL_KEY[off.rarity])} · ${loc(
          KINGDOM_NAMES[off.kingdom],
          currentLang,
        )}`,
        quote: deckQuote,
      });

      const deckMeta = document.createElement('div');
      deckMeta.style.cssText = 'display:flex;flex-direction:column;gap:2px;min-width:0;';

      const nameEl = document.createElement('div');
      nameEl.className = 'officer-deck-slot-name';
      nameEl.textContent = `${off.icon} ${loc(off.name, currentLang)}`;

      const starsEl = document.createElement('div');
      starsEl.className = 'officer-stars-row';
      starsEl.textContent = '★'.repeat(stars);

      deckMeta.append(nameEl, starsEl);
      deckRow.append(deckPortraitBtn, deckMeta);

      const perkEl = document.createElement('span');
      perkEl.className = 'officer-perk-pill';
      perkEl.style.cssText = 'font-size:11px;padding:2px 7px;';
      perkEl.textContent = loc(off.perkLabel, currentLang);

      const unassignBtn = document.createElement('button');
      unassignBtn.type = 'button';
      unassignBtn.className = 'officer-deck-unassign';
      unassignBtn.dataset.officerUnassign = slot;
      unassignBtn.textContent = t(currentLang, 'officerUnassignBtn');
      unassignBtn.addEventListener('click', () => {
        audio.unlock();
        void sendPortAction({ action: 'assign_officer', officerId: null, officerSlot: slot });
        triggerHaptic(10);
      });

      slotCard.append(deckRow, perkEl, unassignBtn);
    } else {
      const emptyName = document.createElement('div');
      emptyName.className = 'officer-deck-slot-name';
      emptyName.textContent = t(currentLang, 'officerSlotEmpty');
      slotCard.appendChild(emptyName);
    }

    deckStrip.appendChild(slotCard);
  }
  officersSection.appendChild(deckStrip);

  // Filter bar with 7 filter tabs + live counts
  const filterBar = document.createElement('div');
  filterBar.className = 'officers-filter-bar';

  const filterOptions: Array<{
    id: 'here' | 'all' | OfficerRarity | 'recruited';
    label: string;
  }> = [
    { id: 'here', label: `${t(currentLang, 'officerFilterHere')} (${hereCount})` },
    { id: 'all', label: `${t(currentLang, 'officerFilterAll')} (${OFFICER_LIST.length})` },
    { id: 'regular', label: `${t(currentLang, 'officerRarityRegular')} (${regCount})` },
    { id: 'rare', label: `${t(currentLang, 'officerRarityRare')} (${rareCount})` },
    { id: 'super', label: `${t(currentLang, 'officerRaritySuper')} (${superCount})` },
    { id: 'legendary', label: `${t(currentLang, 'officerRarityLegendary')} (${legCount})` },
    { id: 'recruited', label: `${t(currentLang, 'officerFilterRecruited')} (${recruitedCount})` },
  ];

  for (const opt of filterOptions) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `officer-filter-btn${activeOfficerFilter === opt.id ? ' active' : ''}`;
    btn.dataset.officerFilter = opt.id;
    btn.textContent = opt.label;
    btn.addEventListener('click', () => {
      if (activeOfficerFilter === opt.id) return;
      activeOfficerFilter = opt.id;
      lastPortRenderSig = computePortRenderSig(me, port);
      renderOfficersSection(me, port);
    });
    filterBar.appendChild(btn);
  }
  officersSection.appendChild(filterBar);

  // Filter and sort officers: assigned on bridge first, then recruited, then rarity (legendary -> regular)
  const filteredOfficers = OFFICER_LIST.filter((off) => {
    if (activeOfficerFilter === 'here') return Boolean(port && off.homePortId === port.id);
    if (activeOfficerFilter === 'all') return true;
    if (activeOfficerFilter === 'recruited') return recruitedSet.has(off.id);
    return off.rarity === activeOfficerFilter;
  }).sort((a, b) => {
    const aActive = assignedSlotByOfficer.has(a.id) ? 0 : 1;
    const bActive = assignedSlotByOfficer.has(b.id) ? 0 : 1;
    if (aActive !== bActive) return aActive - bActive;
    const aRec = recruitedSet.has(a.id) ? 0 : 1;
    const bRec = recruitedSet.has(b.id) ? 0 : 1;
    if (aRec !== bRec) return aRec - bRec;
    return OFFICER_RARITY_ORDER[a.rarity] - OFFICER_RARITY_ORDER[b.rarity];
  });

  const grid = document.createElement('div');
  grid.className = 'officers-grid';

  if (filteredOfficers.length === 0) {
    const emptyEl = document.createElement('div');
    emptyEl.className = 'officers-empty';
    emptyEl.textContent = t(currentLang, 'officerEmptyFilter');
    grid.appendChild(emptyEl);
    officersSection.appendChild(grid);
    return;
  }

  for (const off of filteredOfficers) {
    const assignedSlot = assignedSlotByOfficer.get(off.id) ?? null;
    const isActive = assignedSlot !== null;
    const isRecruited = recruitedSet.has(off.id);
    const homePort = PORT_BY_ID[off.homePortId];
    const homePortName = homePort ? loc(homePort.name, currentLang) : off.homePortId;
    const isAtHomePort = Boolean(port && port.id === off.homePortId);
    const unlockState = off.unlockReq
      ? checkOfficerUnlock(me, off)
      : { unlocked: true, current: 1, target: 1 };

    const card = document.createElement('article');
    card.className = `officer-card rarity-${off.rarity} ${
      isActive ? 'is-active' : isRecruited ? 'is-recruited' : 'is-locked'
    }`;

    // Head: framed standing portrait + name/title + role & home port + rarity badge
    const head = document.createElement('div');
    head.className = 'officer-head';

    const headLeft = document.createElement('div');
    headLeft.style.cssText = 'display:flex;align-items:center;gap:10px;min-width:0;';

    const bond = isRecruited
      ? Math.max(0, Math.min(100, Math.floor(me.officerBonds?.[off.id] ?? 0)))
      : 0;
    const bondTier = isRecruited ? getOfficerBondTier(bond) : null;
    const rawQuote = loc(off.quote, currentLang).trim();
    const formattedQuote = rawQuote.startsWith('「') ? rawQuote : `「${rawQuote}」`;
    const offPortrait = getOfficerPortrait(off);
    const baseBadge = `${t(currentLang, OFFICER_RARITY_LABEL_KEY[off.rarity])} · ${loc(
      KINGDOM_NAMES[off.kingdom],
      currentLang,
    )}`;
    const portraitBtn = createPortraitButton(offPortrait, {
      frameClass: `officer-portrait-frame rarity-${off.rarity}`,
      alt: loc(off.name, currentLang),
      name: loc(off.name, currentLang),
      title: `${loc(off.title, currentLang)} · ${loc(off.role, currentLang)}`,
      badge: bondTier
        ? `${baseBadge} · ❤️ ${loc(bondTier.label, currentLang)} (${bond}/100)`
        : baseBadge,
      quote: formattedQuote,
    });

    const identity = document.createElement('div');
    identity.style.cssText = 'min-width:0;display:flex;flex-direction:column;gap:2px;';

    const nameTitle = document.createElement('strong');
    nameTitle.style.cssText =
      'font-family:var(--font-display);font-size:14px;color:#fff6e3;line-height:1.25;';
    nameTitle.textContent = `${off.icon} ${loc(off.name, currentLang)} · ${loc(off.title, currentLang)}`;

    const meta = document.createElement('span');
    meta.className = 'small muted';
    meta.style.margin = '0';
    meta.textContent = `${loc(off.role, currentLang)} · ⚓ ${homePortName}`;

    identity.append(nameTitle, meta);
    headLeft.append(portraitBtn, identity);

    const rarityBadge = document.createElement('span');
    rarityBadge.className = `officer-rarity-badge rarity-${off.rarity}`;
    rarityBadge.textContent = t(currentLang, OFFICER_RARITY_LABEL_KEY[off.rarity]);

    head.append(headLeft, rarityBadge);

    // Quote (avoid doubled 「「...」」 brackets)
    const quote = document.createElement('p');
    quote.className = 'officer-quote';
    quote.textContent = formattedQuote;

    // Perk pill
    const perkPill = document.createElement('span');
    perkPill.className = 'officer-perk-pill';
    perkPill.textContent = loc(off.perkLabel, currentLang);

    // Phase 26: Officer Martial Power & Sect Art badge
    const mp = getOfficerMartialProfile(off);
    const martialBadge = document.createElement('div');
    martialBadge.className = 'officer-martial-badge';
    martialBadge.textContent = `⚔️ ${t(currentLang, 'officerMartialLabel')} ${mp.martialPower} · ${loc(
      mp.duelArtName,
      currentLang,
    )}`;

    // Per-card Star Rating & Multiplier row for recruited officers
    let starsRow: HTMLDivElement | null = null;
    if (isRecruited) {
      const stars = getOfficerStars(me, off.id);
      const mult = getOfficerStarMultiplier(stars);
      const multLabel = mult === 1 ? '×1.0' : `×${mult.toFixed(2)}`;

      starsRow = document.createElement('div');
      starsRow.className = 'officer-stars-row';

      const starGlyphs = document.createElement('span');
      starGlyphs.textContent =
        '★'.repeat(stars) + '☆'.repeat(Math.max(0, MAX_OFFICER_STARS - stars));

      const multBadge = document.createElement('span');
      multBadge.className = 'ship-chip';
      multBadge.style.cssText = 'margin-left:6px;font-size:10.5px;padding:1px 6px;letter-spacing:0;';
      multBadge.textContent = multLabel;

      starsRow.append(starGlyphs, multBadge);
    }

    // Phase 34 (v3.4): Officer Bond progress bar, tier pill & gift/spar controls
    let bondRow: HTMLDivElement | null = null;
    if (isRecruited && bondTier) {
      bondRow = document.createElement('div');
      bondRow.className = 'officer-bond-row';
      const perkBonusPct = Math.round((bondTier.perkMult - 1) * 100);
      const giftOrMaxHtml =
        bond < 100
          ? `<button type="button" class="btn btn-secondary btn-xs" data-officer-gift="${escapeHtml(
              off.id,
            )}" ${me.treasuryGold < OFFICER_GIFT_COST ? 'disabled' : ''}>${escapeHtml(
              t(currentLang, 'officerGiftBtn'),
            )}</button>`
          : `<span class="officer-bond-tier is-maxed">${escapeHtml(
              t(currentLang, 'officerBondMax'),
            )}</span>`;
      bondRow.innerHTML =
        `<div class="officer-bond-head">` +
        `<span class="officer-bond-pill${bond >= 100 ? ' is-maxed' : ''}">❤️ ${escapeHtml(
          t(currentLang, 'officerBondLabel'),
        )} ${bond}/100</span>` +
        `<span class="officer-bond-tier${bond >= 100 ? ' is-maxed' : ''}">${escapeHtml(
          loc(bondTier.label, currentLang),
        )}${bondTier.tier > 0 ? ` · +${perkBonusPct}%` : ''}</span>` +
        `</div>` +
        `<div class="officer-bond-bar"><div class="officer-bond-fill" style="width:${Math.min(
          100,
          bond,
        )}%"></div></div>` +
        `<div class="officer-bond-actions">` +
        giftOrMaxHtml +
        `<button type="button" class="btn btn-secondary btn-xs" data-officer-spar="${escapeHtml(
          off.id,
        )}">${escapeHtml(t(currentLang, 'officerSparBtn'))}</button>` +
        `</div>`;
    }

    // Unlock quest box for Super & Legendary officers
    let questBox: HTMLDivElement | null = null;
    if (off.unlockReq) {
      questBox = document.createElement('div');
      questBox.className = `officer-quest-box ${
        unlockState.unlocked ? 'is-cleared' : 'is-locked'
      }`;
      const clampedCurrent = Math.min(unlockState.current, unlockState.target);
      const pct = Math.max(
        0,
        Math.min(100, Math.round((clampedCurrent / Math.max(1, unlockState.target)) * 100)),
      );

      if (unlockState.unlocked) {
        const statusSpan = document.createElement('span');
        statusSpan.className = 'officer-quest-title';
        statusSpan.textContent = `${t(currentLang, 'officerQuestCleared')} · ${loc(
          off.unlockReq.label,
          currentLang,
        )}`;
        const progSpan = document.createElement('span');
        progSpan.className = 'officer-quest-progress';
        progSpan.textContent = `(${clampedCurrent}/${unlockState.target})`;
        questBox.append(statusSpan, progSpan);
      } else {
        const topRow = document.createElement('div');
        topRow.className = 'row-between';
        topRow.style.cssText = 'align-items:center;gap:6px;';

        const titleEl = document.createElement('span');
        titleEl.className = 'officer-quest-title';
        titleEl.textContent = `${t(currentLang, 'officerQuestLocked')} · ${loc(
          off.unlockReq.label,
          currentLang,
        )}`;

        const progEl = document.createElement('span');
        progEl.className = 'officer-quest-progress';
        progEl.textContent = `${clampedCurrent} / ${unlockState.target}`;

        topRow.append(titleEl, progEl);

        const bar = document.createElement('div');
        bar.className = 'officer-quest-bar';
        const barFill = document.createElement('div');
        barFill.className = 'officer-quest-bar-fill';
        barFill.style.width = `${pct}%`;
        bar.appendChild(barFill);

        questBox.append(topRow, bar);
      }
    }

    // Foot: contextual button/badge
    const foot = document.createElement('div');
    foot.className = 'officer-foot';

    if (isRecruited) {
      const stars = getOfficerStars(me, off.id);

      // 3-slot bridge assignment buttons
      const slotBtns = document.createElement('div');
      slotBtns.className = 'officer-slot-btns';
      for (const slot of OFFICER_SLOTS) {
        const slotBtn = document.createElement('button');
        slotBtn.type = 'button';
        slotBtn.className = assignedSlot === slot ? 'is-current' : '';
        slotBtn.dataset.officerAssign = off.id;
        slotBtn.dataset.officerSlot = slot;
        slotBtn.title = t(currentLang, OFFICER_SLOT_LABEL_KEY[slot]);
        slotBtn.textContent = OFFICER_SLOT_ICON[slot];
        slotBtn.addEventListener('click', () => {
          audio.unlock();
          void sendPortAction({ action: 'assign_officer', officerId: off.id, officerSlot: slot });
          audio.playOfficerRecruit();
          triggerHaptic(14);
        });
        slotBtns.appendChild(slotBtn);
      }
      foot.appendChild(slotBtns);

      // Promote button or Max Stars badge
      const cost = getOfficerPromoteCost(off, stars);
      if (cost) {
        const promoteBtn = document.createElement('button');
        promoteBtn.type = 'button';
        promoteBtn.className = 'btn btn-xs officer-promote-btn';
        promoteBtn.dataset.officerPromote = off.id;
        promoteBtn.disabled = me.treasuryGold < cost.silver || me.demonCores < cost.cores;
        promoteBtn.textContent = `${t(currentLang, 'officerPromoteBtn')} ★${stars + 1} (${cost.silver} 兩${
          cost.cores > 0 ? ` + ${cost.cores} 妖核` : ''
        })`;
        promoteBtn.addEventListener('click', () => {
          audio.unlock();
          void sendPortAction({ action: 'promote_officer', officerId: off.id });
          audio.playOfficerRecruit();
          triggerHaptic(22);
        });
        foot.appendChild(promoteBtn);
      } else {
        const maxBadge = document.createElement('span');
        maxBadge.className = 'badge badge-gold';
        maxBadge.textContent = t(currentLang, 'officerMaxStars');
        foot.appendChild(maxBadge);
      }
    } else if (isAtHomePort) {
      if (!unlockState.unlocked) {
        const lockedBtn = document.createElement('button');
        lockedBtn.type = 'button';
        lockedBtn.className = 'btn btn-sm btn-secondary';
        lockedBtn.disabled = true;
        lockedBtn.textContent = t(currentLang, 'officerNeedQuestBtn');
        foot.appendChild(lockedBtn);
      } else {
        const recruitBtn = document.createElement('button');
        recruitBtn.type = 'button';
        recruitBtn.className = 'btn btn-sm btn-primary';
        recruitBtn.dataset.officerRecruit = off.id;
        recruitBtn.disabled = me.treasuryGold < off.cost;
        recruitBtn.textContent = `${t(currentLang, 'officerRecruitBtn')} (${off.cost} 兩)`;
        recruitBtn.addEventListener('click', () => {
          audio.unlock();
          void sendPortAction({ action: 'recruit_officer', officerId: off.id });
          audio.playOfficerRecruit();
          triggerHaptic(22);
        });
        foot.appendChild(recruitBtn);
      }
    } else {
      const sailBtn = document.createElement('button');
      sailBtn.type = 'button';
      sailBtn.className = 'btn btn-sm btn-secondary';
      sailBtn.dataset.officerSail = off.homePortId;
      sailBtn.textContent = `${t(currentLang, 'officerSailToPort')}: ${homePortName}`;
      sailBtn.addEventListener('click', () => {
        closePortModal();
        startAutoSail({ kind: 'port', portId: off.homePortId });
      });
      foot.appendChild(sailBtn);
    }

    card.append(head, quote, perkPill, martialBadge);
    if (starsRow) card.appendChild(starsRow);
    if (bondRow) card.appendChild(bondRow);
    if (questBox) card.appendChild(questBox);
    card.appendChild(foot);
    grid.appendChild(card);
  }

  officersSection.appendChild(grid);
}

function renderCrewTab(me: SerializedShip, port: PortDef | null): void {
  renderOfficersSection(me, port);

  const crewCap = getShipCrewCap(me);
  crewSlotsSummary.textContent = t(currentLang, 'crew_slots_fmt', {
    used: me.crew.length,
    cap: crewCap,
  });
  crewListEl.innerHTML = '';

  const rosterFull = me.crew.length >= crewCap;

  for (const def of CREW_LIST) {
    const ownedCount = me.crew.filter((id) => id === def.id).length;
    const wrongPort = Boolean(def.onlyPortId && port?.id !== def.onlyPortId);
    const refund = Math.round(def.cost * 0.4);

    const card = document.createElement('div');
    card.className = 'crew-card';

    const top = document.createElement('div');
    top.style.cssText = 'display:flex;flex-direction:column;gap:6px;';

    const head = document.createElement('div');
    head.className = 'row-between';
    const nameEl = document.createElement('strong');
    nameEl.style.cssText = 'font-family:var(--font-display);font-size:15.5px;color:#fff6e3;';
    nameEl.textContent = loc(def.name, currentLang);
    const countBadge = document.createElement('span');
    countBadge.className = ownedCount > 0 ? 'badge badge-harbor' : 'ship-chip';
    countBadge.textContent = `${t(currentLang, 'crew_hired_badge')} ×${ownedCount}`;
    head.append(nameEl, countBadge);

    const bonus = document.createElement('span');
    bonus.className = 'tag-demand';
    bonus.style.alignSelf = 'flex-start';
    bonus.textContent = loc(def.bonusLabel, currentLang);

    const desc = document.createElement('p');
    desc.className = 'muted';
    desc.style.marginTop = '0';
    desc.textContent = loc(def.desc, currentLang);

    top.append(head, bonus, desc);

    if (def.onlyPortId) {
      const onlyBadge = document.createElement('span');
      onlyBadge.className = 'badge badge-outlaw';
      onlyBadge.style.alignSelf = 'flex-start';
      onlyBadge.textContent = t(currentLang, 'crew_blacktide_only');
      top.appendChild(onlyBadge);
    }

    const actions = document.createElement('div');
    actions.style.cssText = 'display:flex;gap:8px;';

    const hireBtn = document.createElement('button');
    hireBtn.type = 'button';
    hireBtn.className = 'btn btn-sm btn-gold';
    hireBtn.style.flex = '1';
    hireBtn.textContent = t(currentLang, 'crew_hire', { cost: def.cost });
    hireBtn.disabled = !port || wrongPort || rosterFull || me.treasuryGold < def.cost;
    hireBtn.addEventListener('click', () => {
      void sendPortAction({ action: 'hire_crew', crewId: def.id as CrewId });
    });

    const dismissBtn = document.createElement('button');
    dismissBtn.type = 'button';
    dismissBtn.className = 'btn btn-sm btn-secondary';
    dismissBtn.textContent = `${t(currentLang, 'crew_dismiss')} (+${refund})`;
    dismissBtn.disabled = !port || ownedCount <= 0;
    dismissBtn.addEventListener('click', () => {
      void sendPortAction({ action: 'dismiss_crew', crewId: def.id as CrewId });
    });

    actions.append(hireBtn, dismissBtn);
    card.append(top, actions);
    crewListEl.appendChild(card);
  }
}

function renderQuestsTab(me: SerializedShip, port: PortDef | null): void {
  bountyBoardSection.innerHTML = '';
  activeQuestBox.innerHTML = '';
  storyChainsList.innerHTML = '';
  questListEl.innerHTML = '';

  // Phase 27 (v2.7): Myriad Sea Wanted Pirate Lords Bounty Board
  const activeBounties = lastSnapshot?.wantedBounties ?? [];
  const bountyHead = document.createElement('div');
  bountyHead.className = 'bounty-board-head';
  const bountyTitleRow = document.createElement('div');
  bountyTitleRow.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;';
  const bountyTitleEl = document.createElement('h3');
  bountyTitleEl.className = 'bounty-board-title';
  bountyTitleEl.textContent = t(currentLang, 'bountyBoardTitle');
  const bountyCountBadge = document.createElement('span');
  bountyCountBadge.className = 'badge badge-outlaw';
  bountyCountBadge.textContent = `${activeBounties.length}`;
  bountyTitleRow.append(bountyTitleEl, bountyCountBadge);
  const bountySubEl = document.createElement('p');
  bountySubEl.className = 'bounty-board-subtitle';
  bountySubEl.textContent = t(currentLang, 'bountyBoardSubtitle');
  bountyHead.append(bountyTitleRow, bountySubEl);
  bountyBoardSection.appendChild(bountyHead);

  if (activeBounties.length === 0) {
    const emptyEl = document.createElement('p');
    emptyEl.className = 'muted small';
    emptyEl.style.margin = '0';
    emptyEl.textContent = lt(
      '四海暫時風平浪靜，稍候將有新的懸賞大海盜現身。',
      '四海暂时风平浪静，稍候将有新的悬赏大海盗现身。',
      'The seas are quiet for now — new Wanted Pirate Lords will emerge shortly.',
    );
    bountyBoardSection.appendChild(emptyEl);
  } else {
    const grid = document.createElement('div');
    grid.className = 'bounty-grid';
    for (const b of activeBounties) {
      const card = document.createElement('div');
      card.className = 'bounty-card';

      const hpPct = b.maxHp > 0 ? Math.max(0, Math.min(100, (b.hp / b.maxHp) * 100)) : 0;
      const coreBadge =
        b.rewardDemonCores > 0
          ? `<span class="bounty-reward-badge">🔮 +${b.rewardDemonCores} ${escapeHtml(
              lt('妖核', '妖核', 'Core'),
            )}</span>`
          : '';
      const bountyPortrait = getWantedBountyPortrait(b.bountyId);
      const bountyDef = WANTED_BOUNTY_BY_ID[b.bountyId];
      const bountyNameText = loc(b.name, currentLang);
      const bountyTitleText = loc(b.title, currentLang);
      const bountyBadgeText = `☠️ ${loc(KINGDOM_NAMES[b.kingdom], currentLang)} · ⚔️ ${b.martialPower}`;
      const bountyQuoteText = bountyDef
        ? loc(bountyDef.lore, currentLang)
        : lt(
            '四海懸賞通緝大海盜，擊沉或接舷奪旗可領取高額賞銀。',
            '四海悬赏通缉大海盗，击沉或接舷夺旗可领取高额赏银。',
            'Notorious Wanted Pirate Lord roaming the Myriad Seas. Sink or board for a hefty bounty.',
          );
      card.innerHTML = `
        <div class="bounty-card-head">
          <div class="bounty-title-group">
            <button
              type="button"
              class="npc-portrait-frame bounty-portrait-frame"
              data-portrait-open="1"
              data-p-url="${escapeHtml(bountyPortrait.url)}"
              data-p-fallback="${escapeHtml(bountyPortrait.fallbackUrl)}"
              data-p-name="${escapeHtml(bountyNameText)}"
              data-p-title="${escapeHtml(bountyTitleText)}"
              data-p-badge="${escapeHtml(bountyBadgeText)}"
              data-p-quote="${escapeHtml(bountyQuoteText)}"
              aria-label="${escapeHtml(bountyNameText)}"
            >${renderPortraitImg(bountyPortrait, bountyNameText)}</button>
            <div class="bounty-name-stack">
              <strong class="bounty-name">☠️ ${escapeHtml(bountyNameText)} · ${escapeHtml(
                bountyTitleText,
              )}</strong>
              <span class="bounty-ship-class">${escapeHtml(loc(KINGDOM_NAMES[b.kingdom], currentLang))}</span>
            </div>
          </div>
          <span class="bounty-martial-pill">⚔️ ${escapeHtml(t(currentLang, 'bountyMartialLabel'))} ${b.martialPower}</span>
        </div>
        <div class="bounty-hp-wrap">
          <div class="bounty-hp-fill" style="width:${hpPct.toFixed(1)}%"></div>
          <span class="bounty-hp-text">${Math.ceil(b.hp)} / ${b.maxHp}</span>
        </div>
        <div class="bounty-rewards">
          <span class="bounty-reward-badge">💰 +${b.rewardSilver} ${escapeHtml(t(currentLang, 'unit_tael'))}</span>
          <span class="bounty-reward-badge">🏅 +${b.rewardNotoriety} ${escapeHtml(
            lt('聲望', '声望', 'Renown'),
          )}</span>
          ${coreBadge}
        </div>
        <button type="button" class="btn btn-sm btn-danger bounty-hunt-btn" data-bounty-hunt="${escapeHtml(
          b.bountyId,
        )}">${escapeHtml(t(currentLang, 'bountyHuntBtn'))}</button>
      `;
      const huntBtn = card.querySelector<HTMLButtonElement>('[data-bounty-hunt]');
      huntBtn?.addEventListener('click', () => {
        closePortModal();
        startAutoSail({ kind: 'bounty', bountyId: b.bountyId });
      });
      grid.appendChild(card);
    }
    bountyBoardSection.appendChild(grid);
  }

  // Phase 9: Multi-Stage Canon Sect Story Chains
  storySectionTitle.textContent = t(currentLang, 'storySectionTitle');
  for (const chain of STORY_CHAINS) {
    const stage = me.storyProgress?.[chain.id] ?? 0;
    const completed = stage >= chain.chapters.length;

    const card = document.createElement('div');
    card.className = completed ? 'story-card done' : 'story-card';

    const head = document.createElement('div');
    head.className = 'story-head';

    const titleWrap = document.createElement('div');
    titleWrap.style.cssText = 'display:flex;flex-direction:column;gap:4px;min-width:0;';
    const titleEl = document.createElement('strong');
    titleEl.textContent = loc(chain.title, currentLang);
    const kingdomBadge = document.createElement('span');
    kingdomBadge.className = 'ship-chip';
    kingdomBadge.style.alignSelf = 'flex-start';
    kingdomBadge.textContent = loc(KINGDOM_NAMES[chain.kingdom], currentLang);
    titleWrap.append(titleEl, kingdomBadge);

    const chapterPill = document.createElement('span');
    chapterPill.className = completed ? 'badge badge-harbor' : 'tag-specialty';
    chapterPill.textContent = completed
      ? t(currentLang, 'storyCompleted')
      : t(currentLang, 'storyChapterFmt')
          .replace('{n}', String(stage + 1))
          .replace('{total}', String(chain.chapters.length));
    head.append(titleWrap, chapterPill);
    card.appendChild(head);

    if (completed) {
      const doneText = document.createElement('p');
      doneText.className = 'muted small';
      doneText.style.margin = '0';
      doneText.textContent = loc(chain.subtitle, currentLang);
      card.appendChild(doneText);
    } else {
      const chapter = chain.chapters[stage];
      const chapTitle = document.createElement('div');
      chapTitle.style.cssText = 'font-weight:700;font-size:13px;color:#e6c87a;';
      chapTitle.textContent = loc(chapter.title, currentLang);

      const narrative = document.createElement('div');
      narrative.className = 'story-narrative';
      narrative.textContent = loc(chapter.narrative, currentLang);

      const objective = document.createElement('div');
      objective.className = 'small';
      objective.style.color = '#d9e7f5';
      objective.textContent = `🧭 ${loc(chapter.objective, currentLang)}`;

      const rewards = document.createElement('div');
      rewards.className = 'small';
      rewards.style.color = '#fbbf24';
      const rewardParts = [
        `+${chapter.rewardGold} ${t(currentLang, 'unit_tael')}`,
        `+${chapter.rewardRep} ${t(currentLang, 'repLabel')}`,
      ];
      if (chapter.rewardDemonCores) {
        rewardParts.push(`+${chapter.rewardDemonCores} 🔮`);
      }
      rewards.textContent = rewardParts.join(' · ');

      const actions = document.createElement('div');
      actions.className = 'story-actions';

      if (port && port.id === chapter.targetPortId) {
        const advBtn = document.createElement('button');
        advBtn.type = 'button';
        advBtn.className = 'btn btn-sm btn-primary';
        advBtn.textContent = t(currentLang, 'storyAdvanceBtn');
        advBtn.addEventListener('click', () => {
          void sendPortAction({ action: 'advance_story', storyId: chain.id });
        });
        actions.appendChild(advBtn);
      } else {
        const targetPort = PORT_BY_ID[chapter.targetPortId];
        const targetPortName = targetPort ? loc(targetPort.name, currentLang) : chapter.targetPortId;

        const hint = document.createElement('span');
        hint.className = 'muted small';
        hint.style.margin = '0';
        hint.textContent = t(currentLang, 'storyNeedPortFmt').replace('{port}', targetPortName);

        const plotBtn = document.createElement('button');
        plotBtn.type = 'button';
        plotBtn.className = 'btn btn-sm btn-secondary';
        plotBtn.textContent = t(currentLang, 'storyPlotBtn');
        plotBtn.addEventListener('click', () => {
          closePortModal();
          startAutoSail({ kind: 'port', portId: chapter.targetPortId });
        });

        actions.append(hint, plotBtn);
      }

      card.append(chapTitle, narrative, objective, rewards, actions);
    }

    storyChainsList.appendChild(card);
  }

  const activeQuest = me.activeQuestId ? QUEST_BY_ID[me.activeQuestId] : undefined;
  if (activeQuest) {
    const target = getQuestTargetCount(activeQuest);
    const cur = Math.min(target, me.questProgress);
    const pct = target > 0 ? Math.round((cur / target) * 100) : 0;
    const ready = cur >= target;

    const head = document.createElement('div');
    head.className = 'row-between';
    const title = document.createElement('strong');
    title.style.cssText = 'font-family:var(--font-display);font-size:16px;color:#e6c87a;';
    title.textContent = `${t(currentLang, 'quest_tracker_title')}：${loc(activeQuest.title, currentLang)}`;
    const kindBadge = document.createElement('span');
    kindBadge.className = ready ? 'badge badge-harbor' : 'ship-chip';
    kindBadge.textContent = ready
      ? t(currentLang, 'quest_ready_claim')
      : t(currentLang, `quest_kind_${activeQuest.kind}`);
    head.append(title, kindBadge);

    const desc = document.createElement('p');
    desc.className = 'muted';
    desc.textContent = loc(activeQuest.desc, currentLang);

    const progWrap = document.createElement('div');
    progWrap.className = 'hp-wrap';
    progWrap.style.marginTop = '8px';
    const progFill = document.createElement('div');
    progFill.className = 'hp-fill';
    progFill.style.width = `${pct}%`;
    progFill.style.background = ready
      ? 'linear-gradient(90deg, #10b981, #34d399)'
      : 'linear-gradient(90deg, #ba8832, #ebd088)';
    const progText = document.createElement('span');
    progText.className = 'hp-text';
    progText.textContent = t(currentLang, 'quest_progress_fmt', { cur, max: target });
    progWrap.append(progFill, progText);

    const foot = document.createElement('div');
    foot.className = 'row-between';
    foot.style.marginTop = '8px';
    const reward = document.createElement('span');
    reward.className = 'small';
    reward.style.color = '#fbbf24';
    reward.textContent = t(currentLang, 'quest_reward_fmt', {
      gold: activeQuest.rewardGold,
      renown: activeQuest.rewardRenown,
    });
    const claimBtn = document.createElement('button');
    claimBtn.type = 'button';
    claimBtn.className = 'btn btn-sm btn-gold';
    claimBtn.textContent = t(currentLang, 'quest_claim');
    claimBtn.disabled = !ready;
    claimBtn.addEventListener('click', () => {
      void sendPortAction({ action: 'claim_quest', questId: activeQuest.id });
    });
    foot.append(reward, claimBtn);

    activeQuestBox.append(head, desc, progWrap, foot);
  } else {
    activeQuestBox.innerHTML = `<div class="muted">${escapeHtml(t(currentLang, 'quest_none'))}</div>`;
  }

  for (const q of QUESTS) {
    const isActive = me.activeQuestId === q.id;
    const card = document.createElement('div');
    card.className = 'quest-card';

    const top = document.createElement('div');
    top.style.cssText = 'display:flex;flex-direction:column;gap:5px;';

    const head = document.createElement('div');
    head.className = 'row-between';
    const title = document.createElement('strong');
    title.style.cssText = 'font-family:var(--font-display);font-size:15px;color:#fff6e3;';
    title.textContent = loc(q.title, currentLang);
    const kindBadge = document.createElement('span');
    kindBadge.className =
      q.kind === 'bounty'
        ? 'badge badge-sea'
        : q.kind === 'discovery'
        ? 'badge badge-outlaw'
        : 'tag-specialty';
    kindBadge.textContent = t(currentLang, `quest_kind_${q.kind}`);
    head.append(title, kindBadge);

    const origin = PORT_BY_ID[q.originPortId];
    const targetPort = q.targetPortId ? PORT_BY_ID[q.targetPortId] : undefined;
    const routeText = document.createElement('div');
    routeText.className = 'muted small';
    routeText.style.marginTop = '0';
    routeText.textContent = targetPort
      ? `${origin ? loc(origin.name, currentLang) : q.originPortId} → ${t(
          currentLang,
          'quest_go_target_port',
          { port: loc(targetPort.name, currentLang) },
        )}`
      : `${lt('發佈港', '发布港', 'Posted at')}：${origin ? loc(origin.name, currentLang) : q.originPortId}`;

    const desc = document.createElement('p');
    desc.className = 'muted';
    desc.style.marginTop = '0';
    desc.textContent = loc(q.desc, currentLang);

    const reward = document.createElement('div');
    reward.className = 'small';
    reward.style.color = '#fbbf24';
    reward.textContent = t(currentLang, 'quest_reward_fmt', {
      gold: q.rewardGold,
      renown: q.rewardRenown,
    });

    top.append(head, routeText, desc, reward);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `btn btn-sm btn-block ${isActive ? 'btn-secondary' : 'btn-primary'}`;
    btn.textContent = isActive
      ? t(currentLang, 'quest_in_progress')
      : t(currentLang, 'quest_accept');
    btn.disabled = isActive;
    btn.addEventListener('click', () => {
      void sendPortAction({ action: 'accept_quest', questId: q.id });
    });

    card.append(top, btn);
    questListEl.appendChild(card);
  }
}

function formatCountdownMinSec(timerSec: number): string {
  const totalSec = Math.max(0, Math.ceil(timerSec));
  const mins = Math.floor(totalSec / 60);
  const secs = String(totalSec % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

function renderTavernFeastCard(me: SerializedShip): void {
  const feastTimer = me.crewFeastTimer ?? 0;
  const isActive = feastTimer > 0;
  tavernFeastCard.classList.toggle('is-active', isActive);
  tavernFeastCard.innerHTML = '';

  const info = document.createElement('div');
  info.className = 'tavern-feast-info';

  const title = document.createElement('div');
  title.className = 'tavern-feast-title';
  title.textContent = t(currentLang, 'tavernFeastTitle');

  const desc = document.createElement('div');
  desc.className = 'tavern-feast-desc';
  desc.textContent = t(currentLang, 'tavernFeastDesc');

  info.append(title, desc);

  const actions = document.createElement('div');
  actions.className = 'tavern-feast-actions';

  if (isActive) {
    const activeBadge = document.createElement('span');
    activeBadge.className = 'badge badge-harbor';
    activeBadge.textContent = `${t(currentLang, 'tavernFeastActive')} ${formatCountdownMinSec(feastTimer)}`;
    actions.appendChild(activeBadge);
  }

  const treatBtn = document.createElement('button');
  treatBtn.id = 'btn-treat-crew';
  treatBtn.className = 'btn btn-primary btn-sm';
  treatBtn.type = 'button';
  treatBtn.textContent = t(currentLang, 'tavernFeastBtn');
  treatBtn.disabled = me.treasuryGold < 35;
  treatBtn.addEventListener('click', () => {
    audio.unlock();
    void sendPortAction({ action: 'treat_crew' });
    audio.playTavernToast();
    triggerHaptic(18);
  });

  actions.appendChild(treatBtn);
  tavernFeastCard.append(info, actions);
}

function renderTreasureMapCard(me: SerializedShip): void {
  const m = me.activeTreasureMap ?? null;
  const foundCount = me.treasuresFound ?? 0;
  treasureMapCard.innerHTML = '';

  if (!m) {
    treasureMapCard.className = 'treasure-map-card';

    const head = document.createElement('div');
    head.className = 'treasure-map-head';

    const info = document.createElement('div');
    info.className = 'treasure-map-info';
    const title = document.createElement('h3');
    title.className = 'treasure-map-title';
    title.textContent = t(currentLang, 'treasureMapTitle');
    const desc = document.createElement('p');
    desc.className = 'treasure-map-desc';
    desc.textContent = t(currentLang, 'treasureMapDesc');
    info.append(title, desc);

    const foundChip = document.createElement('span');
    foundChip.className = 'treasure-map-found';
    foundChip.textContent = `🏆 ${t(currentLang, 'treasureMapFoundCount')}: ${foundCount}`;

    head.append(info, foundChip);

    const actions = document.createElement('div');
    actions.className = 'treasure-map-actions';
    const buyBtn = document.createElement('button');
    buyBtn.id = 'btn-buy-treasure-map';
    buyBtn.className = 'btn btn-primary btn-sm';
    buyBtn.type = 'button';
    buyBtn.textContent = t(currentLang, 'treasureMapBuyBtn');
    buyBtn.disabled = me.treasuryGold < TREASURE_MAP_COST;
    buyBtn.addEventListener('click', () => {
      audio.unlock();
      void sendPortAction({ action: 'buy_treasure_map' });
      audio.playInvestChime();
      triggerHaptic(16);
    });
    actions.appendChild(buyBtn);

    treasureMapCard.append(head, actions);
    return;
  }

  treasureMapCard.className = `treasure-map-card is-active rarity-${m.rarity}`;

  const rarityLabels: Record<'rare' | 'epic' | 'legendary', string> = {
    rare: lt('稀有', '稀有', 'Rare'),
    epic: lt('史詩', '史诗', 'Epic'),
    legendary: lt('傳奇', '传奇', 'Legendary'),
  };

  const head = document.createElement('div');
  head.className = 'treasure-map-head';

  const info = document.createElement('div');
  info.className = 'treasure-map-info';
  const title = document.createElement('h3');
  title.className = 'treasure-map-title';
  title.textContent = `${t(currentLang, 'treasureMapActiveLabel')} · ${loc(m.name, currentLang)}`;
  const clue = document.createElement('p');
  clue.className = 'treasure-map-desc';
  clue.textContent = loc(m.clue, currentLang);
  info.append(title, clue);

  const metaWrap = document.createElement('div');
  metaWrap.className = 'treasure-map-meta';
  const rarityBadge = document.createElement('span');
  rarityBadge.className = `treasure-rarity-badge rarity-${m.rarity}`;
  rarityBadge.textContent = `✦ ${rarityLabels[m.rarity]}`;
  const foundChip = document.createElement('span');
  foundChip.className = 'treasure-map-found';
  foundChip.textContent = `🏆 ${t(currentLang, 'treasureMapFoundCount')}: ${foundCount}`;
  metaWrap.append(rarityBadge, foundChip);

  head.append(info, metaWrap);

  const activeBox = document.createElement('div');
  activeBox.className = 'treasure-map-active-box';

  const corePart =
    m.rewardDemonCores > 0
      ? ` · +${m.rewardDemonCores} ${t(currentLang, 'hud_demon_cores')}`
      : '';
  const rewardPreview = document.createElement('span');
  rewardPreview.className = 'treasure-map-meta';
  rewardPreview.textContent = `💰 +${m.rewardSilver} ${t(currentLang, 'unit_tael')} · +${m.rewardNotoriety} ${lt('聲望', '声望', 'Renown')}${corePart}`;

  const sailBtn = document.createElement('button');
  sailBtn.id = 'btn-sail-treasure';
  sailBtn.className = 'btn btn-primary btn-sm';
  sailBtn.type = 'button';
  sailBtn.textContent = t(currentLang, 'treasureMapSailBtn');
  sailBtn.addEventListener('click', () => {
    audio.unlock();
    closePortModal();
    startAutoSail({ kind: 'treasure' });
  });

  activeBox.append(rewardPreview, sailBtn);
  treasureMapCard.append(head, activeBox);
}

function renderDiscoveriesCard(me: SerializedShip): void {
  const wonders = PORTS.filter((p) => p.isDiscoveryOnly);
  const foundCount = me.discoveries.filter((id) => wonders.some((w) => w.id === id)).length;
  discoveriesCard.innerHTML = '';

  const h3 = document.createElement('h3');
  h3.textContent = t(currentLang, 'tavern_discoveries_title', {
    count: foundCount,
    total: wonders.length,
  });
  discoveriesCard.appendChild(h3);

  const row = document.createElement('div');
  row.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;';
  for (const w of wonders) {
    const found = me.discoveries.includes(w.id);
    const chip = document.createElement('span');
    chip.className = found ? 'badge badge-harbor' : 'ship-chip';
    chip.textContent = found
      ? `🧭 ${loc(w.name, currentLang)}`
      : `? ${lt('未知秘境', '未知秘境', 'Uncharted Wonder')}`;
    row.appendChild(chip);
  }
  discoveriesCard.appendChild(row);
}

function renderTitlesShowcase(me: SerializedShip): void {
  const claimedSet = new Set<string>(me.claimedTitles ?? []);
  const allClaimed = claimedSet.size === CAPTAIN_TITLES.length;

  const taelUnit = t(currentLang, 'unit_tael');
  const renownLabel = t(currentLang, 'hud_renown');
  const coreLabel = t(currentLang, 'hud_demon_cores');

  const cardsHtml = CAPTAIN_TITLES.map((def) => {
    const claimed = claimedSet.has(def.id);
    const equipped = claimed && me.activeTitleId === def.id;
    const prog = checkTitleUnlocked(me, def);
    const claimable = !claimed && prog.unlocked;
    const pct =
      prog.target > 0
        ? Math.max(0, Math.min(100, Math.round((prog.current / prog.target) * 100)))
        : 0;

    const stateClass = equipped
      ? 'is-equipped'
      : claimable
      ? 'is-claimable'
      : claimed
      ? 'is-claimed'
      : 'is-locked';

    const rewardParts = [`💰 +${def.rewardSilver} ${taelUnit}`];
    if (def.rewardNotoriety > 0) {
      rewardParts.push(`🏅 +${def.rewardNotoriety} ${renownLabel}`);
    }
    if ((def.rewardDemonCores ?? 0) > 0) {
      rewardParts.push(`🔮 +${def.rewardDemonCores} ${coreLabel}`);
    }

    let actionHtml: string;
    if (claimable) {
      actionHtml = `<button type="button" class="btn btn-primary btn-sm" data-title-claim="${escapeHtml(
        def.id,
      )}">${escapeHtml(t(currentLang, 'titleClaimBtn'))}</button>`;
    } else if (equipped) {
      actionHtml = `<span class="title-status-badge is-equipped badge badge-harbor">${escapeHtml(
        t(currentLang, 'titleEquippedBadge'),
      )}</span>`;
    } else if (claimed) {
      actionHtml = `<button type="button" class="btn btn-secondary btn-sm" data-title-equip="${escapeHtml(
        def.id,
      )}">${escapeHtml(t(currentLang, 'titleEquipBtn'))}</button>`;
    } else {
      actionHtml = `<span class="title-status-badge is-locked ship-chip">${escapeHtml(
        t(currentLang, 'titleLockedLabel'),
      )}</span>`;
    }

    return `
      <article class="title-card ${stateClass}">
        <div class="title-card-head">
          <h4 class="title-card-title">${def.icon} ${escapeHtml(loc(def.name, currentLang))}</h4>
          <span class="ship-chip">${prog.current} / ${prog.target}</span>
        </div>
        <p class="title-card-desc">${escapeHtml(loc(def.desc, currentLang))}</p>
        <div class="title-progress-bar">
          <div class="title-progress-fill" style="width:${pct}%"></div>
        </div>
        <div class="title-card-meta">
          <span>${escapeHtml(rewardParts.join(' · '))}</span>
        </div>
        <div class="title-card-foot">
          ${actionHtml}
        </div>
      </article>
    `;
  }).join('');

  titlesCodexSection.innerHTML = `
    <div class="wonders-codex-header">
      <div>
        <h3 class="titles-codex-title">${escapeHtml(t(currentLang, 'titlesSectionTitle'))}</h3>
        <p class="titles-codex-subtitle">${escapeHtml(t(currentLang, 'titlesSectionSubtitle'))}</p>
      </div>
      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
        <span class="${allClaimed ? 'badge badge-harbor' : 'ship-chip'}">${claimedSet.size} / ${
          CAPTAIN_TITLES.length
        }</span>
      </div>
    </div>
    <div class="titles-grid">${cardsHtml}</div>
  `;
}

function renderWondersCodex(me: SerializedShip): void {
  const discoveries = me.discoveries ?? [];
  const chartedCount = SEA_WONDERS.filter((w) => discoveries.includes(w.id)).length;
  const allCharted = chartedCount === SEA_WONDERS.length;

  wondersCodexSection.innerHTML = '';

  const header = document.createElement('div');
  header.className = 'wonders-codex-header';

  const titleWrap = document.createElement('div');
  const h3 = document.createElement('h3');
  h3.textContent = t(currentLang, 'wondersTitle');
  const subtitle = document.createElement('p');
  subtitle.textContent = t(currentLang, 'wondersSubtitle');
  titleWrap.append(h3, subtitle);

  const metaWrap = document.createElement('div');
  metaWrap.style.cssText = 'display:flex;align-items:center;gap:6px;flex-wrap:wrap;';
  const counterBadge = document.createElement('span');
  counterBadge.className = allCharted ? 'badge badge-harbor' : 'ship-chip';
  counterBadge.textContent = `${chartedCount} / ${SEA_WONDERS.length}`;
  metaWrap.appendChild(counterBadge);

  if (allCharted) {
    const grandBadge = document.createElement('span');
    grandBadge.className = 'badge badge-harbor';
    grandBadge.textContent = t(currentLang, 'wonderGrandExplorer');
    metaWrap.appendChild(grandBadge);
  }

  header.append(titleWrap, metaWrap);
  wondersCodexSection.appendChild(header);

  const grid = document.createElement('div');
  grid.className = 'wonders-codex-grid';

  for (const w of SEA_WONDERS) {
    const charted = discoveries.includes(w.id);
    const card = document.createElement('article');
    card.className = `wonder-card ${charted ? 'is-charted' : 'is-uncharted'}`;

    const head = document.createElement('div');
    head.className = 'wonder-card-head';
    const title = document.createElement('h4');
    title.className = 'wonder-card-title';
    title.textContent = `${charted ? '★' : '✦'} ${loc(w.name, currentLang)}`;
    const regionBadge = document.createElement('span');
    regionBadge.className = charted ? 'badge badge-harbor' : 'ship-chip';
    regionBadge.textContent = loc(w.region, currentLang);
    head.append(title, regionBadge);

    const lore = document.createElement('p');
    lore.className = 'wonder-card-lore';
    if (charted) {
      lore.textContent = loc(w.lore, currentLang);
    } else {
      const corePreview = w.rewardDemonCores
        ? ` · +${w.rewardDemonCores} ${t(currentLang, 'hud_demon_cores')}`
        : '';
      const hintText = lt(
        '海域深處流傳的秘境奇景，親自航抵即可解鎖完整誌異。',
        '海域深处流传的秘境奇景，亲自航抵即可解锁完整志异。',
        'A legendary landmark shrouded in open-sea mist—sail close to chart its full chronicle.',
      );
      lore.textContent = `${hintText} (+${w.rewardSilver} ${t(currentLang, 'unit_tael')} · +${w.rewardNotoriety} ${t(currentLang, 'repLabel')}${corePreview})`;
    }

    const foot = document.createElement('div');
    foot.className = 'wonder-card-foot';
    const statusBadge = document.createElement('span');
    statusBadge.className = charted ? 'badge badge-harbor' : 'ship-chip';
    statusBadge.textContent = charted
      ? t(currentLang, 'wonderCharted')
      : t(currentLang, 'wonderUncharted');

    const sailBtn = document.createElement('button');
    sailBtn.type = 'button';
    sailBtn.className = 'btn btn-xs btn-secondary';
    sailBtn.dataset.wonderSail = w.id;
    sailBtn.textContent = t(currentLang, 'wonderPlotCourse');
    sailBtn.addEventListener('click', () => {
      closePortModal();
      startAutoSail({ kind: 'wonder', wonderId: w.id });
      pushCallout(`🧭 ${t(currentLang, 'wonderPlotCourse')}：${loc(w.name, currentLang)}`, 'info');
    });

    foot.append(statusBadge, sailBtn);
    card.append(head, lore, foot);
    grid.appendChild(card);
  }

  wondersCodexSection.appendChild(grid);
}

// ---------------------------------------------------------------------------
// Live HUD Update & Minimap
// ---------------------------------------------------------------------------

function updateHud(snap: WorldSnapshot): void {
  hudOnlinePill.textContent = `● ${t(currentLang, 'hud_online_captains', {
    count: snap.onlineCaptains,
  })}`;

  // SVG Compass: SVG angle 0 = North (-Z), clockwise; world angle PI = North (-Z)
  const windSvgDeg = 180 - (snap.windAngle * 180) / Math.PI;
  windArrow.setAttribute('transform', `translate(44,44) rotate(${windSvgDeg.toFixed(1)})`);

  const me = myPlayerId ? snap.ships.find((s) => s.id === myPlayerId) ?? null : null;
  if (me) {
    lastSelfShip = me;
    const docked = getDockedPort(me);

    const activeTitleDef = me.activeTitleId ? CAPTAIN_TITLE_BY_ID[me.activeTitleId] : undefined;
    if (activeTitleDef) {
      hudName.innerHTML = `<span class="hud-title-badge">${activeTitleDef.icon} ${escapeHtml(
        loc(activeTitleDef.name, currentLang),
      )}</span> ${escapeHtml(me.name)}`;
    } else {
      hudName.textContent = me.name;
    }
    hudShipClass.textContent = loc(SHIP_CLASSES[me.shipClass].name, currentLang);

    if (docked && docked.kingdom === 'outlaw') {
      hudHarborBadge.textContent = t(currentLang, 'badge_outlaw_cove');
      hudHarborBadge.className = 'badge badge-outlaw';
    } else if (me.inSafeHarbor) {
      hudHarborBadge.textContent = t(currentLang, 'badge_safe_harbor');
      hudHarborBadge.className = 'badge badge-harbor';
    } else {
      hudHarborBadge.textContent = t(currentLang, 'badge_open_sea');
      hudHarborBadge.className = 'badge badge-sea';
    }

    const hpPct = me.maxHp > 0 ? Math.max(0, Math.min(100, (me.hp / me.maxHp) * 100)) : 0;
    hudHpFill.style.width = `${hpPct}%`;
    hudHpFill.style.background =
      hpPct > 50
        ? 'linear-gradient(90deg, #10b981, #34d399)'
        : hpPct > 25
        ? 'linear-gradient(90deg, #d97706, #fbbf24)'
        : 'linear-gradient(90deg, #b91c1c, #ef4444)';
    hudHpText.textContent = `${me.hp} / ${me.maxHp}`;

    hudTreasury.textContent = formatTael(me.treasuryGold);
    hudCargo.textContent = formatTael(me.cargoGold);
    hudCargoHold.textContent = `${cargoUsedCount(me.cargoItems)} / ${me.cargoCap}`;
    hudDemonCores.textContent = String(me.demonCores);
    hudNotoriety.textContent = String(me.notoriety);
    hudSunk.textContent = String(me.shipsSunk);

    // Active quest HUD chip
    const q = me.activeQuestId ? QUEST_BY_ID[me.activeQuestId] : undefined;
    if (q) {
      const target = getQuestTargetCount(q);
      const cur = Math.min(target, me.questProgress);
      hudQuestChip.classList.remove('hidden');
      hudQuestChip.textContent =
        cur >= target
          ? `✅ ${loc(q.title, currentLang)} — ${t(currentLang, 'quest_ready_claim')}`
          : `📜 ${loc(q.title, currentLang)} (${cur}/${target})`;
    } else {
      hudQuestChip.classList.add('hidden');
    }

    // Enter Port button
    if (docked && me.alive && !isPortModalOpen()) {
      enterPortBtn.classList.remove('hidden');
      enterPortBtn.textContent = t(currentLang, 'prompt_enter_port', {
        port: loc(docked.name, currentLang),
      });
      enterPortBtn.title = t(currentLang, 'prompt_enter_port_hint');
    } else {
      enterPortBtn.classList.add('hidden');
    }

    // Wind & Sail readout
    if (me.windBuffTimer > 0) {
      hudWindMult.textContent = t(currentLang, 'hud_qimen_active', {
        sec: Math.ceil(me.windBuffTimer),
      });
    } else {
      hudWindMult.textContent = `${me.windMult.toFixed(2)}×`;
    }
    hudSpeed.textContent = me.speed.toFixed(0);
    hudSailState.textContent = t(currentLang, `sail_${me.sailLevel}`);

    const headingSvgDeg = 180 - (me.heading * 180) / Math.PI;
    headingNeedle.setAttribute('transform', `translate(44,44) rotate(${headingSvgDeg.toFixed(1)})`);

    // Cooldown fills
    const maxReload = reloadTimeForLevel(me.cannonUpgrade);
    const safeReload = Math.max(RELOAD_MIN, Math.min(RELOAD_BASE, maxReload));
    const portPct = Math.max(0, Math.min(100, (1 - me.portCooldown / safeReload) * 100));
    const starboardPct = Math.max(0, Math.min(100, (1 - me.starboardCooldown / safeReload) * 100));
    const bracePct = Math.max(0, Math.min(100, (1 - me.braceCooldown / BRACE_COOLDOWN) * 100));
    const longPct = Math.max(0, Math.min(100, (1 - (me.longShotCd ?? 0) / LONG_SHOT_COOLDOWN) * 100));
    const boardPct = Math.max(0, Math.min(100, (1 - (me.boardingCd ?? 0) / BOARDING_COOLDOWN) * 100));
    cdPortFill.style.width = `${portPct}%`;
    cdStarboardFill.style.width = `${starboardPct}%`;
    cdBraceFill.style.width = `${bracePct}%`;
    cdLongFill.style.width = `${longPct}%`;
    cdBoardFill.style.width = `${boardPct}%`;
    touchCdBraceFill.style.width = `${bracePct}%`;
    touchCdLongFill.style.width = `${longPct}%`;
    touchCdBoardFill.style.width = `${boardPct}%`;
    touchCdFireFill.style.width = `${Math.max(portPct, starboardPct)}%`;

    const hasBoardingTarget =
      me.alive &&
      !me.inSafeHarbor &&
      (me.boardingCd ?? 0) <= 0 &&
      snap.ships.some((s) => {
        if (s.id === me.id || !s.alive || s.inSafeHarbor) return false;
        const dx = s.x - me.x;
        const dz = s.z - me.z;
        return dx * dx + dz * dz <= BOARDING_RANGE * BOARDING_RANGE;
      });
    btnBoarding.classList.toggle('is-ready-target', hasBoardingTarget);
    touchBoard.classList.toggle('is-ready-target', hasBoardingTarget);

    // Active sect skill button label & cooldown
    const equippedDef = me.sectSkill ? SECT_SKILLS[me.sectSkill] : null;
    if (equippedDef && !equippedDef.passive) {
      const skillName = loc(equippedDef.name, currentLang);
      btnSkill.style.opacity = '1';
      touchSkill.style.opacity = '1';
      btnSkill.style.borderColor = equippedDef.color;
      btnSkill.title = `${skillName} — ${loc(equippedDef.desc, currentLang)}`;
      const cdMax = Math.max(1, equippedDef.cooldown);
      const skillPct = Math.max(0, Math.min(100, (1 - me.skillCooldown / cdMax) * 100));
      cdSkillFill.style.width = `${skillPct}%`;
      cdSkillFill.style.background = equippedDef.color;
      touchCdSkillFill.style.width = `${skillPct}%`;
      touchCdSkillFill.style.background = equippedDef.color;
      lblBtnSkill.textContent =
        me.skillCooldown > 0
          ? `${skillName.replace(/[《》]/g, '')} ${Math.ceil(me.skillCooldown)}s`
          : skillName.replace(/[《》]/g, '');
    } else {
      btnSkill.style.opacity = '0.58';
      touchSkill.style.opacity = '0.58';
      btnSkill.style.borderColor = '';
      btnSkill.title = t(currentLang, 'ctrl_skill_none');
      cdSkillFill.style.width = '0%';
      touchCdSkillFill.style.width = '0%';
      lblBtnSkill.textContent = stripKeySuffix(t(currentLang, 'ctrl_skill'));
    }

    // Respawn banner
    respawnBanner.classList.toggle('hidden', me.alive);
    if (!me.alive) {
      respawnTimerEl.textContent = t(currentLang, 'hud_respawning', {
        sec: Math.max(1, Math.ceil(me.respawnTimer)),
      });
    }

    // Phase 13 (v1.3): High Morale HUD Buff Pill
    const feastTimer = me.crewFeastTimer ?? 0;
    if (feastTimer > 0) {
      hudMoralePill.textContent = `${t(currentLang, 'tavernFeastActive')} ${formatCountdownMinSec(feastTimer)}`;
      hudMoralePill.classList.remove('hidden');
    } else {
      hudMoralePill.classList.add('hidden');
    }

    // Phase 21 (v2.1): Multi-Officer Flagship Bridge HUD Pill
    const appointedNames: string[] = [];
    const seenHudOfficers = new Set<OfficerId>();
    if (me.officerDeck) {
      for (const slot of OFFICER_SLOTS) {
        const oid = me.officerDeck[slot];
        if (!oid || seenHudOfficers.has(oid)) continue;
        const off = OFFICER_DEFS[oid];
        if (!off) continue;
        seenHudOfficers.add(oid);
        appointedNames.push(`${off.icon} ${loc(off.name, currentLang)}`);
      }
    } else if (me.activeOfficerId) {
      const off = OFFICER_DEFS[me.activeOfficerId];
      if (off) {
        appointedNames.push(`${off.icon} ${loc(off.name, currentLang)}`);
      }
    }
    if (appointedNames.length >= 1) {
      hudOfficerChip.textContent = `${t(currentLang, 'officerHudPrefix')}${appointedNames.join(
        ' · ',
      )} (${appointedNames.length}/3)`;
      hudOfficerChip.classList.remove('hidden');
    } else {
      hudOfficerChip.classList.add('hidden');
    }

    // Phase 17 (v1.7): Active Treasure Map HUD Pill
    const activeTreasure = me.activeTreasureMap ?? null;
    if (activeTreasure) {
      hudTreasurePill.textContent = `✖ ${loc(activeTreasure.name, currentLang)}`;
      hudTreasurePill.classList.remove('hidden');
    } else {
      hudTreasurePill.classList.add('hidden');
    }

    // Phase 29 (v2.9): Live Autonomous Trade Convoy HUD Pill
    const activeConvoys = me.activeTradeRoutes ?? [];
    if (activeConvoys.length > 0) {
      const soonest = activeConvoys.reduce((best, cur) =>
        cur.remainingSec < best.remainingSec ? cur : best,
      );
      hudConvoyPill.textContent = `${t(currentLang, 'convoyHudPrefix')}${activeConvoys.length}/${MAX_ACTIVE_TRADE_ROUTES} · ${formatCountdownMinSec(soonest.remainingSec)}`;
      const routeDef = TRADE_ROUTE_BY_ID[soonest.routeId];
      hudConvoyPill.title = routeDef
        ? `${loc(routeDef.name, currentLang)} (+${soonest.expectedSilver} ${t(currentLang, 'unit_tael')})`
        : '';
      hudConvoyPill.classList.remove('hidden');
    } else {
      hudConvoyPill.classList.add('hidden');
    }

    // Phase 31 (v3.1): Fleet Supplies & Sea Foraging HUD Pill
    const curSupplies = me.supplies ?? 100;
    const maxSupplies = Math.max(1, me.maxSupplies ?? 100);
    const supplyPct = Math.max(0, Math.min(100, Math.round((curSupplies / maxSupplies) * 100)));
    hudSuppliesPill.classList.toggle('is-well', supplyPct >= 60);
    hudSuppliesPill.classList.toggle('is-low', supplyPct > 0 && supplyPct < 25);
    hudSuppliesPill.classList.toggle('is-empty', supplyPct <= 0);
    const gatherCd = me.supplyGatherCooldown ?? 0;
    hudSuppliesPill.textContent =
      gatherCd > 0 ? `🍞 ${supplyPct}% (${Math.ceil(gatherCd)}s)` : `🍞 ${supplyPct}%`;
    const supplyStatus =
      supplyPct >= 60
        ? t(currentLang, 'suppliesWellProvisioned')
        : supplyPct <= 0
        ? t(currentLang, 'suppliesDepleted')
        : supplyPct < 25
        ? t(currentLang, 'suppliesLow')
        : t(currentLang, 'suppliesLabel');
    hudSuppliesPill.title = `${t(currentLang, 'gatherSuppliesBtn')} (H) · ${Math.round(
      curSupplies,
    )}/${maxSupplies} · ${supplyStatus}`;

    // Phase 32 (v3.2): Voyage Cargo Insurance HUD Pill
    const insRemainingMs = (me.insuranceUntil ?? 0) - Date.now();
    if (insRemainingMs > 0) {
      hudInsurancePill.textContent = `${t(currentLang, 'insuranceActiveBadge')} ${formatCountdownMinSec(
        insRemainingMs / 1000,
      )}`;
      hudInsurancePill.classList.remove('hidden');
    } else {
      hudInsurancePill.classList.add('hidden');
    }

    // Phase 36 (v3.6): Four-Kingdom Letter of Marque HUD Pill
    const marqueDef = me.marqueKingdom ? LETTERS_OF_MARQUE[me.marqueKingdom] : undefined;
    if (marqueDef) {
      hudMarquePill.textContent = `${marqueDef.icon} ${loc(marqueDef.name, currentLang)}`;
      hudMarquePill.title = loc(marqueDef.perkLabel, currentLang);
      hudMarquePill.classList.remove('hidden');
    } else {
      hudMarquePill.classList.add('hidden');
      hudMarquePill.title = '';
    }

    if (isPortModalOpen()) {
      renderPortModalIfDirty(false);
    }
  } else {
    hudMoralePill.classList.add('hidden');
    hudOfficerChip.classList.add('hidden');
    hudTreasurePill.classList.add('hidden');
    hudConvoyPill.classList.add('hidden');
    hudInsurancePill.classList.add('hidden');
    hudMarquePill.classList.add('hidden');
    hudMarquePill.title = '';
    btnBoarding.classList.remove('is-ready-target');
    touchBoard.classList.remove('is-ready-target');
  }

  hudCompactSilver.textContent = formatTael(me?.treasuryGold ?? 0);
  hudCompactHold.textContent = `${me?.cargoUsed ?? 0}/${me?.cargoCap ?? 12}`;

  // Phase 10 (v1.0): Broadside Target Lock HUD Pill
  if (hasLaunched && me && me.alive && !me.inSafeHarbor) {
    const portX = Math.cos(me.heading);
    const portZ = -Math.sin(me.heading);
    const stbdX = -portX;
    const stbdZ = -portZ;
    let lockTarget: SerializedShip | null = null;
    let lockSide: 'port' | 'starboard' = 'port';
    let bestDist = Infinity;

    for (const s of snap.ships) {
      if (!s.alive || (s.kind !== 'pirate' && s.kind !== 'demon')) continue;
      const dx = s.x - me.x;
      const dz = s.z - me.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= 0.001 || dist > 205 || dist >= bestDist) continue;
      const portDot = (dx * portX + dz * portZ) / dist;
      const stbdDot = (dx * stbdX + dz * stbdZ) / dist;
      if (portDot > 0.72) {
        bestDist = dist;
        lockTarget = s;
        lockSide = 'port';
      } else if (stbdDot > 0.72) {
        bestDist = dist;
        lockTarget = s;
        lockSide = 'starboard';
      }
    }

    if (lockTarget) {
      hudCombatLock.textContent = t(
        currentLang,
        lockSide === 'port' ? 'combatLockPort' : 'combatLockStarboard',
      ).replace('{target}', lockTarget.name);
      hudCombatLock.classList.remove('hidden');
    } else {
      hudCombatLock.classList.add('hidden');
    }
  } else {
    hudCombatLock.classList.add('hidden');
  }

  // Phase 4 & Phase 28 (v2.8): HUD Escort Chip & Codex Summary
  const escortCount = me?.escorts?.length ?? 0;
  hudEscortChip.textContent = `⚓ ${t(currentLang, 'escortHudLabel')} ${escortCount}/${MAX_ESCORTS}`;
  hudEscortChip.title =
    escortCount > 0 && me?.escorts
      ? `${t(currentLang, 'escortArmadaSummary')} — ${me.escorts
          .map((k) => (ESCORT_DEFS[k] ? loc(ESCORT_DEFS[k].name, currentLang) : k))
          .join(' · ')}`
      : `${t(currentLang, 'escortArmadaSummary')} (${escortCount}/${MAX_ESCORTS})`;
  codexPortsVal.textContent = `${Math.max(1, me?.discoveries?.length ?? 1)} / ${PORTS.length}`;
  codexSectsVal.textContent = `${me?.learnedSkills?.length ?? 0} / 7`;
  codexFleetVal.textContent = `${escortCount} / ${MAX_ESCORTS}`;

  // Phase 8: Tactical Fleet Formation & Maritime Honors
  updateFormationButton(me?.formation ?? 'line');
  renderMaritimeHonors(me);

  // Phase 4: Clickable Market Boom HUD Ticker
  const mev = snap.marketEvent ?? null;
  if (mev && hasLaunched) {
    hudMarketTicker.classList.remove('hidden');
    hudMarketTicker.textContent = `🔥 ${loc(mev.labelI18n, currentLang)} (${t(
      currentLang,
      'marketBoomTimeLeft',
    ).replace('{sec}', String(mev.remainingSec))})`;
  } else {
    hudMarketTicker.classList.add('hidden');
  }

  // Phase 6: Clickable Sea Encounter HUD Ticker
  const enc = snap.seaEncounter ?? null;
  if (enc && hasLaunched) {
    hudEncounterTicker.classList.remove('hidden');
    hudEncounterTicker.textContent = `🚨 ${loc(enc.titleI18n, currentLang)} (${t(
      currentLang,
      'marketBoomTimeLeft',
    ).replace('{sec}', String(enc.remainingSec))})`;
  } else {
    hudEncounterTicker.classList.add('hidden');
  }

  // Phase 3: Weather & Time-of-Day Pill + Dynamic Ambient Ocean/Storm Audio
  const weather: WeatherKind = snap.weather ?? 'clear';
  const timeOfDay = typeof snap.timeOfDay === 'number' ? snap.timeOfDay : 0.18;
  updateWeatherHudPill(timeOfDay, weather, false);
  audio.updateAmbient(Math.min(1, (me?.speed ?? 0) / 70), weather);

  // Phase 3 & 9: World Boss Top-Center Banner (Dreadnought & Abyssal Jade Leviathan)
  const dreadnought = snap.ships.find((s) => s.isBoss && !s.isSeaSerpent && s.alive) ?? null;
  const serpent = snap.ships.find((s) => s.isSeaSerpent && s.alive) ?? null;
  let bannerBoss: SerializedShip | null = dreadnought ?? serpent;
  if (dreadnought && serpent && me) {
    const dDread = Math.hypot(dreadnought.x - me.x, dreadnought.z - me.z);
    const dSerp = Math.hypot(serpent.x - me.x, serpent.z - me.z);
    if (dSerp <= 2200 && dSerp < dDread) {
      bannerBoss = serpent;
    }
  }
  activeBossBannerTarget = bannerBoss?.isSeaSerpent ? 'serpent' : 'boss';

  if (bannerBoss && hasLaunched) {
    const isSerp = Boolean(bannerBoss.isSeaSerpent);
    bossBanner.classList.remove('hidden');
    bossBannerTitle.textContent = isSerp
      ? `🐉 ${t(currentLang, 'serpentName')}`
      : t(currentLang, 'bossBannerTitle');
    const bossPct =
      bannerBoss.maxHp > 0 ? Math.max(0, Math.min(100, (bannerBoss.hp / bannerBoss.maxHp) * 100)) : 0;
    bossHpFill.style.width = `${bossPct}%`;
    bossHpText.textContent = `${Math.ceil(bannerBoss.hp)} / ${bannerBoss.maxHp}`;
    bossRewardHint.textContent = isSerp
      ? t(currentLang, 'serpentRewardHint')
      : t(currentLang, 'bossRewardHint');
    bossCourseBtn.textContent = t(currentLang, 'bossSetCourse');
  } else {
    bossBanner.classList.add('hidden');
  }

  // Expose lightweight runtime snapshot for automated playtesting
  Object.assign(window, {
    __gameState: {
      tick: snap.tick,
      onlineCaptains: snap.onlineCaptains,
      weather,
      timeOfDay,
      marketEvent: mev,
      seaEncounter: enc,
      bossAlive: Boolean(bannerBoss),
      serpentAlive: Boolean(serpent),
      autoSailActive: autoSailTarget !== null,
      seaChartOpen: isSeaChartOpen(),
      projectiles: snap.projectiles.length,
      chests: snap.chests.length,
      lang: currentLang,
      portModalOpen: isPortModalOpen(),
      playerId: myPlayerId,
      player: me
        ? {
            x: me.x,
            z: me.z,
            heading: me.heading,
            speed: me.speed,
            sailLevel: me.sailLevel,
            hp: me.hp,
            maxHp: me.maxHp,
            escorts: me.escorts ?? [],
            shipClass: me.shipClass,
            cargoGold: me.cargoGold,
            treasuryGold: me.treasuryGold,
            cargoUsed: cargoUsedCount(me.cargoItems),
            cargoCap: me.cargoCap,
            crewCount: me.crew.length,
            sectSkill: me.sectSkill,
            learnedSkills: me.learnedSkills,
            demonCores: me.demonCores,
            dockedPortId: me.dockedPortId,
            activeQuestId: me.activeQuestId,
            discoveries: me.discoveries,
            claimedTitles: me.claimedTitles ?? [],
            activeTitleId: me.activeTitleId ?? null,
            supplies: me.supplies ?? 100,
            maxSupplies: me.maxSupplies ?? 100,
            bankSilver: me.bankSilver ?? 0,
            insuranceUntil: me.insuranceUntil ?? 0,
            officerBonds: me.officerBonds ?? {},
            marqueKingdom: me.marqueKingdom ?? null,
            portCooldown: me.portCooldown,
            starboardCooldown: me.starboardCooldown,
          }
        : null,
    },
  });

  drawMinimap(snap, me);

  // Throttled live refresh (~4Hz) while Parchment Sea Chart is open
  if (isSeaChartOpen()) {
    const now = performance.now();
    if (now - lastSeaChartDrawAt >= 240) {
      drawSeaChart(snap, me);
      renderSeaChartInspector();
    }
  }
}

// ---------------------------------------------------------------------------
// 萬洋輿圖 — Pre-rendered 60×50 Fantatopia Parchment Base Canvas & Local Minimap
// ---------------------------------------------------------------------------

const FANTATOPIA_BASE_CELL_PX = 10;
const FANTATOPIA_BASE_W = MAP_COLS * FANTATOPIA_BASE_CELL_PX; // 600
const FANTATOPIA_BASE_H = MAP_ROWS * FANTATOPIA_BASE_CELL_PX; // 500
const FANTATOPIA_BASE_SCALE = 2.5;

const MINIMAP_LOGICAL_W = 172;
const MINIMAP_LOGICAL_H = 152;
const SEA_CHART_LOGICAL_W = 640;
const SEA_CHART_LOGICAL_H = 560;

function ensureCanvasRetinaBacking(
  el: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  logicalW: number,
  logicalH: number,
): number {
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  const targetW = Math.max(1, Math.round(logicalW * dpr));
  const targetH = Math.max(1, Math.round(logicalH * dpr));
  if (el.width !== targetW || el.height !== targetH) {
    el.width = targetW;
    el.height = targetH;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  return dpr;
}

function buildFantatopiaBaseCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.round(FANTATOPIA_BASE_W * FANTATOPIA_BASE_SCALE);
  c.height = Math.round(FANTATOPIA_BASE_H * FANTATOPIA_BASE_SCALE);
  const ctx = c.getContext('2d')!;
  ctx.setTransform(FANTATOPIA_BASE_SCALE, 0, 0, FANTATOPIA_BASE_SCALE, 0, 0);
  const cellPx = FANTATOPIA_BASE_CELL_PX;

  // 1. Warm aged-parchment ocean background
  const oceanGrad = ctx.createRadialGradient(
    FANTATOPIA_BASE_W * 0.48,
    FANTATOPIA_BASE_H * 0.48,
    24,
    FANTATOPIA_BASE_W * 0.5,
    FANTATOPIA_BASE_H * 0.5,
    FANTATOPIA_BASE_W * 0.68,
  );
  oceanGrad.addColorStop(0, '#e4d5b3');
  oceanGrad.addColorStop(1, '#d8c59d');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, FANTATOPIA_BASE_W, FANTATOPIA_BASE_H);

  // Delicate ink grid lines every 5 cells
  ctx.strokeStyle = 'rgba(104, 86, 58, 0.22)';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  for (let col = 5; col < MAP_COLS; col += 5) {
    const gx = col * cellPx + 0.5;
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, FANTATOPIA_BASE_H);
  }
  for (let row = 5; row < MAP_ROWS; row += 5) {
    const gy = row * cellPx + 0.5;
    ctx.moveTo(0, gy);
    ctx.lineTo(FANTATOPIA_BASE_W, gy);
  }
  ctx.stroke();

  // 2. Drop-shadow pass for all 908 land cells
  ctx.save();
  ctx.fillStyle = '#2c2214';
  ctx.globalAlpha = 0.22;
  for (let r = 0; r < MAP_ROWS; r++) {
    const rowStr = FANTATOPIA_LAND_GRID[r];
    for (let col = 0; col < MAP_COLS; col++) {
      if (rowStr.charCodeAt(col) !== 35) continue;
      ctx.fillRect(col * cellPx + 2, r * cellPx + 2.5, cellPx, cellPx);
    }
  }
  ctx.restore();

  // 3. Landmass fill pass with authentic Fantatopia regional tones
  for (let r = 0; r < MAP_ROWS; r++) {
    const rowStr = FANTATOPIA_LAND_GRID[r];
    for (let col = 0; col < MAP_COLS; col++) {
      if (rowStr.charCodeAt(col) !== 35) continue;
      if (r <= 5) {
        ctx.fillStyle = '#d8dce0'; // Northern frost
      } else if (col >= 40) {
        ctx.fillStyle = '#cbb98d'; // Eastern Shuntian continent
      } else if (col <= 16 && r <= 20) {
        ctx.fillStyle = '#b8c49e'; // NW Moonrise Twin-Moon
      } else if (col <= 16 && r >= 30) {
        ctx.fillStyle = '#b3c297'; // SW Changfeng island
      } else {
        ctx.fillStyle = '#d5be8a'; // Center Commercial Republic Coin Island & Outer Isles
      }
      ctx.fillRect(col * cellPx, r * cellPx, cellPx, cellPx);
    }
  }

  // 4. Crisp hand-drawn coastline ink pass (only edges bordering water)
  ctx.save();
  ctx.strokeStyle = '#53432d';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let r = 0; r < MAP_ROWS; r++) {
    const rowStr = FANTATOPIA_LAND_GRID[r];
    for (let col = 0; col < MAP_COLS; col++) {
      if (rowStr.charCodeAt(col) !== 35) continue;
      const x0 = col * cellPx;
      const y0 = r * cellPx;
      const x1 = x0 + cellPx;
      const y1 = y0 + cellPx;
      if (!isLandCell(col - 1, r)) {
        ctx.moveTo(x0, y0);
        ctx.lineTo(x0, y1);
      }
      if (!isLandCell(col + 1, r)) {
        ctx.moveTo(x1, y0);
        ctx.lineTo(x1, y1);
      }
      if (!isLandCell(col, r - 1)) {
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y0);
      }
      if (!isLandCell(col, r + 1)) {
        ctx.moveTo(x0, y1);
        ctx.lineTo(x1, y1);
      }
    }
  }
  ctx.stroke();
  ctx.restore();

  // 5. Reef / whirlpool wave chevrons (^) at all 54 canonical reef cells
  ctx.save();
  ctx.strokeStyle = 'rgba(72, 56, 36, 0.72)';
  ctx.lineWidth = 1.25;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (const [col, row] of FANTATOPIA_REEF_CELLS) {
    const cx = col * cellPx + cellPx * 0.5;
    const cy = row * cellPx + cellPx * 0.55;
    ctx.moveTo(cx - 3.1, cy + 1.8);
    ctx.lineTo(cx, cy - 2.1);
    ctx.lineTo(cx + 3.1, cy + 1.8);
  }
  ctx.stroke();
  ctx.restore();

  return c;
}

const fantatopiaBaseCanvas = buildFantatopiaBaseCanvas();

const MINIMAP_VIEW_HALF_X = 3200;
const MINIMAP_VIEW_HALF_Z = 2800;

function drawMinimap(snap: WorldSnapshot, me: SerializedShip | null): void {
  ensureCanvasRetinaBacking(minimapCanvas, minimapCtx, MINIMAP_LOGICAL_W, MINIMAP_LOGICAL_H);
  const w = MINIMAP_LOGICAL_W;
  const h = MINIMAP_LOGICAL_H;
  const centerX = me ? me.x : 0;
  const centerZ = me ? me.z : 0;

  const viewMinX = centerX - MINIMAP_VIEW_HALF_X;
  const viewMaxX = centerX + MINIMAP_VIEW_HALF_X;
  const viewMinZ = centerZ - MINIMAP_VIEW_HALF_Z;
  const viewMaxZ = centerZ + MINIMAP_VIEW_HALF_Z;

  const toPx = (wx: number) => ((wx - viewMinX) / (MINIMAP_VIEW_HALF_X * 2)) * w;
  const toPy = (wz: number) => ((wz - viewMinZ) / (MINIMAP_VIEW_HALF_Z * 2)) * h;
  const scaleR = w / (MINIMAP_VIEW_HALF_X * 2);

  minimapCtx.clearRect(0, 0, w, h);

  // Open parchment sea backdrop beyond world bounds
  minimapCtx.fillStyle = '#d9c69e';
  minimapCtx.fillRect(0, 0, w, h);

  // Blit cropped sub-rectangle of the pre-rendered 60×50 Fantatopia base canvas
  const clipMinX = Math.max(-MAP_HALF_X, viewMinX);
  const clipMaxX = Math.min(MAP_HALF_X, viewMaxX);
  const clipMinZ = Math.max(-MAP_HALF_Z, viewMinZ);
  const clipMaxZ = Math.min(MAP_HALF_Z, viewMaxZ);

  if (clipMaxX > clipMinX && clipMaxZ > clipMinZ) {
    const sx = ((clipMinX + MAP_HALF_X) / (MAP_HALF_X * 2)) * fantatopiaBaseCanvas.width;
    const sy = ((clipMinZ + MAP_HALF_Z) / (MAP_HALF_Z * 2)) * fantatopiaBaseCanvas.height;
    const sw = ((clipMaxX - clipMinX) / (MAP_HALF_X * 2)) * fantatopiaBaseCanvas.width;
    const sh = ((clipMaxZ - clipMinZ) / (MAP_HALF_Z * 2)) * fantatopiaBaseCanvas.height;
    const dx = toPx(clipMinX);
    const dy = toPy(clipMinZ);
    const dw = toPx(clipMaxX) - dx;
    const dh = toPy(clipMaxZ) - dy;
    minimapCtx.drawImage(fantatopiaBaseCanvas, sx, sy, sw, sh, dx, dy, dw, dh);

    // Subtle ink world boundary line if visible
    minimapCtx.strokeStyle = 'rgba(83, 67, 45, 0.55)';
    minimapCtx.lineWidth = 1.2;
    minimapCtx.strokeRect(
      toPx(-MAP_HALF_X),
      toPy(-MAP_HALF_Z),
      (MAP_HALF_X * 2) * scaleR,
      (MAP_HALF_Z * 2) * (h / (MINIMAP_VIEW_HALF_Z * 2)),
    );
  }

  // Whirlpools (animated indigo swirls)
  for (const wp of WHIRLPOOLS) {
    const wx = toPx(wp.x);
    const wy = toPy(wp.z);
    if (wx < -24 || wx > w + 24 || wy < -24 || wy > h + 24) continue;
    const wr = Math.max(5.5, wp.radius * scaleR);
    minimapCtx.strokeStyle = 'rgba(30, 64, 145, 0.62)';
    minimapCtx.lineWidth = 1.1;
    minimapCtx.beginPath();
    minimapCtx.arc(wx, wy, wr, 0, Math.PI * 2);
    minimapCtx.stroke();

    const rot = snap.time * 1.4;
    minimapCtx.beginPath();
    minimapCtx.arc(wx, wy, wr * 0.56, rot, rot + Math.PI * 1.25);
    minimapCtx.stroke();
  }

  // Nearby Ports & Sea Wonders
  const discoveries = me?.discoveries ?? [];
  minimapCtx.font = 'bold 9px "Noto Serif TC", system-ui, sans-serif';
  minimapCtx.textAlign = 'center';
  minimapCtx.textBaseline = 'top';

  for (const port of PORTS) {
    const px = toPx(port.x);
    const py = toPy(port.z);
    if (px < -30 || px > w + 30 || py < -30 || py > h + 30) continue;

    if (port.isDiscoveryOnly) {
      const discovered = discoveries.includes(port.id);
      if (discovered) {
        minimapCtx.fillStyle = '#0ea5e9';
        minimapCtx.beginPath();
        minimapCtx.arc(px, py, 3.8, 0, Math.PI * 2);
        minimapCtx.fill();
        minimapCtx.strokeStyle = 'rgba(14, 116, 144, 0.6)';
        minimapCtx.lineWidth = 1.1;
        minimapCtx.beginPath();
        minimapCtx.arc(px, py, 6.5, 0, Math.PI * 2);
        minimapCtx.stroke();
      } else {
        minimapCtx.strokeStyle = 'rgba(71, 85, 105, 0.75)';
        minimapCtx.lineWidth = 1.2;
        minimapCtx.beginPath();
        minimapCtx.arc(px, py, 3.2, 0, Math.PI * 2);
        minimapCtx.stroke();
      }
      const short = loc(PORT_SHORT_LABELS[port.id], currentLang);
      const text = discovered ? short : `?${short}`;
      const tw = minimapCtx.measureText(text).width;
      const ly = py + 5;
      minimapCtx.fillStyle = 'rgba(246, 236, 212, 0.82)';
      minimapCtx.fillRect(px - tw / 2 - 2, ly - 1, tw + 4, 11);
      minimapCtx.fillStyle = discovered ? '#0c4a6e' : '#475569';
      minimapCtx.fillText(text, px, ly);
      continue;
    }

    // Safe harbor / outlaw cove ring
    const hr = Math.max(6.5, port.harborRadius * scaleR);
    minimapCtx.strokeStyle =
      port.kingdom === 'outlaw' ? 'rgba(185, 28, 28, 0.58)' : 'rgba(16, 128, 92, 0.55)';
    minimapCtx.lineWidth = 1.1;
    minimapCtx.beginPath();
    minimapCtx.arc(px, py, hr, 0, Math.PI * 2);
    minimapCtx.stroke();

    // Market Boom pulsing golden glow
    const isBoomPort = Boolean(snap.marketEvent && snap.marketEvent.portId === port.id);
    if (isBoomPort) {
      const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.006);
      minimapCtx.strokeStyle = `rgba(245, 158, 11, ${(0.65 + pulse * 0.35).toFixed(2)})`;
      minimapCtx.lineWidth = 2.2;
      minimapCtx.beginPath();
      minimapCtx.arc(px, py, hr + 3 + pulse * 2.5, 0, Math.PI * 2);
      minimapCtx.stroke();
    }

    // Port core
    const coreR = Math.max(3.8, port.radius * scaleR);
    minimapCtx.fillStyle = KINGDOM_MINIMAP_COLOR[port.kingdom];
    minimapCtx.strokeStyle = '#3b2410';
    minimapCtx.lineWidth = 1.1;
    minimapCtx.beginPath();
    minimapCtx.arc(px, py, coreR, 0, Math.PI * 2);
    minimapCtx.fill();
    minimapCtx.stroke();

    // Port name label with parchment backing
    const short = loc(PORT_SHORT_LABELS[port.id], currentLang);
    const labelText = isBoomPort ? `🔥${short}` : short;
    const tw = minimapCtx.measureText(labelText).width;
    const labelX = Math.max(tw / 2 + 4, Math.min(w - tw / 2 - 4, px));
    const labelY = py > h - 24 ? py - 14 : py + coreR + 3;
    minimapCtx.fillStyle = 'rgba(246, 236, 212, 0.84)';
    minimapCtx.fillRect(labelX - tw / 2 - 2, labelY - 1, tw + 4, 11);
    minimapCtx.fillStyle = '#2d1a0b';
    minimapCtx.fillText(labelText, labelX, labelY);
  }

  // Phase 14 (v1.4): Nearby Open-Sea Wonders (subtle teal/gold diamond markers)
  for (const wonder of SEA_WONDERS) {
    const wx = toPx(wonder.x);
    const wy = toPy(wonder.z);
    if (wx < -12 || wx > w + 12 || wy < -12 || wy > h + 12) continue;
    const charted = discoveries.includes(wonder.id);
    const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.005 + wonder.x * 0.002);
    minimapCtx.save();
    minimapCtx.translate(wx, wy);
    minimapCtx.strokeStyle = charted
      ? 'rgba(255, 216, 107, 0.7)'
      : `rgba(94, 242, 255, ${(0.45 + pulse * 0.45).toFixed(2)})`;
    minimapCtx.lineWidth = 1.1;
    minimapCtx.beginPath();
    minimapCtx.arc(0, 0, charted ? 5.6 : 5.2 + pulse * 2.2, 0, Math.PI * 2);
    minimapCtx.stroke();

    minimapCtx.fillStyle = charted ? '#ffd86b' : '#5ef2ff';
    minimapCtx.strokeStyle = charted ? '#78350f' : '#0f766e';
    minimapCtx.lineWidth = 1.1;
    minimapCtx.beginPath();
    minimapCtx.moveTo(0, -4.2);
    minimapCtx.lineTo(4.2, 0);
    minimapCtx.lineTo(0, 4.2);
    minimapCtx.lineTo(-4.2, 0);
    minimapCtx.closePath();
    minimapCtx.fill();
    minimapCtx.stroke();
    minimapCtx.restore();
  }

  // Phase 17 (v1.7): Active Treasure Map pulsing crimson-gold ✖ marker on minimap
  if (me?.activeTreasureMap) {
    const tx = toPx(me.activeTreasureMap.x);
    const ty = toPy(me.activeTreasureMap.z);
    if (tx >= -10 && tx <= w + 10 && ty >= -10 && ty <= h + 10) {
      const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.008);
      minimapCtx.save();
      minimapCtx.translate(tx, ty);
      minimapCtx.strokeStyle = `rgba(251, 191, 36, ${(0.55 + pulse * 0.45).toFixed(2)})`;
      minimapCtx.lineWidth = 1.4;
      minimapCtx.beginPath();
      minimapCtx.arc(0, 0, 5.5 + pulse * 2.5, 0, Math.PI * 2);
      minimapCtx.stroke();

      minimapCtx.strokeStyle = '#dc2626';
      minimapCtx.lineWidth = 2.4;
      minimapCtx.lineCap = 'round';
      minimapCtx.beginPath();
      minimapCtx.moveTo(-4, -4);
      minimapCtx.lineTo(4, 4);
      minimapCtx.moveTo(4, -4);
      minimapCtx.lineTo(-4, 4);
      minimapCtx.stroke();

      minimapCtx.strokeStyle = '#fde047';
      minimapCtx.lineWidth = 1.1;
      minimapCtx.beginPath();
      minimapCtx.moveTo(-3.5, -3.5);
      minimapCtx.lineTo(3.5, 3.5);
      minimapCtx.moveTo(3.5, -3.5);
      minimapCtx.lineTo(-3.5, 3.5);
      minimapCtx.stroke();
      minimapCtx.restore();
    }
  }

  // Chests, Relics & Northern Demon Cores
  for (const c of snap.chests) {
    const cx = toPx(c.x);
    const cy = toPy(c.z);
    if (cx < -8 || cx > w + 8 || cy < -8 || cy > h + 8) continue;
    if (c.isRelic) {
      minimapCtx.fillStyle = '#f59e0b';
      minimapCtx.strokeStyle = '#065f46';
      minimapCtx.lineWidth = 1;
      minimapCtx.beginPath();
      minimapCtx.arc(cx, cy, 3.2, 0, Math.PI * 2);
      minimapCtx.fill();
      minimapCtx.stroke();
    } else if (c.isDemonCore) {
      minimapCtx.fillStyle = '#7c3aed';
      minimapCtx.beginPath();
      minimapCtx.arc(cx, cy, 3.2, 0, Math.PI * 2);
      minimapCtx.fill();
      minimapCtx.fillStyle = '#38f8ff';
      minimapCtx.beginPath();
      minimapCtx.arc(cx, cy, 1.5, 0, Math.PI * 2);
      minimapCtx.fill();
    } else {
      minimapCtx.fillStyle = c.isPlunder ? '#ea580c' : '#d97706';
      minimapCtx.fillRect(cx - 1.5, cy - 1.5, 3, 3);
    }
  }

  // Nearby Ships, Demon Boss & Abyssal Jade Leviathan
  let bossShip: SerializedShip | null = null;
  let serpentShip: SerializedShip | null = null;
  for (const s of snap.ships) {
    if (!s.alive || s.id === me?.id) continue;
    if (s.isSeaSerpent) {
      serpentShip = s;
      continue;
    }
    if (s.isBoss) {
      bossShip = s;
      continue;
    }
    const sx = toPx(s.x);
    const sy = toPy(s.z);
    if (sx < -8 || sx > w + 8 || sy < -8 || sy > h + 8) continue;
    if (s.kind === 'demon') {
      minimapCtx.fillStyle = 'rgba(124, 58, 237, 0.35)';
      minimapCtx.beginPath();
      minimapCtx.arc(sx, sy, 4.5, 0, Math.PI * 2);
      minimapCtx.fill();
      minimapCtx.fillStyle = '#0891b2';
      minimapCtx.beginPath();
      minimapCtx.arc(sx, sy, 2.4, 0, Math.PI * 2);
      minimapCtx.fill();
    } else if (s.kind === 'pirate') {
      minimapCtx.fillStyle = '#dc2626';
      minimapCtx.beginPath();
      minimapCtx.arc(sx, sy, 2.6, 0, Math.PI * 2);
      minimapCtx.fill();
    } else if (s.kind === 'merchant') {
      minimapCtx.fillStyle = '#b45309';
      minimapCtx.beginPath();
      minimapCtx.arc(sx, sy, 2.3, 0, Math.PI * 2);
      minimapCtx.fill();
    } else {
      minimapCtx.fillStyle = '#1e3a5f';
      minimapCtx.strokeStyle = '#f8fafc';
      minimapCtx.lineWidth = 0.8;
      minimapCtx.beginPath();
      minimapCtx.arc(sx, sy, 2.9, 0, Math.PI * 2);
      minimapCtx.fill();
      minimapCtx.stroke();
    }
  }

  if (bossShip) {
    const bx = toPx(bossShip.x);
    const by = toPy(bossShip.z);
    if (bx >= -12 && bx <= w + 12 && by >= -12 && by <= h + 12) {
      minimapCtx.save();
      minimapCtx.translate(bx, by);
      minimapCtx.fillStyle = 'rgba(34, 211, 238, 0.38)';
      minimapCtx.beginPath();
      minimapCtx.arc(0, 0, 7.5, 0, Math.PI * 2);
      minimapCtx.fill();
      minimapCtx.fillStyle = '#0891b2';
      minimapCtx.strokeStyle = '#e0f2fe';
      minimapCtx.lineWidth = 1.2;
      minimapCtx.beginPath();
      minimapCtx.moveTo(0, -5.5);
      minimapCtx.lineTo(5.5, 0);
      minimapCtx.lineTo(0, 5.5);
      minimapCtx.lineTo(-5.5, 0);
      minimapCtx.closePath();
      minimapCtx.fill();
      minimapCtx.stroke();
      minimapCtx.restore();
    }
  }

  if (serpentShip) {
    const sx = toPx(serpentShip.x);
    const sy = toPy(serpentShip.z);
    if (sx >= -12 && sx <= w + 12 && sy >= -12 && sy <= h + 12) {
      minimapCtx.save();
      minimapCtx.translate(sx, sy);
      minimapCtx.fillStyle = 'rgba(16, 185, 129, 0.36)';
      minimapCtx.beginPath();
      minimapCtx.arc(0, 0, 8, 0, Math.PI * 2);
      minimapCtx.fill();
      minimapCtx.fillStyle = '#10b981';
      minimapCtx.strokeStyle = '#fef08a';
      minimapCtx.lineWidth = 1.3;
      minimapCtx.beginPath();
      minimapCtx.moveTo(0, -6);
      minimapCtx.lineTo(6, 0);
      minimapCtx.lineTo(0, 6);
      minimapCtx.lineTo(-6, 0);
      minimapCtx.closePath();
      minimapCtx.fill();
      minimapCtx.stroke();
      minimapCtx.font = '8px system-ui, sans-serif';
      minimapCtx.textAlign = 'center';
      minimapCtx.textBaseline = 'middle';
      minimapCtx.fillText('🐉', 0, 0.5);
      minimapCtx.restore();
    }
  }

  // Phase 6: Pulsing crimson-gold star/flare ring for active Sea Encounter
  if (snap.seaEncounter) {
    const ex = toPx(snap.seaEncounter.x);
    const ey = toPy(snap.seaEncounter.z);
    if (ex >= -14 && ex <= w + 14 && ey >= -14 && ey <= h + 14) {
      const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.008);
      minimapCtx.save();
      minimapCtx.translate(ex, ey);
      minimapCtx.strokeStyle = `rgba(248, 113, 113, ${(0.55 + pulse * 0.45).toFixed(2)})`;
      minimapCtx.lineWidth = 1.8;
      minimapCtx.beginPath();
      minimapCtx.arc(0, 0, 7 + pulse * 4, 0, Math.PI * 2);
      minimapCtx.stroke();

      minimapCtx.fillStyle = 'rgba(239, 68, 68, 0.28)';
      minimapCtx.beginPath();
      minimapCtx.arc(0, 0, 6.5, 0, Math.PI * 2);
      minimapCtx.fill();

      minimapCtx.fillStyle = '#fbbf24';
      minimapCtx.strokeStyle = '#dc2626';
      minimapCtx.lineWidth = 1.1;
      minimapCtx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const r = i % 2 === 0 ? 5.6 : 2.3;
        if (i === 0) minimapCtx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else minimapCtx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      minimapCtx.closePath();
      minimapCtx.fill();
      minimapCtx.stroke();
      minimapCtx.restore();
    }
  }

  // Phase 27 (v2.7): Pulsing crimson ☠️ dots for active Wanted Pirate Lords
  for (const bounty of snap.wantedBounties ?? []) {
    const bx = toPx(bounty.x);
    const by = toPy(bounty.z);
    if (bx < -12 || bx > w + 12 || by < -12 || by > h + 12) continue;
    const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.0085 + bounty.x * 0.002);
    minimapCtx.save();
    minimapCtx.translate(bx, by);
    minimapCtx.strokeStyle = `rgba(220, 38, 38, ${(0.55 + pulse * 0.45).toFixed(2)})`;
    minimapCtx.lineWidth = 1.6;
    minimapCtx.beginPath();
    minimapCtx.arc(0, 0, 5.5 + pulse * 3, 0, Math.PI * 2);
    minimapCtx.stroke();

    minimapCtx.fillStyle = '#991b1b';
    minimapCtx.strokeStyle = '#fde047';
    minimapCtx.lineWidth = 1.2;
    minimapCtx.beginPath();
    minimapCtx.arc(0, 0, 4.4, 0, Math.PI * 2);
    minimapCtx.fill();
    minimapCtx.stroke();

    minimapCtx.font = '8px system-ui, sans-serif';
    minimapCtx.textAlign = 'center';
    minimapCtx.textBaseline = 'middle';
    minimapCtx.fillText('☠️', 0, 0.5);
    minimapCtx.restore();
  }

  // Auto-Sail bearing line (works even when target is off-screen!)
  if (autoSailTarget && me && me.alive) {
    const resolved = resolveAutoSailTarget(autoSailTarget);
    if (resolved) {
      const mx = toPx(me.x);
      const my = toPy(me.z);
      const tx = toPx(resolved.x);
      const ty = toPy(resolved.z);
      minimapCtx.save();
      minimapCtx.strokeStyle = '#b45309';
      minimapCtx.lineWidth = 1.8;
      minimapCtx.setLineDash([5, 4]);
      minimapCtx.beginPath();
      minimapCtx.moveTo(mx, my);
      minimapCtx.lineTo(tx, ty);
      minimapCtx.stroke();
      minimapCtx.setLineDash([]);

      // If target is off-screen, draw an edge bearing indicator
      if (tx < 4 || tx > w - 4 || ty < 4 || ty > h - 4) {
        const dx = tx - mx;
        const dy = ty - my;
        const pad = 7;
        const tX =
          dx !== 0
            ? (dx > 0 ? w - pad - mx : pad - mx) / dx
            : Number.POSITIVE_INFINITY;
        const tY =
          dy !== 0
            ? (dy > 0 ? h - pad - my : pad - my) / dy
            : Number.POSITIVE_INFINITY;
        const tEdge = Math.min(Math.abs(tX), Math.abs(tY));
        if (Number.isFinite(tEdge) && tEdge > 0 && tEdge < 1) {
          const ex = mx + dx * tEdge;
          const ey = my + dy * tEdge;
          minimapCtx.fillStyle = '#d97706';
          minimapCtx.strokeStyle = '#fef3c7';
          minimapCtx.lineWidth = 1.1;
          minimapCtx.beginPath();
          minimapCtx.arc(ex, ey, 3.2, 0, Math.PI * 2);
          minimapCtx.fill();
          minimapCtx.stroke();
        }
      }
      minimapCtx.restore();
    }
  }

  // Local captain centered heading arrow
  if (me && me.alive) {
    const mx = toPx(me.x);
    const my = toPy(me.z);
    const angle = Math.atan2(Math.cos(me.heading), Math.sin(me.heading));
    minimapCtx.save();
    minimapCtx.translate(mx, my);
    minimapCtx.rotate(angle);
    minimapCtx.fillStyle = '#c83e32';
    minimapCtx.strokeStyle = '#fef3c7';
    minimapCtx.lineWidth = 1.4;
    minimapCtx.beginPath();
    minimapCtx.moveTo(6.8, 0);
    minimapCtx.lineTo(-4.6, -4.1);
    minimapCtx.lineTo(-2.4, 0);
    minimapCtx.lineTo(-4.6, 4.1);
    minimapCtx.closePath();
    minimapCtx.fill();
    minimapCtx.stroke();
    minimapCtx.restore();
  }

  // Crisp inner ink border
  minimapCtx.strokeStyle = 'rgba(83, 67, 45, 0.55)';
  minimapCtx.lineWidth = 1.2;
  minimapCtx.strokeRect(0.6, 0.6, w - 1.2, h - 1.2);

  // Compass North hint (top-center)
  minimapCtx.save();
  minimapCtx.font = 'bold 9px Georgia, serif';
  minimapCtx.textAlign = 'center';
  minimapCtx.textBaseline = 'top';
  minimapCtx.fillStyle = 'rgba(45, 26, 11, 0.78)';
  minimapCtx.fillRect(w / 2 - 7, 2, 14, 11);
  minimapCtx.fillStyle = '#f6e8c3';
  minimapCtx.fillText('N', w / 2, 3);
  minimapCtx.restore();

  // Bottom-right compact pill: Tab switch hint
  minimapCtx.save();
  const hint = t(currentLang, 'minimapTabHint');
  minimapCtx.font = 'bold 8.5px system-ui, -apple-system, sans-serif';
  const hintW = minimapCtx.measureText(hint).width;
  const pillW = hintW + 10;
  const pillH = 14;
  const pillX = w - pillW - 4;
  const pillY = h - pillH - 4;
  minimapCtx.fillStyle = 'rgba(30, 22, 13, 0.78)';
  minimapCtx.strokeStyle = 'rgba(229, 193, 108, 0.65)';
  minimapCtx.lineWidth = 0.9;
  minimapCtx.beginPath();
  minimapCtx.roundRect(pillX, pillY, pillW, pillH, 4);
  minimapCtx.fill();
  minimapCtx.stroke();
  minimapCtx.fillStyle = '#f7e6bd';
  minimapCtx.textAlign = 'center';
  minimapCtx.textBaseline = 'middle';
  minimapCtx.fillText(hint, pillX + pillW / 2, pillY + pillH / 2 + 0.5);
  minimapCtx.restore();
}

// ---------------------------------------------------------------------------
// Phase 3: Weather Pill, Floating Combat/Loot FX, Auto-Sail & Sea Chart
// ---------------------------------------------------------------------------

const TIME_PHASE_UI: Record<TimePhase, { icon: string; key: string }> = {
  dawn: { icon: '🌅', key: 'timeDawn' },
  day: { icon: '☀️', key: 'timeDay' },
  dusk: { icon: '🌇', key: 'timeDusk' },
  night: { icon: '🌙', key: 'timeNight' },
};

const WEATHER_KEY_MAP: Record<WeatherKind, string> = {
  clear: 'weatherClear',
  monsoon: 'weatherMonsoon',
  storm: 'weatherStorm',
  frost_mist: 'weatherFrostMist',
};

function updateWeatherHudPill(timeOfDay: number, weather: WeatherKind, force = false): void {
  const phase = getTimePhase(timeOfDay);
  const sig = `${phase}|${weather}|${currentLang}`;
  if (!force && sig === lastWeatherPillSig) return;
  lastWeatherPillSig = sig;
  const phaseInfo = TIME_PHASE_UI[phase];
  const weatherKey = WEATHER_KEY_MAP[weather] ?? 'weatherClear';
  hudWeatherPill.textContent = `${phaseInfo.icon} ${t(currentLang, phaseInfo.key)} · ${t(currentLang, weatherKey)}`;
}

function updateFormationButton(f: FleetFormation): void {
  const icon = f === 'wedge' ? '⚔️' : f === 'crane' ? '🛡️' : '⛵';
  const short =
    f === 'wedge'
      ? t(currentLang, 'formationShortWedge')
      : f === 'crane'
      ? t(currentLang, 'formationShortCrane')
      : t(currentLang, 'formationShortLine');
  const fullTitle =
    f === 'wedge'
      ? t(currentLang, 'formationWedge')
      : f === 'crane'
      ? t(currentLang, 'formationCrane')
      : t(currentLang, 'formationLine');
  formationBtn.textContent = `${icon} ${short} (V)`;
  formationBtn.title = fullTitle;
}

function cycleFleetFormation(): void {
  const cur: FleetFormation = lastSelfShip?.formation ?? 'line';
  const order: FleetFormation[] = ['line', 'wedge', 'crane'];
  const next = order[(order.indexOf(cur) + 1) % order.length];
  audio.playAutoSail();
  void sendPortAction({ action: 'set_formation', formation: next });
}

function renderMaritimeHonors(me: SerializedShip | null): void {
  const achievements: { key: string; icon: string; unlocked: boolean }[] = [
    { key: 'achExplorer', icon: '🧭', unlocked: (me?.discoveries?.length ?? 1) >= 6 },
    {
      key: 'achSlayer',
      icon: '⚔️',
      unlocked: (me?.shipsSunk ?? 0) >= 3 || (me?.demonCores ?? 0) >= 1,
    },
    { key: 'achTycoon', icon: '💰', unlocked: (me?.treasuryGold ?? 0) >= 1000 },
    { key: 'achAdmiral', icon: '⚓', unlocked: (me?.escorts?.length ?? 0) >= 2 },
    { key: 'achMaster', icon: '⚡', unlocked: (me?.learnedSkills?.length ?? 0) >= 2 },
    {
      key: 'achNoble',
      icon: '👑',
      unlocked: Object.values(me?.kingdomRep ?? {}).some((v) => v >= 80),
    },
  ];
  let mask = 0;
  achievements.forEach((a, i) => {
    if (a.unlocked) mask |= 1 << i;
  });
  const sig = `${currentLang}|${mask}`;
  if (sig === lastAchSig) return;
  lastAchSig = sig;
  codexAchievementsEl.innerHTML = achievements
    .map(
      (a) =>
        `<span class="ach-pill${a.unlocked ? ' unlocked' : ''}">${a.icon} ${escapeHtml(
          t(currentLang, a.key),
        )}</span>`,
    )
    .join('');
}

function spawnFloatingFx(
  worldX: number,
  worldY: number,
  worldZ: number,
  text: string,
  variant: 'dmg' | 'crit' | 'gold' | 'relic' | 'heal',
): void {
  const proj = oceanScene.projectToScreen(worldX, worldY, worldZ);
  if (!proj.visible) return;
  while (floatingFxLayer.children.length >= 24) {
    floatingFxLayer.removeChild(floatingFxLayer.firstChild!);
  }
  const el = document.createElement('div');
  el.className = `floating-fx fx-${variant}`;
  el.style.left = `${proj.x.toFixed(1)}px`;
  el.style.top = `${proj.y.toFixed(1)}px`;
  el.textContent = text;
  floatingFxLayer.appendChild(el);
  window.setTimeout(() => el.remove(), 980);
}

function processSnapshotEvents(events: WorldEvent[]): void {
  if (!events || events.length === 0) return;
  for (const ev of events) {
    switch (ev.type) {
      case 'hit': {
        if (typeof ev.amount === 'number' && ev.amount > 0) {
          const amt = Math.round(ev.amount);
          const isCrit = amt >= 45;
          spawnFloatingFx(ev.x, ev.y + 8, ev.z, `-${amt}`, isCrit ? 'crit' : 'dmg');
        }
        break;
      }
      case 'pickup': {
        const rawText = `${ev.textI18n?.['zh-TW'] ?? ''} ${ev.text ?? ''}`;
        const isRelic =
          /秘寶|秘宝|relic|加護|blessing/i.test(rawText) ||
          (typeof ev.amount === 'number' && ev.amount >= 120);
        if (isRelic) {
          if (ev.shipId === myPlayerId) {
            audio.playRelicChime();
          }
          const label =
            typeof ev.amount === 'number' && ev.amount > 0
              ? `✨ +${Math.round(ev.amount)} ${t(currentLang, 'unit_tael')}`
              : `✨ ${t(currentLang, 'relicFound')}`;
          spawnFloatingFx(ev.x, ev.y + 7, ev.z, label, 'relic');
        } else if (typeof ev.amount === 'number' && ev.amount > 0) {
          spawnFloatingFx(
            ev.x,
            ev.y + 7,
            ev.z,
            `+${Math.round(ev.amount)} ${t(currentLang, 'unit_tael')}`,
            'gold',
          );
        }
        break;
      }
      case 'brace': {
        if (typeof ev.amount === 'number' && ev.amount > 0 && ev.shipId === myPlayerId) {
          spawnFloatingFx(ev.x, ev.y + 8, ev.z, `+${Math.round(ev.amount)} HP`, 'heal');
        }
        break;
      }
      case 'boss_spawn': {
        audio.playBossHorn();
        if (!ev.textI18n && !ev.text) {
          pushCallout(`☠ ${t(currentLang, 'bossBannerTitle')}`, 'boss');
        }
        break;
      }
      case 'boss_pulse': {
        audio.playBossHorn();
        const pulseMsg = ev.textI18n ? loc(ev.textI18n, currentLang) : ev.text;
        if (pulseMsg) {
          pushCallout(pulseMsg, 'boss');
        }
        break;
      }
      case 'boss_defeat': {
        audio.playRelicChime();
        if (!ev.textI18n && !ev.text) {
          pushCallout(`🏆 ${t(currentLang, 'bossBannerTitle')}`, 'boss');
        }
        break;
      }
      case 'weather_change': {
        if (!ev.textI18n && !ev.text) {
          pushCallout(t(currentLang, WEATHER_KEY_MAP[lastSnapshot?.weather ?? 'clear']), 'info');
        }
        break;
      }
      case 'market_boom': {
        audio.playAutoSail();
        break;
      }
      case 'sea_encounter': {
        audio.playAutoSail();
        break;
      }
      case 'encounter_clear': {
        audio.playRelicChime();
        break;
      }
      case 'wonder_discovered': {
        if (ev.shipId === myPlayerId) {
          audio.playDiscoveryFanfare();
          triggerHaptic(24);
          if (!ev.textI18n && !ev.text) {
            const wonder = ev.wonderId ? SEA_WONDER_BY_ID[ev.wonderId] : null;
            if (wonder) {
              pushCallout(`★ ${loc(wonder.name, currentLang)}`, 'discovery');
            }
          }
          if (typeof ev.amount === 'number' && ev.amount > 0) {
            spawnFloatingFx(
              ev.x,
              ev.y + 10,
              ev.z,
              `★ +${Math.round(ev.amount)} ${t(currentLang, 'unit_tael')}`,
              'relic',
            );
          }
        }
        break;
      }
      case 'dividend_payout': {
        if (ev.shipId === myPlayerId) {
          audio.playInvestChime();
          const amt = typeof ev.amount === 'number' ? Math.round(ev.amount) : 0;
          if (amt > 0) {
            spawnFloatingFx(
              ev.x,
              ev.y + 8,
              ev.z,
              `🏛️ +${amt} ${t(currentLang, 'unit_tael')}`,
              'gold',
            );
          }
          const divMsg = ev.textI18n
            ? loc(ev.textI18n, currentLang)
            : ev.text ?? `🏛️ +${amt} ${t(currentLang, 'unit_tael')}`;
          pushCallout(divMsg, 'bank');
        }
        break;
      }
      case 'treasure_found': {
        if (ev.shipId === myPlayerId) {
          audio.playTreasureFound();
          triggerHaptic(28);
          const amt = typeof ev.amount === 'number' ? Math.round(ev.amount) : 0;
          if (amt > 0) {
            spawnFloatingFx(
              ev.x,
              ev.y + 10,
              ev.z,
              `✖ +${amt} ${t(currentLang, 'unit_tael')}`,
              'gold',
            );
          }
          const treasureMsg = ev.textI18n
            ? loc(ev.textI18n, currentLang)
            : ev.text ?? `✖ +${amt} ${t(currentLang, 'unit_tael')}`;
          pushCallout(treasureMsg, 'bank');
        }
        break;
      }
      case 'boarding_clash': {
        if (ev.shipId === myPlayerId || ev.targetId === myPlayerId) {
          audio.playBoardingClash();
          triggerHaptic(22);
          const amt = typeof ev.amount === 'number' ? Math.round(ev.amount) : 0;
          if (amt > 0 && ev.shipId === myPlayerId) {
            spawnFloatingFx(
              ev.x,
              ev.y + 9,
              ev.z,
              `⚔️ +${amt} ${t(currentLang, 'unit_tael')}`,
              'gold',
            );
          }
          if (ev.shipId === myPlayerId && ev.duelChampName) {
            showDuelClashBanner(ev);
          }
          if (ev.duelTextI18n || ev.duelText) {
            const duelMsg = ev.duelTextI18n
              ? loc(ev.duelTextI18n, currentLang)
              : ev.duelText ?? '';
            if (duelMsg) {
              pushCallout(duelMsg, 'combat');
            }
          }
          const clashMsg = ev.textI18n
            ? loc(ev.textI18n, currentLang)
            : ev.text ?? `⚔️ +${amt} ${t(currentLang, 'unit_tael')}`;
          pushCallout(clashMsg, 'combat');
        }
        break;
      }
      case 'bounty_claimed': {
        if (ev.shipId === myPlayerId) {
          audio.playBountyClaimed();
          triggerHaptic(28);
          const amt = typeof ev.amount === 'number' ? Math.round(ev.amount) : 0;
          spawnFloatingFx(
            ev.x,
            ev.y + 11,
            ev.z,
            `☠️ +${amt} ${t(currentLang, 'unit_tael')}`,
            'gold',
          );
          const bountyMsg = ev.textI18n
            ? loc(ev.textI18n, currentLang)
            : ev.text ?? `☠️ +${amt} ${t(currentLang, 'unit_tael')}`;
          pushCallout(bountyMsg, 'bank');
        }
        break;
      }
      case 'port_captured': {
        audio.playPortCapture();
        const amt = typeof ev.amount === 'number' ? Math.round(ev.amount) : 250;
        if (ev.shipId === myPlayerId) {
          triggerHaptic(30);
          spawnFloatingFx(
            ev.x,
            ev.y + 12,
            ev.z,
            `🚩 +${amt} ${t(currentLang, 'unit_tael')}`,
            'gold',
          );
        }
        const captureMsg = ev.textI18n
          ? loc(ev.textI18n, currentLang)
          : ev.text ?? `🚩 +${amt} ${t(currentLang, 'unit_tael')}`;
        pushCallout(captureMsg, 'bank');
        break;
      }
      case 'trade_route_complete': {
        if (ev.shipId === myPlayerId) {
          audio.playInvestChime();
          triggerHaptic(22);
          const amt = typeof ev.amount === 'number' ? Math.round(ev.amount) : 0;
          spawnFloatingFx(
            ev.x,
            ev.y + 10,
            ev.z,
            `⛵ +${amt} ${t(currentLang, 'unit_tael')}`,
            'gold',
          );
          const convoyMsg = ev.textI18n
            ? loc(ev.textI18n, currentLang)
            : ev.text ?? `⛵ +${amt} ${t(currentLang, 'unit_tael')}`;
          pushCallout(convoyMsg, 'bank');
        }
        break;
      }
      case 'supplies_gathered': {
        if (ev.shipId === myPlayerId) {
          audio.playSupplySplash();
          triggerHaptic(14);
          const amt = typeof ev.amount === 'number' ? Math.round(ev.amount) : 0;
          spawnFloatingFx(ev.x, ev.y + 9, ev.z, `🍞 +${amt}`, 'heal');
          const msg = ev.textI18n
            ? loc(ev.textI18n, currentLang)
            : ev.text ?? `🍞 +${amt}`;
          pushCallout(msg, 'info');
        }
        break;
      }
      case 'bank_interest': {
        if (ev.shipId === myPlayerId) {
          audio.playBankChime();
          const amt = typeof ev.amount === 'number' ? Math.round(ev.amount) : 0;
          spawnFloatingFx(
            ev.x,
            ev.y + 10,
            ev.z,
            `🏦 +${amt} ${t(currentLang, 'unit_tael')}`,
            'gold',
          );
          const msg = ev.textI18n
            ? loc(ev.textI18n, currentLang)
            : ev.text ?? `🏦 +${amt} ${t(currentLang, 'unit_tael')}`;
          pushCallout(msg, 'bank');
        }
        break;
      }
      case 'insurance_payout': {
        if (ev.shipId === myPlayerId) {
          audio.playBankChime();
          triggerHaptic(22);
          const amt = typeof ev.amount === 'number' ? Math.round(ev.amount) : 0;
          spawnFloatingFx(
            ev.x,
            ev.y + 11,
            ev.z,
            `🛡️ +${amt} ${t(currentLang, 'unit_tael')}`,
            'gold',
          );
          const msg = ev.textI18n
            ? loc(ev.textI18n, currentLang)
            : ev.text ?? `🛡️ +${amt} ${t(currentLang, 'unit_tael')}`;
          pushCallout(msg, 'bank');
        }
        break;
      }
      case 'officer_spar': {
        if (ev.shipId === myPlayerId) {
          audio.playBoardingClash();
          triggerHaptic(22);
          const sparOff = ev.officerId ? OFFICER_DEFS[ev.officerId] : undefined;
          const captainName = lastSelfShip?.name ?? lt('船長', '船长', 'Captain');
          const captainPortrait = getBuildingNpcPortrait(
            captainName,
            lastSelfShip?.kingdom ?? 'republic',
          );
          showDuelClashBanner(ev, {
            leftName: `⚓ ${captainName}`,
            leftPortrait: captainPortrait,
            rightName: sparOff
              ? `${sparOff.icon} ${loc(sparOff.name, currentLang)}`
              : ev.duelEnemyName ?? lt('副官', '副官', 'Officer'),
            rightPortrait: sparOff
              ? getOfficerPortrait(sparOff)
              : getBuildingNpcPortrait('沈滄瀾', 'shuntian'),
            footerText: ev.duelTextI18n
              ? loc(ev.duelTextI18n, currentLang)
              : ev.duelText ?? '',
          });
          if (ev.textI18n || ev.text) {
            const sparMsg = ev.textI18n ? loc(ev.textI18n, currentLang) : ev.text ?? '';
            if (sparMsg) {
              pushCallout(sparMsg, 'combat');
            }
          }
        }
        break;
      }
    }
  }
}

interface DuelBannerOverrides {
  leftName?: string;
  leftPortrait?: PortraitAsset;
  rightName?: string;
  rightPortrait?: PortraitAsset;
  footerText?: string;
}

function showDuelClashBanner(ev: WorldEvent, overrides?: DuelBannerOverrides): void {
  if (!ev.duelChampName && !overrides?.leftName) return;
  if (duelBannerTimer !== null) {
    window.clearTimeout(duelBannerTimer);
    duelBannerTimer = null;
  }

  const leftNameText =
    overrides?.leftName ?? (ev.duelChampName ? loc(ev.duelChampName, currentLang) : '');
  const rightNameText =
    overrides?.rightName ?? ev.duelEnemyName ?? lt('敵將', '敌将', 'Enemy');
  const champOfficer = ev.duelChampName
    ? OFFICER_LIST.find((o) => o.name['zh-TW'] === ev.duelChampName?.['zh-TW'])
    : undefined;
  const leftPortrait =
    overrides?.leftPortrait ??
    (champOfficer
      ? getOfficerPortrait(champOfficer)
      : getBuildingNpcPortrait('沈滄瀾', 'shuntian'));
  const matchedBounty = ev.targetId
    ? lastSnapshot?.wantedBounties?.find((w) => w.shipId === ev.targetId)
    : undefined;
  const targetShip = ev.targetId
    ? lastSnapshot?.ships.find((s) => s.id === ev.targetId)
    : undefined;
  const enemyFaction =
    targetShip?.kind === 'demon' || targetShip?.isBoss
      ? 'demon'
      : targetShip?.kingdom ?? 'pirate';
  const rightPortrait =
    overrides?.rightPortrait ??
    (matchedBounty
      ? getWantedBountyPortrait(matchedBounty.bountyId)
      : getEnemyDuelPortrait(enemyFaction));

  duelLeftPortrait.innerHTML = renderPortraitImg(
    leftPortrait,
    leftNameText,
    'class="duel-portrait-img"',
  );
  duelRightPortrait.innerHTML = renderPortraitImg(
    rightPortrait,
    rightNameText,
    'class="duel-portrait-img"',
  );

  duelLeftName.textContent = overrides?.leftName
    ? overrides.leftName
    : `${ev.duelChampIcon ?? '⚔️'} ${leftNameText}`;
  duelLeftStat.textContent = `${t(currentLang, 'officerMartialLabel')} ${ev.duelChampMartial ?? 0}`;
  duelRightName.textContent = rightNameText;
  duelRightStat.textContent = `${t(currentLang, 'officerMartialLabel')} ${ev.duelEnemyMartial ?? 0}`;

  const result = ev.duelResult ?? 'draw';
  const stampKey =
    result === 'win'
      ? 'duelWinStamp'
      : result === 'loss'
      ? 'duelLossStamp'
      : 'duelDrawStamp';
  const resultClass = result === 'win' ? 'is-win' : result === 'loss' ? 'is-loss' : 'is-draw';
  duelResultStamp.textContent = t(currentLang, stampKey);

  duelClashBanner.classList.remove('is-win', 'is-draw', 'is-loss');
  duelResultStamp.classList.remove('is-win', 'is-draw', 'is-loss');
  duelClashBanner.classList.add(resultClass);
  duelResultStamp.classList.add(resultClass);

  const artText = ev.duelArtName ? loc(ev.duelArtName, currentLang) : '';
  duelArtLine.textContent = artText;
  duelArtLine.classList.toggle('hidden', !artText);

  if (overrides?.footerText !== undefined) {
    duelMeleeLine.textContent = overrides.footerText;
  } else {
    const dmg = Math.round(ev.meleeDamage ?? 0);
    const silver = Math.round(ev.amount ?? 0);
    duelMeleeLine.textContent = `${lt('🔥 一擁而上！', '🔥 一拥而上！', '🔥 ALL-OUT MELEE! ')}-${dmg} HP · +${silver} ${t(
      currentLang,
      'unit_tael',
    )}`;
  }

  duelClashBanner.classList.remove('hidden');
  duelBannerTimer = window.setTimeout(() => {
    duelClashBanner.classList.add('hidden');
    duelBannerTimer = null;
  }, 3200);
}

// Auto-Sail Autopilot
function resolveAutoSailTarget(
  target: AutoSailTarget,
): { x: number; z: number; name: string; port: PortDef | null; boss: SerializedShip | null } | null {
  if (target.kind === 'port') {
    const port = PORT_BY_ID[target.portId];
    if (!port) return null;
    return { x: port.x, z: port.z, name: loc(port.name, currentLang), port, boss: null };
  }
  if (target.kind === 'wonder') {
    const wonder = SEA_WONDER_BY_ID[target.wonderId];
    if (!wonder) return null;
    return { x: wonder.x, z: wonder.z, name: loc(wonder.name, currentLang), port: null, boss: null };
  }
  if (target.kind === 'treasure') {
    const m = lastSelfShip?.activeTreasureMap;
    if (!m) return null;
    return { x: m.x, z: m.z, name: loc(m.name, currentLang), port: null, boss: null };
  }
  if (target.kind === 'encounter') {
    const enc = lastSnapshot?.seaEncounter;
    if (!enc) return null;
    return { x: enc.x, z: enc.z, name: loc(enc.titleI18n, currentLang), port: null, boss: null };
  }
  if (target.kind === 'serpent') {
    const serpent = lastSnapshot?.ships.find((s) => s.isSeaSerpent && s.alive) ?? null;
    if (!serpent) return null;
    return {
      x: serpent.x,
      z: serpent.z,
      name: t(currentLang, 'serpentName'),
      port: null,
      boss: serpent,
    };
  }
  if (target.kind === 'bounty') {
    const b = lastSnapshot?.wantedBounties?.find((w) => w.bountyId === target.bountyId) ?? null;
    if (!b) return null;
    return {
      x: b.x,
      z: b.z,
      name: `☠️ ${loc(b.name, currentLang)}`,
      port: null,
      boss: null,
    };
  }
  const boss = lastSnapshot?.ships.find((s) => s.isBoss && !s.isSeaSerpent && s.alive) ?? null;
  if (!boss) return null;
  return { x: boss.x, z: boss.z, name: t(currentLang, 'bossBannerTitle'), port: null, boss };
}

function updateAutoSailBanner(targetName?: string, distWorld?: number): void {
  if (!autoSailTarget) {
    autoSailBanner.classList.add('hidden');
    return;
  }
  const resolved = resolveAutoSailTarget(autoSailTarget);
  if (!resolved) {
    autoSailBanner.classList.add('hidden');
    return;
  }
  const name = targetName ?? resolved.name;
  const dist =
    distWorld ??
    (lastSelfShip ? Math.hypot(resolved.x - lastSelfShip.x, resolved.z - lastSelfShip.z) : 0);
  autoSailText.textContent = `🧭 ${t(currentLang, 'autoSailActive', {
    target: name,
    dist: Math.round(dist / 12),
  })}`;
  autoSailBanner.classList.remove('hidden');
}

function startAutoSail(target: AutoSailTarget): void {
  const resolved = resolveAutoSailTarget(target);
  if (!resolved) {
    pushCallout(
      lt('目標目前不在海域中。', '目标目前不在海域中。', 'Target is not currently on the sea.'),
      'info',
    );
    return;
  }
  autoSailTarget = target;
  audio.unlock();
  audio.playAutoSail();
  oceanScene.setWaypoint(resolved.x, resolved.z);
  if (isSeaChartOpen()) {
    closeSeaChartModal();
  }
  updateAutoSailBanner(resolved.name);
  sendInput({ sailLevelTarget: 2 });
}

function cancelAutoSail(silent = false): void {
  if (!autoSailTarget) return;
  autoSailTarget = null;
  oceanScene.clearWaypoint();
  autoSailBanner.classList.add('hidden');
  if (!silent) {
    pushCallout(t(currentLang, 'autoSailCancelled'), 'info');
  }
  if (isSeaChartOpen()) {
    renderSeaChartInspector();
    drawSeaChart(lastSnapshot ?? createFallbackSnapshot(), lastSelfShip);
  }
}

// Interactive Parchment Sea Chart Modal (60:50 exact inner rect inside 640×560 canvas)
const CHART_PAD_X = 20;
const CHART_PAD_Y = 30;
const CHART_W = 600;
const CHART_H = 500;

function seaChartToPx(wx: number): number {
  return CHART_PAD_X + ((wx + MAP_HALF_X) / (MAP_HALF_X * 2)) * CHART_W;
}

function seaChartToPy(wz: number): number {
  return CHART_PAD_Y + ((wz + MAP_HALF_Z) / (MAP_HALF_Z * 2)) * CHART_H;
}

function isSeaChartOpen(): boolean {
  return !seaChartModal.classList.contains('hidden');
}

function openSeaChartModal(): void {
  closeHudTrDrawer();
  if (isPortModalOpen()) {
    closePortModal();
  }
  keys.clear();
  touchRudder = 0;
  seaChartModal.classList.remove('hidden');
  renderSeaChartLegend();
  renderSeaChartInspector();
  drawSeaChart(lastSnapshot ?? createFallbackSnapshot(), lastSelfShip);
}

function closeSeaChartModal(): void {
  seaChartModal.classList.add('hidden');
  canvas.focus({ preventScroll: true });
}

function toggleSeaChartModal(): void {
  if (isSeaChartOpen()) closeSeaChartModal();
  else openSeaChartModal();
}

function renderSeaChartLegend(): void {
  const items: { color: string; label: string; shape?: 'diamond' | 'ring' }[] = [
    { color: '#c83e32', label: t(currentLang, 'seaChartLegendYou') },
    { color: '#22d3ee', label: t(currentLang, 'seaChartLegendBoss'), shape: 'diamond' },
    { color: '#10b981', label: t(currentLang, 'seaChartLegendSerpent'), shape: 'diamond' },
    { color: '#f87171', label: t(currentLang, 'seaChartLegendEncounter'), shape: 'ring' },
    { color: '#f59e0b', label: t(currentLang, 'seaChartLegendRelic') },
    { color: '#5ef2ff', label: t(currentLang, 'chartLegendWonder'), shape: 'diamond' },
    { color: '#ef4444', label: t(currentLang, 'chartLegendTreasure') },
    { color: '#fbbf24', label: t(currentLang, 'chartLegendPatron') },
    { color: '#dc2626', label: t(currentLang, 'chartLegendOccupied') },
    { color: '#b91c1c', label: t(currentLang, 'chartLegendBounty'), shape: 'ring' },
    { color: '#3b82f6', label: t(currentLang, 'seaChartLegendWhirlpool'), shape: 'ring' },
  ];
  seaChartLegend.innerHTML = items
    .map((it) => {
      const style =
        it.shape === 'ring'
          ? `display:inline-block;width:10px;height:10px;border-radius:999px;border:2px solid ${it.color};`
          : it.shape === 'diamond'
          ? `display:inline-block;width:9px;height:9px;background:${it.color};transform:rotate(45deg);`
          : `display:inline-block;width:10px;height:10px;border-radius:999px;background:${it.color};`;
      return `<span class="legend-item"><i style="${style}"></i>${escapeHtml(it.label)}</span>`;
    })
    .join('');
}

function renderSeaChartInspector(): void {
  const me = lastSelfShip;
  const snap = lastSnapshot;
  seaChartCancelBtn.textContent = t(currentLang, 'seaChartCancelAuto');
  seaChartCancelBtn.classList.toggle('hidden', autoSailTarget === null);

  if (!selectedChartTarget) {
    seaChartEmptyHint.textContent = t(currentLang, 'seaChartClickPort');
    seaChartEmptyHint.classList.remove('hidden');
    seaChartDetail.classList.add('hidden');
    return;
  }

  if (selectedChartTarget.kind === 'boss') {
    const boss = snap?.ships.find((s) => s.isBoss && !s.isSeaSerpent && s.alive) ?? null;
    if (!boss) {
      selectedChartTarget = null;
      seaChartEmptyHint.textContent = t(currentLang, 'seaChartClickPort');
      seaChartEmptyHint.classList.remove('hidden');
      seaChartDetail.classList.add('hidden');
      return;
    }
    seaChartEmptyHint.classList.add('hidden');
    seaChartDetail.classList.remove('hidden');

    chartPortName.textContent = t(currentLang, 'bossBannerTitle');
    chartPortKingdom.textContent = lt('北溟妖艦', '北溟妖舰', 'Demon Fleet');
    chartPortKingdom.className = 'badge badge-outlaw';
    chartPortBlurb.textContent = t(currentLang, 'bossRewardHint');

    const distZhang = me ? Math.round(Math.hypot(boss.x - me.x, boss.z - me.z) / 12) : 0;
    chartPortDist.textContent = `${t(currentLang, 'seaChartDistance')}：${distZhang} ${t(
      currentLang,
      'seaChartUnitZhang',
    )} · HP ${Math.ceil(boss.hp)} / ${boss.maxHp}`;
    chartProfitBox.innerHTML = '';
    chartGoodsSections.innerHTML = `<div class="chart-goods-group"><h4>${escapeHtml(
      lt('討伐戰利品', '讨伐战利品', 'Bounty Rewards'),
    )}</h4><div class="chart-goods-pills"><span class="chart-good-pill boss">💰 350 ${escapeHtml(
      t(currentLang, 'unit_tael'),
    )}</span><span class="chart-good-pill boss">🔮 ${escapeHtml(
      t(currentLang, 'hud_demon_cores'),
    )} ×2</span></div></div>`;
    seaChartSailBtn.textContent = t(currentLang, 'bossSetCourse');
    return;
  }

  if (selectedChartTarget.kind === 'serpent') {
    const serpent = snap?.ships.find((s) => s.isSeaSerpent && s.alive) ?? null;
    if (!serpent) {
      selectedChartTarget = null;
      seaChartEmptyHint.textContent = t(currentLang, 'seaChartClickPort');
      seaChartEmptyHint.classList.remove('hidden');
      seaChartDetail.classList.add('hidden');
      return;
    }
    seaChartEmptyHint.classList.add('hidden');
    seaChartDetail.classList.remove('hidden');

    chartPortName.textContent = `🐉 ${t(currentLang, 'serpentName')}`;
    chartPortKingdom.textContent = lt('西南深洋巨妖', '西南深洋巨妖', 'Abyssal Leviathan');
    chartPortKingdom.className = 'badge badge-harbor';
    chartPortBlurb.textContent = t(currentLang, 'serpentRewardHint');

    const distZhang = me ? Math.round(Math.hypot(serpent.x - me.x, serpent.z - me.z) / 12) : 0;
    chartPortDist.textContent = `${t(currentLang, 'seaChartDistance')}：${distZhang} ${t(
      currentLang,
      'seaChartUnitZhang',
    )} · HP ${Math.ceil(serpent.hp)} / ${serpent.maxHp}`;
    chartProfitBox.innerHTML = '';
    chartGoodsSections.innerHTML = `<div class="chart-goods-group"><h4>${escapeHtml(
      lt('討伐戰利品', '讨伐战利品', 'Bounty Rewards'),
    )}</h4><div class="chart-goods-pills"><span class="chart-good-pill boss">💰 320 ${escapeHtml(
      t(currentLang, 'unit_tael'),
    )}</span><span class="chart-good-pill boss">🔮 ${escapeHtml(
      t(currentLang, 'hud_demon_cores'),
    )} ×1</span></div></div>`;
    seaChartSailBtn.textContent = t(currentLang, 'bossSetCourse');
    return;
  }

  if (selectedChartTarget.kind === 'encounter') {
    const enc = snap?.seaEncounter ?? null;
    if (!enc) {
      selectedChartTarget = null;
      seaChartEmptyHint.textContent = t(currentLang, 'seaChartClickPort');
      seaChartEmptyHint.classList.remove('hidden');
      seaChartDetail.classList.add('hidden');
      return;
    }
    seaChartEmptyHint.classList.add('hidden');
    seaChartDetail.classList.remove('hidden');

    chartPortName.textContent = `🚨 ${loc(enc.titleI18n, currentLang)}`;
    chartPortKingdom.textContent = loc(KINGDOM_NAMES[enc.kingdom], currentLang);
    chartPortKingdom.className = 'badge badge-outlaw';
    chartPortBlurb.textContent = t(currentLang, 'marketBoomTimeLeft').replace(
      '{sec}',
      String(enc.remainingSec),
    );

    const distZhang = me ? Math.round(Math.hypot(enc.x - me.x, enc.z - me.z) / 12) : 0;
    chartPortDist.textContent = `${t(currentLang, 'seaChartDistance')}：${distZhang} ${t(
      currentLang,
      'seaChartUnitZhang',
    )}`;
    chartProfitBox.innerHTML = '';
    chartGoodsSections.innerHTML = `<div class="chart-goods-group"><h4>${escapeHtml(
      t(currentLang, 'encounterTickerPrefix'),
    )}</h4><div class="chart-goods-pills"><span class="chart-good-pill boss">💰 +${
      enc.rewardGold
    } ${escapeHtml(t(currentLang, 'unit_tael'))}</span><span class="chart-good-pill specialty">🏅 +${
      enc.rewardRep
    } ${escapeHtml(t(currentLang, 'repLabel'))}</span></div></div>`;
    seaChartSailBtn.textContent = t(currentLang, 'encounterSetCourse');
    return;
  }

  if (selectedChartTarget.kind === 'wonder') {
    const wonder: SeaWonderDef | undefined = SEA_WONDER_BY_ID[selectedChartTarget.wonderId];
    if (!wonder) {
      selectedChartTarget = null;
      seaChartEmptyHint.textContent = t(currentLang, 'seaChartClickPort');
      seaChartEmptyHint.classList.remove('hidden');
      seaChartDetail.classList.add('hidden');
      return;
    }
    const charted = Boolean(me?.discoveries?.includes(wonder.id));
    seaChartEmptyHint.classList.add('hidden');
    seaChartDetail.classList.remove('hidden');

    chartPortName.textContent = `${charted ? '★' : '✦'} ${loc(wonder.name, currentLang)}`;
    chartPortKingdom.textContent = loc(wonder.region, currentLang);
    chartPortKingdom.className = charted ? 'badge badge-harbor' : 'ship-chip';
    chartPortBlurb.textContent = charted
      ? loc(wonder.lore, currentLang)
      : t(currentLang, 'wonderUncharted');

    const distZhang = me ? Math.round(Math.hypot(wonder.x - me.x, wonder.z - me.z) / 12) : 0;
    chartPortDist.textContent = `${t(currentLang, 'seaChartDistance')}：${distZhang} ${t(
      currentLang,
      'seaChartUnitZhang',
    )}`;
    chartProfitBox.innerHTML = '';
    chartGoodsSections.innerHTML = `<div class="chart-goods-group"><h4>${escapeHtml(
      charted ? t(currentLang, 'wonderCharted') : t(currentLang, 'wonderUncharted'),
    )}</h4><div class="chart-goods-pills"><span class="chart-good-pill specialty">💰 +${
      wonder.rewardSilver
    } ${escapeHtml(t(currentLang, 'unit_tael'))}</span><span class="chart-good-pill specialty">🏅 +${
      wonder.rewardNotoriety
    } ${escapeHtml(t(currentLang, 'repLabel'))}</span></div></div>`;
    seaChartSailBtn.textContent = t(currentLang, 'wonderPlotCourse');
    return;
  }

  if (selectedChartTarget.kind === 'treasure') {
    const m = me?.activeTreasureMap ?? null;
    if (!m) {
      selectedChartTarget = null;
      seaChartEmptyHint.textContent = t(currentLang, 'seaChartClickPort');
      seaChartEmptyHint.classList.remove('hidden');
      seaChartDetail.classList.add('hidden');
      return;
    }
    seaChartEmptyHint.classList.add('hidden');
    seaChartDetail.classList.remove('hidden');

    chartPortName.textContent = `✖ ${loc(m.name, currentLang)}`;
    chartPortKingdom.textContent = t(currentLang, 'treasureMapActiveLabel');
    chartPortKingdom.className = `treasure-rarity-badge rarity-${m.rarity}`;
    chartPortBlurb.textContent = loc(m.clue, currentLang);

    const distZhang = me ? Math.round(Math.hypot(m.x - me.x, m.z - me.z) / 12) : 0;
    chartPortDist.textContent = `${t(currentLang, 'seaChartDistance')}：${distZhang} ${t(
      currentLang,
      'seaChartUnitZhang',
    )}`;
    chartProfitBox.innerHTML = '';
    const corePill =
      m.rewardDemonCores > 0
        ? `<span class="chart-good-pill boss">🔮 +${m.rewardDemonCores} ${escapeHtml(
            t(currentLang, 'hud_demon_cores'),
          )}</span>`
        : '';
    chartGoodsSections.innerHTML = `<div class="chart-goods-group"><h4>${escapeHtml(
      t(currentLang, 'treasureMapTitle'),
    )}</h4><div class="chart-goods-pills"><span class="chart-good-pill specialty">💰 +${
      m.rewardSilver
    } ${escapeHtml(t(currentLang, 'unit_tael'))}</span><span class="chart-good-pill specialty">🏅 +${
      m.rewardNotoriety
    } ${escapeHtml(lt('聲望', '声望', 'Renown'))}</span>${corePill}</div></div>`;
    seaChartSailBtn.textContent = t(currentLang, 'treasureMapSailBtn');
    return;
  }

  if (selectedChartTarget.kind === 'bounty') {
    const bountyId = selectedChartTarget.bountyId;
    const b = snap?.wantedBounties?.find((w) => w.bountyId === bountyId) ?? null;
    if (!b) {
      selectedChartTarget = null;
      seaChartEmptyHint.textContent = t(currentLang, 'seaChartClickPort');
      seaChartEmptyHint.classList.remove('hidden');
      seaChartDetail.classList.add('hidden');
      return;
    }
    seaChartEmptyHint.classList.add('hidden');
    seaChartDetail.classList.remove('hidden');

    chartPortName.textContent = `☠️ ${loc(b.name, currentLang)}`;
    chartPortKingdom.textContent = loc(b.title, currentLang);
    chartPortKingdom.className = 'badge badge-outlaw';
    chartPortBlurb.textContent = `⚔️ ${t(currentLang, 'bountyMartialLabel')} ${b.martialPower} · HP ${Math.ceil(
      b.hp,
    )} / ${b.maxHp}`;

    const distZhang = me ? Math.round(Math.hypot(b.x - me.x, b.z - me.z) / 12) : 0;
    chartPortDist.textContent = `${t(currentLang, 'seaChartDistance')}：${distZhang} ${t(
      currentLang,
      'seaChartUnitZhang',
    )}`;
    chartProfitBox.innerHTML = '';
    const corePill =
      b.rewardDemonCores > 0
        ? `<span class="chart-good-pill boss">🔮 +${b.rewardDemonCores} ${escapeHtml(
            t(currentLang, 'hud_demon_cores'),
          )}</span>`
        : '';
    chartGoodsSections.innerHTML = `<div class="chart-goods-group"><h4>${escapeHtml(
      t(currentLang, 'bountyBoardTitle'),
    )}</h4><div class="chart-goods-pills"><span class="chart-good-pill boss">💰 +${
      b.rewardSilver
    } ${escapeHtml(t(currentLang, 'unit_tael'))}</span><span class="chart-good-pill specialty">🏅 +${
      b.rewardNotoriety
    } ${escapeHtml(lt('聲望', '声望', 'Renown'))}</span>${corePill}</div></div>`;
    seaChartSailBtn.textContent = t(currentLang, 'bountyHuntBtn');
    return;
  }

  const port = PORT_BY_ID[selectedChartTarget.portId];
  if (!port) {
    selectedChartTarget = null;
    seaChartEmptyHint.classList.remove('hidden');
    seaChartDetail.classList.add('hidden');
    return;
  }

  seaChartEmptyHint.classList.add('hidden');
  seaChartDetail.classList.remove('hidden');

  chartPortName.textContent = loc(port.name, currentLang);
  chartPortKingdom.textContent = loc(port.kingdomName, currentLang);
  chartPortKingdom.className =
    port.kingdom === 'outlaw' ? 'badge badge-outlaw' : 'badge badge-harbor';
  chartPortBlurb.textContent = loc(port.tagline, currentLang);

  const distZhang = me ? Math.round(Math.hypot(port.x - me.x, port.z - me.z) / 12) : 0;
  chartPortDist.textContent = `${t(currentLang, 'seaChartDistance')}：${distZhang} ${t(
    currentLang,
    'seaChartUnitZhang',
  )}`;

  // Estimated Cargo Profit Here
  const activeBoom = snap?.marketEvent ?? null;
  const hasWealthAura = Boolean(me?.learnedSkills.includes('wealth_aura'));
  const portRep = me?.kingdomRep?.[port.kingdom] ?? 0;
  const investLv = me?.portInvestments?.[port.id] ?? 0;
  const officerSellBonus =
    (me ? getCombinedOfficerBonuses(me).tradeSellBonus : 0) +
    (me?.activeFigureheadId ? (FIGUREHEAD_DEFS[me.activeFigureheadId]?.tradeSellBonus ?? 0) : 0);
  const portRank = getKingdomRank(portRep);
  const cargoEntries = me
    ? Object.entries(me.cargoItems).filter(([, qty]) => Number.isFinite(qty) && qty > 0)
    : [];

  if (cargoEntries.length > 0 && !port.isDiscoveryOnly) {
    let totalRevenue = 0;
    let totalBase = 0;
    for (const [goodId, qty] of cargoEntries) {
      const def = TRADE_GOODS[goodId];
      if (!def) continue;
      totalRevenue +=
        getPortSellPrice(
          port,
          goodId,
          hasWealthAura,
          activeBoom,
          portRep,
          officerSellBonus,
          investLv,
        ) * qty;
      totalBase += def.basePrice * qty;
    }
    const netProfit = totalRevenue - totalBase;
    const sign = netProfit >= 0 ? '+' : '';
    chartProfitBox.innerHTML = `<strong>${escapeHtml(
      t(currentLang, 'seaChartHoldProfit'),
    )}：</strong>${escapeHtml(formatTael(totalRevenue))} <span style="color:${
      netProfit >= 0 ? '#6ee7b7' : '#fca5a5'
    };">(${sign}${escapeHtml(formatTael(netProfit))})</span>`;
  } else if (port.isDiscoveryOnly) {
    chartProfitBox.innerHTML = '';
  } else {
    chartProfitBox.textContent = t(currentLang, 'seaChartNoCargo');
  }

  // Specialties (Buy) & High Demand (Sell)
  chartGoodsSections.innerHTML = '';
  {
    let standingLine = `🏅 ${t(currentLang, 'repLabel')}：${loc(
      portRank.titleI18n,
      currentLang,
    )} (${portRep})`;
    if (portRank.discountPct > 0) {
      standingLine += ` · ${t(currentLang, 'repPerkFmt')
        .replace('{disc}', String(portRank.discountPct))
        .replace('{bonus}', String(portRank.bonusPct))}`;
    }
    if (portRank.freeRepair) {
      standingLine += ` · ${t(currentLang, 'repFreeRepair')}`;
    }
    const standingEl = document.createElement('div');
    standingEl.className = 'small';
    standingEl.style.cssText = 'color:#fde68a;margin-bottom:8px;font-weight:700;';
    standingEl.textContent = standingLine;
    chartGoodsSections.appendChild(standingEl);
  }
  if (!port.isDiscoveryOnly) {
    if (port.specialtyGoods.length > 0) {
      const grp = document.createElement('div');
      grp.className = 'chart-goods-group';
      const h4 = document.createElement('h4');
      h4.textContent = t(currentLang, 'seaChartSpecialties');
      const pills = document.createElement('div');
      pills.className = 'chart-goods-pills';
      for (const gid of port.specialtyGoods) {
        const g = TRADE_GOODS[gid];
        if (!g) continue;
        const p = document.createElement('span');
        p.className = 'chart-good-pill specialty';
        p.textContent = `${g.icon} ${loc(g.name, currentLang)} · ${formatTael(
          getPortBuyPrice(port, gid, portRep, investLv),
        )}`;
        pills.appendChild(p);
      }
      grp.append(h4, pills);
      chartGoodsSections.appendChild(grp);
    }

    const boomGoodIds =
      activeBoom && activeBoom.portId === port.id ? activeBoom.goodIds : [];
    const sellHighlightIds = Array.from(new Set([...port.demandGoods, ...boomGoodIds]));
    if (sellHighlightIds.length > 0) {
      const grp = document.createElement('div');
      grp.className = 'chart-goods-group';
      const h4 = document.createElement('h4');
      h4.textContent = t(currentLang, 'seaChartDemands');
      const pills = document.createElement('div');
      pills.className = 'chart-goods-pills';
      for (const gid of sellHighlightIds) {
        const g = TRADE_GOODS[gid];
        if (!g) continue;
        const isBoom = boomGoodIds.includes(gid);
        const p = document.createElement('span');
        p.className = 'chart-good-pill demand';
        p.innerHTML = `${escapeHtml(g.icon)} ${escapeHtml(loc(g.name, currentLang))} · ${escapeHtml(
          formatTael(
            getPortSellPrice(
              port,
              gid,
              hasWealthAura,
              activeBoom,
              portRep,
              officerSellBonus,
              investLv,
            ),
          ),
        )}${isBoom ? ` <span class="market-boom-badge">${escapeHtml(t(currentLang, 'marketBoomTag'))}</span>` : ''}`;
        pills.appendChild(p);
      }
      grp.append(h4, pills);
      chartGoodsSections.appendChild(grp);
    }
  } else if (port.discoveryText) {
    const p = document.createElement('p');
    p.className = 'muted small';
    p.textContent = loc(port.discoveryText, currentLang);
    chartGoodsSections.appendChild(p);
  }

  seaChartSailBtn.textContent = t(currentLang, 'seaChartAutoSail');
}

function handleSeaChartClick(e: MouseEvent): void {
  const rect = seaChartCanvas.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;
  const cx = ((e.clientX - rect.left) / rect.width) * SEA_CHART_LOGICAL_W;
  const cy = ((e.clientY - rect.top) / rect.height) * SEA_CHART_LOGICAL_H;

  // Check active Treasure Map ✖ mark first (within 22px) — immediately plot Auto-Sail
  const activeTreasure = lastSelfShip?.activeTreasureMap ?? null;
  if (activeTreasure) {
    const tx = seaChartToPx(activeTreasure.x);
    const ty = seaChartToPy(activeTreasure.z);
    if (Math.hypot(cx - tx, cy - ty) <= 22) {
      selectedChartTarget = { kind: 'treasure' };
      startAutoSail({ kind: 'treasure' });
      return;
    }
  }

  // Phase 27 (v2.7): Check active Wanted Pirate Lords (within 22px) — immediately start Auto-Sail
  for (const bounty of lastSnapshot?.wantedBounties ?? []) {
    const bx = seaChartToPx(bounty.x);
    const by = seaChartToPy(bounty.z);
    if (Math.hypot(cx - bx, cy - by) <= 22) {
      selectedChartTarget = { kind: 'bounty', bountyId: bounty.bountyId };
      startAutoSail({ kind: 'bounty', bountyId: bounty.bountyId });
      return;
    }
  }

  // Check active Sea Encounter first (within 22px)
  const enc = lastSnapshot?.seaEncounter ?? null;
  if (enc) {
    const ex = seaChartToPx(enc.x);
    const ey = seaChartToPy(enc.z);
    if (Math.hypot(cx - ex, cy - ey) <= 22) {
      selectedChartTarget = { kind: 'encounter' };
      renderSeaChartInspector();
      drawSeaChart(lastSnapshot ?? createFallbackSnapshot(), lastSelfShip);
      return;
    }
  }

  // Check Abyssal Jade Leviathan (within 22px)
  const serpent = lastSnapshot?.ships.find((s) => s.isSeaSerpent && s.alive) ?? null;
  if (serpent) {
    const sx = seaChartToPx(serpent.x);
    const sy = seaChartToPy(serpent.z);
    if (Math.hypot(cx - sx, cy - sy) <= 22) {
      selectedChartTarget = { kind: 'serpent' };
      renderSeaChartInspector();
      drawSeaChart(lastSnapshot ?? createFallbackSnapshot(), lastSelfShip);
      return;
    }
  }

  // Check Demon Boss
  const boss = lastSnapshot?.ships.find((s) => s.isBoss && !s.isSeaSerpent && s.alive) ?? null;
  if (boss) {
    const bx = seaChartToPx(boss.x);
    const by = seaChartToPy(boss.z);
    if (Math.hypot(cx - bx, cy - by) <= 24) {
      selectedChartTarget = { kind: 'boss' };
      renderSeaChartInspector();
      drawSeaChart(lastSnapshot ?? createFallbackSnapshot(), lastSelfShip);
      return;
    }
  }

  // Check Open-Sea Wonders (within 20px) — immediately plot Auto-Sail course
  for (const wonder of SEA_WONDERS) {
    const wx = seaChartToPx(wonder.x);
    const wy = seaChartToPy(wonder.z);
    if (Math.hypot(cx - wx, cy - wy) <= 20) {
      selectedChartTarget = { kind: 'wonder', wonderId: wonder.id };
      startAutoSail({ kind: 'wonder', wonderId: wonder.id });
      pushCallout(`🧭 ${t(currentLang, 'wonderPlotCourse')}：${loc(wonder.name, currentLang)}`, 'info');
      return;
    }
  }

  // Hit-test nearest port within 24px
  let bestPort: PortDef | null = null;
  let bestDist = 24;
  for (const port of PORTS) {
    const px = seaChartToPx(port.x);
    const py = seaChartToPy(port.z);
    const d = Math.hypot(cx - px, cy - py);
    if (d <= bestDist) {
      bestDist = d;
      bestPort = port;
    }
  }

  if (bestPort) {
    selectedChartTarget = { kind: 'port', portId: bestPort.id };
    renderSeaChartInspector();
    drawSeaChart(lastSnapshot ?? createFallbackSnapshot(), lastSelfShip);
  }
}

function drawSeaChart(snap: WorldSnapshot, me: SerializedShip | null): void {
  lastSeaChartDrawAt = performance.now();
  ensureCanvasRetinaBacking(seaChartCanvas, seaChartCtx, SEA_CHART_LOGICAL_W, SEA_CHART_LOGICAL_H);
  const ctx = seaChartCtx;
  const w = SEA_CHART_LOGICAL_W;
  const h = SEA_CHART_LOGICAL_H;
  const scaleR = CHART_W / (MAP_HALF_X * 2);

  ctx.clearRect(0, 0, w, h);

  // 1. Aged Parchment Outer Border Backdrop
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.48, 30, w * 0.5, h * 0.5, w * 0.72);
  bg.addColorStop(0, '#e8d7b2');
  bg.addColorStop(0.7, '#d3bc8c');
  bg.addColorStop(1, '#b5935c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Outer double calligraphic border frame
  ctx.strokeStyle = 'rgba(88, 56, 24, 0.58)';
  ctx.lineWidth = 2;
  ctx.strokeRect(8, 8, w - 16, h - 16);
  ctx.strokeStyle = 'rgba(88, 56, 24, 0.3)';
  ctx.lineWidth = 1;
  ctx.strokeRect(13, 13, w - 26, h - 26);

  // 2. Blit Pre-rendered Real 60×50 Fantatopia Parchment Base Map into exact 600×500 rect
  ctx.drawImage(fantatopiaBaseCanvas, CHART_PAD_X, CHART_PAD_Y, CHART_W, CHART_H);
  ctx.strokeStyle = 'rgba(83, 67, 45, 0.72)';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(CHART_PAD_X, CHART_PAD_Y, CHART_W, CHART_H);

  // 3. Four Kingdoms & Sea Calligraphy Labels (aligned to real Fantatopia continents)
  const cellCenterX = (col: number) => (col + 0.5) * MAP_CELL_SIZE - MAP_HALF_X;
  const cellCenterZ = (row: number) => (row + 0.5) * MAP_CELL_SIZE - MAP_HALF_Z;
  const regions: { x: number; z: number; label: LocalizedText; size?: number }[] = [
    {
      x: cellCenterX(51),
      z: cellCenterZ(22),
      label: { 'zh-TW': '順天王朝', 'zh-CN': '顺天王朝', en: 'SHUNTIAN' },
      size: 16,
    },
    {
      x: cellCenterX(8),
      z: cellCenterZ(13),
      label: { 'zh-TW': '月出帝國', 'zh-CN': '月出帝国', en: 'MOONRISE' },
      size: 15,
    },
    {
      x: cellCenterX(25.5),
      z: cellCenterZ(29.2),
      label: { 'zh-TW': '商業共和', 'zh-CN': '商业共和', en: 'REPUBLIC' },
      size: 14,
    },
    {
      x: cellCenterX(8),
      z: cellCenterZ(38.5),
      label: { 'zh-TW': '長峰民國', 'zh-CN': '长峰民国', en: 'CHANGFENG' },
      size: 15,
    },
    {
      x: cellCenterX(27),
      z: cellCenterZ(4),
      label: { 'zh-TW': '靖北', 'zh-CN': '靖北', en: 'JINGBEI' },
      size: 14,
    },
    {
      x: cellCenterX(13.5),
      z: cellCenterZ(24.5),
      label: { 'zh-TW': '萬洋', 'zh-CN': '万洋', en: 'THE FREE SEA' },
      size: 17,
    },
  ];
  ctx.save();
  ctx.fillStyle = 'rgba(72, 48, 22, 0.42)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const reg of regions) {
    ctx.font = `bold ${reg.size ?? 15}px "Noto Serif TC", "Songti TC", Georgia, serif`;
    ctx.fillText(loc(reg.label, currentLang), seaChartToPx(reg.x), seaChartToPy(reg.z));
  }
  ctx.restore();

  // 4. Subtle Wind Flow Arrows across the chart
  ctx.save();
  ctx.strokeStyle = 'rgba(26, 98, 108, 0.34)';
  ctx.lineWidth = 1.4;
  const windCanvasAngle = Math.atan2(Math.cos(snap.windAngle), Math.sin(snap.windAngle));
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      const ax = CHART_PAD_X + ((col + 0.5) / 4) * CHART_W;
      const ay = CHART_PAD_Y + ((row + 0.5) / 3) * CHART_H;
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(windCanvasAngle);
      ctx.beginPath();
      ctx.moveTo(-10, 0);
      ctx.lineTo(10, 0);
      ctx.lineTo(5, -4);
      ctx.moveTo(10, 0);
      ctx.lineTo(5, 4);
      ctx.stroke();
      ctx.restore();
    }
  }
  ctx.restore();

  // 5. Ornate Compass Rose (Bottom-Right Corner)
  ctx.save();
  const crx = CHART_PAD_X + CHART_W - 44;
  const cry = CHART_PAD_Y + CHART_H - 44;
  ctx.translate(crx, cry);
  ctx.fillStyle = 'rgba(232, 217, 182, 0.72)';
  ctx.beginPath();
  ctx.arc(0, 0, 32, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(86, 52, 22, 0.62)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.stroke();
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    const len = k % 2 === 0 ? 23 : 15;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.sin(a) * len, -Math.cos(a) * len);
    ctx.stroke();
  }
  ctx.fillStyle = '#992a20';
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.lineTo(4.2, -5);
  ctx.lineTo(-4.2, -5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#533316';
  ctx.font = 'bold 9.5px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N', 0, -30);
  ctx.fillText('S', 0, 30);
  ctx.fillText('E', 30, 0);
  ctx.fillText('W', -30, 0);
  ctx.restore();

  // 6. Whirlpools (Swirling Indigo Rings)
  for (const wp of WHIRLPOOLS) {
    const wx = seaChartToPx(wp.x);
    const wy = seaChartToPy(wp.z);
    const wr = Math.max(11, wp.radius * scaleR);
    ctx.save();
    ctx.strokeStyle = 'rgba(30, 64, 145, 0.58)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(wx, wy, wr, 0, Math.PI * 2);
    ctx.stroke();
    const rot = snap.time * 1.3;
    ctx.beginPath();
    ctx.arc(wx, wy, wr * 0.62, rot, rot + Math.PI * 1.35);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(wx, wy, wr * 0.32, -rot * 1.2, -rot * 1.2 + Math.PI * 1.2);
    ctx.stroke();
    ctx.restore();
  }

  // 7. All 9 Ports (Kingdom wax-seal markers + Safe Harbor Halos)
  const discoveries = me?.discoveries ?? [];
  for (const port of PORTS) {
    const px = seaChartToPx(port.x);
    const py = seaChartToPy(port.z);
    const isSelected =
      selectedChartTarget?.kind === 'port' && selectedChartTarget.portId === port.id;
    const isAutoTarget =
      autoSailTarget?.kind === 'port' && autoSailTarget.portId === port.id;

    // Safe harbor / outlaw / discovery halo
    const hr = Math.max(14, port.harborRadius * scaleR);
    ctx.save();
    ctx.fillStyle = port.isDiscoveryOnly
      ? 'rgba(14, 116, 144, 0.16)'
      : port.kingdom === 'outlaw'
      ? 'rgba(185, 28, 28, 0.16)'
      : 'rgba(16, 128, 92, 0.18)';
    ctx.strokeStyle = port.isDiscoveryOnly
      ? 'rgba(14, 116, 144, 0.55)'
      : port.kingdom === 'outlaw'
      ? 'rgba(185, 28, 28, 0.52)'
      : 'rgba(16, 128, 92, 0.52)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(px, py, hr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Phase 4: Pulsing golden market boom ring + 🔥 badge on booming port
    const isBoomPort = Boolean(snap.marketEvent && snap.marketEvent.portId === port.id);
    if (isBoomPort) {
      const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.006);
      ctx.strokeStyle = `rgba(255, 196, 56, ${(0.58 + pulse * 0.38).toFixed(2)})`;
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.arc(px, py, hr + 5 + pulse * 4.5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(234, 88, 12, ${(0.35 + (1 - pulse) * 0.35).toFixed(2)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(px, py, hr + 9.5 + pulse * 3, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Selection / Auto-Sail highlight ring
    if (isSelected || isAutoTarget) {
      ctx.strokeStyle = isSelected ? '#b91c1c' : '#d97706';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(px, py, hr + 4.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Port core circle
    const coreR = port.isDiscoveryOnly ? 6.5 : 8.5;
    ctx.fillStyle = port.isDiscoveryOnly
      ? discoveries.includes(port.id)
        ? '#0ea5e9'
        : '#64748b'
      : KINGDOM_MINIMAP_COLOR[port.kingdom];
    ctx.strokeStyle = '#3b2410';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(px, py, coreR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (isBoomPort) {
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🔥', px + coreR + 6, py - coreR - 4);
    }

    // Phase 16 (v1.6): Golden crown badge above Lv 5 Patron ports
    const isPatronPort = (me?.portInvestments?.[port.id] ?? 0) >= MAX_PORT_INVEST_LEVEL;
    if (isPatronPort) {
      ctx.save();
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(251, 191, 36, 0.9)';
      ctx.shadowBlur = 6;
      ctx.fillStyle = '#fde047';
      ctx.fillText('👑', px, py - coreR - 8);
      ctx.restore();
    }

    // Phase 24 (v2.4): Occupied port 🚩 banner right beside the port
    const fort = snap.portForts?.find((f) => f.portId === port.id);
    if (fort && fort.occupiedByShipId !== null) {
      ctx.save();
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(220, 38, 38, 0.85)';
      ctx.shadowBlur = 6;
      ctx.fillText('🚩', px - coreR - 8, py - coreR - 4);
      ctx.restore();
    }

    // Crisp dark-ink port name label
    const label = loc(port.name, currentLang);
    ctx.font = isSelected
      ? 'bold 12px "Noto Serif TC", system-ui, sans-serif'
      : 'bold 11px "Noto Serif TC", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const labelY = py > h - 52 ? py - 24 : py + coreR + 5;
    ctx.fillStyle = 'rgba(246, 236, 212, 0.86)';
    const tw = ctx.measureText(label).width;
    ctx.fillRect(px - tw / 2 - 4, labelY - 1, tw + 8, 15);
    ctx.fillStyle = isSelected ? '#991b1b' : '#2d1a0b';
    ctx.fillText(label, px, labelY);
    ctx.restore();
  }

  // 7b. Phase 14 (v1.4): 8 Open-Sea Wonders (★ gold if charted, pulsing ✦ teal-cyan if uncharted)
  for (const wonder of SEA_WONDERS) {
    const wx = seaChartToPx(wonder.x);
    const wy = seaChartToPy(wonder.z);
    const charted = discoveries.includes(wonder.id);
    const isAutoWonder = autoSailTarget?.kind === 'wonder' && autoSailTarget.wonderId === wonder.id;
    const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.005 + wonder.x * 0.002);

    ctx.save();
    ctx.translate(wx, wy);

    if (isAutoWonder) {
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (charted) {
      ctx.fillStyle = 'rgba(255, 216, 107, 0.22)';
      ctx.strokeStyle = 'rgba(217, 155, 38, 0.78)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.font = 'bold 14px "Noto Serif TC", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = '#5c3408';
      ctx.strokeText('★', 0, 0.5);
      ctx.fillStyle = '#ffd86b';
      ctx.fillText('★', 0, 0.5);

      const shortLabel = loc(wonder.name, currentLang);
      ctx.font = 'bold 9.5px "Noto Serif TC", system-ui, sans-serif';
      ctx.textBaseline = 'top';
      const tw = ctx.measureText(shortLabel).width;
      const ly = wy > h - 42 ? -22 : 12;
      ctx.fillStyle = 'rgba(246, 236, 212, 0.86)';
      ctx.fillRect(-tw / 2 - 3, ly - 1, tw + 6, 12.5);
      ctx.fillStyle = '#78350f';
      ctx.fillText(shortLabel, 0, ly);
    } else {
      ctx.fillStyle = `rgba(94, 242, 255, ${(0.14 + pulse * 0.14).toFixed(2)})`;
      ctx.strokeStyle = `rgba(14, 165, 183, ${(0.52 + pulse * 0.42).toFixed(2)})`;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.arc(0, 0, 9.5 + pulse * 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.font = 'bold 14px "Noto Serif TC", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = '#0f4c5c';
      ctx.strokeText('✦', 0, 0.5);
      ctx.fillStyle = '#5ef2ff';
      ctx.fillText('✦', 0, 0.5);
    }

    ctx.restore();
  }

  // 8. Floating Relic Chests (Golden-Jade Stars) & Demon Cores
  for (const c of snap.chests) {
    const cx = seaChartToPx(c.x);
    const cy = seaChartToPy(c.z);
    if (c.isRelic) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = '#065f46';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const r = i % 2 === 0 ? 7.5 : 3.2;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (c.isDemonCore) {
      ctx.fillStyle = '#7c3aed';
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 9. Live Ships, World Boss & Abyssal Jade Leviathan
  let bossShip: SerializedShip | null = null;
  let serpentShip: SerializedShip | null = null;
  for (const s of snap.ships) {
    if (!s.alive || s.id === me?.id) continue;
    if (s.isSeaSerpent) {
      serpentShip = s;
      continue;
    }
    if (s.isBoss) {
      bossShip = s;
      continue;
    }
    const sx = seaChartToPx(s.x);
    const sy = seaChartToPy(s.z);
    ctx.fillStyle =
      s.kind === 'demon'
        ? '#7c3aed'
        : s.kind === 'pirate'
        ? '#dc2626'
        : s.kind === 'merchant'
        ? '#b45309'
        : '#1e3a5f';
    ctx.beginPath();
    ctx.arc(sx, sy, s.kind === 'player' ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
  }

  if (bossShip) {
    const bx = seaChartToPx(bossShip.x);
    const by = seaChartToPy(bossShip.z);
    const isBossSel = selectedChartTarget?.kind === 'boss';
    ctx.save();
    ctx.translate(bx, by);
    if (isBossSel) {
      ctx.strokeStyle = '#b91c1c';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(34, 211, 238, 0.34)';
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0891b2';
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(10, 0);
    ctx.lineTo(0, 10);
    ctx.lineTo(-10, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0c4a6e';
    ctx.font = 'bold 10px "Noto Serif TC", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('☠', 0, 3.5);
    ctx.restore();
  }

  if (serpentShip) {
    const sx = seaChartToPx(serpentShip.x);
    const sy = seaChartToPy(serpentShip.z);
    const isSerpSel = selectedChartTarget?.kind === 'serpent';
    ctx.save();
    ctx.translate(sx, sy);
    if (isSerpSel) {
      ctx.strokeStyle = '#b91c1c';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(16, 185, 129, 0.34)';
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#10b981';
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -10.5);
    ctx.lineTo(10.5, 0);
    ctx.lineTo(0, 10.5);
    ctx.lineTo(-10.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.font = 'bold 11px "Noto Serif TC", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🐉', 0, 0.5);
    ctx.restore();
  }

  // 9b. Phase 6: Pulsing crimson-gold star/flare ring for active Sea Encounter
  if (snap.seaEncounter) {
    const ex = seaChartToPx(snap.seaEncounter.x);
    const ey = seaChartToPy(snap.seaEncounter.z);
    const isEncSel = selectedChartTarget?.kind === 'encounter';
    const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.008);
    ctx.save();
    ctx.translate(ex, ey);
    if (isEncSel) {
      ctx.strokeStyle = '#b91c1c';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = `rgba(248, 113, 113, ${(0.55 + pulse * 0.45).toFixed(2)})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, 12 + pulse * 6, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(251, 191, 36, ${(0.45 + (1 - pulse) * 0.45).toFixed(2)})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 16 + pulse * 4, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(220, 38, 38, 0.25)';
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const r = i % 2 === 0 ? 10 : 4.2;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.font = 'bold 11px "Noto Serif TC", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const encLabel = `🚨 ${t(currentLang, 'encounterTickerPrefix')}`;
    const tw = ctx.measureText(encLabel).width;
    ctx.fillStyle = 'rgba(246, 236, 212, 0.88)';
    ctx.fillRect(-tw / 2 - 4, 13, tw + 8, 15);
    ctx.fillStyle = '#991b1b';
    ctx.fillText(encLabel, 0, 14);
    ctx.restore();
  }

  // 9c. Phase 17 (v1.7): Active Treasure Map pulsing crimson-gold ✖ mark
  if (me?.activeTreasureMap) {
    const m = me.activeTreasureMap;
    const tx = seaChartToPx(m.x);
    const ty = seaChartToPy(m.z);
    const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.007);
    ctx.save();
    ctx.translate(tx, ty);

    // Concentric dashed gold rings
    ctx.strokeStyle = `rgba(251, 191, 36, ${(0.55 + pulse * 0.45).toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(0, 0, 14 + pulse * 5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(220, 38, 38, ${(0.45 + (1 - pulse) * 0.4).toFixed(2)})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, 20 + pulse * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Crimson glow backing
    ctx.fillStyle = 'rgba(220, 38, 38, 0.22)';
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();

    // Bold crimson-gold ✖ cross
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 5.4;
    ctx.beginPath();
    ctx.moveTo(-7.5, -7.5);
    ctx.lineTo(7.5, 7.5);
    ctx.moveTo(7.5, -7.5);
    ctx.lineTo(-7.5, 7.5);
    ctx.stroke();

    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-6.5, -6.5);
    ctx.lineTo(6.5, 6.5);
    ctx.moveTo(6.5, -6.5);
    ctx.lineTo(-6.5, 6.5);
    ctx.stroke();

    // Short label with parchment backing
    ctx.font = 'bold 11px "Noto Serif TC", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const rawName = loc(m.name, currentLang);
    const shortName = rawName.length > 10 ? `${rawName.slice(0, 9)}…` : rawName;
    const tLabel = `✖ ${shortName}`;
    const tw = ctx.measureText(tLabel).width;
    ctx.fillStyle = 'rgba(246, 236, 212, 0.92)';
    ctx.fillRect(-tw / 2 - 4, 14, tw + 8, 15);
    ctx.strokeStyle = 'rgba(180, 83, 9, 0.55)';
    ctx.lineWidth = 1;
    ctx.strokeRect(-tw / 2 - 4, 14, tw + 8, 15);
    ctx.fillStyle = '#991b1b';
    ctx.fillText(tLabel, 0, 15);
    ctx.restore();
  }

  // 9d. Phase 27 (v2.7): Active Wanted Pirate Lords pulsing crimson-gold ☠️ markers
  for (const bounty of snap.wantedBounties ?? []) {
    const bx = seaChartToPx(bounty.x);
    const by = seaChartToPy(bounty.z);
    const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.008 + bounty.x * 0.0015);
    ctx.save();
    ctx.translate(bx, by);

    // Dashed crimson-gold target ring
    ctx.strokeStyle = `rgba(220, 38, 38, ${(0.6 + pulse * 0.4).toFixed(2)})`;
    ctx.lineWidth = 2.1;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(0, 0, 14 + pulse * 4.5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(251, 191, 36, ${(0.5 + (1 - pulse) * 0.45).toFixed(2)})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, 19 + pulse * 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Crimson emblem badge
    ctx.fillStyle = 'rgba(153, 27, 27, 0.92)';
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('☠️', 0, 0.5);

    // Parchment-backed name label
    ctx.font = 'bold 11px "Noto Serif TC", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const bLabel = `☠️ ${loc(bounty.name, currentLang)}`;
    const bw = ctx.measureText(bLabel).width;
    ctx.fillStyle = 'rgba(246, 236, 212, 0.92)';
    ctx.fillRect(-bw / 2 - 4, 13, bw + 8, 15);
    ctx.strokeStyle = 'rgba(185, 28, 28, 0.65)';
    ctx.lineWidth = 1;
    ctx.strokeRect(-bw / 2 - 4, 13, bw + 8, 15);
    ctx.fillStyle = '#991b1b';
    ctx.fillText(bLabel, 0, 14);
    ctx.restore();
  }

  // 10. Auto-Sail Dashed Golden Course Line
  if (autoSailTarget && me && me.alive) {
    const resolved = resolveAutoSailTarget(autoSailTarget);
    if (resolved) {
      const mx = seaChartToPx(me.x);
      const my = seaChartToPy(me.z);
      const tx = seaChartToPx(resolved.x);
      const ty = seaChartToPy(resolved.z);
      ctx.save();
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 2.6;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 11. Local Player Ship Arrow
  if (me && me.alive) {
    const mx = seaChartToPx(me.x);
    const my = seaChartToPy(me.z);
    const angle = Math.atan2(Math.cos(me.heading), Math.sin(me.heading));
    ctx.save();
    ctx.translate(mx, my);
    ctx.rotate(angle);
    ctx.fillStyle = '#c83e32';
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(11, 0);
    ctx.lineTo(-7, -6.5);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-7, 6.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

// ---------------------------------------------------------------------------
// Initial Bootstrap
// ---------------------------------------------------------------------------

applyLanguage();
applyHudTlCollapsed();
