import type {
  CabinDef,
  CabinId,
  CaptainTitleDef,
  CrewDef,
  CrewId,
  EscortDef,
  EscortKind,
  FigureheadDef,
  FigureheadId,
  KingdomId,
  LetterOfMarqueDef,
  LocalizedText,
  MarketEventState,
  MarqueKingdomId,
  PortDef,
  QuestDef,
  SeaWonderDef,
  SectSkillDef,
  SectSkillId,
  ShipClassDef,
  ShipClassId,
  ShipKind,
  StoryChainDef,
  TradeGoodDef,
  TradeRouteDef,
  TreasureMapTemplate,
  WantedBountyDef,
  WhirlpoolDef,
} from './types';
import {
  MAP_HALF_X,
  MAP_HALF_Z,
  gridToWorldX,
  gridToWorldZ,
} from './fantatopiaMap';

// ---------------------------------------------------------------------------
// 1. World Dimensions & Starter Constants
// ---------------------------------------------------------------------------

export const WORLD_HALF_X = MAP_HALF_X; // 10800 (21,600 wide)
export const WORLD_HALF_Z = MAP_HALF_Z; // 9000 (18,000 tall, North = -Z)
export const STARTER_PORT_ID = 'jinding';
export const STARTER_TREASURY = 200;

// ---------------------------------------------------------------------------
// 2. Kingdom Names (四國一盟一海盜)
// ---------------------------------------------------------------------------

export const KINGDOM_NAMES: Record<KingdomId, LocalizedText> = {
  republic: {
    'zh-TW': '商業共和',
    'zh-CN': '商业共和',
    en: 'Merchant Republic',
  },
  shuntian: {
    'zh-TW': '順天王朝',
    'zh-CN': '顺天王朝',
    en: 'Shuntian Dynasty',
  },
  moonrise: {
    'zh-TW': '月出帝國',
    'zh-CN': '月出帝国',
    en: 'Moonrise Empire',
  },
  changfeng: {
    'zh-TW': '長峰民國',
    'zh-CN': '长峰民国',
    en: 'Changfeng Republic',
  },
  coalition: {
    'zh-TW': '靖北四國聯防',
    'zh-CN': '靖北四国联防',
    en: 'Jingbei Coalition',
  },
  outlaw: {
    'zh-TW': '萬洋海盜王盟',
    'zh-CN': '万洋海盗王盟',
    en: 'Pirate Kings League',
  },
};

export interface KingdomRankInfo {
  tier: 0 | 1 | 2 | 3;
  discountPct: number;
  bonusPct: number;
  freeRepair: boolean;
  titleI18n: LocalizedText;
}

export function createDefaultKingdomRep(): Record<KingdomId, number> {
  return {
    republic: 0,
    shuntian: 0,
    moonrise: 0,
    changfeng: 0,
    coalition: 0,
    outlaw: 0,
  };
}

export function getKingdomRank(rep: number): KingdomRankInfo {
  if (rep >= 150) {
    return {
      tier: 3,
      discountPct: 15,
      bonusPct: 15,
      freeRepair: true,
      titleI18n: {
        'zh-TW': '國士提督',
        'zh-CN': '国士提督',
        en: 'Grand Admiral',
      },
    };
  }
  if (rep >= 80) {
    return {
      tier: 2,
      discountPct: 10,
      bonusPct: 10,
      freeRepair: true,
      titleI18n: {
        'zh-TW': '敕封海商',
        'zh-CN': '敕封海商',
        en: 'Chartered Captain',
      },
    };
  }
  if (rep >= 30) {
    return {
      tier: 1,
      discountPct: 5,
      bonusPct: 5,
      freeRepair: false,
      titleI18n: {
        'zh-TW': '友好商客',
        'zh-CN': '友好商客',
        en: 'Friendly Merchant',
      },
    };
  }
  return {
    tier: 0,
    discountPct: 0,
    bonusPct: 0,
    freeRepair: false,
    titleI18n: {
      'zh-TW': '四海旅商',
      'zh-CN': '四海旅商',
      en: 'Wandering Trader',
    },
  };
}

export const PORT_DONATE_COST = 60;
export const SECT_DONATE_COST = 80;

export function getAffinityTier(val: number): {
  id: 'hostile' | 'cold' | 'neutral' | 'friendly' | 'allied';
  label: LocalizedText;
  priceMod: number;
} {
  if (val <= -25) {
    return {
      id: 'hostile',
      label: { 'zh-TW': '敵對', 'zh-CN': '敌对', en: 'Hostile' },
      priceMod: -0.1,
    };
  }
  if (val < 15) {
    return {
      id: 'neutral',
      label: { 'zh-TW': '中立', 'zh-CN': '中立', en: 'Neutral' },
      priceMod: 0,
    };
  }
  if (val < 50) {
    return {
      id: 'friendly',
      label: { 'zh-TW': '友善', 'zh-CN': '友善', en: 'Friendly' },
      priceMod: 0.04,
    };
  }
  return {
    id: 'allied',
    label: { 'zh-TW': '忠誠支持', 'zh-CN': '忠诚支持', en: 'Devoted Ally' },
    priceMod: 0.08,
  };
}

export function getSectAffinityTier(val: number): {
  id: 'stranger' | 'acquaintance' | 'trusted' | 'elder';
  label: LocalizedText;
  cdReduction: number;
  powerBonus: number;
} {
  if (val < 25) {
    return {
      id: 'stranger',
      label: { 'zh-TW': '初識', 'zh-CN': '初识', en: 'Initiate' },
      cdReduction: 0,
      powerBonus: 0,
    };
  }
  if (val < 55) {
    return {
      id: 'acquaintance',
      label: { 'zh-TW': '友善', 'zh-CN': '友善', en: 'Friendly' },
      cdReduction: 0.07,
      powerBonus: 0.08,
    };
  }
  if (val < 85) {
    return {
      id: 'trusted',
      label: { 'zh-TW': '親信', 'zh-CN': '亲信', en: 'Trusted' },
      cdReduction: 0.14,
      powerBonus: 0.16,
    };
  }
  return {
    id: 'elder',
    label: { 'zh-TW': '宗門客卿', 'zh-CN': '宗门客卿', en: 'Sect Elder' },
    cdReduction: 0.2,
    powerBonus: 0.25,
  };
}

// ---------------------------------------------------------------------------
// 2b. Four-Kingdom Letters of Marque (四海私掠特許狀與王室特權)
// ---------------------------------------------------------------------------

export const LETTER_OF_MARQUE_COST = 120;

export const LETTERS_OF_MARQUE: Record<MarqueKingdomId, LetterOfMarqueDef> = {
  republic: {
    kingdom: 'republic',
    icon: '🪙',
    name: {
      'zh-TW': '商業共和・金鼎特許狀',
      'zh-CN': '商业共和・金鼎特许状',
      en: 'Merchant Republic · Jinding Letter of Marque',
    },
    perkLabel: {
      'zh-TW': '+10% 賣貨收益 · +15% 商隊收益 · 海盜賞金 +25%',
      'zh-CN': '+10% 卖货收益 · +15% 商队收益 · 海盗赏金 +25%',
      en: '+10% Trade Sell · +15% Convoy Payout · +25% Pirate Bounty',
    },
    tradeSellBonus: 0.1,
    convoyPayoutBonus: 0.15,
  },
  shuntian: {
    kingdom: 'shuntian',
    icon: '🐉',
    name: {
      'zh-TW': '順天王朝・定海敕封狀',
      'zh-CN': '顺天王朝・定海敕封状',
      en: 'Shuntian Dynasty · Imperial Sea Charter',
    },
    perkLabel: {
      'zh-TW': '+12% 火砲傷害 · +10% 船體上限 · 海盜賞金 +25%',
      'zh-CN': '+12% 火炮伤害 · +10% 船体上限 · 海盗赏金 +25%',
      en: '+12% Cannon DMG · +10% Max Hull HP · +25% Pirate Bounty',
    },
    cannonDmgBonus: 0.12,
    maxHpBonus: 0.1,
  },
  moonrise: {
    kingdom: 'moonrise',
    icon: '🌸',
    name: {
      'zh-TW': '月出帝國・御海巡狩狀',
      'zh-CN': '月出帝国・御海巡狩状',
      en: 'Moonrise Empire · Imperial Patrol Writ',
    },
    perkLabel: {
      'zh-TW': '+10% 航速 · -15% 門派冷卻 · 海盜賞金 +25%',
      'zh-CN': '+10% 航速 · -15% 门派冷却 · 海盗赏金 +25%',
      en: '+10% Sailing Speed · -15% Sect Skill CD · +25% Pirate Bounty',
    },
    speedBonus: 0.1,
    skillCdReduction: 0.15,
  },
  changfeng: {
    kingdom: 'changfeng',
    icon: '⚡',
    name: {
      'zh-TW': '長峰民國・軍工私掠狀',
      'zh-CN': '长峰民国・军工私掠状',
      en: 'Changfeng Republic · Arsenal Privateer Writ',
    },
    perkLabel: {
      'zh-TW': '+15% 遠砲與首領傷害 · +10% 打撈劫掠 · 海盜賞金 +25%',
      'zh-CN': '+15% 远炮与首领伤害 · +10% 打捞劫掠 · 海盗赏金 +25%',
      en: '+15% Long-Shot & Boss DMG · +10% Plunder · +25% Pirate Bounty',
    },
    longShotBossBonus: 0.15,
    plunderBonus: 0.1,
  },
};

// ---------------------------------------------------------------------------
// 3. Ship Classes (萬洋十艦譜)
// ---------------------------------------------------------------------------

export const SHIP_CLASS_ORDER: ShipClassId[] = [
  'skiff',
  'sloop',
  'caravel',
  'junk',
  'brigantine',
  'merchant_galleon',
  'ironclad',
  'crimson_frigate',
  'treasure',
  'dragon_dreadnought',
];

export const SHIP_CLASSES: Record<ShipClassId, ShipClassDef> = {
  skiff: {
    id: 'skiff',
    name: {
      'zh-TW': '輕型小帆船',
      'zh-CN': '轻型小帆船',
      en: 'Light Skiff',
    },
    blurb: {
      'zh-TW': '金鼎島常見的新手海商快艇，吃水淺、迴旋極靈，適合近洋試水與穿行暗礁。',
      'zh-CN': '金鼎岛常见的新手海商快艇，吃水浅、回旋极灵，适合近洋试水与穿行暗礁。',
      en: 'A nimble shallow-draft trader skiff common around Jinding Island, built for tight reef turns and fledgling captains.',
    },
    maxHp: 120,
    cargoCap: 12,
    crewCap: 1,
    baseSpeed: 78,
    cannonsPerSide: 2,
    dmgReduction: 0,
    cost: 0,
    turnBonus: 0.2,
    masts: 1,
    cabinSlots: 1,
  },
  sloop: {
    id: 'sloop',
    name: {
      'zh-TW': '單桅三角帆船',
      'zh-CN': '单桅三角帆船',
      en: 'Lateen Sloop',
    },
    blurb: {
      'zh-TW': '配備斜桁大三角帆的高速巡洋船，搶風能力冠絕萬洋，深得走私客與斥候青睞。',
      'zh-CN': '配备斜桁大三角帆的高速巡洋船，抢风能力冠绝万洋，深得走私客与斥候青睐。',
      en: 'Rigged with a sweeping lateen sail that slices across crosswinds, favored by swift couriers, scouts, and corsairs.',
    },
    maxHp: 165,
    cargoCap: 18,
    crewCap: 2,
    baseSpeed: 96,
    cannonsPerSide: 3,
    dmgReduction: 0.04,
    cost: 300,
    turnBonus: 0.14,
    masts: 1,
    cabinSlots: 2,
  },
  caravel: {
    id: 'caravel',
    name: {
      'zh-TW': '月出輕快探險船',
      'zh-CN': '月出轻快探险船',
      en: 'Moonrise Caravel',
    },
    blurb: {
      'zh-TW': '月出帝國月京船廠精造的雙桅遠洋探險船，船身修長破浪迅捷，極擅長途奇觀測繪與跨洋快運。',
      'zh-CN': '月出帝国月京船厂精造的双桅远洋探险船，船身修长破浪迅捷，极擅长途奇观测绘与跨洋快运。',
      en: 'A sleek two-masted exploration caravel built in Tsukikyo—blazing fast under open-sea winds and built for charting distant wonders.',
    },
    maxHp: 190,
    cargoCap: 24,
    crewCap: 2,
    baseSpeed: 104,
    cannonsPerSide: 3,
    dmgReduction: 0.06,
    cost: 520,
    turnBonus: 0.18,
    masts: 2,
    cabinSlots: 2,
  },
  junk: {
    id: 'junk',
    name: {
      'zh-TW': '福船',
      'zh-CN': '福船',
      en: 'Shuntian War Junk',
    },
    blurb: {
      'zh-TW': '順天王朝水師與大商幫主力硬帆大船，高昂船艏破浪穩健，水密隔艙堅實耐戰。',
      'zh-CN': '顺天王朝水师与大商帮主力硬帆大船，高昂船艏破浪稳健，水密隔舱坚实耐战。',
      en: 'High-prowed battened-sail vessel of the Shuntian fleets, balancing watertight bulkheads, broadside firepower, and deep holds.',
    },
    maxHp: 240,
    cargoCap: 30,
    crewCap: 3,
    baseSpeed: 88,
    cannonsPerSide: 4,
    dmgReduction: 0.08,
    cost: 800,
    turnBonus: 0.0,
    masts: 3,
    cabinSlots: 2,
  },
  brigantine: {
    id: 'brigantine',
    name: {
      'zh-TW': '黑潮雙桅獵艦',
      'zh-CN': '黑潮双桅猎舰',
      en: 'Blacktide Brigantine',
    },
    blurb: {
      'zh-TW': '黑潮之港海盜王盟鍾愛的高速掠奪雙桅戰艦，兼具迅猛追擊航速、四席水手編制與五門重舷砲。',
      'zh-CN': '黑潮之港海盗王盟钟爱的高速掠夺双桅战舰，兼具迅猛追击航速、四席水手编制与五门重舷炮。',
      en: 'Favored raider of the Blacktide Pirate Kings—combining pursuit-grade speed, a four-berth fighting crew, and five-gun broadsides.',
    },
    maxHp: 270,
    cargoCap: 20,
    crewCap: 4,
    baseSpeed: 102,
    cannonsPerSide: 5,
    dmgReduction: 0.1,
    cost: 1150,
    turnBonus: 0.1,
    masts: 2,
    cabinSlots: 3,
  },
  merchant_galleon: {
    id: 'merchant_galleon',
    name: {
      'zh-TW': '金鼎萬商巨輪',
      'zh-CN': '金鼎万商巨轮',
      en: 'Jinding Grand Galleon',
    },
    blurb: {
      'zh-TW': '商業共和金鼎總商會專造的三桅超大容量商運巨輪，滿載五十六艙珍貨橫行四國商路。',
      'zh-CN': '商业共和金鼎总商会专造的三桅超大容量商运巨轮，满载五十六舱珍货横行四国商路。',
      en: 'A towering three-masted Republic merchantman engineered for massive 56-unit cargo hauls across the Four Kingdoms.',
    },
    maxHp: 310,
    cargoCap: 56,
    crewCap: 3,
    baseSpeed: 82,
    cannonsPerSide: 3,
    dmgReduction: 0.12,
    cost: 1400,
    turnBonus: -0.06,
    masts: 3,
    cabinSlots: 3,
  },
  ironclad: {
    id: 'ironclad',
    name: {
      'zh-TW': '鐵殼船',
      'zh-CN': '铁壳船',
      en: 'Armored Ironclad',
    },
    blurb: {
      'zh-TW': '天工閣與靖北軍工合鑄釜山玄鐵裝甲艦，船舷覆鐵如移動堡壘，專剋狂暴炮火與北溟妖艦。',
      'zh-CN': '天工阁与靖北军工合铸釜山玄铁装甲舰，船舷覆铁如移动堡垒，专克狂暴炮火与北溟妖舰。',
      en: 'Clad in hammered Fushan black-iron plates by Tiangong artificers—a floating bastion forged to trade broadsides with demon warships.',
    },
    maxHp: 400,
    cargoCap: 22,
    crewCap: 3,
    baseSpeed: 84,
    cannonsPerSide: 5,
    dmgReduction: 0.2,
    cost: 1600,
    turnBonus: -0.08,
    masts: 2,
    cabinSlots: 3,
  },
  crimson_frigate: {
    id: 'crimson_frigate',
    name: {
      'zh-TW': '春雨赤焰砲艦',
      'zh-CN': '春雨赤焰炮舰',
      en: 'Spring-Rain Fire Frigate',
    },
    blurb: {
      'zh-TW': '長峰民國春雨工坊與霹靂堂聯手打造的朱漆三桅主力砲艦，六門火砲齊鳴如赤焰傾海。',
      'zh-CN': '长峰民国春雨工坊与霹雳堂联手打造的朱漆三桅主力炮舰，六门火炮齐鸣如赤焰倾海。',
      en: 'A crimson-lacquered three-masted warship forged by Chunyu artificers and Thunderbolt Hall, unleashing scorching six-gun salvos.',
    },
    maxHp: 360,
    cargoCap: 26,
    crewCap: 4,
    baseSpeed: 96,
    cannonsPerSide: 6,
    dmgReduction: 0.16,
    cost: 2200,
    turnBonus: 0.02,
    masts: 3,
    cabinSlots: 3,
  },
  treasure: {
    id: 'treasure',
    name: {
      'zh-TW': '九桅寶船',
      'zh-CN': '九桅宝船',
      en: 'Nine-Mast Treasure Ship',
    },
    blurb: {
      'zh-TW': '橫跨四國萬洋的傳奇巨艦，雲帆蔽日、貨艙如城，兩舷重砲齊鳴足以震懾整片海域。',
      'zh-CN': '横跨四国万洋的传奇巨舰，云帆蔽日、货舱如城，两舷重炮齐鸣足以震慑整片海域。',
      en: 'Sovereign leviathan of the Myriad Sea: towering cloud-sails, cavernous silk vaults, and thunderous six-gun broadsides.',
    },
    maxHp: 350,
    cargoCap: 45,
    crewCap: 4,
    baseSpeed: 108,
    cannonsPerSide: 6,
    dmgReduction: 0.14,
    cost: 3000,
    turnBonus: -0.05,
    masts: 4,
    cabinSlots: 4,
  },
  dragon_dreadnought: {
    id: 'dragon_dreadnought',
    name: {
      'zh-TW': '順天四海龍王旗艦',
      'zh-CN': '顺天四海龙王旗舰',
      en: 'Imperial Dragon Dreadnought',
    },
    blurb: {
      'zh-TW': '順天王朝青州皇家船廠傾舉國之力督造的終極四桅龍首無畏艦，玄鐵重甲、七門鎮海重砲與四座改裝船艙威壓萬洋。',
      'zh-CN': '顺天王朝青州皇家船厂倾举国之力督造的终极四桅龙首无畏舰，玄铁重甲、七门镇海重炮与四座改装船舱威压万洋。',
      en: 'Supreme four-masted flagship of the Shuntian Imperial Navy—black-iron plating, seven-gun broadsides, five crew berths, and four customizable cabins.',
    },
    maxHp: 520,
    cargoCap: 38,
    crewCap: 5,
    baseSpeed: 98,
    cannonsPerSide: 7,
    dmgReduction: 0.26,
    cost: 4500,
    turnBonus: -0.04,
    masts: 4,
    cabinSlots: 4,
  },
};

// ---------------------------------------------------------------------------
// 3b. Customizable Functional Ship Cabins (六大功能船艙改裝)
// ---------------------------------------------------------------------------

export const CABIN_DEFS: Record<CabinId, CabinDef> = {
  cargo_hold: {
    id: 'cargo_hold',
    icon: '📦',
    cost: 120,
    name: {
      'zh-TW': '擴充貨艙',
      'zh-CN': '扩充货舱',
      en: 'Expanded Cargo Hold',
    },
    desc: {
      'zh-TW': '加設雙層防潮隔艙與吊貨絞盤，大幅擴充遠洋商運載貨量。',
      'zh-CN': '加设双层防潮隔舱与吊货绞盘，大幅扩充远洋商运载货量。',
      en: 'Reinforced double-decked dry holds and cargo winches that expand trade capacity.',
    },
    perkLabel: {
      'zh-TW': '貨艙上限 +10',
      'zh-CN': '货舱上限 +10',
      en: '+10 Cargo Capacity',
    },
    cargoBonus: 10,
  },
  gun_deck: {
    id: 'gun_deck',
    icon: '💥',
    cost: 120,
    name: {
      'zh-TW': '重砲甲板',
      'zh-CN': '重炮甲板',
      en: 'Reinforced Gun Deck',
    },
    desc: {
      'zh-TW': '改裝天工滑軌砲座與防潮火藥庫，提升舷側齊射威力與裝填效率。',
      'zh-CN': '改装天工滑轨炮座与防潮火药库，提升舷侧齐射威力与装填效率。',
      en: 'Precision recoil rails and dry powder magazines boosting cannon damage and reload speed.',
    },
    perkLabel: {
      'zh-TW': '火砲傷害 +12%・裝填速度 +8%',
      'zh-CN': '火炮伤害 +12%・装填速度 +8%',
      en: '+12% Cannon DMG · +8% Reload Speed',
    },
    cannonDmgBonus: 0.12,
    reloadBonus: 0.08,
  },
  crew_quarters: {
    id: 'crew_quarters',
    icon: '🛏️',
    cost: 120,
    name: {
      'zh-TW': '水手起居艙',
      'zh-CN': '水手起居舱',
      en: 'Expanded Crew Quarters',
    },
    desc: {
      'zh-TW': '增建吊床艙房與接舷戰備架，擴編水手席次並提升戰場搜刮收益。',
      'zh-CN': '增建吊床舱房与接舷战备架，扩编水手席次并提升战场搜刮收益。',
      en: 'Additional hammocks and boarding lockers adding a crew berth and richer battle plunder.',
    },
    perkLabel: {
      'zh-TW': '水手上限 +1・劫掠打撈 +15%',
      'zh-CN': '水手上限 +1・劫掠打捞 +15%',
      en: '+1 Crew Cap · +15% Plunder & Salvage',
    },
    crewCapBonus: 1,
    plunderBonus: 0.15,
  },
  armor_bulkhead: {
    id: 'armor_bulkhead',
    icon: '🛡️',
    cost: 120,
    name: {
      'zh-TW': '玄鐵裝甲隔艙',
      'zh-CN': '玄铁装甲隔舱',
      en: 'Armored Bulkhead',
    },
    desc: {
      'zh-TW': '以釜山玄鐵肋骨加固水密隔艙，顯著提高船體耐久並吸收砲火衝擊。',
      'zh-CN': '以釜山玄铁肋骨加固水密隔舱，显著提高船体耐久并吸收炮火冲击。',
      en: 'Black-iron watertight ribs reinforcing hull integrity and blunting incoming broadsides.',
    },
    perkLabel: {
      'zh-TW': '耐久上限 +35・減傷 +6%',
      'zh-CN': '耐久上限 +35・减伤 +6%',
      en: '+35 Max Hull HP · +6% DMG Reduction',
    },
    maxHpBonus: 35,
    dmgReduction: 0.06,
  },
  infirmary: {
    id: 'infirmary',
    icon: '🏥',
    cost: 120,
    name: {
      'zh-TW': '醫務損管艙',
      'zh-CN': '医务损管舱',
      en: 'Ship Infirmary & Damage Control',
    },
    desc: {
      'zh-TW': '配備靈藥材庫與損管木工坊，航行時持續修補船體並強化緊急搶修效果。',
      'zh-CN': '配备灵药材库与损管木工坊，航行时持续修补船体并强化紧急抢修效果。',
      en: 'Apothecary stores and shipwright benches providing steady hull regen and stronger Brace repairs.',
    },
    perkLabel: {
      'zh-TW': '自癒 +2.5 HP/秒・搶修回復 +18%',
      'zh-CN': '自愈 +2.5 HP/秒・抢修回复 +18%',
      en: '+2.5 HP/s Regen · +18% Brace Heal',
    },
    regenPerSec: 2.5,
    braceHealBonus: 0.18,
  },
  crows_nest: {
    id: 'crows_nest',
    icon: '🔭',
    cost: 120,
    name: {
      'zh-TW': '瞭望觀風台',
      'zh-CN': '瞭望观风台',
      en: "Crow's Nest Observatory",
    },
    desc: {
      'zh-TW': '高聳桅頂觀風測流台，助舵手搶佔順風並大幅縮短門派絕學冷卻。',
      'zh-CN': '高耸桅顶观风测流台，助舵手抢占顺风并大幅缩短门派绝学冷却。',
      en: 'High-mast wind lookout that boosts sailing speed and hastens sect skill cooldowns.',
    },
    perkLabel: {
      'zh-TW': '航速 +8%・絕學冷卻 -10%',
      'zh-CN': '航速 +8%・绝学冷却 -10%',
      en: '+8% Speed · -10% Skill Cooldown',
    },
    speedBonus: 0.08,
    skillCdBonus: 0.1,
  },
};

export const CABIN_LIST: CabinDef[] = [
  CABIN_DEFS.cargo_hold,
  CABIN_DEFS.gun_deck,
  CABIN_DEFS.crew_quarters,
  CABIN_DEFS.armor_bulkhead,
  CABIN_DEFS.infirmary,
  CABIN_DEFS.crows_nest,
];

// ---------------------------------------------------------------------------
// 4. Crew Roster Definitions (水手與客卿)
// ---------------------------------------------------------------------------

export const CREW_DEFS: Record<CrewId, CrewDef> = {
  sailor: {
    id: 'sailor',
    name: {
      'zh-TW': '雜工水手',
      'zh-CN': '杂工水手',
      en: 'Able Deckhand',
    },
    desc: {
      'zh-TW': '長年往返四國航線的熟練操帆手，懂得順應洋流與搶風換舷。',
      'zh-CN': '长年往返四国航线的熟练操帆手，懂得顺应洋流与抢风换舷。',
      en: 'Seasoned rigging hands versed in the currents and monsoon shifts of the Four Kingdoms.',
    },
    bonusLabel: {
      'zh-TW': '+8% 航速',
      'zh-CN': '+8% 航速',
      en: '+8% Sailing Speed',
    },
    cost: 120,
  },
  guard: {
    id: 'guard',
    name: {
      'zh-TW': '老練護衛',
      'zh-CN': '老练护卫',
      en: 'Veteran Marine Guard',
    },
    desc: {
      'zh-TW': '曾隨商隊闖過斷魂水道的護船武師，擅長損管堵漏與護舷防禦。',
      'zh-CN': '曾随商队闯过断魂水道的护船武师，擅长损管堵漏与护舷防御。',
      en: 'Battle-tested convoy escorts skilled at shoring up splintered planks and bracing through broadsides.',
    },
    bonusLabel: {
      'zh-TW': '-12% 受擊傷害',
      'zh-CN': '-12% 受击伤害',
      en: '-12% Hull Damage Taken',
    },
    cost: 260,
  },
  veteran: {
    id: 'veteran',
    name: {
      'zh-TW': '退役武人',
      'zh-CN': '退役武人',
      en: 'Retired Martial Adept',
    },
    desc: {
      'zh-TW': '退隱江湖的內家高手與神砲手，能將真氣灌注火砲與門派殺招之中。',
      'zh-CN': '退隐江湖的内家高手与神炮手，能将真气灌注火炮与门派杀招之中。',
      en: 'Former sect gunners and martial masters who channel inner qi into cannon salvos and sect techniques.',
    },
    bonusLabel: {
      'zh-TW': '+18% 火砲與武學傷害',
      'zh-CN': '+18% 火炮与武学伤害',
      en: '+18% Broadside & Martial Damage',
    },
    cost: 520,
  },
  pcrew: {
    id: 'pcrew',
    name: {
      'zh-TW': '黑潮海盜眾',
      'zh-CN': '黑潮海盗众',
      en: 'Blacktide Raider Crew',
    },
    desc: {
      'zh-TW': '僅在黑潮之港招募的亡命水手，熟悉搜刮沉船暗格與戰場劫掠之道。',
      'zh-CN': '仅在黑潮之港招募的亡命水手，熟悉搜刮沉船暗格与战场劫掠之道。',
      en: 'Cutthroat corsairs hired exclusively at Blacktide Haven—experts at prying hidden bullion from sinking hulls.',
    },
    bonusLabel: {
      'zh-TW': '+25% 劫掠銀兩與戰利品',
      'zh-CN': '+25% 劫掠银两与战利品',
      en: '+25% Plunder Silver & Spoils',
    },
    cost: 450,
    onlyPortId: 'blacktide',
  },
};

export const CREW_LIST: CrewDef[] = [
  CREW_DEFS.sailor,
  CREW_DEFS.guard,
  CREW_DEFS.veteran,
  CREW_DEFS.pcrew,
];

// ---------------------------------------------------------------------------
// 4a. Named Canon Fantatopia Naval Officers (萬洋六十名將錄)
// ---------------------------------------------------------------------------

export {
  OFFICER_DEFS,
  OFFICER_LIST,
  SECT_DUEL_ARTS,
  getOfficerMartialProfile,
} from './officersData';

// ---------------------------------------------------------------------------
// 4a-2. Four-Kingdom Royal Legendary Ship Figureheads (四國御用傳奇船首像)
// ---------------------------------------------------------------------------

export const FIGUREHEAD_DEFS: Record<FigureheadId, FigureheadDef> = {
  golden_tripod: {
    id: 'golden_tripod',
    icon: '🪙',
    costSilver: 220,
    costCores: 0,
    accentColor: 0xffd25a,
    name: {
      'zh-TW': '金鼎招財尊像',
      'zh-CN': '金鼎招财尊像',
      en: 'Golden Tripod Fortune Figurehead',
    },
    desc: {
      'zh-TW': '金鼎島錢能通神派鑄造的鎏金三足寶鼎船首像，所經港市商賈雲集，沉船暗艙亦難逃其招財靈韻。',
      'zh-CN': '金鼎岛钱能通神派铸造的鎏金三足宝鼎船首像，所经港市商贾云集，沉船暗舱亦难逃其招财灵韵。',
      en: 'A gilded three-legged tripod forged by Jinding’s Coin-Transcendent Sect—drawing top market bids and gleaming plunder from every wave.',
    },
    perkLabel: {
      'zh-TW': '賣貨收益 +12%・打撈劫掠 +20%',
      'zh-CN': '卖货收益 +12%・打捞劫掠 +20%',
      en: '+12% Trade Sell Price · +20% Plunder & Salvage',
    },
    tradeSellBonus: 0.12,
    plunderBonus: 0.2,
  },
  azure_dragon: {
    id: 'azure_dragon',
    icon: '🐉',
    costSilver: 380,
    costCores: 0,
    accentColor: 0x34d399,
    name: {
      'zh-TW': '順天青龍首像',
      'zh-CN': '顺天青龙首像',
      en: 'Shuntian Azure Dragon Figurehead',
    },
    desc: {
      'zh-TW': '順天王朝青州船廠御雕的碧鱗青龍艏像，龍鬚分浪、龍目破風，令旗艦劈波疾馳且轉舵如游龍。',
      'zh-CN': '顺天王朝青州船厂御雕的碧鳞青龙艏像，龙须分浪、龙目破风，令旗舰劈波疾驰且转舵如游龙。',
      en: 'An imperial jade-scaled dragon prow carved at Qingzhou Shipyard, parting crosswinds for blistering speed and nimble helm turns.',
    },
    perkLabel: {
      'zh-TW': '航速 +12%・轉向 +15%',
      'zh-CN': '航速 +12%・转向 +15%',
      en: '+12% Sailing Speed · +15% Turn Rate',
    },
    speedBonus: 0.12,
    turnBonus: 0.15,
  },
  sakura_phoenix: {
    id: 'sakura_phoenix',
    icon: '🔥',
    costSilver: 420,
    costCores: 0,
    accentColor: 0xff6b4a,
    name: {
      'zh-TW': '月出朱雀鳳首像',
      'zh-CN': '月出朱雀凤首像',
      en: 'Moonrise Sakura Phoenix Figurehead',
    },
    desc: {
      'zh-TW': '月出帝國月京名匠以赤銅櫻漆鑄成的展翼朱雀首像，熾羽映紅舷側砲門，激發猛烈齊射與疾速裝填。',
      'zh-CN': '月出帝国月京名匠以赤铜樱漆铸成的展翼朱雀首像，炽羽映红舷侧炮门，激发猛烈齐射与疾速装填。',
      en: 'A crimson-lacquered phoenix prow wrought in Tsukikyo, igniting broadside gunnery with scorching damage and rapid reloads.',
    },
    perkLabel: {
      'zh-TW': '火砲傷害 +16%・裝填速度 +12%',
      'zh-CN': '火炮伤害 +16%・装填速度 +12%',
      en: '+16% Cannon Damage · +12% Reload Speed',
    },
    cannonDmgBonus: 0.16,
    reloadBonus: 0.12,
  },
  jade_qilin: {
    id: 'jade_qilin',
    icon: '🦌',
    costSilver: 480,
    costCores: 1,
    accentColor: 0x5ef2d6,
    name: {
      'zh-TW': '春雨鎮海麒麟像',
      'zh-CN': '春雨镇海麒麟像',
      en: 'Chunyu Jade Qilin Figurehead',
    },
    desc: {
      'zh-TW': '長峰民國春雨工坊嵌以純化妖核靈玉雕成的碧玉麒麟像，靈氣潤澤龍骨，大幅增厚船體並於航行間自癒損傷。',
      'zh-CN': '长峰民国春雨工坊嵌以纯化妖核灵玉雕成的碧玉麒麟像，灵气润泽龙骨，大幅增厚船体并于航行间自愈损伤。',
      en: 'A spirit-jade Qilin prow inlaid with a purified Demon Core in Chunyu, reinforcing the keel and steadily regenerating hull integrity at sea.',
    },
    perkLabel: {
      'zh-TW': '耐久上限 +45・脫火自癒 +3 HP/秒',
      'zh-CN': '耐久上限 +45・脱火自愈 +3 HP/秒',
      en: '+45 Max Hull HP · +3 HP/s Passive Regen',
    },
    maxHpBonus: 45,
    regenPerSec: 3,
  },
  boreal_leviathan: {
    id: 'boreal_leviathan',
    icon: '❄️',
    costSilver: 650,
    costCores: 2,
    accentColor: 0x67e8f9,
    name: {
      'zh-TW': '北溟玄龍鎮妖像',
      'zh-CN': '北溟玄龙镇妖像',
      en: 'Boreal Leviathan Ward Figurehead',
    },
    desc: {
      'zh-TW': '靖北四國聯防以雙枚寒北妖核與玄鐵合鑄的鎮海玄龍首像，寒霜結界庇護船身，專破北溟妖艦與傳奇巨獸之鱗甲。',
      'zh-CN': '靖北四国联防以双枚寒北妖核与玄铁合铸的镇海玄龙首像，寒霜结界庇护船身，专破北溟妖舰与传奇巨兽之鳞甲。',
      en: 'Forged by the Jingbei Coalition from black iron and twin Demon Cores—warding off incoming fire while shattering demon warships and sea bosses.',
    },
    perkLabel: {
      'zh-TW': '對妖艦與首領傷害 +22%・減傷 +15%',
      'zh-CN': '对妖舰与首领伤害 +22%・减伤 +15%',
      en: '+22% Boss & Demon Damage · +15% Damage Reduction',
    },
    bossDmgBonus: 0.22,
    dmgReduction: 0.15,
  },
};

export const FIGUREHEAD_LIST: FigureheadDef[] = [
  FIGUREHEAD_DEFS.golden_tripod,
  FIGUREHEAD_DEFS.azure_dragon,
  FIGUREHEAD_DEFS.sakura_phoenix,
  FIGUREHEAD_DEFS.jade_qilin,
  FIGUREHEAD_DEFS.boreal_leviathan,
];

// ---------------------------------------------------------------------------
// 4b. Escort Fleet Definitions (護航艦隊)
// ---------------------------------------------------------------------------

export const MAX_ESCORTS = 3;

export const ESCORT_DEFS: Record<EscortKind, EscortDef> = {
  trade_escort: {
    id: 'trade_escort',
    name: {
      'zh-TW': '商運護衛鏢船',
      'zh-CN': '商运护卫镖船',
      en: 'Merchant Escort',
    },
    desc: {
      'zh-TW': '擴充 16 艙容並於遇襲時齊射掩護',
      'zh-CN': '扩充 16 舱容并于遇袭时齐射掩护',
      en: '+16 cargo hold & defensive broadside cover',
    },
    cost: 350,
    cargoBonus: 16,
    cannonDmg: 16,
    fireInterval: 4.5,
  },
  war_escort: {
    id: 'war_escort',
    name: {
      'zh-TW': '戰列突擊護艦',
      'zh-CN': '战列突击护舰',
      en: 'War Escort Frigate',
    },
    desc: {
      'zh-TW': '主動砲擊鄰近海盜與寒北妖艦，擴充 6 艙容',
      'zh-CN': '主动炮击邻近海盗与寒北妖舰，扩充 6 舱容',
      en: 'Active broadside support vs pirates & demons (+6 hold)',
    },
    cost: 550,
    cargoBonus: 6,
    cannonDmg: 26,
    fireInterval: 3.2,
  },
  fast_clipper: {
    id: 'fast_clipper',
    name: {
      'zh-TW': '疾風斥候飛帆',
      'zh-CN': '疾风斥候飞帆',
      en: 'Swift Clipper Escort',
    },
    desc: {
      'zh-TW': '輕捷斥候飛帆領航，艦隊航速 +8%、艙容 +10，遠距游擊掩護',
      'zh-CN': '轻捷斥候飞帆领航，舰队航速 +8%、舱容 +10，远距游击掩护',
      en: 'Fleet speed +8%, +10 cargo hold & long-range skirmish cover',
    },
    cost: 480,
    cargoBonus: 10,
    cannonDmg: 10,
    fireInterval: 4.5,
    range: 220,
    speedBonus: 0.08,
  },
  fire_frigate: {
    id: 'fire_frigate',
    name: {
      'zh-TW': '春雨火油砲艦',
      'zh-CN': '春雨火油炮舰',
      en: 'Fire-Shot Frigate Escort',
    },
    desc: {
      'zh-TW': '滿載春雨樓猛火油彈，遠距自動齊射點燃敵艦，艙容 +6',
      'zh-CN': '满载春雨楼猛火油弹，远距自动齐射点燃敌舰，舱容 +6',
      en: 'Auto-fires incendiary fire-shot volleys up to 280m (+6 hold)',
    },
    cost: 680,
    cargoBonus: 6,
    cannonDmg: 26,
    fireInterval: 3.4,
    range: 280,
    inflictsBurnSec: 3.5,
  },
  iron_bastion: {
    id: 'iron_bastion',
    name: {
      'zh-TW': '靖北鐵甲護衛艦',
      'zh-CN': '靖北铁甲护卫舰',
      en: 'Ironclad Bastion Escort',
    },
    desc: {
      'zh-TW': '重甲鐵艦護衛側翼，艦隊耐久 +60、減傷 +8%、艙容 +8',
      'zh-CN': '重甲铁舰护卫侧翼，舰队耐久 +60、减伤 +8%、舱容 +8',
      en: 'Fleet Max HP +60, incoming DMG -8%, +8 cargo hold & heavy broadsides',
    },
    cost: 760,
    cargoBonus: 8,
    cannonDmg: 24,
    fireInterval: 3.6,
    range: 260,
    maxHpBonus: 60,
    dmgReduction: 0.08,
  },
};

export const ESCORT_LIST: EscortDef[] = [
  ESCORT_DEFS.trade_escort,
  ESCORT_DEFS.war_escort,
  ESCORT_DEFS.fast_clipper,
  ESCORT_DEFS.fire_frigate,
  ESCORT_DEFS.iron_bastion,
];

// ---------------------------------------------------------------------------
// 5. Sect Martial & Arcane Skills (七大門派絕學)
// ---------------------------------------------------------------------------

export const SECT_SKILLS: Record<SectSkillId, SectSkillDef> = {
  wealth_aura: {
    id: 'wealth_aura',
    name: {
      'zh-TW': '《財氣通神》',
      'zh-CN': '《财气通神》',
      en: 'Aura of Sovereign Wealth',
    },
    sectName: {
      'zh-TW': '錢能通神派',
      'zh-CN': '钱能通神派',
      en: 'Coin-Transcendent Sect',
    },
    desc: {
      'zh-TW': '被動：所有港口賣出貨物利潤額外 +20%',
      'zh-CN': '被动：所有港口卖出货物利润额外 +20%',
      en: 'Passive: +20% trade sell price at all ports.',
    },
    cooldown: 0,
    passive: true,
    color: '#f4c152',
  },
  tiangong_volley: {
    id: 'tiangong_volley',
    name: {
      'zh-TW': '《天工連珠銃》',
      'zh-CN': '《天工连珠铳》',
      en: 'Tiangong Repeating Volley',
    },
    sectName: {
      'zh-TW': '天工閣',
      'zh-CN': '天工阁',
      en: 'Tiangong Artificer Pavilion',
    },
    desc: {
      'zh-TW': '朝最近敵船齊射五發天工機關火銃，造成 45 點穿甲傷害（射程 210）',
      'zh-CN': '朝最近敌船齐射五发天工机关火铳，造成 45 点穿甲伤害（射程 210）',
      en: 'Fires a 5-round mechanical volley at nearest foe within 210u for 45 damage.',
    },
    cooldown: 14,
    passive: false,
    color: '#ff8b3d',
  },
  shushan_thunder: {
    id: 'shushan_thunder',
    name: {
      'zh-TW': '《蜀山御劍雷訣》',
      'zh-CN': '《蜀山御剑雷诀》',
      en: 'Shushan Sword-Thunder Mantra',
    },
    sectName: {
      'zh-TW': '蜀山派',
      'zh-CN': '蜀山派',
      en: 'Mount Shu Sword Sect',
    },
    desc: {
      'zh-TW': '御劍引九天雷霆劈向 220 範圍內最近敵船，造成 55 點雷擊傷害',
      'zh-CN': '御剑引九天雷霆劈向 220 范围内最近敌船，造成 55 点雷击伤害',
      en: 'Summons a sword-thunder strike on nearest enemy within 220u for 55 damage.',
    },
    cooldown: 15,
    passive: false,
    color: '#58d5ff',
  },
  qimen_wind: {
    id: 'qimen_wind',
    name: {
      'zh-TW': '《奇門借風陣》',
      'zh-CN': '《奇门借风阵》',
      en: 'Qimen Borrowed-Gale Array',
    },
    sectName: {
      'zh-TW': '文聖書院',
      'zh-CN': '文圣书院',
      en: 'Sage-Academy of Letters',
    },
    desc: {
      'zh-TW': '奇門遁甲借八方順風，6 秒內航速提升 +45% 並無視逆風',
      'zh-CN': '奇门遁甲借八方顺风，6 秒内航速提升 +45% 并无视逆风',
      en: 'Channels Qimen tailwinds: +45% speed & ignores headwind for 6s.',
    },
    cooldown: 16,
    passive: false,
    color: '#6bf0b8',
  },
  kagemoon_slash: {
    id: 'kagemoon_slash',
    name: {
      'zh-TW': '《影月拔刀斬浪》',
      'zh-CN': '《影月拔刀斩浪》',
      en: 'Kagemoon Wave-Severing Draw',
    },
    sectName: {
      'zh-TW': '影月派',
      'zh-CN': '影月派',
      en: 'Shadow-Moon Iai School',
    },
    desc: {
      'zh-TW': '斬出弧月刀氣橫掃 155 範圍內敵船，造成 60 點傷害並令其減速',
      'zh-CN': '斩出弧月刀气横扫 155 范围内敌船，造成 60 点伤害并令其减速',
      en: 'Slashes a crescent wave within 155u for 60 damage and slows target.',
    },
    cooldown: 14,
    passive: false,
    color: '#c58cff',
  },
  thunderbolt_blast: {
    id: 'thunderbolt_blast',
    name: {
      'zh-TW': '《霹靂驚濤雷》',
      'zh-CN': '《霹雳惊涛雷》',
      en: 'Thunderbolt Surge Mines',
    },
    sectName: {
      'zh-TW': '霹靂堂',
      'zh-CN': '霹雳堂',
      en: 'Thunderbolt Hall',
    },
    desc: {
      'zh-TW': '引爆霹靂火雷震盪周身 165 海域所有敵船，各造成 50 點範圍傷害',
      'zh-CN': '引爆霹雳火雷震荡周身 165 海域所有敌船，各造成 50 点范围伤害',
      en: 'Detonates thunder charges around 165u hitting all nearby foes for 50 AoE damage.',
    },
    cooldown: 15,
    passive: false,
    color: '#ff5548',
  },
  blacktide_fury: {
    id: 'blacktide_fury',
    name: {
      'zh-TW': '《怒濤狂擊》',
      'zh-CN': '《怒涛狂击》',
      en: 'Blacktide Raging Broadside',
    },
    sectName: {
      'zh-TW': '海盜王盟',
      'zh-CN': '海盗王盟',
      en: 'Pirate Kings League',
    },
    desc: {
      'zh-TW': '燃起黑潮戰意，立即重置左右舷火砲裝填並回復 28 點船體，且震傷近身敵船',
      'zh-CN': '燃起黑潮战意，立即重置左右舷火炮装填并回复 28 点船体，且震伤近身敌船',
      en: 'Ignites Blacktide fury: instantly reloads both broadsides, repairs 28 HP, and blasts nearby foes.',
    },
    cooldown: 14,
    passive: false,
    color: '#e03e52',
  },
};

// ---------------------------------------------------------------------------
// 6. Trade Goods Catalog (萬洋十六大貿易名產)
// ---------------------------------------------------------------------------

export const TRADE_GOODS: Record<string, TradeGoodDef> = {
  sea_salt: {
    id: 'sea_salt',
    name: {
      'zh-TW': '精製海鹽',
      'zh-CN': '精制海盐',
      en: 'Refined Sea Salt',
    },
    desc: {
      'zh-TW': '金鼎島外環鹽田日曬結晶的雪白官鹽，內陸各國民生與軍需必備。',
      'zh-CN': '金鼎岛外环盐田日晒结晶的雪白官盐，内陆各国民生与军需必备。',
      en: 'Snow-white solar salt crystallized along Jinding Island’s outer pans, vital for inland granaries and armies.',
    },
    basePrice: 28,
    originKingdom: 'republic',
    category: 'provision',
    icon: '🧂',
  },
  deep_elixir: {
    id: 'deep_elixir',
    name: {
      'zh-TW': '海底補氣散',
      'zh-CN': '海底补气散',
      en: 'Deep-Sea Qi Powder',
    },
    desc: {
      'zh-TW': '採金鼎內海深處靈珊與海參煉製的補氣良方，北境行伍與武人爭相採買。',
      'zh-CN': '采金鼎内海深处灵珊与海参炼制的补气良方，北境行伍与武人争相采买。',
      en: 'Restorative tonic ground from inner-lagoon spirit coral and sea ginseng, prized by northern garrisons.',
    },
    basePrice: 64,
    originKingdom: 'republic',
    category: 'provision',
    icon: '🧪',
  },
  merchant_brocade: {
    id: 'merchant_brocade',
    name: {
      'zh-TW': '海商錦袍',
      'zh-CN': '海商锦袍',
      en: 'Merchant Gold-Thread Robe',
    },
    desc: {
      'zh-TW': '商業共和金線織造的富貴華服，衣襟暗繡銅錢紋，彰顯萬洋豪商身分。',
      'zh-CN': '商业共和金线织造的富贵华服，衣襟暗绣铜钱纹，彰显万洋豪商身分。',
      en: 'Opulent Republic vestments woven with gold bullion thread and subtle coin motifs.',
    },
    basePrice: 115,
    originKingdom: 'republic',
    category: 'luxury',
    icon: '👘',
  },
  canal_rice: {
    id: 'canal_rice',
    name: {
      'zh-TW': '漕米',
      'zh-CN': '漕米',
      en: 'Imperial Canal Rice',
    },
    desc: {
      'zh-TW': '順天王朝江南沃野經大運河匯集青州的飽滿精米，支撐四海軍民口糧。',
      'zh-CN': '顺天王朝江南沃野经大运河汇集青州的饱满精米，支撑四海军民口粮。',
      en: 'Plump grain barged down the Grand Canal to Qingzhou, feeding port cities and frontier fortresses alike.',
    },
    basePrice: 24,
    originKingdom: 'shuntian',
    category: 'provision',
    icon: '🌾',
  },
  silk_bolt: {
    id: 'silk_bolt',
    name: {
      'zh-TW': '錦緞布匹',
      'zh-CN': '锦缎布匹',
      en: 'Silk Brocade Bolt',
    },
    desc: {
      'zh-TW': '順天織造局出品的雲霞錦緞，色澤流光溢彩，在金鼎與月京皆價值連城。',
      'zh-CN': '顺天织造局出品的云霞锦缎，色泽流光溢彩，在金鼎与月京皆价值连城。',
      en: 'Lustrous cloud-pattern silk woven on Shuntian imperial looms, coveted across Jinding and Tsukikyo.',
    },
    basePrice: 86,
    originKingdom: 'shuntian',
    category: 'luxury',
    icon: '🧵',
  },
  kiln_porcelain: {
    id: 'kiln_porcelain',
    name: {
      'zh-TW': '古窯瓷瓶',
      'zh-CN': '古窑瓷瓶',
      en: 'Ancient-Kiln Porcelain',
    },
    desc: {
      'zh-TW': '順天官窯青花與天青釉珍品，薄如蟬翼、聲如磬鳴，海外王公競相收藏。',
      'zh-CN': '顺天官窑青花与天青釉珍品，薄如蝉翼、声如磬鸣，海外王公竞相收藏。',
      en: 'Translucent celadon and cobalt-blue vessels from Shuntian royal kilns that chime like jade.',
    },
    basePrice: 135,
    originKingdom: 'shuntian',
    category: 'luxury',
    icon: '🏺',
  },
  fushan_iron: {
    id: 'fushan_iron',
    name: {
      'zh-TW': '釜山玄鐵',
      'zh-CN': '釜山玄铁',
      en: 'Fushan Black Iron',
    },
    desc: {
      'zh-TW': '龍北釜山礦脈深處鍛出的沉重玄鐵錠，是鑄造名刀、重砲與鐵殼船的上乘靈材。',
      'zh-CN': '龙北釜山矿脉深处锻出的沉重玄铁锭，是铸造名刀、重炮与铁壳船的上乘灵材。',
      en: 'Dense dark-iron ingots smelted near Longbei, indispensable for masterwork blades, cannons, and ironclads.',
    },
    basePrice: 95,
    originKingdom: 'shuntian',
    category: 'ore',
    icon: '⛏️',
  },
  hanakasumi_sake: {
    id: 'hanakasumi_sake',
    name: {
      'zh-TW': '花霞秘釀',
      'zh-CN': '花霞秘酿',
      en: 'Hanakasumi Blossom Sake',
    },
    desc: {
      'zh-TW': '月京八重櫻花瓣與靈泉雪水封釀的名酒，入口清冽回甘，豪俠與海盜皆嗜之如命。',
      'zh-CN': '月京八重樱花瓣与灵泉雪水封酿的名酒，入口清冽回甘，豪侠与海盗皆嗜之如命。',
      en: 'Fragrant sakura-infused sake brewed with Tsukikyo snowmelt, adored in taverns from Qingzhou to Blacktide.',
    },
    basePrice: 78,
    originKingdom: 'moonrise',
    category: 'provision',
    icon: '🍶',
  },
  yukimi_wagashi: {
    id: 'yukimi_wagashi',
    name: {
      'zh-TW': '雪見菓子',
      'zh-CN': '雪见菓子',
      en: 'Yukimi Snow Confections',
    },
    desc: {
      'zh-TW': '月出帝國宮廷茶道精製的和菓子，以寒梅蜜封存，久航不壞且能安定心神。',
      'zh-CN': '月出帝国宫廷茶道精制的和菓子，以寒梅蜜封存，久航不坏且能安定心神。',
      en: 'Delicate Moonrise tea-ceremony sweets glazed in winter-plum honey to endure long ocean crossings.',
    },
    basePrice: 46,
    originKingdom: 'moonrise',
    category: 'provision',
    icon: '🍡',
  },
  ginmi_silver: {
    id: 'ginmi_silver',
    name: {
      'zh-TW': '銀見山銀錠',
      'zh-CN': '银见山银锭',
      en: 'Ginmi Mountain Silver Ingots',
    },
    desc: {
      'zh-TW': '月出帝國銀見山官礦提煉的高純度丁銀，成色極佳，為金鼎錢莊最愛硬通貨。',
      'zh-CN': '月出帝国银见山官矿提炼的高纯度丁银，成色极佳，为金鼎钱庄最爱硬通货。',
      en: 'High-purity stamped silver bullion mined from Mount Ginmi, eagerly cleared by Jinding counting houses.',
    },
    basePrice: 155,
    originKingdom: 'moonrise',
    category: 'ore',
    icon: '🪙',
  },
  peach_panacea: {
    id: 'peach_panacea',
    name: {
      'zh-TW': '桃林靈藥',
      'zh-CN': '桃林灵药',
      en: 'Peach-Grove Panacea',
    },
    desc: {
      'zh-TW': '長峰民國南嶺百年桃林凝露煉成的療傷聖藥，對刀劍火器創傷與寒毒奇效非凡。',
      'zh-CN': '长峰民国南岭百年桃林凝露炼成的疗伤圣药，对刀剑火器创伤与寒毒奇效非凡。',
      en: 'Miraculous healing balm distilled in Changfeng’s ancient peach groves, curing shrapnel wounds and frost-bane.',
    },
    basePrice: 92,
    originKingdom: 'changfeng',
    category: 'provision',
    icon: '🍑',
  },
  gold_sand: {
    id: 'gold_sand',
    name: {
      'zh-TW': '金瓠嶺金砂',
      'zh-CN': '金瓠岭金砂',
      en: 'Jinhu Ridge Gold Sand',
    },
    desc: {
      'zh-TW': '春雨城內陸金瓠嶺淘洗出的璀璨原生金砂，各大財閥與錢莊爭相收兌。',
      'zh-CN': '春雨城内陆金瓠岭淘洗出的璀璨原生金砂，各大财阀与钱庄争相收兑。',
      en: 'Glittering alluvial gold dust panned from Jinhu Ridge behind Chunyu City, prized by bullion syndicates.',
    },
    basePrice: 148,
    originKingdom: 'changfeng',
    category: 'ore',
    icon: '✨',
  },
  demon_core_good: {
    id: 'demon_core_good',
    name: {
      'zh-TW': '寒北妖核',
      'zh-CN': '寒北妖核',
      en: 'Northern Demon Core',
    },
    desc: {
      'zh-TW': '靖北戰線斬殺北溟妖物所得的冰藍晶核，蘊含磅礴異力，書院與煉器師重金求購。',
      'zh-CN': '靖北战线斩杀北溟妖物所得的冰蓝晶核，蕴含磅礴异力，书院与炼器师重金求购。',
      en: 'Frost-blue crystalline core wrested from northern sea-fiends; academies and artificers pay handsomely to study it.',
    },
    basePrice: 195,
    originKingdom: 'coalition',
    category: 'relic',
    icon: '🔮',
  },
  night_pearl: {
    id: 'night_pearl',
    name: {
      'zh-TW': '妖界夜明珠',
      'zh-CN': '妖界夜明珠',
      en: 'Yokai-Realm Night Pearl',
    },
    desc: {
      'zh-TW': '自寒北極淵流出的奇異明珠，暗夜生輝如滿月，連黑潮海盜王亦垂涎三尺。',
      'zh-CN': '自寒北极渊流出的奇异明珠，暗夜生辉如满月，连黑潮海盗王亦垂涎三尺。',
      en: 'An abyssal luminescent orb from beyond the northern ice shelf that glows like a captive full moon.',
    },
    basePrice: 230,
    originKingdom: 'coalition',
    category: 'relic',
    icon: '🌕',
  },
  south_pearl: {
    id: 'south_pearl',
    name: {
      'zh-TW': '南海珍珠',
      'zh-CN': '南海珍珠',
      en: 'South-Sea Lustrous Pearl',
    },
    desc: {
      'zh-TW': '黑潮暗礁深海巨蚌孕育的渾圓南珠，粉光瑩潤，順天與月出貴胄千金難求。',
      'zh-CN': '黑潮暗礁深海巨蚌孕育的浑圆南珠，粉光莹润，顺天与月出贵胄千金难求。',
      en: 'Rose-sheened pearls harvested from perilous Blacktide reef clams, coveted by nobles in Qingzhou and Tsukikyo.',
    },
    basePrice: 140,
    originKingdom: 'outlaw',
    category: 'luxury',
    icon: '🦪',
  },
  plundered_gems: {
    id: 'plundered_gems',
    name: {
      'zh-TW': '劫來的珠寶',
      'zh-CN': '劫来的珠宝',
      en: 'Plundered Crown Jewels',
    },
    desc: {
      'zh-TW': '黑潮之港地下黑市流轉的異國寶石箱，雖來路不明卻成色驚人，轉手暴利。',
      'zh-CN': '黑潮之港地下黑市流转的异国宝石箱，虽来路不明却成色惊人，转手暴利。',
      en: 'Coffers of uncut rubies and jadeite fenced through Blacktide’s skull-lit bazaars for daring arbitrage.',
    },
    basePrice: 168,
    originKingdom: 'outlaw',
    category: 'relic',
    icon: '💎',
  },
};

export const TRADE_GOOD_LIST: TradeGoodDef[] = Object.values(TRADE_GOODS);

// ---------------------------------------------------------------------------
// 7. Trade Price Helpers & Shipyard Checks
// ---------------------------------------------------------------------------

function deterministicPortGoodVariance(portId: string, goodId: string): number {
  let hash = 17;
  const key = `${portId}:${goodId}`;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) % 10007;
  }
  // Maps deterministically into [0.96, 1.08]
  return 0.96 + (hash / 10006) * 0.12;
}

export const MAX_PORT_INVEST_LEVEL = 5;
export const PORT_INVEST_COSTS: readonly number[] = [150, 300, 520, 800, 1200];
export const PORT_INVEST_BUY_DISCOUNT_PER_LV = 0.04;
export const PORT_INVEST_SELL_BONUS_PER_LV = 0.03;
export const PORT_INVEST_DIVIDEND_PER_LV = 8;
export const PORT_INVEST_REP_REWARD = 25;
export const PORT_INVEST_NOTORIETY_REWARD = 15;

export function getNextPortInvestCost(currentLevel: number): number | null {
  const lv = Math.floor(currentLevel);
  if (!Number.isFinite(lv) || lv < 0 || lv >= MAX_PORT_INVEST_LEVEL) {
    return null;
  }
  return PORT_INVEST_COSTS[lv] ?? null;
}

export function getTotalInvestLevels(investments?: Record<string, number>): number {
  if (!investments) return 0;
  let total = 0;
  for (const raw of Object.values(investments)) {
    const lv = Math.floor(Number(raw));
    if (Number.isFinite(lv) && lv > 0) {
      total += Math.min(MAX_PORT_INVEST_LEVEL, lv);
    }
  }
  return total;
}

export function getPortBuyPrice(
  port: PortDef,
  goodId: string,
  rep = 0,
  investLevel = 0,
): number {
  const good = TRADE_GOODS[goodId];
  if (!good) return 999;

  let base: number;
  if (port.specialtyGoods.includes(goodId)) {
    base = good.basePrice * 0.72;
  } else if (port.demandGoods.includes(goodId)) {
    base = good.basePrice * 1.48;
  } else {
    const variance = deterministicPortGoodVariance(port.id, goodId);
    base = good.basePrice * variance;
  }
  const safeInvest = Math.max(0, Math.min(MAX_PORT_INVEST_LEVEL, Math.floor(investLevel)));
  const rankDiscount = getKingdomRank(rep).discountPct / 100;
  const discount = Math.min(0.5, rankDiscount + safeInvest * PORT_INVEST_BUY_DISCOUNT_PER_LV);
  return Math.max(1, Math.round(base * (1 - discount)));
}

export type MarketEventTemplate = Omit<MarketEventState, 'remainingSec'>;

export const MARKET_EVENT_POOL: readonly MarketEventTemplate[] = [
  {
    id: 'boom_jinding_grand_fair',
    portId: 'jinding',
    goodIds: ['silk_bolt', 'kiln_porcelain', 'ginmi_silver'],
    multiplier: 1.45,
    labelI18n: {
      'zh-TW': '金鼎島・萬商大集：絲瓷銀錠行市大漲 +45%！',
      'zh-CN': '金鼎岛・万商大集：丝瓷银锭行市大涨 +45%！',
      en: 'Jinding Grand Fair: Silk, Porcelain & Silver surge +45%!',
    },
  },
  {
    id: 'boom_longbei_imperial_gala',
    portId: 'longbei',
    goodIds: ['deep_elixir', 'yukimi_wagashi', 'gold_sand'],
    multiplier: 1.45,
    labelI18n: {
      'zh-TW': '龍北城・皇城茶瓷盛會：高價急購 +45%！',
      'zh-CN': '龙北城・皇城茶瓷盛会：高价急购 +45%！',
      en: 'Longbei Imperial Gala: Elixirs, Confections & Gold Sand +45%!',
    },
  },
  {
    id: 'boom_tsukikyo_sakura_market',
    portId: 'tsukikyo',
    goodIds: ['silk_bolt', 'merchant_brocade', 'south_pearl'],
    multiplier: 1.45,
    labelI18n: {
      'zh-TW': '月京・櫻月商祭：絲錦南珠熱銷 +45%！',
      'zh-CN': '月京・樱月商祭：丝锦南珠热销 +45%！',
      en: 'Tsukikyo Sakura Market: Silks, Brocade & Pearls +45%!',
    },
  },
  {
    id: 'boom_chunyu_arsenal_drive',
    portId: 'chunyu',
    goodIds: ['fushan_iron', 'canal_rice', 'hanakasumi_sake'],
    multiplier: 1.45,
    labelI18n: {
      'zh-TW': '春雨城・火器軍備徵集：玄鐵礦材暴漲 +45%！',
      'zh-CN': '春雨城・火器军备征集：玄铁矿材暴涨 +45%！',
      en: 'Chunyu Arsenal Drive: Black Iron, Grain & Sake +45%!',
    },
  },
  {
    id: 'boom_jingbei_frontline_supply',
    portId: 'jingbei',
    goodIds: ['peach_panacea', 'deep_elixir', 'fushan_iron'],
    multiplier: 1.45,
    labelI18n: {
      'zh-TW': '靖北港・抗妖前線急需：靈藥玄鐵重金收購 +45%！',
      'zh-CN': '靖北港・抗妖前线急需：灵药玄铁重金收购 +45%！',
      en: 'Jingbei Frontline Supply: Panacea, Qi Powder & Iron +45%!',
    },
  },
  {
    id: 'boom_qingzhou_guild_fair',
    portId: 'qingzhou',
    goodIds: ['sea_salt', 'hanakasumi_sake', 'south_pearl'],
    multiplier: 1.45,
    labelI18n: {
      'zh-TW': '青州城・劍閣商道開市：海陸奇貨看漲 +45%！',
      'zh-CN': '青州城・剑阁商道开市：海陆奇货看涨 +45%！',
      en: 'Qingzhou Sword-Guild Fair: Sea Salt, Sake & Pearls +45%!',
    },
  },
];

export function getPortSellPrice(
  port: PortDef,
  goodId: string,
  hasWealthAura = false,
  marketEvent?: MarketEventState | null,
  rep = 0,
  officerSellBonus = 0,
  investLevel = 0,
): number {
  const good = TRADE_GOODS[goodId];
  if (!good) return 1;

  let val: number;
  if (port.demandGoods.includes(goodId)) {
    val = good.basePrice * 1.55;
  } else if (port.specialtyGoods.includes(goodId)) {
    val = good.basePrice * 0.64;
  } else if (good.originKingdom !== port.kingdom) {
    val = good.basePrice * 1.24;
  } else {
    val = good.basePrice * 0.9;
  }

  if (hasWealthAura) {
    val *= 1.2;
  }
  if (marketEvent && marketEvent.portId === port.id && marketEvent.goodIds.includes(goodId)) {
    val *= marketEvent.multiplier;
  }
  const bonus = getKingdomRank(rep).bonusPct / 100;
  val *= 1 + bonus;
  if (officerSellBonus > 0) {
    val *= 1 + officerSellBonus;
  }
  const safeInvest = Math.max(0, Math.min(MAX_PORT_INVEST_LEVEL, Math.floor(investLevel)));
  if (safeInvest > 0) {
    val *= 1 + safeInvest * PORT_INVEST_SELL_BONUS_PER_LV;
  }
  return Math.max(1, Math.round(val));
}

export const SHIPYARD_PORT_IDS = new Set<string>([
  'jinding',
  'qingzhou',
  'tsukikyo',
  'chunyu',
  'fengbei',
  'jingbei',
  'blacktide',
]);

export function portHasShipyard(portId: string): boolean {
  return SHIPYARD_PORT_IDS.has(portId);
}

// ---------------------------------------------------------------------------
// 8. Ports & Sea Landmarks (萬洋九大港口與秘境)
// ---------------------------------------------------------------------------

export const PORTS: PortDef[] = [
  // 1) 金鼎島 — 商業共和國都
  {
    id: 'jinding',
    name: {
      'zh-TW': '金鼎島',
      'zh-CN': '金鼎岛',
      en: 'Jinding Island',
    },
    kingdom: 'republic',
    kingdomName: KINGDOM_NAMES.republic,
    x: gridToWorldX(27),
    z: gridToWorldZ(23),
    radius: 68,
    harborRadius: 270,
    height: 42,
    archStyle: 'republic',
    isSafeHarbor: true,
    tagline: {
      'zh-TW': '商業共和國都・外圓內方銅錢巨島',
      'zh-CN': '商业共和国都・外圆内方铜钱巨岛',
      en: 'Coin-shaped capital of the Merchant Republic',
    },
    specialtyGoods: ['sea_salt', 'deep_elixir', 'merchant_brocade'],
    demandGoods: ['silk_bolt', 'kiln_porcelain', 'ginmi_silver', 'gold_sand'],
    buildings: [
      {
        id: 'jinding_wealth_tower',
        type: 'sect',
        name: {
          'zh-TW': '財神樓',
          'zh-CN': '财神楼',
          en: 'Tower of the Wealth God',
        },
        sectName: {
          'zh-TW': '錢能通神派',
          'zh-CN': '钱能通神派',
          en: 'Coin-Transcendent Sect',
        },
        npcName: {
          'zh-TW': '賈似錢',
          'zh-CN': '贾似钱',
          en: 'Jia Siqian',
        },
        npcTitle: {
          'zh-TW': '錢能通神派掌門',
          'zh-CN': '钱能通神派掌门',
          en: 'Grandmaster of the Coin-Transcendent Sect',
        },
        npcAvatar: '🪙',
        npcColor: '#e6b43c',
        greeting: {
          'zh-TW': '「哈哈！入我金鼎方孔內海，便是財神座前貴客！世間萬法皆有價，唯獨『通神財氣』能令四國奇貨自來！」',
          'zh-CN': '「哈哈！入我金鼎方孔内海，便是财神座前贵客！世间万法皆有价，唯独『通神财气』能令四国奇货自来！」',
          en: '"Haha! Sail into Jinding’s square inner lagoon and you stand before the God of Wealth! Every martial art has a price—learn to command the Aura of Coin and the Four Kingdoms will pour silver into your hold!"',
        },
        loreNote: {
          'zh-TW': '金鼎島天生外圓內方如一枚鎮海巨錢，中央方孔內海風平浪靜，財神樓金頂燈火徹夜映照萬艘商帆。',
          'zh-CN': '金鼎岛天生外圆内方如一枚镇海巨钱，中央方孔内海风平浪静，财神楼金顶灯火彻夜映照万艘商帆。',
          en: 'Shaped like a colossal bronze coin—round outer reefs enclosing a calm square lagoon—Jinding’s gilded Tower of Wealth lights ten thousand merchant sails all night.',
        },
        choices: [
          {
            id: 'jinding_learn_wealth',
            label: {
              'zh-TW': '奉上 80 兩香油錢求授《財氣通神》',
              'zh-CN': '奉上 80 两香油钱求授《财气通神》',
              en: 'Offer 80 taels incense silver to learn Aura of Sovereign Wealth',
            },
            resultText: {
              'zh-TW': '賈似錢彈指將一枚開元金錢印入你羅盤：「善哉財緣！此後你在萬洋各港售貨，皆有財氣加持，利潤再添兩成！」',
              'zh-CN': '贾似钱弹指将一枚开元金钱印入你罗盘：「善哉财缘！此后你在万洋各港售货，皆有财气加持，利润再添两成！」',
              en: 'Jia Siqian flicks a blessed gold coin onto your compass: "Auspicious fortune! Your trade sales across every port now command +20% profit!"',
            },
            effect: 'learn_skill',
            skillId: 'wealth_aura',
            costGold: 80,
          },
          {
            id: 'jinding_wager_market',
            label: {
              'zh-TW': '與蘇金玲掌櫃對賭萬洋行情（押注 40 兩）',
              'zh-CN': '与苏金玲掌柜对赌万洋行情（押注 40 两）',
              en: 'Wager 40 taels with Chief Steward Su Jinling on Myriad Sea futures',
            },
            resultText: {
              'zh-TW': '算盤珠響如急雨！你看準順天絲綢與月京丁銀匯差，在財神樓盤口大獲全勝！',
              'zh-CN': '算盘珠响如急雨！你看准顺天丝绸与月京丁银汇差，在财神楼盘口大获全胜！',
              en: 'Abacus beads clatter like rain! Calling the silk-and-silver arbitrage spread between Shuntian and Tsukikyo wins the house pot!',
            },
            effect: 'wager',
            costGold: 40,
            rewardGold: 95,
            rewardRenown: 12,
          },
          {
            id: 'jinding_lore_routes',
            label: {
              'zh-TW': '請教四國商路秘聞',
              'zh-CN': '请教四国商路秘闻',
              en: 'Inquire into Four Kingdoms trade routes',
            },
            resultText: {
              'zh-TW': '賈似錢笑道：「金鼎海鹽運青州、青州錦緞返金鼎；若膽子夠大，帶上月京花霞秘釀闖一趟黑潮或春雨，一趟便抵十年工！」',
              'zh-CN': '贾似钱笑道：「金鼎海盐运青州、青州锦缎返金鼎；若胆子够大，带上月京花霞秘酿闯一趟黑潮或春雨，一趟便抵十年工！」',
              en: 'Jia Siqian chuckles: "Carry Jinding salt east to Qingzhou and bring Shuntian silk back; or run Tsukikyo Blossom Sake south to Chunyu and Blacktide for tenfold margins!"',
            },
            effect: 'lore',
            rewardRenown: 5,
          },
        ],
      },
      {
        id: 'jinding_tiangong',
        type: 'sect',
        name: {
          'zh-TW': '天工閣分舵',
          'zh-CN': '天工阁分舵',
          en: 'Tiangong Pavilion Branch',
        },
        sectName: {
          'zh-TW': '天工閣',
          'zh-CN': '天工阁',
          en: 'Tiangong Artificer Pavilion',
        },
        npcName: {
          'zh-TW': '莫離',
          'zh-CN': '莫离',
          en: 'Master Mo Li',
        },
        npcTitle: {
          'zh-TW': '天工閣大匠師',
          'zh-CN': '天工阁大匠师',
          en: 'Grand Artificer of Tiangong Pavilion',
        },
        npcAvatar: '⚙️',
        npcColor: '#ff8b3d',
        greeting: {
          'zh-TW': '「齒輪咬合毫釐不差，連珠火銃風雨不熄。船長若想在海盜圍攻下全身而退，不妨見識我天工閣的機關火器。」',
          'zh-CN': '「齿轮咬合毫厘不差，连珠火铳风雨不熄。船长若想在海盗围攻下全身而退，不妨见识我天工阁的机关火器。」',
          en: '"Clockwork gears mesh to a hair’s breadth; repeating flintlocks fire even in typhoon spray. Come test Tiangong Pavilion’s naval mechanisms."',
        },
        loreNote: {
          'zh-TW': '天工閣分舵緊鄰金鼎船塢，爐火晝夜鍛打機關轉輪銃與水密銅閥，為商業共和護航艦隊提供精良武備。',
          'zh-CN': '天工阁分舵紧邻金鼎船坞，炉火昼夜锻打机关转轮铳与水密铜阀，为商业共和护航舰队提供精良武备。',
          en: 'Beside Jinding’s drydocks, Tiangong furnaces forge rotary volley-guns and brass hull valves for Republic escort fleets.',
        },
        choices: [
          {
            id: 'jinding_learn_tiangong',
            label: {
              'zh-TW': '奉上 60 兩試銃費研習《天工連珠銃》',
              'zh-CN': '奉上 60 两试铳费研习《天工连珠铳》',
              en: 'Pay 60 taels ordnance fee to learn Tiangong Repeating Volley',
            },
            resultText: {
              'zh-TW': '莫離親手為你船艏加裝五連機簧銃架：「扣動玄機，五發穿甲鉛彈瞬息齊發！」',
              'zh-CN': '莫离亲手为你船艏加装五连机簧铳架：「扣动玄机，五发穿甲铅弹瞬息齐发！」',
              en: 'Master Mo Li mounts a five-barrel spring-driven swivel rack on your bow: "Pull the trip-lever to unleash five armor-piercing rounds!"',
            },
            effect: 'learn_skill',
            skillId: 'tiangong_volley',
            costGold: 60,
          },
          {
            id: 'jinding_lore_shipcraft',
            label: {
              'zh-TW': '勘驗金鼎船塢圖譜',
              'zh-CN': '勘验金鼎船坞图谱',
              en: 'Study Tiangong naval blueprints',
            },
            resultText: {
              'zh-TW': '莫離展開羊皮海圖：「單桅三角帆搶風最快，福船貨豐炮穩，若要北上靖北抗擊七尾妖艦，非換上釜山玄鐵打造的鐵殼船不可。」',
              'zh-CN': '莫离展开羊皮海图：「单桅三角帆抢风最快，福船货丰炮稳，若要北上靖北抗击七尾妖舰，非换上釜山玄铁打造的铁壳船不可。」',
              en: 'Mo Li unrolls vellum schematics: "Lateen Sloops outrun any gale, War Junks haul rich cargo, and Fushan-armored Ironclads stand firm against northern demon ships."',
            },
            effect: 'lore',
            rewardRenown: 5,
          },
        ],
      },
      {
        id: 'jinding_market',
        type: 'market',
        name: {
          'zh-TW': '金鼎萬商總棧',
          'zh-CN': '金鼎万商总栈',
          en: 'Jinding Grand Counting House',
        },
        npcName: {
          'zh-TW': '蘇金玲',
          'zh-CN': '苏金玲',
          en: 'Su Jinling',
        },
        npcTitle: {
          'zh-TW': '錢能通神派大掌櫃',
          'zh-CN': '钱能通神派大掌柜',
          en: 'Chief Counting-House Steward',
        },
        npcAvatar: '⚖️',
        npcColor: '#d99b26',
        greeting: {
          'zh-TW': '「船長來得正好！今日青州錦緞與銀見山銀錠在金鼎雙雙看漲，總棧銀票隨到隨兌，童叟無欺。」',
          'zh-CN': '「船长来得正好！今日青州锦缎与银见山银锭在金鼎双双看涨，总栈银票随到随兑，童叟无欺。」',
          en: '"Timely arrival, Captain! Shuntian silks and Ginmi silver ingots are trading at a premium today—our counting house settles every tael on the spot."',
        },
        loreNote: {
          'zh-TW': '萬商總棧懸掛四國即時牌價木牌，掌櫃蘇金玲過目不忘，一雙金算盤掌管半片萬洋的銀兩結算。',
          'zh-CN': '万商总栈悬挂四国即时牌价木牌，掌柜苏金玲过目不忘，一双金算盘掌管半片万洋的银两结算。',
          en: 'Wooden price boards clack continually as Su Jinling’s golden abacus clears bullion bills from across all four realms.',
        },
        choices: [
          {
            id: 'jinding_market_intel',
            label: {
              'zh-TW': '協助核對四國船貨艙單（領取紅利）',
              'zh-CN': '协助核对四国船货舱单（领取红利）',
              en: 'Audit Four-Kingdoms cargo manifests for a brokerage dividend',
            },
            resultText: {
              'zh-TW': '蘇金玲頷首微笑：「船長眼力精準，替總棧省下一筆匯兌損耗，這 35 兩茶資請收好！」',
              'zh-CN': '苏金玲颔首微笑：「船长眼力精准，替总栈省下一笔汇兑损耗，这 35 两茶资请收好！」',
              en: 'Su Jinling nods approvingly: "Sharp eyes, Captain! Take these 35 taels as your brokerage share."',
            },
            effect: 'intel_gold',
            rewardGold: 35,
            rewardRenown: 6,
          },
          {
            id: 'jinding_market_lore',
            label: {
              'zh-TW': '打聽外海沉船浮銀規矩',
              'zh-CN': '打听外海沉船浮银规矩',
              en: 'Ask about unbanked sea-salvage rules',
            },
            resultText: {
              'zh-TW': '蘇金玲提醒道：「外海撈起的『海撈浮銀』放在甲板上可不保險，一旦沉沒便會散落海面；唯有駛入安全港域，方能自動存入錢莊庫銀！」',
              'zh-CN': '苏金玲提醒道：「外海捞起的『海捞浮银』放在甲板上可不保险，一旦沉没便会散落海面；唯有驶入安全港域，方能自动存入钱庄库银！」',
              en: 'Su Jinling warns: "Unbanked salvage silver carried at sea spills back into the waves if you sink—sail inside any Safe Harbor ring to bank it permanently into your Treasury!"',
            },
            effect: 'lore',
            rewardRenown: 4,
          },
        ],
      },
      {
        id: 'jinding_shipyard',
        type: 'shipyard',
        name: {
          'zh-TW': '金鼎造船總廠',
          'zh-CN': '金鼎造船总厂',
          en: 'Jinding Central Shipyard',
        },
        npcName: {
          'zh-TW': '魯大錘',
          'zh-CN': '鲁大锤',
          en: 'Master Lu Dachui',
        },
        npcTitle: {
          'zh-TW': '首席造船師',
          'zh-CN': '首席造船师',
          en: 'Chief Shipwright of Jinding',
        },
        npcAvatar: '⚓',
        npcColor: '#5ba4cf',
        greeting: {
          'zh-TW': '「龍骨要選百年鐵樟，桐油麻絲得捻滿三遍！想換大船還是包鐵加砲，儘管切去『造船與改裝』船塢挑！」',
          'zh-CN': '「龙骨要选百年铁樟，桐油麻丝得捻满三遍！想换大船还是包铁加炮，尽管切去『造船与改装』船坞挑！」',
          en: '"Hundred-year iron-camphor keels caulked thrice in tung oil! Visit the Shipyard & Refit tab whenever you’re ready for heavier timber and cannons!"',
        },
        loreNote: {
          'zh-TW': '金鼎造船總廠坐擁方孔內海深水乾塢，可同時起造福船與改裝五級船體包鐵。',
          'zh-CN': '金鼎造船总厂坐拥方孔内海深水干坞，可同时起造福船与改装五级船体包铁。',
          en: 'Deep drydocks along the inner coin-lagoon outfit everything from swift sloops to nine-mast treasure flagships.',
        },
        choices: [
          {
            id: 'jinding_shipyard_lore',
            label: {
              'zh-TW': '請教船艦改裝訣竅',
              'zh-CN': '请教船舰改装诀窍',
              en: 'Ask for ship refitting advice',
            },
            resultText: {
              'zh-TW': '魯大錘拍著龍骨道：「船體包鐵、火砲鍛造、風帆索具三項改裝是跟著船長走的——就算日後換乘九桅寶船，強化等級也一分不減！」',
              'zh-CN': '鲁大锤拍着龙骨道：「船体包铁、火炮锻造、风帆索具三项改装是跟着船长走的——就算日后换乘九桅宝船，强化等级也一分不减！」',
              en: 'Lu Dachui slaps a massive keel: "Your Hull Plating, Heavy Broadsides, and Storm Rigging upgrades carry over permanently whenever you purchase a larger vessel!"',
            },
            effect: 'lore',
            rewardRenown: 5,
          },
        ],
      },
    ],
  },

  // 2) 青州城 — 順天王朝南洋大港
  {
    id: 'qingzhou',
    name: {
      'zh-TW': '青州城',
      'zh-CN': '青州城',
      en: 'Qingzhou City',
    },
    kingdom: 'shuntian',
    kingdomName: KINGDOM_NAMES.shuntian,
    x: gridToWorldX(45),
    z: gridToWorldZ(31),
    radius: 72,
    harborRadius: 270,
    height: 46,
    archStyle: 'shuntian',
    isSafeHarbor: true,
    tagline: {
      'zh-TW': '順天王朝南洋大港・漕運與蜀山劍修重鎮',
      'zh-CN': '顺天王朝南洋大港・漕运与蜀山剑修重镇',
      en: 'Grand southern port of the Shuntian Dynasty & Mount Shu sword-bastion',
    },
    specialtyGoods: ['canal_rice', 'silk_bolt', 'kiln_porcelain'],
    demandGoods: ['sea_salt', 'hanakasumi_sake', 'south_pearl', 'peach_panacea'],
    buildings: [
      {
        id: 'qingzhou_shushan',
        type: 'sect',
        name: {
          'zh-TW': '蜀山派駐海劍廬',
          'zh-CN': '蜀山派驻海剑庐',
          en: 'Mount Shu Seaward Sword Hermitage',
        },
        sectName: {
          'zh-TW': '蜀山派',
          'zh-CN': '蜀山派',
          en: 'Mount Shu Sword Sect',
        },
        npcName: {
          'zh-TW': '李正雷（偕大弟子沈清風）',
          'zh-CN': '李正雷（偕大弟子沈清风）',
          en: 'Sect Master Li Zhenglei & Shen Qingfeng',
        },
        npcTitle: {
          'zh-TW': '蜀山派掌門',
          'zh-CN': '蜀山派掌门',
          en: 'Grandmaster of the Mount Shu Sword Sect',
        },
        npcAvatar: '⚡',
        npcColor: '#58d5ff',
        greeting: {
          'zh-TW': '「汪洋萬里亦是煉心劍場！老夫李正雷率弟子沈清風駐守東海，正為截斷妖氣南侵，閣下可願習一式御劍引雷之術？」',
          'zh-CN': '「汪洋万里亦是炼心剑场！老夫李正雷率弟子沈清风驻守东海，正为截断妖气南侵，阁下可愿习一式御剑引雷之术？」',
          en: '"Ten thousand leagues of ocean are a proving ground for the sword-heart! Shen Qingfeng and I guard the eastern coast against encroaching fiends—will you Temper the Sword-Thunder Mantra?"',
        },
        loreNote: {
          'zh-TW': '青州望海崖上的飛簷劍廬插滿古劍，每逢雷雨便與南方秘境「劍潮島（鶚嶼）」遙相共鳴。',
          'zh-CN': '青州望海崖上的飞檐剑庐插满古剑，每逢雷雨便与南方秘境「剑潮岛（鹗屿）」遥相共鸣。',
          en: 'Ancient blades ring along Qingzhou’s cliffside hermitage, resonating across the waves with distant Sword-Tide Isle during lightning storms.',
        },
        choices: [
          {
            id: 'qingzhou_learn_shushan',
            label: {
              'zh-TW': '奉上 120 兩鑄劍資求授《蜀山御劍雷訣》',
              'zh-CN': '奉上 120 两铸剑资求授《蜀山御剑雷诀》',
              en: 'Offer 120 taels sword-forging tribute to learn Shushan Sword-Thunder Mantra',
            },
            resultText: {
              'zh-TW': '李正雷並指如劍，一道紫電劍符沒入你主桅：「雷隨劍走，正氣破邪！遇海盜妖艦但憑此訣引天雷誅之！」',
              'zh-CN': '李正雷并指如剑，一道紫电剑符没入你主桅：「雷随剑走，正气破邪！遇海盗妖舰但凭此诀引天雷诛之！」',
              en: 'Li Zhenglei inscribes a crackling sword-talisman into your mainmast: "Where the blade points, heaven’s thunder falls!"',
            },
            effect: 'learn_skill',
            skillId: 'shushan_thunder',
            costGold: 120,
          },
          {
            id: 'qingzhou_lore_jianchao',
            label: {
              'zh-TW': '向沈清風詢問南方「劍潮島」傳說',
              'zh-CN': '向沈清风询问南方「剑潮岛」传说',
              en: 'Ask Shen Qingfeng about the legend of Sword-Tide Isle',
            },
            resultText: {
              'zh-TW': '沈清風抱劍指向東南：「青州往南偏西海域有一座孤絕『劍潮島（鶚嶼）』，島上石隙插滿前朝劍修遺兵，潮汐湧入時百劍齊鳴！」',
              'zh-CN': '沈清风抱剑指向东南：「青州往南偏西海域有一座孤绝『剑潮岛（鹗屿）』，岛上石隙插满前朝剑修遗兵，潮汐涌入时百剑齐鸣！」',
              en: 'Shen Qingfeng salutes south-southwest: "In the southern waters lies Sword-Tide Isle (Osprey Islet), where ancient blades wedged in sea-cliffs sing whenever storm swells crash!"',
            },
            effect: 'lore',
            rewardRenown: 6,
          },
        ],
      },
      {
        id: 'qingzhou_market',
        type: 'market',
        name: {
          'zh-TW': '順天市舶司牙行',
          'zh-CN': '顺天市舶司牙行',
          en: 'Shuntian Maritime Trade Bureau',
        },
        npcName: {
          'zh-TW': '周奉常',
          'zh-CN': '周奉常',
          en: 'Commissioner Zhou Fengchang',
        },
        npcTitle: {
          'zh-TW': '市舶司提舉',
          'zh-CN': '市舶司提举',
          en: 'Imperial Superintendent of Maritime Trade',
        },
        npcAvatar: '🏺',
        npcColor: '#d65a47',
        greeting: {
          'zh-TW': '「奉順天聖諭，凡持勘合入港番商，精製海鹽、南海珍珠與花霞秘釀一律官價優收！本港漕米、錦緞與古窯瓷瓶貨源充足！」',
          'zh-CN': '「奉顺天圣谕，凡持勘合入港番商，精制海盐、南海珍珠与花霞秘酿一律官价优收！本港漕米、锦缎与古窑瓷瓶货源充足！」',
          en: '"By Imperial decree: licensed captains bringing Refined Sea Salt, South-Sea Pearls, or Blossom Sake receive top bureau rates, while our Silk and Porcelain warehouses stand open!"',
        },
        loreNote: {
          'zh-TW': '青州市舶司紅牆琉璃瓦氣派非凡，大運河漕船與遠洋福船在此晝夜轉運絲瓷百物。',
          'zh-CN': '青州市舶司红墙琉璃瓦气派非凡，大运河漕船与远洋福船在此昼夜转运丝瓷百物。',
          en: 'Beneath glazed imperial eaves, Grand Canal grain barges transfer silk bolts and celadon crates onto ocean-going junks.',
        },
        choices: [
          {
            id: 'qingzhou_intel',
            label: {
              'zh-TW': '呈報外洋航道水文（領取市舶司賞銀）',
              'zh-CN': '呈报外洋航道水文（领取市舶司赏银）',
              en: 'Submit sea-lane hydrography logs for an Imperial stipend',
            },
            resultText: {
              'zh-TW': '周奉常蓋下市舶司朱印：「水文詳實，有助漕船避開東渦暗流，賞官銀 40 兩！」',
              'zh-CN': '周奉常盖下市舶司朱印：「水文详实，有助漕船避开东涡暗流，赏官银 40 两！」',
              en: 'Commissioner Zhou stamps your logbook in vermilion ink: "Accurate soundings around the eastern whirlpools—40 taels from the Bureau!"',
            },
            effect: 'intel_gold',
            rewardGold: 40,
            rewardRenown: 8,
          },
          {
            id: 'qingzhou_market_lore',
            label: {
              'zh-TW': '查閱順天朝貢與商貿名錄',
              'zh-CN': '查阅顺天朝贡与商贸名录',
              en: 'Inspect Shuntian export registers',
            },
            resultText: {
              'zh-TW': '名錄記載：「青州古窯瓷瓶與錦緞運銷金鼎島與月京獲利最豐；漕米運往春雨城或北上靖北軍前亦極搶手。」',
              'zh-CN': '名录记载：「青州古窑瓷瓶与锦缎运销金鼎岛与月京获利最丰；漕米运往春雨城或北上靖北军前亦极抢手。」',
              en: 'The ledger notes: "Qingzhou Porcelain and Silk fetch peak prices at Jinding and Tsukikyo, while Canal Rice feeds Chunyu and Jingbei Fortress."',
            },
            effect: 'lore',
            rewardRenown: 5,
          },
        ],
      },
      {
        id: 'qingzhou_shipyard',
        type: 'shipyard',
        name: {
          'zh-TW': '青州官營船廠',
          'zh-CN': '青州官营船厂',
          en: 'Qingzhou Imperial Dockyard',
        },
        npcName: {
          'zh-TW': '鄭海圖',
          'zh-CN': '郑海图',
          en: 'Superintendent Zheng Haitou',
        },
        npcTitle: {
          'zh-TW': '寶船督造官',
          'zh-CN': '宝船督造官',
          en: 'Imperial Treasure-Fleet Shipwright',
        },
        npcAvatar: '⛵',
        npcColor: '#c98a3c',
        greeting: {
          'zh-TW': '「我大順天福船與九桅寶船皆出於青州龍江船塢！水密隔艙即便中砲亦不沉沒，船長何不換乘大艦揚威萬洋？」',
          'zh-CN': '「我大顺天福船与九桅宝船皆出于青州龙江船坞！水密隔舱即便中炮亦不沉没，船长何不换乘大舰扬威万洋？」',
          en: '"Shuntian War Junks and Nine-Mast Treasure Ships take shape right here! Watertight bulkheads keep them afloat through fierce broadsides."',
        },
        loreNote: {
          'zh-TW': '青州官營船廠巨木如林，昔年下西洋的九桅寶船圖紙仍珍藏於督造堂中。',
          'zh-CN': '青州官营船厂巨木如林，昔年下西洋的九桅宝船图纸仍珍藏于督造堂中。',
          en: 'Forests of teak masts rise over imperial slipways where nine-mast treasure flagships are framed.',
        },
        choices: [
          {
            id: 'qingzhou_shipyard_lore',
            label: {
              'zh-TW': '觀摩《福船與九桅寶船營造法式》',
              'zh-CN': '观摩《福船与九桅宝船营造法式》',
              en: 'Examine the Treatise on War Junks & Nine-Mast Treasure Ships',
            },
            resultText: {
              'zh-TW': '鄭海圖指點圖卷：「福船載貨三十箱、兩舷八門重砲；至於九桅寶船，四十五箱巨艙配十二門神威大將軍砲，乃萬洋無冕之王！」',
              'zh-CN': '郑海图指点图卷：「福船载货三十箱、两舷八门重炮；至于九桅宝船，四十五箱巨舱配十二门神威大将军炮，乃万洋无冕之王！」',
              en: 'Zheng Haitou traces the scroll: "A War Junk hauls 30 crates with 4 guns per side; the Nine-Mast Treasure Ship carries 45 crates and 6 heavy cannons per broadside!"',
            },
            effect: 'lore',
            rewardRenown: 6,
          },
        ],
      },
    ],
  },

  // 3) 龍北城 — 順天北境重鎮
  {
    id: 'longbei',
    name: {
      'zh-TW': '龍北城',
      'zh-CN': '龙北城',
      en: 'Longbei City',
    },
    kingdom: 'shuntian',
    kingdomName: KINGDOM_NAMES.shuntian,
    x: gridToWorldX(41),
    z: gridToWorldZ(12),
    radius: 72,
    harborRadius: 270,
    height: 48,
    archStyle: 'shuntian',
    isSafeHarbor: true,
    tagline: {
      'zh-TW': '順天北境重鎮・文聖書院與玄鐵冶鑄之都',
      'zh-CN': '顺天北境重镇・文圣书院与玄铁冶铸之都',
      en: 'Northern Shuntian citadel of the Sage-Academy & Fushan black-iron foundries',
    },
    specialtyGoods: ['fushan_iron', 'kiln_porcelain'],
    demandGoods: ['deep_elixir', 'yukimi_wagashi', 'gold_sand', 'demon_core_good'],
    buildings: [
      {
        id: 'longbei_academy',
        type: 'sect',
        name: {
          'zh-TW': '文聖書院觀海樓',
          'zh-CN': '文圣书院观海楼',
          en: 'Sage-Academy Sea-Gazing Pavilion',
        },
        sectName: {
          'zh-TW': '文聖書院',
          'zh-CN': '文圣书院',
          en: 'Sage-Academy of Letters',
        },
        npcName: {
          'zh-TW': '蘇問道（偕首座紀籌）',
          'zh-CN': '苏问道（偕首座纪筹）',
          en: 'Dean Su Wendao & Strategist Ji Chou',
        },
        npcTitle: {
          'zh-TW': '文聖書院山長',
          'zh-CN': '文圣书院山长',
          en: 'Chancellor of the Sage-Academy',
        },
        npcAvatar: '📜',
        npcColor: '#6bf0b8',
        greeting: {
          'zh-TW': '「讀聖賢書，亦推奇門星象！北溟風急浪惡，老夫與紀籌推演八門遁甲，可助義士借八方順風破浪千里！」',
          'zh-CN': '「读圣贤书，亦推奇门星象！北溟风急浪恶，老夫与纪筹推演八门遁甲，可助义士借八方顺风破浪千里！」',
          en: '"We read the Classics and chart the celestial Eight Gates alike! Strategist Ji Chou and I have refined Qimen wind-arrays to carry righteous captains across headwinds!"',
        },
        loreNote: {
          'zh-TW': '文聖書院依龍北危崖而建，朗朗書聲與釜山冶鐵錘音交織，書院弟子亦常隨船北上靖北參贊軍機。',
          'zh-CN': '文圣书院依龙北危崖而建，朗朗书声与釜山冶铁锤音交织，书院弟子亦常随船北上靖北参赞军机。',
          en: 'Perched above Longbei’s iron-forges, Academy scholars calculate wind ephemerides and dispatch tacticians to Jingbei Fortress.',
        },
        choices: [
          {
            id: 'longbei_learn_qimen',
            label: {
              'zh-TW': '奉上 110 兩束脩研習《奇門借風陣》',
              'zh-CN': '奉上 110 两束脩研习《奇门借风阵》',
              en: 'Present 110 taels tuition to study Qimen Borrowed-Gale Array',
            },
            resultText: {
              'zh-TW': '蘇問道授你一卷《奇門風候圖》，紀籌替你校準八門方位：「陣起之時，逆風亦化大順風！」',
              'zh-CN': '苏问道授你一卷《奇门风候图》，纪筹替你校准八门方位：「阵起之时，逆风亦化大顺风！」',
              en: 'Su Wendao bestows the Qimen Wind-Chart while Ji Chou aligns your compass: "Invoke the array and even a dead headwind turns into a surging gale!"',
            },
            effect: 'learn_skill',
            skillId: 'qimen_wind',
            costGold: 110,
          },
          {
            id: 'longbei_lore_qimen',
            label: {
              'zh-TW': '向紀籌請教萬洋風向與斷魂水道',
              'zh-CN': '向纪筹请教万洋风向与断魂水道',
              en: 'Consult Ji Chou on Myriad Sea winds and Soul-Severing Whirlpools',
            },
            resultText: {
              'zh-TW': '紀籌羽扇輕點海圖：「龍北與靖北之間橫亙『斷魂水道・北漩』，漩渦吸力極強；入漩前務必拉滿風帆或開奇門借風脫身！」',
              'zh-CN': '纪筹羽扇轻点海图：「龙北与靖北之间横亘『断魂水道・北漩』，漩涡吸力极强；入漩前务必拉满风帆或开奇门借风脱身！」',
              en: 'Ji Chou taps his feather fan on the chart: "Between Longbei and Jingbei churns the Northern Soul-Severing Whirlpool—keep full sails or Qimen winds ready to break free!"',
            },
            effect: 'lore',
            rewardRenown: 7,
          },
        ],
      },
      {
        id: 'longbei_tiandao',
        type: 'hall',
        name: {
          'zh-TW': '天道盟北堂',
          'zh-CN': '天道盟北堂',
          en: 'Tiandao Alliance Northern Hall',
        },
        npcName: {
          'zh-TW': '沈九爺',
          'zh-CN': '沈九爷',
          en: 'Master Shen Jiuye',
        },
        npcTitle: {
          'zh-TW': '天道盟總瓢把子',
          'zh-CN': '天道盟总瓢把子',
          en: 'Grand Chieftain of the Tiandao Alliance',
        },
        npcAvatar: '🐉',
        npcColor: '#c94b3b',
        greeting: {
          'zh-TW': '「北境碼頭的釜山玄鐵全歸咱天道盟押運！船長若有膽色，陪九爺賭一把北溟玄鐵船期如何？」',
          'zh-CN': '「北境码头的釜山玄铁全归咱天道盟押运！船长若有胆色，陪九爷赌一把北溟玄铁船期如何？」',
          en: '"Every Fushan black-iron ingot on these northern docks moves under Tiandao banners! Got the nerve to wager on the northern convoy run with Ninth Master Shen?"',
        },
        loreNote: {
          'zh-TW': '天道盟豪俠雲集龍北碼頭，既護送玄鐵馳援靖北港，亦高價收購寒北妖核與金鼎海底補氣散。',
          'zh-CN': '天道盟豪侠云集龙北码头，既护送玄铁驰援靖北港，亦高价收购寒北妖核与金鼎海底补气散。',
          en: 'Tiandao brotherhood blades guard iron convoys bound for Jingbei while paying top silver for Demon Cores and Deep-Sea Qi Powder.',
        },
        choices: [
          {
            id: 'longbei_wager',
            label: {
              'zh-TW': '與沈九爺對賭北溟鐵船押鏢盤（押注 60 兩）',
              'zh-CN': '与沈九爷对赌北溟铁船押镖盘（押注 60 两）',
              en: 'Wager 60 taels with Shen Jiuye on the northern iron-convoy stakes',
            },
            resultText: {
              'zh-TW': '沈九爺拍案大笑：「好膽識！頭船準時衝破風雪抵港，這 135 兩紅利歸船長了！」',
              'zh-CN': '沈九爷拍案大笑：「好胆识！头船准时冲破风雪抵港，这 135 两红利归船长了！」',
              en: 'Shen Jiuye roars with laughter: "Bold call! The lead iron-barge broke through the squall right on schedule—135 taels are yours!"',
            },
            effect: 'wager',
            costGold: 60,
            rewardGold: 135,
            rewardRenown: 18,
          },
          {
            id: 'longbei_intel_lore',
            label: {
              'zh-TW': '打聽北溟妖艦動向',
              'zh-CN': '打听北溟妖舰动向',
              en: 'Gather intelligence on Northern Demon Fleet patrols',
            },
            resultText: {
              'zh-TW': '沈九爺壓低嗓音：「七尾妖狐麾下的『玄狐』鐵甲妖艦與『鬼哭』骨船常在靖北東南巡弋，擊沉它們必掉寒北妖核！」',
              'zh-CN': '沈九爷压低嗓音：「七尾妖狐麾下的『玄狐』铁甲妖舰与『鬼哭』骨船常在靖北东南巡弋，击沉它们必掉寒北妖核！」',
              en: 'Shen Jiuye lowers his voice: "The Seven-Tailed Demon Fox’s warships Xuanhu and Guiku prowl the freezing waters south of Jingbei—sink them to claim Northern Demon Cores!"',
            },
            effect: 'lore',
            rewardRenown: 7,
          },
        ],
      },
    ],
  },

  // 4) 月京 — 月出帝國雙新月王都
  {
    id: 'tsukikyo',
    name: {
      'zh-TW': '月京',
      'zh-CN': '月京',
      en: 'Tsukikyo',
    },
    kingdom: 'moonrise',
    kingdomName: KINGDOM_NAMES.moonrise,
    x: gridToWorldX(5),
    z: gridToWorldZ(8),
    radius: 72,
    harborRadius: 270,
    height: 50,
    archStyle: 'moonrise',
    isSafeHarbor: true,
    tagline: {
      'zh-TW': '月出帝國雙新月王都・櫻吹雪與拔刀流聖地',
      'zh-CN': '月出帝国双新月王都・樱吹雪与拔刀流圣地',
      en: 'Twin-crescent capital of the Moonrise Empire, land of sakura & iai masters',
    },
    specialtyGoods: ['hanakasumi_sake', 'yukimi_wagashi', 'ginmi_silver'],
    demandGoods: ['silk_bolt', 'merchant_brocade', 'fushan_iron', 'south_pearl'],
    buildings: [
      {
        id: 'tsukikyo_kagemoon',
        type: 'sect',
        name: {
          'zh-TW': '影月派本陣道場',
          'zh-CN': '影月派本阵道场',
          en: 'Kagemoon Grand Dojo',
        },
        sectName: {
          'zh-TW': '影月派',
          'zh-CN': '影月派',
          en: 'Shadow-Moon Iai School',
        },
        npcName: {
          'zh-TW': '橘道子（偕少主月姬）',
          'zh-CN': '橘道子（偕少主月姬）',
          en: 'Lady Tachibana Michiko & Tsukihime',
        },
        npcTitle: {
          'zh-TW': '影月派宗家',
          'zh-CN': '影月派宗家',
          en: 'Grandmistress of the Shadow-Moon School',
        },
        npcAvatar: '🌙',
        npcColor: '#c58cff',
        greeting: {
          'zh-TW': '「月映寒潮，刀出無影。異邦的船長，若能領悟潮汐呼吸之機，我影月派拔刀術亦可斬開滔天巨浪。」',
          'zh-CN': '「月映寒潮，刀出无影。异邦的船长，若能领悟潮汐呼吸之机，我影月派拔刀术亦可斩开滔天巨浪。」',
          en: '"Moonlight upon cold tide; a blade drawn casts no shadow. Master the rhythm of the surf, Captain, and Shadow-Moon iai can cleave ocean swells in two."',
        },
        loreNote: {
          'zh-TW': '道場庭院八重櫻飄落如雪，宗家橘道子與少主月姬常於新月灣礁石上迎浪練刀。',
          'zh-CN': '道场庭院八重樱飘落如雪，宗家橘道子与少主月姬常于新月湾礁石上迎浪练刀。',
          en: 'Cherry blossoms drift across black-lacquered eaves where Michiko and Tsukihime practice wave-severing draws above Twin-Crescent Bay.',
        },
        choices: [
          {
            id: 'tsukikyo_learn_kagemoon',
            label: {
              'zh-TW': '奉上 130 兩奉納銀修習《影月拔刀斬浪》',
              'zh-CN': '奉上 130 两奉纳银修习《影月拔刀斩浪》',
              en: 'Offer 130 taels dojo tribute to master Kagemoon Wave-Severing Draw',
            },
            resultText: {
              'zh-TW': '橘道子拔刀一閃，新月刀氣掠過海面三丈而不驚落櫻：「記住這一瞬的收鞘，足以斷敵船帆索！」',
              'zh-CN': '橘道子拔刀一闪，新月刀气掠过海面三丈而不惊落樱：「记住这一瞬的收鞘，足以断敌船帆索！」',
              en: 'Michiko’s blade flashes like a silver crescent across the bay without disturbing a falling petal: "Remember this draw—it severs enemy rigging and hull alike!"',
            },
            effect: 'learn_skill',
            skillId: 'kagemoon_slash',
            costGold: 130,
          },
          {
            id: 'tsukikyo_lore_kaga',
            label: {
              'zh-TW': '向月姬詢問影月派與火賀派之爭',
              'zh-CN': '向月姬询问影月派与火贺派之争',
              en: 'Ask Tsukihime about the rivalry with the Kaga Fire-Blade Clan',
            },
            resultText: {
              'zh-TW': '月姬按住刀柄輕聲道：「火賀派首領鬼燼丸崇尚烈焰霸刀，屢次想奪取銀見山航權；幸有順天釜山玄鐵鍛刀，我影月派絕不退讓。」',
              'zh-CN': '月姬按住刀柄轻声道：「火贺派首领鬼烬丸崇尚烈焰霸刀，屡次想夺取银见山航权；幸有顺天釜山玄铁锻刀，我影月派绝不退让。」',
              en: 'Tsukihime rests her hand on her katana hilt: "Kijinmaru of the Kaga Clan covets our Ginmi silver routes with his flame-blades, so we prize Fushan Black Iron from Longbei all the more."',
            },
            effect: 'lore',
            rewardRenown: 7,
          },
        ],
      },
      {
        id: 'tsukikyo_ishin',
        type: 'tavern',
        name: {
          'zh-TW': '維新刀盟濱町茶屋',
          'zh-CN': '维新刀盟滨町茶屋',
          en: 'Ishin Blade-League Harbor Teahouse',
        },
        npcName: {
          'zh-TW': '村上龍馬',
          'zh-CN': '村上龙马',
          en: 'Murakami Ryoma',
        },
        npcTitle: {
          'zh-TW': '維新刀盟盟主',
          'zh-CN': '维新刀盟盟主',
          en: 'Leader of the Ishin Maritime Blade-League',
        },
        npcAvatar: '🍶',
        npcColor: '#e86f88',
        greeting: {
          'zh-TW': '「哈哈哈！鎖國豈能成大事？月出男兒當乘大船闖萬洋！來乾一杯花霞秘釀，聊聊四國海貿大計！」',
          'zh-CN': '「哈哈哈！锁国岂能成大事？月出男儿当乘大船闯万洋！来干一杯花霞秘酿，聊聊四国海贸大计！」',
          en: '"Hahaha! Isolation shrinks the spirit—true warriors sail the wide Myriad Sea! Share a cup of Hanakasumi Sake and let’s talk global trade!"',
        },
        loreNote: {
          'zh-TW': '朱紅鳥居畔的濱町茶屋聚集了維新志士與外洋船長，花霞秘釀酒香飄滿雙新月灣。',
          'zh-CN': '朱红鸟居畔的滨町茶屋聚集了维新志士与外洋船长，花霞秘酿酒香飘满双新月湾。',
          en: 'Beside vermilion harbor torii, reformist swordsmen and foreign captains toast over warm flasks of Blossom Sake.',
        },
        choices: [
          {
            id: 'tsukikyo_intel_gold',
            label: {
              'zh-TW': '與村上龍馬交換外洋海圖（獲維新資助）',
              'zh-CN': '与村上龙马交换外洋海图（获维新资助）',
              en: 'Exchange foreign sea-charts with Murakami Ryoma for league sponsorship',
            },
            resultText: {
              'zh-TW': '村上龍馬爽快拋出一袋丁銀：「痛快！這份海圖正是維新水軍所需，45 兩銀子拿去添酒買貨！」',
              'zh-CN': '村上龙马爽快抛出一袋丁银：「痛快！这份海图正是维新水军所需，45 两银子拿去添酒买货！」',
              en: 'Murakami Ryoma tosses over a pouch of Ginmi silver: "Magnificent charts! Take 45 taels for your voyage!"',
            },
            effect: 'intel_gold',
            rewardGold: 45,
            rewardRenown: 10,
          },
          {
            id: 'tsukikyo_ishin_lore',
            label: {
              'zh-TW': '探詢銀見山銀錠與花霞秘釀銷路',
              'zh-CN': '探询银见山银锭与花霞秘酿销路',
              en: 'Ask where Ginmi Silver and Blossom Sake sell highest',
            },
            resultText: {
              'zh-TW': '村上龍馬笑道：「銀見山銀錠運去金鼎島或黑潮之港都是搶手硬貨；花霞秘釀在青州、春雨城更是千金難求！」',
              'zh-CN': '村上龙马笑道：「银见山银锭运去金鼎岛或黑潮之港都是抢手硬货；花霞秘酿在青州、春雨城更是千金难求！」',
              en: 'Ryoma grins: "Ginmi Silver commands premium exchange at Jinding and Blacktide, while Hanakasumi Sake sells out instantly in Qingzhou and Chunyu!"',
            },
            effect: 'lore',
            rewardRenown: 5,
          },
        ],
      },
      {
        id: 'tsukikyo_shipyard',
        type: 'shipyard',
        name: {
          'zh-TW': '月京城外迴船塢',
          'zh-CN': '月京城外回船坞',
          en: 'Tsukikyo Kaisen Drydock',
        },
        npcName: {
          'zh-TW': '九鬼嘉隆',
          'zh-CN': '九鬼嘉隆',
          en: 'Kuki Yoshitaka',
        },
        npcTitle: {
          'zh-TW': '水軍船奉行',
          'zh-CN': '水军船奉行',
          en: 'Imperial Naval Magistrate',
        },
        npcAvatar: '⛩️',
        npcColor: '#b85d43',
        greeting: {
          'zh-TW': '「月出水軍昔有鐵甲大安宅船之法，今融天工與順天船藝，閣下若欲整修戰艦，本奉行全力襄助！」',
          'zh-CN': '「月出水军昔有铁甲大安宅船之法，今融天工与顺天船艺，阁下若欲整修战舰，本奉行全力襄助！」',
          en: '"Moonrise iron-plated Atakebune craft meets Republic and Shuntian engineering in our slips—refit your flagship at leisure!"',
        },
        loreNote: {
          'zh-TW': '雙新月灣深處的水軍船塢懸掛九曜紋幕幔，檜木清香與鐵砧聲不絕於耳。',
          'zh-CN': '双新月湾深处的水军船坞悬挂九曜纹幕幔，桧木清香与铁砧声不绝于耳。',
          en: 'Fragrant hinoki cypress timbers and naval crests line the sheltered crescent drydocks.',
        },
        choices: [
          {
            id: 'tsukikyo_shipyard_lore',
            label: {
              'zh-TW': '請教西北洋流與迴船操帆術',
              'zh-CN': '请教西北洋流与回船操帆术',
              en: 'Discuss northwest currents and naval gunnery',
            },
            resultText: {
              'zh-TW': '九鬼嘉隆肅然道：「出月京往東便是靖北苦寒海域，往東南則需提防影錢島迷霧與黑潮暗漩，護舷搶修（Shift）切莫怠慢！」',
              'zh-CN': '九鬼嘉隆肃然道：「出月京往东便是靖北苦寒海域，往东南则需提防影钱岛迷雾与黑潮暗漩，护舷抢修（Shift）切莫怠慢！」',
              en: 'Kuki Yoshitaka nods solemnly: "East of Tsukikyo lie Jingbei’s demon-haunted waters, while reefs and whirlpools guard the southeast—time your Brace & Repair (Shift) against heavy salvos!"',
            },
            effect: 'lore',
            rewardRenown: 6,
          },
        ],
      },
    ],
  },

  // 5) 春雨城 — 長峰民國南洋門戶
  {
    id: 'chunyu',
    name: {
      'zh-TW': '春雨城',
      'zh-CN': '春雨城',
      en: 'Chunyu City',
    },
    kingdom: 'changfeng',
    kingdomName: KINGDOM_NAMES.changfeng,
    x: gridToWorldX(8),
    z: gridToWorldZ(44),
    radius: 72,
    harborRadius: 270,
    height: 44,
    archStyle: 'changfeng',
    isSafeHarbor: true,
    tagline: {
      'zh-TW': '長峰民國南洋門戶・幫會財閥與火器媽祖信仰交匯之地',
      'zh-CN': '长峰民国南洋门户・帮会财阀与火器妈祖信仰交汇之地',
      en: 'Southern gateway of Changfeng Republic—arcade guilds, gunpowder & Mazu shrines',
    },
    specialtyGoods: ['peach_panacea', 'gold_sand'],
    demandGoods: ['canal_rice', 'merchant_brocade', 'hanakasumi_sake', 'fushan_iron'],
    buildings: [
      {
        id: 'chunyu_pili',
        type: 'sect',
        name: {
          'zh-TW': '霹靂堂火器總局',
          'zh-CN': '霹雳堂火器总局',
          en: 'Thunderbolt Hall Munitions Arsenal',
        },
        sectName: {
          'zh-TW': '霹靂堂',
          'zh-CN': '霹雳堂',
          en: 'Thunderbolt Hall',
        },
        npcName: {
          'zh-TW': '陳文斌',
          'zh-CN': '陈文斌',
          en: 'Hall Master Chen Wenbin',
        },
        npcTitle: {
          'zh-TW': '霹靂堂堂主',
          'zh-CN': '霹雳堂堂主',
          en: 'Grandmaster of Thunderbolt Hall',
        },
        npcAvatar: '💥',
        npcColor: '#ff5548',
        greeting: {
          'zh-TW': '「南洋雨密潮濕，尋常火藥受潮便啞，唯獨我霹靂堂赤硝火雷入水猶炸！船長想不想給座艦配一門鎮海殺器？」',
          'zh-CN': '「南洋雨密潮湿，寻常火药受潮便哑，唯独我霹雳堂赤硝火雷入水犹炸！船长想不想给座舰配一门镇海杀器？」',
          en: '"Southern monsoons dampen ordinary powder, yet Thunderbolt Hall’s red-saltpeter sea mines detonate right beneath the waves! Ready to arm your hull?"',
        },
        loreNote: {
          'zh-TW': '春雨城騎樓洋行背後便是霹靂堂試爆場，赤硝硫磺氣息混著南洋細雨，威震西南海盜。',
          'zh-CN': '春雨城骑楼洋行背后便是霹雳堂试爆场，赤硝硫磺气息混着南洋细雨，威震西南海盗。',
          en: 'Behind Chunyu’s bustling骑楼 colonnades, Thunderbolt chemists compound waterproof mines that keep Blacktide raiders at bay.',
        },
        choices: [
          {
            id: 'chunyu_learn_pili',
            label: {
              'zh-TW': '奉上 130 兩火藥資研習《霹靂驚濤雷》',
              'zh-CN': '奉上 130 两火药资研习《霹雳惊涛雷》',
              en: 'Pay 130 taels munitions fee to learn Thunderbolt Surge Mines',
            },
            resultText: {
              'zh-TW': '陳文斌命弟子將一排赤銅驚濤雷裝入你船尾滑槽：「敵船敢貼身圍攻，一聲霹靂教他們全數開花！」',
              'zh-CN': '陈文斌命弟子将一排赤铜惊涛雷装入你船尾滑槽：「敌船敢贴身围攻，一声霹雳教他们全数开花！」',
              en: 'Chen Wenbin’s disciples fit copper surge-charges along your stern chutes: "If raiders swarm close, light the fuse and blast every hull around you!"',
            },
            effect: 'learn_skill',
            skillId: 'thunderbolt_blast',
            costGold: 130,
          },
          {
            id: 'chunyu_lore_pili',
            label: {
              'zh-TW': '請教長峰火器與玄鐵需求',
              'zh-CN': '请教长峰火器与玄铁需求',
              en: 'Ask about Changfeng munitions and iron imports',
            },
            resultText: {
              'zh-TW': '陳文斌嘆道：「春雨城盛產桃林靈藥與金瓠嶺金砂，但鑄砲極缺龍北的釜山玄鐵，船長若能運來必有厚利！」',
              'zh-CN': '陈文斌叹道：「春雨城盛产桃林灵药与金瓠岭金砂，但铸炮极缺龙北的釜山玄铁，船长若能运来必有厚利！」',
              en: 'Chen Wenbin remarks: "Chunyu overflows with Peach Panacea and Gold Sand, yet our cannon foundries hunger for Fushan Black Iron from Longbei!"',
            },
            effect: 'lore',
            rewardRenown: 6,
          },
        ],
      },
      {
        id: 'chunyu_mazu',
        type: 'shrine',
        name: {
          'zh-TW': '春雨媽祖天后宮',
          'zh-CN': '春雨妈祖天后宫',
          en: 'Chunyu Mazu Temple of the Sea Goddess',
        },
        npcName: {
          'zh-TW': '林默娘祝官',
          'zh-CN': '林默娘祝官',
          en: 'High Priestess of Mazu',
        },
        npcTitle: {
          'zh-TW': '護海廟祝',
          'zh-CN': '护海庙祝',
          en: 'Guardian Priestess of the Southern Tides',
        },
        npcAvatar: '🏮',
        npcColor: '#f5b942',
        greeting: {
          'zh-TW': '「天后慈航，庇佑萬洋舟楫。船長遠來風霜，不妨添一盞平安紅燈，祈求船堅帆順、百邪不侵。」',
          'zh-CN': '「天后慈航，庇佑万洋舟楫。船长远来风霜，不妨添一盏平安红灯，祈求船坚帆顺、百邪不侵。」',
          en: '"The Heavenly Empress of the Sea watches over every mast. Light a red lantern of safe passage to mend your hull and bless your sails."',
        },
        loreNote: {
          'zh-TW': '天后宮飛龍剪黏在煙雨中熠熠生輝，無論長峰巨賈還是跑船水手，出港前必來此敬香祈福。',
          'zh-CN': '天后宫飞龙剪黏在烟雨中熠熠生辉，无论长峰巨贾还是跑船水手，出港前必来此敬香祈福。',
          en: 'Incense coils beneath mosaic dragon ridges where tycoons and deckhands alike pray before braving the open ocean.',
        },
        choices: [
          {
            id: 'chunyu_mazu_blessing',
            label: {
              'zh-TW': '添 25 兩香油錢祈求媽祖護航賜福（修復船體並賜順風）',
              'zh-CN': '添 25 两香油钱祈求妈祖护航赐福（修复船体并赐顺风）',
              en: 'Donate 25 taels for Mazu’s Sea Blessing (full hull repair & blessed wind)',
            },
            resultText: {
              'zh-TW': '天后宮鐘鼓齊鳴，金光拂過座艦龍骨，船體損傷盡數癒合，帆索間更縈繞一縷護航清風！',
              'zh-CN': '天后宫钟鼓齐鸣，金光拂过座舰龙骨，船体损伤尽数愈合，帆索间更萦绕一缕护航清风！',
              en: 'Temple bells chime as warm golden light mends every plank of your hull to 100% and fills your rigging with an auspicious tailwind!',
            },
            effect: 'heal_blessing',
            costGold: 25,
            rewardRenown: 8,
          },
          {
            id: 'chunyu_mazu_lore',
            label: {
              'zh-TW': '聆聽南洋媽祖救難傳奇',
              'zh-CN': '聆听南洋妈祖救难传奇',
              en: 'Listen to tales of Mazu’s lantern guiding ships through typhoons',
            },
            resultText: {
              'zh-TW': '祝官溫言道：「昔年商船迷失於黑潮暗礁，皆賴海面紅燈引路方入春雨港。心存仁義者，四海自有神明護持。」',
              'zh-CN': '祝官温言道：「昔年商船迷失于黑潮暗礁，皆赖海面红灯引路方入春雨港。心存仁义者，四海自有神明护持。」',
              en: 'The Priestess smiles gently: "When typhoons blind the compass near Blacktide’s reefs, Mazu’s crimson beacon leads righteous crews safely home."',
            },
            effect: 'lore',
            rewardRenown: 5,
          },
        ],
      },
      {
        id: 'chunyu_fist',
        type: 'hall',
        name: {
          'zh-TW': '霸拳樓碼頭總舵',
          'zh-CN': '霸拳楼码头总舵',
          en: 'Overlord Fist Dockside Guildhall',
        },
        npcName: {
          'zh-TW': '金權',
          'zh-CN': '金权',
          en: 'Boss Jin Quan',
        },
        npcTitle: {
          'zh-TW': '拳幫幫主',
          'zh-CN': '拳帮帮主',
          en: 'Boss of the Overlord Fist Syndicate',
        },
        npcAvatar: '👊',
        npcColor: '#d97a38',
        greeting: {
          'zh-TW': '「春雨城十七座洋行碼頭，全靠我霸拳樓兄弟扛包鎮場！外來的船長，敢不敢上擂台押一注碼頭生死拳？」',
          'zh-CN': '「春雨城十七座洋行码头，全靠我霸拳楼兄弟扛包镇场！外来的船长，敢不敢上擂台押一注码头生死拳？」',
          en: '"Seventeen trading piers in Chunyu answer to Overlord Fist knuckles! Care to put 50 taels on our dockside prize-ring, Captain?"',
        },
        loreNote: {
          'zh-TW': '霸拳樓掌控春雨城苦力與金砂轉運，樓前擂台鑼聲震天，幫會豪客一擲千金。',
          'zh-CN': '霸拳楼掌控春雨城苦力与金砂转运，楼前擂台锣声震天，帮会豪客一掷千金。',
          en: 'Bronze gongs echo from the waterfront boxing stage where Changfeng syndicate bosses wager gold dust.',
        },
        choices: [
          {
            id: 'chunyu_wager',
            label: {
              'zh-TW': '押注 50 兩參與碼頭拳賽彩盤',
              'zh-CN': '押注 50 两参与码头拳赛彩盘',
              en: 'Wager 50 taels on the dockside championship bout',
            },
            resultText: {
              'zh-TW': '擂台上一記崩山鐵拳定乾坤！金權哈哈大笑，將 115 兩彩銀推到你面前：「好眼光，夠朋友！」',
              'zh-CN': '擂台上一记崩山铁拳定乾坤！金权哈哈大笑，将 115 两彩银推到你面前：「好眼光，够朋友！」',
              en: 'A thunderous uppercut settles the bout! Boss Jin Quan slides 115 taels across the table: "Sharp eye for talent, friend!"',
            },
            effect: 'wager',
            costGold: 50,
            rewardGold: 115,
            rewardRenown: 15,
          },
        ],
      },
    ],
  },

  // 6) 靖北港 — 四國聯防北境要塞
  {
    id: 'jingbei',
    name: {
      'zh-TW': '靖北港',
      'zh-CN': '靖北港',
      en: 'Jingbei Fortress Port',
    },
    kingdom: 'coalition',
    kingdomName: KINGDOM_NAMES.coalition,
    x: gridToWorldX(25),
    z: gridToWorldZ(1),
    radius: 74,
    harborRadius: 280,
    height: 52,
    archStyle: 'coalition',
    isSafeHarbor: true,
    tagline: {
      'zh-TW': '四國聯防北境要塞・「共守此土，不退半步」直面寒北妖軍',
      'zh-CN': '四国联防北境要塞・「共守此土，不退半步」直面寒北妖军',
      en: 'Four-Kingdoms northern bulwark—"Guard this soil together, not half a step back"',
    },
    specialtyGoods: ['demon_core_good', 'night_pearl'],
    demandGoods: ['canal_rice', 'fushan_iron', 'deep_elixir', 'peach_panacea'],
    buildings: [
      {
        id: 'jingbei_zhenyao',
        type: 'hall',
        name: {
          'zh-TW': '鎮妖司北溟帥府',
          'zh-CN': '镇妖司北溟帅府',
          en: 'Demon-Quelling Marshal’s Citadel',
        },
        npcName: {
          'zh-TW': '韓岳',
          'zh-CN': '韩岳',
          en: 'Marshal Han Yue',
        },
        npcTitle: {
          'zh-TW': '鎮妖司大都督',
          'zh-CN': '镇妖司大都督',
          en: 'Grand Marshal of the Demon-Quelling Command',
        },
        npcAvatar: '🛡️',
        npcColor: '#62c3ff',
        greeting: {
          'zh-TW': '「《靖北盟約》有誓：『共守此土，不退半步！』七尾妖狐的寒北妖艦近日頻犯北溟，凡斬妖奪核之船長，帥府重賞不吝！」',
          'zh-CN': '「《靖北盟约》有誓：『共守此土，不退半步！』七尾妖狐的寒北妖舰近日频犯北溟，凡斩妖夺核之船长，帅府重赏不吝！」',
          en: '"The Oath of Jingbei binds all four realms: \'Guard this soil together—not half a step back!\' The Seven-Tailed Demon Fox sends her spectral warships south; bring me their Demon Cores for coalition honors!"',
        },
        loreNote: {
          'zh-TW': '玄冰巨石築成的靖北港城頭飄揚著商業共和、順天、月出、長峰四國戰旗，盟約石碑矗立風雪之中。',
          'zh-CN': '玄冰巨石筑成的靖北港城头飘扬着商业共和、顺天、月出、长峰四国战旗，盟约石碑矗立风雪之中。',
          en: 'Banners of Republic, Shuntian, Moonrise, and Changfeng snap side by side above basalt sea-walls facing the frozen north.',
        },
        choices: [
          {
            id: 'jingbei_exchange_core',
            label: {
              'zh-TW': '上繳寒北妖核換取四國軍功賞銀（每枚賞 220 兩）',
              'zh-CN': '上缴寒北妖核换取四国军功赏银（每枚赏 220 两）',
              en: 'Turn in a Northern Demon Core for Coalition war bounty (220 taels)',
            },
            resultText: {
              'zh-TW': '韓岳雙手接過妖核封入玄鐵匣，抱拳肅立：「壯哉義士！此乃北溟大捷，奉四國聯防軍功銀 220 兩！」',
              'zh-CN': '韩岳双手接过妖核封入玄铁匣，抱拳肃立：「壮哉义士！此乃北溟大捷，奉四国联防军功银 220 两！」',
              en: 'Marshal Han Yue seals the frost-core in an iron coffer and salutes: "Valiant captain! Accept 220 taels and high renown from the Four-Kingdoms Command!"',
            },
            effect: 'exchange_core',
            rewardGold: 220,
            rewardRenown: 35,
          },
          {
            id: 'jingbei_lore_pact',
            label: {
              'zh-TW': '瞻仰《靖北盟約》石碑',
              'zh-CN': '瞻仰《靖北盟约》石碑',
              en: 'Read the Stele of the Jingbei Pact',
            },
            resultText: {
              'zh-TW': '碑文刻著：「四國雖殊政異俗，然北溟妖禍當前，凡我人族舟師，共守此土，不退半步！」讀罷胸中豪氣頓生。',
              'zh-CN': '碑文刻着：「四国虽殊政异俗，然北溟妖祸当前，凡我人族舟师，共守此土，不退半步！」读罢胸中豪气顿生。',
              en: 'Carved into frost-rimed granite: "Though our four realms differ in crown and custom, before the northern abyss we stand as one—guard this soil together, not half a step back!"',
            },
            effect: 'lore',
            rewardRenown: 10,
          },
        ],
      },
      {
        id: 'jingbei_supply',
        type: 'shrine',
        name: {
          'zh-TW': '聯軍軍醫營',
          'zh-CN': '联军军医营',
          en: 'Coalition Field Infirmary & Repair Dock',
        },
        npcName: {
          'zh-TW': '白芷仙姑',
          'zh-CN': '白芷仙姑',
          en: 'Healer-Immortal Baizhi',
        },
        npcTitle: {
          'zh-TW': '隨軍醫官',
          'zh-CN': '随军医官',
          en: 'Chief Coalition Fleet Physician',
        },
        npcAvatar: '❄️',
        npcColor: '#9be3ff',
        greeting: {
          'zh-TW': '「北溟妖氣侵骨、冰凌割船。船長若自前線苦戰歸來，快讓軍醫營與工兵替你們驅寒修船吧。」',
          'zh-CN': '「北溟妖气侵骨、冰凌割船。船长若自前线苦战归来，快让军医营与工兵替你们驱寒修船吧。」',
          en: '"Northern demon-miasma chills the marrow and rimes the hull. Let our medics and sappers mend your ship before you sail back into the ice."',
        },
        loreNote: {
          'zh-TW': '軍醫營藥爐熬煮著金鼎補氣散與春雨桃林靈藥，四國工兵隨時待命搶修受損戰艦。',
          'zh-CN': '军医营药炉熬煮着金鼎补气散与春雨桃林灵药，四国工兵随时待命抢修受损战舰。',
          en: 'Braziers simmer with Deep-Sea Qi Powder and Peach Panacea while coalition engineers patch battle-scarred hulls.',
        },
        choices: [
          {
            id: 'jingbei_heal',
            label: {
              'zh-TW': '支付 20 兩軍需費緊急整修並領受驅寒藥湯',
              'zh-CN': '支付 20 两军需费紧急整修并领受驱寒药汤',
              en: 'Pay 20 taels requisition fee for full emergency repair & warming tonic',
            },
            resultText: {
              'zh-TW': '工兵迅速更換受損船板，白芷仙姑奉上熱騰騰的靈藥湯，船體完好如初且士氣大振！',
              'zh-CN': '工兵迅速更换受损船板，白芷仙姑奉上热腾腾的灵药汤，船体完好如初且士气大振！',
              en: 'Coalition carpenters replace every splintered plank while Healer Baizhi’s herbal draught restores your crew and grants a tailwind!',
            },
            effect: 'heal_blessing',
            costGold: 20,
            rewardRenown: 6,
          },
        ],
      },
    ],
  },

  // 7) 黑潮之港 — 海盜王盟巢穴
  {
    id: 'blacktide',
    name: {
      'zh-TW': '黑潮之港',
      'zh-CN': '黑潮之港',
      en: 'Blacktide Haven',
    },
    kingdom: 'outlaw',
    kingdomName: KINGDOM_NAMES.outlaw,
    x: gridToWorldX(22),
    z: gridToWorldZ(31),
    radius: 64,
    harborRadius: 230,
    height: 38,
    archStyle: 'outlaw',
    isSafeHarbor: false, // Lawless pirate reef cove—dockable inside harborRadius, but no safe sanctuary!
    tagline: {
      'zh-TW': '暗礁環繞的海盜王盟巢穴・黑市珠寶與亡命水手聚集地',
      'zh-CN': '暗礁环绕的海盗王盟巢穴・黑市珠宝与亡命水手聚集地',
      en: 'Reef-ringed stronghold of the Pirate Kings—black-market jewels & cutthroat crews',
    },
    specialtyGoods: ['south_pearl', 'plundered_gems'],
    demandGoods: ['hanakasumi_sake', 'gold_sand', 'ginmi_silver', 'night_pearl'],
    buildings: [
      {
        id: 'blacktide_throne',
        type: 'sect',
        name: {
          'zh-TW': '黑潮骷髏王座廳',
          'zh-CN': '黑潮骷髅王座厅',
          en: 'Blacktide Skull-Throne Hall',
        },
        sectName: {
          'zh-TW': '海盜王盟',
          'zh-CN': '海盗王盟',
          en: 'Pirate Kings League',
        },
        npcName: {
          'zh-TW': '德雷克「黑潮之牙」＆ 伊莎貝爾「血色女皇」',
          'zh-CN': '德雷克「黑潮之牙」＆ 伊莎贝尔「血色女皇」',
          en: 'Drake "Fang of Blacktide" & Isabel "Crimson Empress"',
        },
        npcTitle: {
          'zh-TW': '萬洋海盜雙王',
          'zh-CN': '万洋海盗双王',
          en: 'Co-Sovereigns of the Pirate Kings League',
        },
        npcAvatar: '🏴‍☠️',
        npcColor: '#e03e52',
        greeting: {
          'zh-TW': '「敢把船開進黑潮暗礁的人，不是肥羊就是真梟雄！在這兒沒有四國王法，只有火砲、烈酒和黃金說了算！」',
          'zh-CN': '「敢把船开进黑潮暗礁的人，不是肥羊就是真枭雄！在这儿没有四国王法，只有火炮、烈酒和黄金说了算！」',
          en: '"Anyone steering past Blacktide’s jagged fangs is either fat prey or a true sea-wolf! Out here no royal edict holds—only broadsides, sake, and gold!"',
        },
        loreNote: {
          'zh-TW': '由巨型沉船殘骸拼築而成的骷髏王座廳燈火猩紅，唯有此港的水手招募處能雇到「黑潮海盜眾」。',
          'zh-CN': '由巨型沉船残骸拼筑而成的骷髅王座厅灯火猩红，唯有此港的水手招募处能雇到「黑潮海盗众」。',
          en: 'Built from upturned galleon ribs lit by crimson lanterns—only in Blacktide’s tavern can captains recruit Blacktide Raider Crews.',
        },
        choices: [
          {
            id: 'blacktide_learn_fury',
            label: {
              'zh-TW': '奉上 140 兩血酒銀求授《怒濤狂擊》',
              'zh-CN': '奉上 140 两血酒银求授《怒涛狂击》',
              en: 'Pay 140 taels blood-grog tribute to learn Blacktide Raging Broadside',
            },
            resultText: {
              'zh-TW': '德雷克一刀劈開酒桶，伊莎貝爾將血色海盜旗擲上你桅杆：「記住！怒濤一起，雙舷瞬裝連轟，誰也別想活著離開！」',
              'zh-CN': '德雷克一刀劈开酒桶，伊莎贝尔将血色海盗旗掷上你桅杆：「记住！怒涛一起，双舷瞬装连轰，谁也别想活着离开！」',
              en: 'Drake cleaves a rum cask while Isabel tosses a crimson pennant to your mast: "Unleash the fury—instant double-broadside reload and hull surge in the heat of battle!"',
            },
            effect: 'learn_skill',
            skillId: 'blacktide_fury',
            costGold: 140,
          },
          {
            id: 'blacktide_wager_dice',
            label: {
              'zh-TW': '與雙王豪賭黑潮骷髏骰（押注 80 兩）',
              'zh-CN': '与双王豪赌黑潮骷髅骰（押注 80 两）',
              en: 'Roll high-stakes Skull Dice with the Pirate Kings (wager 80 taels)',
            },
            resultText: {
              'zh-TW': '三顆鯨骨骰在匕首尖旁轉出三個滿點骷髏！伊莎貝爾吹了聲口哨，爽快推來 185 兩劫掠銀！',
              'zh-CN': '三颗鲸骨骰在匕首尖旁转出三个满点骷髅！伊莎贝尔吹了声口哨，爽快推来 185 两劫掠银！',
              en: 'Three whalebone dice spin beside a dagger point—triple skulls! Isabel whistles in admiration and shoves 185 taels of plunder across the barrel!',
            },
            effect: 'wager',
            costGold: 80,
            rewardGold: 185,
            rewardRenown: 22,
          },
          {
            id: 'blacktide_lore_pirates',
            label: {
              'zh-TW': '打聽黑市珍寶與黑潮海盜眾',
              'zh-CN': '打听黑市珍宝与黑潮海盗众',
              en: 'Ask about black-market pearls and Blacktide Raider Crews',
            },
            resultText: {
              'zh-TW': '德雷克獰笑道：「本港的南海珍珠與劫來的珠寶運去四國大城都是暴利，別忘了去『水手招募』雇一隊黑潮海盜眾，海上撈銀再多兩成半！」',
              'zh-CN': '德雷克狞笑道：「本港的南海珍珠与劫来的珠宝运去四国大城都是暴利，别忘了去『水手招募』雇一队黑潮海盗众，海上捞银再多两成半！」',
              en: 'Drake grins fiercely: "Fence our South-Sea Pearls and Plundered Jewels in royal ports for huge profits—and hire our Blacktide Raider Crew for +25% sea plunder!"',
            },
            effect: 'lore',
            rewardRenown: 7,
          },
        ],
      },
    ],
  },

  // 8) 劍潮島（鶚嶼） — 萬洋南境奇景秘境
  {
    id: 'jianchao',
    name: {
      'zh-TW': '劍潮島（鶚嶼）',
      'zh-CN': '剑潮岛（鹗屿）',
      en: 'Sword-Tide Isle (Osprey Islet)',
    },
    kingdom: 'shuntian',
    kingdomName: KINGDOM_NAMES.shuntian,
    x: gridToWorldX(38),
    z: gridToWorldZ(42),
    radius: 60,
    harborRadius: 220,
    height: 56,
    archStyle: 'jianchao',
    isDiscoveryOnly: true,
    isSafeHarbor: false,
    tagline: {
      'zh-TW': '萬洋南境奇景・風暴之夜百劍齊鳴的古劍孤嶼',
      'zh-CN': '万洋南境奇景・风暴之夜百剑齐鸣的古剑孤屿',
      en: 'Southern sea wonder—solitary crag where a hundred ancient swords sing in the tide',
    },
    discoveryText: {
      'zh-TW': '發現萬洋秘境【劍潮島（鶚嶼）】！海浪拍擊古劍石隙，劍氣沖霄，獲賞銀 120 兩、聲望 +35！',
      'zh-CN': '发现万洋秘境【剑潮岛（鹗屿）】！海浪拍击古剑石隙，剑气冲霄，获赏银 120 两、声望 +35！',
      en: 'Charted Myriad Sea Wonder [Sword-Tide Isle]! Waves surge through ancient blade-cleft rocks as sword-qi rings skyward: +120 taels, +35 Renown!',
    },
    discoveryGold: 120,
    discoveryRenown: 35,
    specialtyGoods: [],
    demandGoods: [],
    buildings: [],
  },

  // 9) 影錢島 — 迷霧暗礁藏寶秘島
  {
    id: 'yingqian',
    name: {
      'zh-TW': '影錢島',
      'zh-CN': '影钱岛',
      en: 'Shadow-Coin Isle',
    },
    kingdom: 'republic',
    kingdomName: KINGDOM_NAMES.republic,
    x: gridToWorldX(20),
    z: gridToWorldZ(20),
    radius: 60,
    harborRadius: 220,
    height: 34,
    archStyle: 'yingqian',
    isDiscoveryOnly: true,
    isSafeHarbor: false,
    tagline: {
      'zh-TW': '迷霧暗礁間的古老藏寶秘島・殘存舊朝銅錢石陣',
      'zh-CN': '迷雾暗礁间的古老藏宝秘岛・残存旧朝铜钱石阵',
      en: 'Mist-shrouded treasure reef preserving ancient stone coin monoliths',
    },
    discoveryText: {
      'zh-TW': '發現萬洋秘境【影錢島】！於古錢石陣中起出沉船秘銀，獲賞銀 110 兩、聲望 +30！',
      'zh-CN': '发现万洋秘境【影钱岛】！于古钱石阵中起出沉船秘银，获赏银 110 两、声望 +30！',
      en: 'Charted Myriad Sea Wonder [Shadow-Coin Isle]! Recovered sunken silver caches beneath ancient coin monoliths: +110 taels, +30 Renown!',
    },
    discoveryGold: 110,
    discoveryRenown: 30,
    specialtyGoods: [],
    demandGoods: [],
    buildings: [],
  },

  // 10) 峰北市 — 長峰民國北境港都
  {
    id: 'fengbei',
    name: {
      'zh-TW': '峰北市',
      'zh-CN': '峰北市',
      en: 'Fengbei City',
    },
    kingdom: 'changfeng',
    kingdomName: KINGDOM_NAMES.changfeng,
    x: gridToWorldX(8),
    z: gridToWorldZ(32),
    radius: 70,
    harborRadius: 270,
    height: 44,
    archStyle: 'changfeng',
    isDiscoveryOnly: false,
    isSafeHarbor: true,
    tagline: {
      'zh-TW': '長峰北境港都・夜市喧騰、黑白交錯，金瓠礦脈與拳幫、霹靂堂並立',
      'zh-CN': '长峰北境港都・夜市喧腾、黑白交错，金瓠矿脉与拳帮、霹雳堂并立',
      en: 'Bustling northern Changfeng harbor of night markets, gold-vein syndicates, Fist Guilds, and Thunderbolt Hall',
    },
    specialtyGoods: ['gold_sand', 'peach_panacea'],
    demandGoods: ['fushan_iron', 'hanakasumi_sake', 'silk_bolt', 'sea_salt'],
    buildings: [
      {
        id: 'fengbei_night_market',
        type: 'market',
        name: {
          'zh-TW': '峰北夜市商行',
          'zh-CN': '峰北夜市商行',
          en: 'Fengbei Night-Market Guild',
        },
        npcName: {
          'zh-TW': '林鐵算',
          'zh-CN': '林铁算',
          en: 'Broker Lin Tiesuan',
        },
        npcTitle: {
          'zh-TW': '峰北夜市總掌櫃',
          'zh-CN': '峰北夜市总掌柜',
          en: 'Chief Factor of the Fengbei Night Bazaar',
        },
        npcAvatar: '🏮',
        npcColor: '#e69b3a',
        greeting: {
          'zh-TW': '「峰北港入夜才真正開市！金瓠礦砂、南嶺桃藥在此匯流，黑白兩道都在燈籠下談生意。船長想聽點北岸行情，還是押一盤礦脈賭局？」',
          'zh-CN': '「峰北港入夜才真正开市！金瓠矿砂、南岭桃药在此汇流，黑白两道都在灯笼下谈生意。船长想听点北岸行情，还是押一盘矿脉赌局？」',
          en: '"Fengbei truly wakes after sundown! Gold sand from Jinhu Ridge and southern elixirs change hands beneath neon lanterns. Care for northern trade intel or a bullion wager?"',
        },
        loreNote: {
          'zh-TW': '峰北夜市綿延三里，鐵皮騎樓與紅燈牌坊下商旅雲集，拳幫護院與霹靂堂火藥商並肩而行。',
          'zh-CN': '峰北夜市绵延三里，铁皮骑楼与红灯牌坊下商旅云集，拳帮护院与霹雳堂火药商并肩而行。',
          en: 'Three miles of lantern-lit arcades where Fist Guild enforcers and Thunderbolt Hall powder merchants trade side by side.',
        },
        choices: [
          {
            id: 'fengbei_market_intel',
            label: {
              'zh-TW': '結交夜市掌櫃，打聽金瓠礦脈與北岸商機',
              'zh-CN': '结交夜市掌柜，打听金瓠矿脉与北岸商机',
              en: 'Network with the bazaar factor for Jinhu bullion leads',
            },
            resultText: {
              'zh-TW': '林鐵算遞上一份密寫船單與 65 兩仲介紅包：「把峰北金砂運往金鼎或黑潮，回程拉順天玄鐵與月京秘釀，穩賺不賠！」',
              'zh-CN': '林铁算递上一份密写船单与 65 两仲介红包：「把峰北金砂运往金鼎或黑潮，回程拉顺天玄铁与月京秘酿，稳赚不赔！」',
              en: 'Lin Tiesuan slips you a coded manifest and 65 taels finder’s silver: "Run Fengbei gold sand to Jinding or Blacktide, then haul iron and sake home!"',
            },
            effect: 'intel_gold',
            rewardGold: 65,
            rewardRenown: 10,
          },
          {
            id: 'fengbei_market_wager',
            label: {
              'zh-TW': '參與夜市金砂成色盲盒競標（押注 45 兩）',
              'zh-CN': '参与夜市金砂成色盲盒竞标（押注 45 两）',
              en: 'Bid 45 taels in the Night-Market Gold-Sand Assay Wager',
            },
            resultText: {
              'zh-TW': '火試開箱金光奪目！你標下的原礦竟含九成純金，轉手淨賺 105 兩！',
              'zh-CN': '火试开箱金光夺目！你标下的原矿竟含九成纯金，转手净赚 105 两！',
              en: 'The crucible gleams pure gold! Your blind ore lot assays at ninety percent purity, netting 105 taels!',
            },
            effect: 'wager',
            costGold: 45,
            rewardGold: 105,
            rewardRenown: 14,
          },
        ],
      },
      {
        id: 'fengbei_assembly',
        type: 'hall',
        name: {
          'zh-TW': '峰北商政議事堂',
          'zh-CN': '峰北商政议事堂',
          en: 'Fengbei Civic & Guild Assembly',
        },
        npcName: {
          'zh-TW': '周鎮南',
          'zh-CN': '周镇南',
          en: 'Councilor Zhou Zhennan',
        },
        npcTitle: {
          'zh-TW': '峰北市商政議長',
          'zh-CN': '峰北市商政议长',
          en: 'Speaker of the Fengbei Port Assembly',
        },
        npcAvatar: '🏛️',
        npcColor: '#3aa884',
        greeting: {
          'zh-TW': '「長峰民國重商亦重武，峰北港雖魚龍混雜，議事堂仍保四海商船平安停泊。若座艦受損，本港官修隊可隨時整補。」',
          'zh-CN': '「长峰民国重商亦重武，峰北港虽鱼龙混杂，议事堂仍保四海商船平安停泊。若座舰受损，本港官修队可随时整补。」',
          en: '"Changfeng honors both commerce and martial grit. Whatever rivalries stir in Fengbei, the Assembly guarantees safe anchorage and swift dockyard repair."',
        },
        loreNote: {
          'zh-TW': '議事堂高懸長峰青徽，協調拳幫碼頭、霹靂堂軍工與北境船塢，是峰北秩序的核心。',
          'zh-CN': '议事堂高悬长峰青徽，协调拳帮码头、霹雳堂军工与北境船坞，是峰北秩序的核心。',
          en: 'Beneath the verdant emblem of Changfeng, the Assembly mediates between Fist Guild docks, Thunderbolt Hall workshops, and the northern shipyard.',
        },
        choices: [
          {
            id: 'fengbei_repair_service',
            label: {
              'zh-TW': '支付 20 兩委託官修隊緊急整補座艦並領取順風海圖',
              'zh-CN': '支付 20 两委托官修队紧急整补座舰并领取顺风海图',
              en: 'Pay 20 taels for Assembly rapid hull overhaul & tailwind charts',
            },
            resultText: {
              'zh-TW': '峰北船塢工匠連夜換板填縫，座艦煥然一新，並附贈一份西海季風圖！',
              'zh-CN': '峰北船坞工匠连夜换板填缝，座舰焕然一新，并附赠一份西海季风图！',
              en: 'Fengbei shipwrights caulk and re-plank your hull to 100% and hand you fresh monsoon charts!',
            },
            effect: 'heal_blessing',
            costGold: 20,
            rewardRenown: 6,
          },
          {
            id: 'fengbei_lore_north',
            label: {
              'zh-TW': '詢問峰北與蛇蚺渡的江湖秘辛',
              'zh-CN': '询问峰北与蛇蚺渡的江湖秘辛',
              en: 'Ask about Fengbei’s syndicates and Sheran Cove to the south',
            },
            resultText: {
              'zh-TW': '周鎮南壓低聲音：「沿長峰海岸再往南行，便是隱秘的【蛇蚺渡】——那兒無渡船亦無船塢，唯有自駕快船的江湖客才能悄然靠岸。」',
              'zh-CN': '周镇南压低声音：「沿长峰海岸再往南行，便是隐秘的【蛇蚺渡】——那儿无渡船亦无船坞，唯有自驾快船的江湖客才能悄然靠岸。」',
              en: 'Zhou Zhennan lowers his voice: "Sail south down the Changfeng coast to find Sheran Cove—no ferries, no shipyards, a secret landing reachable only by one’s own helm."',
            },
            effect: 'lore',
            rewardRenown: 8,
          },
        ],
      },
    ],
  },

  // 11) 銀渡鎮 — 順天王朝濱海名鎮
  {
    id: 'silvercross',
    name: {
      'zh-TW': '銀渡鎮',
      'zh-CN': '银渡镇',
      en: 'Silvercross Town',
    },
    kingdom: 'shuntian',
    kingdomName: KINGDOM_NAMES.shuntian,
    x: gridToWorldX(29),
    z: gridToWorldZ(10),
    radius: 68,
    harborRadius: 260,
    height: 40,
    archStyle: 'shuntian',
    isDiscoveryOnly: false,
    isSafeHarbor: true,
    tagline: {
      'zh-TW': '順天北岸濱海名鎮・蜀山分壇駐地，北上靖北前線的補給要津',
      'zh-CN': '顺天北岸滨海名镇・蜀山分坛驻地，北上靖北前线的补给要津',
      en: 'Shuntian coastal starter town and Shushan branch sanctuary guarding the northern sea-lanes',
    },
    specialtyGoods: ['canal_rice', 'silk_bolt', 'kiln_porcelain'],
    demandGoods: ['sea_salt', 'deep_elixir', 'yukimi_wagashi', 'gold_sand'],
    buildings: [
      {
        id: 'silvercross_market',
        type: 'market',
        name: {
          'zh-TW': '銀渡海產市集',
          'zh-CN': '银渡海产市集',
          en: 'Silvercross Waterfront Bazaar',
        },
        npcName: {
          'zh-TW': '沈清舟',
          'zh-CN': '沈清舟',
          en: 'Merchant Shen Qingzhou',
        },
        npcTitle: {
          'zh-TW': '銀渡渡口大掌櫃',
          'zh-CN': '银渡渡口大掌柜',
          en: 'Harbor Steward of Silvercross Ferry',
        },
        npcAvatar: '⛵',
        npcColor: '#c98a3c',
        greeting: {
          'zh-TW': '「歡迎來到銀渡鎮！凡欲北上靖北港抗妖或南下青州經商的船長，皆在此備足漕米、錦緞與瓷器。且來看看今日渡口行市吧。」',
          'zh-CN': '「欢迎来到银渡镇！凡欲北上靖北港抗妖或南下青州经商的船长，皆在此备足漕米、锦缎与瓷器。且来看看今日渡口行市吧。」',
          en: '"Welcome to Silvercross Town! Captains bound north for Jingbei or south for Qingzhou stock canal rice, silk, and kiln porcelain right here at our silver-tide piers."',
        },
        loreNote: {
          'zh-TW': '銀渡鎮因潮汐映月如銀帶而得名，是順天王朝無數初出茅廬的劍客與商旅踏上萬洋的第一站。',
          'zh-CN': '银渡镇因潮汐映月如银带而得名，是顺天王朝无数初出茅庐的剑客与商旅踏上万洋的第一站。',
          en: 'Named for the moonlit silver tide across its shoals, Silvercross is where countless young Shuntian swordsmen and merchants first set sail.',
        },
        choices: [
          {
            id: 'silvercross_bazaar_intel',
            label: {
              'zh-TW': '向渡口掌櫃請益順天北岸航線',
              'zh-CN': '向渡口掌柜请益顺天北岸航线',
              en: 'Consult the harbor steward on northern Shuntian routes',
            },
            resultText: {
              'zh-TW': '沈清舟笑道：「北面便是北溟寒淵與靖北港，風浪大、妖艦多；從銀渡帶上漕米北上，或將海鹽、靈藥運來此鎮，皆有豐厚利潤！」並贈你 55 兩引水茶資。',
              'zh-CN': '沈清舟笑道：「北面便是北溟寒渊与靖北港，风浪大、妖舰多；从银渡带上漕米北上，或将海盐、灵药运来此镇，皆有丰厚利润！」并赠你 55 两引水茶资。',
              en: 'Shen Qingzhou smiles: "North lies the Northern Abyss and Jingbei—haul canal rice north or bring sea salt and elixirs here for handsome margins!" He gifts 55 taels pilotage stipend.',
            },
            effect: 'intel_gold',
            rewardGold: 55,
            rewardRenown: 8,
          },
          {
            id: 'silvercross_bazaar_lore',
            label: {
              'zh-TW': '打聽銀渡鎮與劍潮島的傳說',
              'zh-CN': '打听银渡镇与剑潮岛的传说',
              en: 'Hear tales of Silvercross and the northern sea',
            },
            resultText: {
              'zh-TW': '渡口老漁夫娓娓道來：「咱銀渡鎮雖小，卻是蜀山派鎮守北岸的耳目。每逢寒霧南下，分壇劍修便立於礁石觀潮禦敵。」',
              'zh-CN': '渡口老渔夫娓娓道来：「咱银渡镇虽小，却是蜀山派镇守北岸的耳目。每逢寒雾南下，分坛剑修便立于礁石观潮御敌。」',
              en: 'An old ferryman recounts: "Small though Silvercross may be, Shushan sword-adepts keep vigil from our sea cliffs whenever northern frost-mist rolls in."',
            },
            effect: 'lore',
            rewardRenown: 5,
          },
        ],
      },
      {
        id: 'silvercross_shushan',
        type: 'sect',
        name: {
          'zh-TW': '蜀山派銀渡分壇',
          'zh-CN': '蜀山派银渡分坛',
          en: 'Shushan Sect — Silvercross Sanctuary',
        },
        sectName: {
          'zh-TW': '蜀山派',
          'zh-CN': '蜀山派',
          en: 'Shushan Sword Sect',
        },
        npcName: {
          'zh-TW': '凌雲子',
          'zh-CN': '凌云子',
          en: 'Elder Lingyunzi',
        },
        npcTitle: {
          'zh-TW': '蜀山銀渡分壇壇主',
          'zh-CN': '蜀山银渡分坛坛主',
          en: 'Sanctuary Master of Shushan Silvercross',
        },
        npcAvatar: '⚔️',
        npcColor: '#4da6ff',
        greeting: {
          'zh-TW': '「道友乘風而來，劍意清正。此地乃蜀山派濱海分壇，專司巡察北溟妖氣。若願除妖衛道，貧道願授《御劍雷訣》或以靈氣護船。」',
          'zh-CN': '「道友乘风而来，剑意清正。此地乃蜀山派滨海分坛，专司巡察北溟妖气。若愿除妖卫道，贫道愿授《御剑雷诀》或以灵气护船。」',
          en: '"Well met, captain. This coastal sanctuary watches the northern waters for demon incursion. Should you pledge to defend the sea-lanes, I can impart Thunderblade Sword-Array or mend your vessel."',
        },
        loreNote: {
          'zh-TW': '分壇建於銀渡北崖青松之間，劍氣長虹日夜懸於海面，守護往來順天與靖北的商舟。',
          'zh-CN': '分坛建于银渡北崖青松之间，剑气长虹日夜悬于海面，守护往来顺天与靖北的商舟。',
          en: 'Perched among sea pines above Silvercross cliffs, its sword-beacon watches over merchant vessels plying the Shuntian–Jingbei lane.',
        },
        choices: [
          {
            id: 'silvercross_learn_thunder',
            label: {
              'zh-TW': '奉上 120 兩敬香銀求授蜀山《御劍雷訣》',
              'zh-CN': '奉上 120 两敬香银求授蜀山《御剑雷诀》',
              en: 'Offer 120 taels incense silver to learn Shushan Thunderblade',
            },
            resultText: {
              'zh-TW': '凌雲子指劍引雷，一道青紫劍虹沒入你丹田：「善哉！以此雷劍斬妖破浪，莫負俠義初心！」',
              'zh-CN': '凌云子指剑引雷，一道青紫剑虹没入你丹田：「善哉！以此雷剑斩妖破浪，莫负侠义初心！」',
              en: 'Elder Lingyunzi draws lightning into his blade-salute: "Wield the Thunderblade to smite demon warships and guard the innocent!"',
            },
            effect: 'learn_skill',
            skillId: 'shushan_thunder',
            costGold: 120,
          },
          {
            id: 'silvercross_sword_blessing',
            label: {
              'zh-TW': '奉 20 兩靈香請分壇以劍氣護船並賜順風',
              'zh-CN': '奉 20 两灵香请分坛以剑气护船并赐顺风',
              en: 'Offer 20 taels for Shushan hull restoration & fair-wind talisman',
            },
            resultText: {
              'zh-TW': '清越劍鳴繞船三匝，船體裂痕盡數修復，帆面鼓滿靈風！',
              'zh-CN': '清越剑鸣绕船三匝，船体裂痕尽数修复，帆面鼓满灵风！',
              en: 'Resonant sword-qi circles your hull, sealing every breach and filling your sails with spirit wind!',
            },
            effect: 'heal_blessing',
            costGold: 20,
            rewardRenown: 6,
          },
        ],
      },
    ],
  },

  // 12) 蛇蚺渡 — 長峰民國東岸秘密漁渡
  {
    id: 'sheran',
    name: {
      'zh-TW': '蛇蚺渡',
      'zh-CN': '蛇蚺渡',
      en: 'Sheran Cove',
    },
    kingdom: 'changfeng',
    kingdomName: KINGDOM_NAMES.changfeng,
    x: gridToWorldX(9),
    z: gridToWorldZ(40),
    radius: 56,
    harborRadius: 220,
    height: 36,
    archStyle: 'yingqian',
    isDiscoveryOnly: true,
    isSafeHarbor: true,
    tagline: {
      'zh-TW': '長峰民國東岸秘密漁渡・無渡船亦無船塢，唯自駕船隻可泊此秘渡',
      'zh-CN': '长峰民国东岸秘密渔渡・无渡船亦无船坞，唯自驾船只可泊此秘渡',
      en: 'Secret eastern Changfeng fishing cove—no ferries and no shipyard, reachable only by self-sailed vessels',
    },
    discoveryText: {
      'zh-TW': '發現長峰秘境【蛇蚺渡】！此處無渡船亦無船塢，唯自駕船隻可泊此秘渡，獲賞銀 130 兩、聲望 +35！',
      'zh-CN': '发现长峰秘境【蛇蚺渡】！此处无渡船亦无船坞，唯自驾船只可泊此秘渡，获赏银 130 两、声望 +35！',
      en: 'Charted secret Changfeng landing [Sheran Cove]! With no ferries or shipyards, only self-piloted captains find safe shelter here: +130 taels, +35 Renown!',
    },
    discoveryGold: 130,
    discoveryRenown: 35,
    specialtyGoods: [],
    demandGoods: [],
    buildings: [],
  },
];

export const PORT_BY_ID: Record<string, PortDef> = Object.fromEntries(
  PORTS.map((port) => [port.id, port]),
);

// ---------------------------------------------------------------------------
// 9. Whirlpools (斷魂水道與黑潮暗礁四大海漩)
// ---------------------------------------------------------------------------

export const WHIRLPOOLS: WhirlpoolDef[] = [
  {
    id: 'duanhun_north',
    name: {
      'zh-TW': '斷魂水道・北漩',
      'zh-CN': '断魂水道・北漩',
      en: 'Soul-Severing Strait — North Maelstrom',
    },
    x: gridToWorldX(19),
    z: gridToWorldZ(24),
    radius: 290,
    strength: 34,
  },
  {
    id: 'duanhun_south',
    name: {
      'zh-TW': '斷魂水道・南渦',
      'zh-CN': '断魂水道・南涡',
      en: 'Soul-Severing Strait — South Vortex',
    },
    x: gridToWorldX(17),
    z: gridToWorldZ(29),
    radius: 275,
    strength: 32,
  },
  {
    id: 'heichao_reef',
    name: {
      'zh-TW': '黑潮暗漩',
      'zh-CN': '黑潮暗漩',
      en: 'Blacktide Reef Whirlpool',
    },
    x: gridToWorldX(25),
    z: gridToWorldZ(34),
    radius: 260,
    strength: 30,
  },
  {
    id: 'beiming_maels',
    name: {
      'zh-TW': '北溟寒淵大漩',
      'zh-CN': '北溟寒渊大漩',
      en: 'Northern Abyss Maelstrom',
    },
    x: gridToWorldX(32),
    z: gridToWorldZ(10),
    radius: 310,
    strength: 36,
  },
];

// ---------------------------------------------------------------------------
// 10. Maritime Commissions / Quests (八大航海委託)
// ---------------------------------------------------------------------------

export const QUESTS: QuestDef[] = [
  {
    id: 'q_salt_qingzhou',
    kind: 'trade',
    title: {
      'zh-TW': '金鼎海鹽輸往青州',
      'zh-CN': '金鼎海盐输往青州',
      en: 'Jinding Sea Salt for Qingzhou',
    },
    desc: {
      'zh-TW': '自金鼎島採買精製海鹽，運抵順天【青州城】市舶司售出至少 4 箱，以解江南鹽荒。',
      'zh-CN': '自金鼎岛采买精制海盐，运抵顺天【青州城】市舶司售出至少 4 箱，以解江南盐荒。',
      en: 'Purchase Refined Sea Salt and sell 4 crates at Qingzhou City in the east to supply Shuntian granaries.',
    },
    originPortId: 'jinding',
    targetPortId: 'qingzhou',
    goodId: 'sea_salt',
    goodQty: 4,
    rewardGold: 180,
    rewardRenown: 25,
  },
  {
    id: 'q_silk_jinding',
    kind: 'trade',
    title: {
      'zh-TW': '順天錦緞運銷金鼎',
      'zh-CN': '顺天锦缎运销金鼎',
      en: 'Shuntian Silk Bolts to Jinding',
    },
    desc: {
      'zh-TW': '將順天織造的錦緞布匹運回商業共和【金鼎島】售出 4 箱，賺取豐厚絲銀匯差。',
      'zh-CN': '将顺天织造的锦缎布匹运回商业共和【金鼎岛】售出 4 箱，赚取丰厚丝银汇差。',
      en: 'Transport and sell 4 Silk Brocade Bolts at Jinding Island’s Grand Counting House.',
    },
    originPortId: 'qingzhou',
    targetPortId: 'jinding',
    goodId: 'silk_bolt',
    goodQty: 4,
    rewardGold: 240,
    rewardRenown: 30,
  },
  {
    id: 'q_sake_chunyu',
    kind: 'trade',
    title: {
      'zh-TW': '花霞秘釀南下春雨',
      'zh-CN': '花霞秘酿南下春雨',
      en: 'Hanakasumi Sake South to Chunyu',
    },
    desc: {
      'zh-TW': '自月京載運花霞秘釀縱貫西海，送達長峰民國【春雨城】售出 4 箱，供洋行盛宴之需。',
      'zh-CN': '自月京载运花霞秘酿纵贯西海，送达长峰民国【春雨城】售出 4 箱，供洋行盛宴之需。',
      en: 'Sail south from Tsukikyo and sell 4 crates of Hanakasumi Blossom Sake at Chunyu City.',
    },
    originPortId: 'tsukikyo',
    targetPortId: 'chunyu',
    goodId: 'hanakasumi_sake',
    goodQty: 4,
    rewardGold: 250,
    rewardRenown: 32,
  },
  {
    id: 'q_iron_jingbei',
    kind: 'trade',
    title: {
      'zh-TW': '釜山玄鐵馳援靖北',
      'zh-CN': '釜山玄铁驰援靖北',
      en: 'Fushan Black Iron for Jingbei Fortress',
    },
    desc: {
      'zh-TW': '自龍北城裝載釜山玄鐵，衝破北漩風浪運抵【靖北港】售出 3 箱，支援鎮妖司鑄砲修城。',
      'zh-CN': '自龙北城装载釜山玄铁，冲破北漩风浪运抵【靖北港】售出 3 箱，支援镇妖司铸炮修城。',
      en: 'Deliver and sell 3 crates of Fushan Black Iron to Jingbei Fortress Port on the northern front.',
    },
    originPortId: 'longbei',
    targetPortId: 'jingbei',
    goodId: 'fushan_iron',
    goodQty: 3,
    rewardGold: 280,
    rewardRenown: 40,
  },
  {
    id: 'q_pirate_hunt',
    kind: 'bounty',
    title: {
      'zh-TW': '清剿黑潮劫掠船',
      'zh-CN': '清剿黑潮劫掠船',
      en: 'Cull the Blacktide Raiders',
    },
    desc: {
      'zh-TW': '金鼎萬商總棧懸賞：於萬洋外海擊沉 2 艘橫行商路的海盜船，以保航道暢通。',
      'zh-CN': '金鼎万商总栈悬赏：于万洋外海击沉 2 艘横行商路的海盗船，以保航道畅通。',
      en: 'Counting-House Bounty: Sink 2 Pirate vessels preying upon Myriad Sea trade lanes.',
    },
    originPortId: 'jinding',
    targetShipKind: 'pirate',
    targetCount: 2,
    rewardGold: 260,
    rewardRenown: 45,
  },
  {
    id: 'q_demon_hunt',
    kind: 'bounty',
    title: {
      'zh-TW': '北溟鎮妖軍令',
      'zh-CN': '北溟镇妖军令',
      en: 'Northern Demon-Quelling Writ',
    },
    desc: {
      'zh-TW': '鎮妖司韓岳大都督軍令：北上寒海擊沉 2 艘七尾妖狐麾下的寒北妖艦，揚四國聯防軍威！',
      'zh-CN': '镇妖司韩岳大都督军令：北上寒海击沉 2 艘七尾妖狐麾下的寒北妖舰，扬四国联防军威！',
      en: 'Marshal Han Yue’s Writ: Sail into northern waters and sink 2 Northern Demon Ships.',
    },
    originPortId: 'jingbei',
    targetShipKind: 'demon',
    targetCount: 2,
    rewardGold: 380,
    rewardRenown: 65,
  },
  {
    id: 'q_discover_jianchao',
    kind: 'discovery',
    title: {
      'zh-TW': '尋訪劍潮孤嶼',
      'zh-CN': '寻访剑潮孤屿',
      en: 'Chart Sword-Tide Isle',
    },
    desc: {
      'zh-TW': '受蜀山劍廬所託，揚帆前往東南外海探勘傳說中百劍齊鳴的【劍潮島（鶚嶼）】並繪入海圖。',
      'zh-CN': '受蜀山剑庐所托，扬帆前往东南外海探勘传说中百剑齐鸣的【剑潮岛（鹗屿）】并绘入海图。',
      en: 'Sail to the southeastern sea and chart the legendary singing blades of Sword-Tide Isle (Osprey Islet).',
    },
    originPortId: 'qingzhou',
    targetPortId: 'jianchao',
    rewardGold: 210,
    rewardRenown: 40,
  },
  {
    id: 'q_discover_yingqian',
    kind: 'discovery',
    title: {
      'zh-TW': '探勘影錢迷島',
      'zh-CN': '探勘影钱迷岛',
      en: 'Survey Shadow-Coin Isle',
    },
    desc: {
      'zh-TW': '循財神樓古卷線索，前往金鼎島西北迷霧海域尋覓舊朝藏寶秘境【影錢島】。',
      'zh-CN': '循财神楼古卷线索，前往金鼎岛西北迷雾海域寻觅旧朝藏宝秘境【影钱岛】。',
      en: 'Follow ancient Tower of Wealth scrolls northwest of Jinding to locate and chart Shadow-Coin Isle.',
    },
    originPortId: 'jinding',
    targetPortId: 'yingqian',
    rewardGold: 190,
    rewardRenown: 35,
  },
];

export const QUEST_BY_ID: Record<string, QuestDef> = Object.fromEntries(
  QUESTS.map((quest) => [quest.id, quest]),
);

// ---------------------------------------------------------------------------
// 11. Canon AI Fleet Roster (萬洋八大巡弋艦船)
// ---------------------------------------------------------------------------

export interface CanonAiShipDef {
  id: string;
  name: string;
  nameI18n: LocalizedText;
  kind: Exclude<ShipKind, 'player'>;
  shipClass: ShipClassId;
  kingdom: KingdomId;
  color: string;
  homeX: number;
  homeZ: number;
  patrolRadius: number;
}

export const CANON_AI_FLEET: CanonAiShipDef[] = [
  // 4 Merchant Convoys
  {
    id: 'ai_1',
    name: '順天漕運福船',
    nameI18n: {
      'zh-TW': '順天漕運福船',
      'zh-CN': '顺天漕运福船',
      en: 'Shuntian Grain Junk',
    },
    kind: 'merchant',
    shipClass: 'junk',
    kingdom: 'shuntian',
    color: '#c98a3c',
    homeX: gridToWorldX(35),
    homeZ: gridToWorldZ(18),
    patrolRadius: 1350,
  },
  {
    id: 'ai_2',
    name: '金鼎通神商船',
    nameI18n: {
      'zh-TW': '金鼎通神商船',
      'zh-CN': '金鼎通神商船',
      en: 'Jinding Republic Trader',
    },
    kind: 'merchant',
    shipClass: 'junk',
    kingdom: 'republic',
    color: '#d9a72e',
    homeX: gridToWorldX(34),
    homeZ: gridToWorldZ(29),
    patrolRadius: 1300,
  },
  {
    id: 'ai_3',
    name: '月出迴船',
    nameI18n: {
      'zh-TW': '月出迴船',
      'zh-CN': '月出回船',
      en: 'Moonrise Kaisen Trader',
    },
    kind: 'merchant',
    shipClass: 'sloop',
    kingdom: 'moonrise',
    color: '#7c5cbf',
    homeX: gridToWorldX(16),
    homeZ: gridToWorldZ(14),
    patrolRadius: 1400,
  },
  {
    id: 'ai_4',
    name: '長峰洋行船',
    nameI18n: {
      'zh-TW': '長峰洋行船',
      'zh-CN': '长峰洋行船',
      en: 'Changfeng Guild Packet',
    },
    kind: 'merchant',
    shipClass: 'sloop',
    kingdom: 'changfeng',
    color: '#2e8b6e',
    homeX: gridToWorldX(15),
    homeZ: gridToWorldZ(38),
    patrolRadius: 1400,
  },

  // 2 Pirate Raiders
  {
    id: 'ai_5',
    name: '黑潮「斷桅」賽克',
    nameI18n: {
      'zh-TW': '黑潮「斷桅」賽克',
      'zh-CN': '黑潮「断桅」赛克',
      en: 'Blacktide "Broken-Mast" Zack',
    },
    kind: 'pirate',
    shipClass: 'sloop',
    kingdom: 'outlaw',
    color: '#2e343c',
    homeX: gridToWorldX(21),
    homeZ: gridToWorldZ(35),
    patrolRadius: 1200,
  },
  {
    id: 'ai_6',
    name: '赤潮「赤鬼」傑森',
    nameI18n: {
      'zh-TW': '赤潮「赤鬼」傑森',
      'zh-CN': '赤潮「赤鬼」杰森',
      en: 'Redtide "Crimson Oni" Jason',
    },
    kind: 'pirate',
    shipClass: 'junk',
    kingdom: 'outlaw',
    color: '#b8292f',
    homeX: gridToWorldX(28),
    homeZ: gridToWorldZ(35),
    patrolRadius: 1300,
  },

  // 2 Northern Demon Warships (北溟妖艦)
  {
    id: 'ai_7',
    name: '寒北七尾妖艦・玄狐',
    nameI18n: {
      'zh-TW': '寒北七尾妖艦・玄狐',
      'zh-CN': '寒北七尾妖舰・玄狐',
      en: 'Seven-Tailed Demon Ironclad — Xuanhu',
    },
    kind: 'demon',
    shipClass: 'ironclad',
    kingdom: 'outlaw',
    color: '#4ef2d2',
    homeX: gridToWorldX(30),
    homeZ: gridToWorldZ(8),
    patrolRadius: 1050,
  },
  {
    id: 'ai_8',
    name: '寒北冥骨妖船・鬼哭',
    nameI18n: {
      'zh-TW': '寒北冥骨妖船・鬼哭',
      'zh-CN': '寒北冥骨妖船・鬼哭',
      en: 'Nether-Bone Demon Ship — Guiku',
    },
    kind: 'demon',
    shipClass: 'junk',
    kingdom: 'outlaw',
    color: '#7a49ff',
    homeX: gridToWorldX(22),
    homeZ: gridToWorldZ(8),
    patrolRadius: 1050,
  },
];

// ---------------------------------------------------------------------------
// 12. Canon Sect Multi-Stage Story Chains (四大門派奇遇長卷)
// ---------------------------------------------------------------------------

export const STORY_CHAINS: StoryChainDef[] = [
  {
    id: 'shushan_blade',
    kingdom: 'shuntian',
    title: {
      'zh-TW': '《劍潮鳴淵・蜀山問劍錄》',
      'zh-CN': '《剑潮鸣渊・蜀山问剑录》',
      en: 'Chronicle of Singing Blades — Mount Shu',
    },
    subtitle: {
      'zh-TW': '循順天北岸銀渡分壇之託，橫越劍潮孤嶼，揭開蜀山劍脈與深海靈潮之秘。',
      'zh-CN': '循顺天北岸银渡分坛之托，横越剑潮孤屿，揭开蜀山剑脉与深海灵潮之秘。',
      en: 'Answer the Silvercross Sanctuary summons, chart Sword-Tide Isle, and deliver the sword-resonance scroll to Qingzhou.',
    },
    chapters: [
      {
        title: {
          'zh-TW': '第一卷：銀渡問劍',
          'zh-CN': '第一卷：银渡问剑',
          en: 'Chapter I: Vigil at Silvercross',
        },
        narrative: {
          'zh-TW': '銀渡鎮崖頂的蜀山分壇長老凌雲子察覺東南靈潮異動，託你帶走一枚「青霜劍符」，查驗海潮中迴盪的古劍共鳴。',
          'zh-CN': '银渡镇崖顶的蜀山分坛长老凌云子察觉东南灵潮异动，托你带走一枚「青霜剑符」，查验海潮中回荡的古剑共鸣。',
          en: 'Elder Lingyunzi at the Silvercross Sanctuary senses an arcane tremor in the southeastern tide and entrusts you with a Frost-Jade Sword Talisman.',
        },
        objective: {
          'zh-TW': '泊靠順天【銀渡鎮】並向蜀山分壇領取青霜劍符',
          'zh-CN': '泊靠顺天【银渡镇】并向蜀山分坛领取青霜剑符',
          en: 'Dock at Silvercross Town to receive the Shushan Sword Talisman',
        },
        targetPortId: 'silvercross',
        rewardGold: 140,
        rewardRep: 10,
        rewardNotoriety: 10,
      },
      {
        title: {
          'zh-TW': '第二卷：鶚嶼聽潮',
          'zh-CN': '第二卷：鹗屿听潮',
          en: 'Chapter II: Echoes of Osprey Islet',
        },
        narrative: {
          'zh-TW': '抵近傳說中的劍潮島（鶚嶼），青霜劍符凌空清鳴，崖壁上百柄殘劍竟齊聲回應，化作一道指向青州總壇的靈光劍譜！',
          'zh-CN': '抵近传说中的剑潮岛（鹗屿），青霜剑符凌空清鸣，崖壁上百柄残剑竟齐声回应，化作一道指向青州总坛的灵光剑谱！',
          en: 'Approaching Sword-Tide Isle (Osprey Islet), the talisman chimes in unison with a hundred cliffside blades, etching a luminous sword-chart.',
        },
        objective: {
          'zh-TW': '航抵東南秘境【劍潮島（鶚嶼）】海域感應古劍共鳴',
          'zh-CN': '航抵东南秘境【剑潮岛（鹗屿）】海域感应古剑共鸣',
          en: 'Sail into the waters of Sword-Tide Isle to attune the ancient blades',
        },
        targetPortId: 'jianchao',
        rewardGold: 200,
        rewardRep: 12,
        rewardNotoriety: 15,
      },
      {
        title: {
          'zh-TW': '終卷：青州呈譜',
          'zh-CN': '终卷：青州呈谱',
          en: 'Chapter III: The Qingzhou Sword Ledger',
        },
        narrative: {
          'zh-TW': '你將劍潮古譜呈交青州蜀山劍廬，掌門讚你俠氣貫海，敕封你為順天客卿劍商，並以重金厚禮相酬。',
          'zh-CN': '你将剑潮古谱呈交青州蜀山剑庐，掌门赞你侠气贯海，敕封你为顺天客卿剑商，并以重金厚礼相酬。',
          en: 'Presenting the resonant sword-chart at Qingzhou’s Shushan Sword Pavilion earns you the sect’s formal patronage and a generous Shuntian stipend.',
        },
        objective: {
          'zh-TW': '泊靠【青州城】向蜀山劍廬呈交劍潮古譜',
          'zh-CN': '泊靠【青州城】向蜀山剑庐呈交剑潮古谱',
          en: 'Dock at Qingzhou City to deliver the Sword-Tide ledger',
        },
        targetPortId: 'qingzhou',
        rewardGold: 280,
        rewardRep: 18,
        rewardNotoriety: 20,
      },
    ],
  },
  {
    id: 'moonrise_truth',
    kingdom: 'moonrise',
    title: {
      'zh-TW': '《月下真相・影月密卷》',
      'zh-CN': '《月下真相・影月密卷》',
      en: 'Truth Beneath the Moon — Kagemoon Scroll',
    },
    subtitle: {
      'zh-TW': '受月京影月派月姬暗召，遠赴迷霧影錢島追查舊朝密印，揭開西海影衛的塵封往事。',
      'zh-CN': '受月京影月派月姬暗召，远赴迷雾影钱岛追查旧朝密印，揭开西海影卫的尘封往事。',
      en: 'Heed Lady Yueji of the Shadow-Moon School, recover a forgotten seal from Shadow-Coin Isle, and return to Tsukikyo.',
    },
    chapters: [
      {
        title: {
          'zh-TW': '第一卷：月姬密令',
          'zh-CN': '第一卷：月姬密令',
          en: 'Chapter I: Lady Yueji’s Summons',
        },
        narrative: {
          'zh-TW': '月京八重櫻下，影月派月姬交付一盞玄月燈籠，命你趁夜霧潛往傳說中的影錢島，尋回失落多年的影月密卷。',
          'zh-CN': '月京八重樱下，影月派月姬交付一盏玄月灯笼，命你趁夜雾潜往传说中的影钱岛，寻回失落多年的影月密卷。',
          en: 'Beneath Tsukikyo’s double-petalled sakura, Lady Yueji hands you a shadow-moon lantern to pierce the mists guarding Shadow-Coin Isle.',
        },
        objective: {
          'zh-TW': '泊靠月出帝國【月京】接受影月派密令',
          'zh-CN': '泊靠月出帝国【月京】接受影月派密令',
          en: 'Dock at Tsukikyo to receive the Shadow-Moon commission',
        },
        targetPortId: 'tsukikyo',
        rewardGold: 150,
        rewardRep: 10,
        rewardNotoriety: 10,
      },
      {
        title: {
          'zh-TW': '第二卷：影錢尋印',
          'zh-CN': '第二卷：影钱寻印',
          en: 'Chapter II: Seal of Shadow-Coin Isle',
        },
        narrative: {
          'zh-TW': '穿過影錢島外圍迷嵐，玄月燈籠照出礁穴暗匣，裡頭封存著舊朝海貿與影月派締結的銀印密約！',
          'zh-CN': '穿过影钱岛外围迷岚，玄月灯笼照出礁穴暗匣，里头封存着旧朝海贸与影月派缔结的银印密约！',
          en: 'Guiding your ship into Shadow-Coin Isle’s sea-mist, the lantern reveals a hidden reef coffer holding the silver-sealed Kagemoon treaty.',
        },
        objective: {
          'zh-TW': '航抵迷霧秘境【影錢島】海域取回影月密卷',
          'zh-CN': '航抵迷雾秘境【影钱岛】海域取回影月密卷',
          en: 'Sail to Shadow-Coin Isle to recover the Kagemoon scroll',
        },
        targetPortId: 'yingqian',
        rewardGold: 220,
        rewardRep: 12,
        rewardNotoriety: 15,
      },
      {
        title: {
          'zh-TW': '終卷：櫻下覆命',
          'zh-CN': '终卷：樱下覆命',
          en: 'Chapter III: Return Under Sakura',
        },
        narrative: {
          'zh-TW': '月姬檢視銀印密卷後微微頷首：「西海影衛欠你一份人情。」月京維新院隨即賜予你帝國通商禮遇與重賞。',
          'zh-CN': '月姬检视银印密卷后微微颔首：「西海影卫欠你一份人情。」月京维新院随即赐予你帝国通商礼遇与重赏。',
          en: 'Lady Yueji inspects the silver seal and bows: "The Shadow-Moon owes you a debt." Tsukikyo rewards you with imperial favor and bullion.',
        },
        objective: {
          'zh-TW': '重返【月京】將影月密卷交予月姬',
          'zh-CN': '重返【月京】将影月密卷交予月姬',
          en: 'Return to Tsukikyo to deliver the Kagemoon scroll',
        },
        targetPortId: 'tsukikyo',
        rewardGold: 300,
        rewardRep: 18,
        rewardNotoriety: 20,
      },
    ],
  },
  {
    id: 'blacktide_ledger',
    kingdom: 'republic',
    title: {
      'zh-TW': '《黑潮暗約・千金奇謀》',
      'zh-CN': '《黑潮暗约・千金奇谋》',
      en: 'The Blacktide Ledger — Sovereign Gambit',
    },
    subtitle: {
      'zh-TW': '追查金鼎通神別島失竊的秘帳，經峰北市核對線索，直抵春雨城截斷黑潮走私網。',
      'zh-CN': '追查金鼎通神别岛失窃的秘账，经峰北市核对线索，直抵春雨城截断黑潮走私网。',
      en: 'Trace a stolen Jinding ledger through Fengbei City to Chunyu City and outwit Blacktide smugglers.',
    },
    chapters: [
      {
        title: {
          'zh-TW': '第一卷：通神失帳',
          'zh-CN': '第一卷：通神失账',
          en: 'Chapter I: The Missing Ledger',
        },
        narrative: {
          'zh-TW': '金鼎島錢能通神派總棧驚傳秘帳失竊，據報一批蓋有黑潮暗印的私運貨單已流向西南長峰商港峰北市。',
          'zh-CN': '金鼎岛钱能通神派总栈惊传秘账失窃，据报一批盖有黑潮暗印的私运货单已流向西南长峰商港峰北市。',
          en: 'The Coin-Transcendent Counting House on Jinding reports a stolen master ledger—its Blacktide-stamped manifests were last seen heading toward Fengbei City.',
        },
        objective: {
          'zh-TW': '泊靠商業共和【金鼎島】接下秘帳追查委託',
          'zh-CN': '泊靠商业共和【金鼎岛】接下秘账追查委托',
          en: 'Dock at Jinding Island to accept the ledger investigation',
        },
        targetPortId: 'jinding',
        rewardGold: 160,
        rewardRep: 10,
        rewardNotoriety: 10,
      },
      {
        title: {
          'zh-TW': '第二卷：峰北對簿',
          'zh-CN': '第二卷：峰北对簿',
          en: 'Chapter II: Reckoning at Fengbei',
        },
        narrative: {
          'zh-TW': '在峰北市碼頭茶棚裡，你截獲了半冊暗帳，帳頁直指長峰民國春雨城的一批軍火私貨！',
          'zh-CN': '在峰北市码头茶棚里，你截获了半册暗账，账页直指长峰民国春雨城的一批军火私货！',
          en: 'At Fengbei City’s harbor teahouse, you intercept half the ciphered ledger pointing directly to a contraband shipment bound for Chunyu City.',
        },
        objective: {
          'zh-TW': '泊靠長峰【峰北市】查核黑潮暗帳線索',
          'zh-CN': '泊靠长峰【峰北市】查核黑潮暗账线索',
          en: 'Dock at Fengbei City to verify the Blacktide trail',
        },
        targetPortId: 'fengbei',
        rewardGold: 230,
        rewardRep: 12,
        rewardNotoriety: 15,
      },
      {
        title: {
          'zh-TW': '終卷：春雨截潮',
          'zh-CN': '终卷：春雨截潮',
          en: 'Chapter III: Gambit at Chunyu',
        },
        narrative: {
          'zh-TW': '你趕在黑潮走私客接貨前於春雨城將暗帳呈交洋行與霹靂堂，成功粉碎黑潮暗約，贏得商業共和重金嘉獎！',
          'zh-CN': '你赶在黑潮走私客接货前于春雨城将暗账呈交洋行与霹雳堂，成功粉碎黑潮暗约，赢得商业共和重金嘉奖！',
          en: 'Delivering the ciphered ledger in Chunyu City foils the Blacktide smuggling ring, earning lavish Republic gold and prestige.',
        },
        objective: {
          'zh-TW': '泊靠長峰民國【春雨城】截斷黑潮暗約',
          'zh-CN': '泊靠长峰民国【春雨城】截断黑潮暗约',
          en: 'Dock at Chunyu City to close the Blacktide ledger case',
        },
        targetPortId: 'chunyu',
        rewardGold: 310,
        rewardRep: 18,
        rewardNotoriety: 20,
      },
    ],
  },
  {
    id: 'jingbei_oath',
    kingdom: 'coalition',
    title: {
      'zh-TW': '《靖北盟約・寒溟鎮妖記》',
      'zh-CN': '《靖北盟约・寒溟镇妖记》',
      en: 'The Jingbei Oath — Northern Demon Watch',
    },
    subtitle: {
      'zh-TW': '自龍北文聖書院領取四國盟書，北上靖北港圓桌宣誓，共抗寒溟妖潮。',
      'zh-CN': '自龙北文圣书院领取四国盟书，北上靖北港圆桌宣誓，共抗寒溟妖潮。',
      en: 'Carry the Four-Kingdom accord from Longbei north to Jingbei Fortress and stand the watch against the Northern Abyss.',
    },
    chapters: [
      {
        title: {
          'zh-TW': '第一卷：龍北請書',
          'zh-CN': '第一卷：龙北请书',
          en: 'Chapter I: The Longbei Dispatch',
        },
        narrative: {
          'zh-TW': '龍北城文聖書院與天道盟破廟皆傳來急報：寒北七尾妖艦活動日熾，急需忠勇船長護送四國聯防補給密令北上。',
          'zh-CN': '龙北城文圣书院与天道盟破庙皆传来急报：寒北七尾妖舰活动日炽，急需忠勇船长护送四国联防补给密令北上。',
          en: 'Urgent dispatches from Longbei warn of surging northern demon fleets; you take charge of the Coalition supply writ bound for Jingbei.',
        },
        objective: {
          'zh-TW': '泊靠【龍北城】領取四國聯防密令',
          'zh-CN': '泊靠【龙北城】领取四国联防密令',
          en: 'Dock at Longbei City to collect the Coalition dispatch',
        },
        targetPortId: 'longbei',
        rewardGold: 180,
        rewardRep: 12,
        rewardNotoriety: 12,
      },
      {
        title: {
          'zh-TW': '第二卷：寒港立誓',
          'zh-CN': '第二卷：寒港立誓',
          en: 'Chapter II: Oath at the Round Table',
        },
        narrative: {
          'zh-TW': '你衝破寒霧抵達靖北港，於鎮妖司圓桌呈交龍北密令。韓岳大都督當場檢閱防務，邀你共同守望北溟防線。',
          'zh-CN': '你冲破寒雾抵达靖北港，于镇妖司圆桌呈交龙北密令。韩岳大都督当场检阅防务，邀你共同守望北溟防线。',
          en: 'Breaking through the frost-mist into Jingbei Harbor, you present the writ at the Coalition Round Table before Marshal Han Yue.',
        },
        objective: {
          'zh-TW': '泊靠【靖北港】向鎮妖司圓桌遞交聯防密令',
          'zh-CN': '泊靠【靖北港】向镇妖司圆桌递交联防密令',
          en: 'Dock at Jingbei Fortress Port to deliver the Coalition writ',
        },
        targetPortId: 'jingbei',
        rewardGold: 260,
        rewardRep: 15,
        rewardNotoriety: 18,
      },
      {
        title: {
          'zh-TW': '終卷：玄核鎮海',
          'zh-CN': '终卷：玄核镇海',
          en: 'Chapter III: Cores of the Northern Watch',
        },
        narrative: {
          'zh-TW': '靖北四國聯防授予你「鎮海客卿」徽記，並自鎮妖庫中撥出兩枚純化寒北妖核與豐厚軍餉，嘉勉你衛護萬洋之功！',
          'zh-CN': '靖北四国联防授予你「镇海客卿」徽记，并自镇妖库中拨出两枚纯化寒北妖核与丰厚军饷，嘉勉你卫护万洋之功！',
          en: 'The Jingbei Coalition names you Warden of the Northern Watch, awarding war silver and two purified Northern Demon Cores from the garrison vault!',
        },
        objective: {
          'zh-TW': '於【靖北港】領取鎮妖司嘉獎與寒北妖核',
          'zh-CN': '于【靖北港】领取镇妖司嘉奖与寒北妖核',
          en: 'Claim the Coalition commendation & Demon Cores at Jingbei Port',
        },
        targetPortId: 'jingbei',
        rewardGold: 360,
        rewardRep: 20,
        rewardNotoriety: 25,
        rewardDemonCores: 2,
      },
    ],
  },
];

export const STORY_CHAIN_BY_ID: Record<string, StoryChainDef> = Object.fromEntries(
  STORY_CHAINS.map((chain) => [chain.id, chain]),
);

// ---------------------------------------------------------------------------
// 13. Port Tavern Rumors (萬洋十二港酒館秘聞)
// ---------------------------------------------------------------------------

export const PORT_RUMORS: Record<string, LocalizedText[]> = {
  jinding: [
    {
      'zh-TW': '酒館茶客低語：「錢能通神派在金鼎外灣另有一座『通神別島』，專收四國珍奇與妖核，連商會長老都不輕易外傳！」',
      'zh-CN': '酒馆茶客低语：「钱能通神派在金鼎外湾另有一座『通神别岛』，专收四国珍奇与妖核，连商会长老都不轻易外传！」',
      en: 'Tavern whisper: "The Coin-Transcendent Sect keeps a private annex isle off Jinding where rare curios and demon cores change hands behind closed doors."',
    },
    {
      'zh-TW': '老船長拍桌道：「昨夜海運客船『平海號』進港時，舵手發誓在西南深海望見一條翡翠鱗光的『滄海玄蛟』翻浪而過！」',
      'zh-CN': '老船长拍桌道：「昨夜海运客船『平海号』进港时，舵手发誓在西南深海望见一条翡翠鳞光的『沧海玄蛟』翻浪而过！」',
      en: 'An old captain slams his cup: "The packet liner Pinghai docked last night—her helmsman swears an emerald-scaled Sea Serpent breached in the southwest deep!"',
    },
  ],
  qingzhou: [
    {
      'zh-TW': '碼頭說書人撫尺道：「每逢月圓大潮，東南劍潮島上的百柄古劍便會齊鳴，蜀山弟子總在青州挑選人手前去聽潮問劍。」',
      'zh-CN': '码头说书人抚尺道：「每逢月圆大潮，东南剑潮岛上的百柄古剑便会齐鸣，蜀山弟子总在青州挑选人手前去听潮问剑。」',
      en: 'Harbor storyteller: "At spring tide, a hundred ancient blades sing on Sword-Tide Isle—Shushan elders in Qingzhou always seek bold captains to chart it."',
    },
    {
      'zh-TW': '漕運掌櫃笑談：「把金鼎海鹽運來青州，再載一船順天錦緞與古窯瓷回金鼎或月京，這條航線穩賺不賠！」',
      'zh-CN': '漕运掌柜笑谈：「把金鼎海盐运来青州，再载一船顺天锦缎与古窑瓷回金鼎或月京，这条航线稳赚不赔！」',
      en: 'Canal factor’s tip: "Bring Jinding sea salt east to Qingzhou, then haul Shuntian silk and royal porcelain back west—pure profit every voyage!"',
    },
  ],
  longbei: [
    {
      'zh-TW': '茶寮老卒壓低聲音：「龍北城外破廟乃是天道盟總舵，看門的聾婆婆耳朵雖背，天下四海的暗樁消息卻逃不過她的眼睛。」',
      'zh-CN': '茶寮老卒压低声音：「龙北城外破庙乃是天道盟总舵，看门的聋婆婆耳朵虽背，天下四海的暗桩消息却逃不过她的眼睛。」',
      en: 'Veteran in the teahouse: "That ruined temple outside Longbei is Tiandao League’s true hall—Granny Deaf at the gate may not hear thunder, yet she misses no secret at sea."',
    },
    {
      'zh-TW': '礦商喝了一口烈酒：「釜山玄鐵運去靖北港最搶手，鎮妖司拿它修補鐵殼船，出手向來闊綽！」',
      'zh-CN': '矿商喝了一口烈酒：「釜山玄铁运去靖北港最抢手，镇妖司拿它修补铁壳船，出手向来阔绰！」',
      en: 'Ore broker’s tip: "Fushan black iron fetches top silver up at Jingbei Fortress—the Demon-Quelling Bureau buys every ingot for their ironclads."',
    },
  ],
  tsukikyo: [
    {
      'zh-TW': '櫻花酒肆的浪人低聲道：「影月派月姬近日頻頻派快船西出，聽說與迷霧中的影錢島古印有關，尋常船隻靠近便會迷航。」',
      'zh-CN': '樱花酒肆的浪人低声道：「影月派月姬近日频频派快船西出，听说与迷雾中的影钱岛古印有关，寻常船只靠近便会迷航。」',
      en: 'Ronin at the sakura inn: "Lady Yueji of the Shadow-Moon has sent swift sloops toward Shadow-Coin Isle—ordinary ships lose their bearings in its mist."',
    },
    {
      'zh-TW': '迴船船頭笑道：「月京的花霞秘釀與銀見山銀錠運往南方的春雨城與金鼎島，總能賣出讓人笑開懷的好價錢！」',
      'zh-CN': '回船船头笑道：「月京的花霞秘酿与银见山银锭运往南方的春雨城与金鼎岛，总能卖出让人笑开怀的好价钱！」',
      en: 'Kaisen skipper grins: "Hanakasumi sake and Mount Ginmi silver ingots from Tsukikyo command princely margins down in Chunyu and Jinding!"',
    },
  ],
  chunyu: [
    {
      'zh-TW': '長峰霸拳樓外的武生抱拳笑道：「咱霸拳樓與霹靂堂向來不怵黑潮海盜，只是西南外海近來有滄海玄蛟興風作浪，出海得多備火砲！」',
      'zh-CN': '长峰霸拳楼外的武生抱拳笑道：「咱霸拳楼与霹雳堂向来不怵黑潮海盗，只是西南外海近来有沧海玄蛟兴风作浪，出海得多备火炮！」',
      en: 'Disciple outside Changfeng Hegemon-Fist Hall: "We fear no Blacktide corsair, yet the Abyssal Sea Serpent stirring the southwest deep demands heavy broadsides!"',
    },
    {
      'zh-TW': '洋行買辦低聲透風：「聽說長峰東岸藏著一處無船塢的秘密漁渡『蛇蚺渡』，只有自駕快船的老海客摸得進去。」',
      'zh-CN': '洋行买办低声透风：「听说长峰东岸藏着一处无船坞的秘密渔渡『蛇蚺渡』，只有自驾快船的老海客摸得进去。」',
      en: 'Guild comprador whispers: "A hidden fishing landing called Sheran Cove lies along Changfeng’s eastern shore—no ferries run there, only lone captains find it."',
    },
  ],
  jingbei: [
    {
      'zh-TW': '鎮妖司校尉擦拭長刀道：「四國使節每季皆聚於靖北盟約圓桌，凡能擊退北溟妖母艦或獻上寒北妖核的船長，四國皆會厚加褒獎！」',
      'zh-CN': '镇妖司校尉擦拭长刀道：「四国使节每季皆聚于靖北盟约圆桌，凡能击退北溟妖母舰或献上寒北妖核的船长，四国皆会厚加褒奖！」',
      en: 'Garrison officer whets his blade: "Envoys of all Four Kingdoms meet at the Jingbei Round Table—captains who slay the Dreadnought or deliver Demon Cores earn universal acclaim."',
    },
    {
      'zh-TW': '寒海瞭望手哈氣道：「北方寒霧一降，船速便會遲滯，唯有順風滿帆或借文聖書院的奇門借風陣方能破霧而行。」',
      'zh-CN': '寒海瞭望手哈气道：「北方寒雾一降，船速便会迟滞，唯有顺风满帆或借文圣书院的奇门借风阵方能破雾而行。」',
      en: 'Northern lookout shivers: "When Frost Mist settles over the strait, only a broad reach—or the Academy’s Qimen Borrowed-Gale—keeps a hull flying."',
    },
  ],
  blacktide: [
    {
      'zh-TW': '黑潮酒館裡獨眼水手獰笑：「海盜王盟的規矩很簡單——想雇最會撬沉船暗格的黑潮海盜眾，全萬洋就只有黑潮之港找得到！」',
      'zh-CN': '黑潮酒馆里独眼水手狞笑：「海盗王盟的规矩很简单——想雇最会撬沉船暗格的黑潮海盗众，全万洋就只有黑潮之港找得到！」',
      en: 'One-eyed corsair cackles: "Want Blacktide raiders who know every hidden bullion locker on a sinking hull? You’ll only hire ’em right here in Blacktide Haven!"',
    },
    {
      'zh-TW': '走私舵手壓低帽沿：「斷魂水道南北兩漩吞過不少貪心商船，但聽說滄海玄蛟守著的西南深海裡，漂著連海盜王都眼紅的秘寶！」',
      'zh-CN': '走私舵手压低帽沿：「断魂水道南北两漩吞过不少贪心商船，但听说沧海玄蛟守着的西南深海里，漂着连海盗王都眼红的秘宝！」',
      en: 'Smuggler tilts his hat: "Soul-Severing Strait’s whirlpools swallow greedy hulls, yet the southwest deep haunted by the Sea Serpent holds relics even Pirate Kings covet."',
    },
  ],
  jianchao: [
    {
      'zh-TW': '海風掠過鶚嶼峭壁，殘劍輕鳴彷彿在訴說百年前蜀山先賢於此斬蛟鎮海的舊事。',
      'zh-CN': '海风掠过鹗屿峭壁，残剑轻鸣仿佛在诉说百年前蜀山先贤于此斩蛟镇海的旧事。',
      en: 'Sea winds sweep across Osprey Islet’s cliffs, humming through ancient blades that once stood watch over the eastern sea.',
    },
    {
      'zh-TW': '礁石間刻著一行劍痕：「劍鳴東南，譜歸青州——有緣客卿可憑此印赴青州劍廬覆命。」',
      'zh-CN': '礁石间刻着一行剑痕：「剑鸣东南，谱归青州——有缘客卿可凭此印赴青州剑庐覆命。」',
      en: 'Sword-carved inscription on the cliff: "When blades sing in the southeast, bear the ledger back to Qingzhou’s Sword Pavilion."',
    },
  ],
  yingqian: [
    {
      'zh-TW': '潮退時露出半截舊朝銅錢碑，碑陰暗刻影月紋，似與月京影月派的秘史相連。',
      'zh-CN': '潮退时露出半截旧朝铜钱碑，碑阴暗刻影月纹，似与月京影月派的秘史相连。',
      en: 'Low tide exposes a half-submerged coin stele bearing a Shadow-Moon crest linked to Tsukikyo’s hidden chronicles.',
    },
    {
      'zh-TW': '海霧裡隱約傳來古老算盤聲，老水手皆言影錢島曾是錢能通神派與月出暗使交割銀錠的秘港。',
      'zh-CN': '海雾里隐约传来古老算盘声，老水手皆言影钱岛曾是钱能通神派与月出暗使交割银锭的秘港。',
      en: 'Phantom abacus clicks drift through the mist—old salts say Shadow-Coin Isle was once a clandestine clearinghouse between Jinding and Moonrise.',
    },
  ],
  fengbei: [
    {
      'zh-TW': '峰北市碼頭的說書翁道：「咱長峰北港向來商賈雲集，近來卻常有黑潮走私客在棧房暗渡貨單。」',
      'zh-CN': '峰北市码头的说书翁道：「咱长峰北港向来商贾云集，近来却常有黑潮走私客在栈房暗渡货单。」',
      en: 'Harbor chronicler at Fengbei City: "Changfeng’s northern port bustles with trade—yet Blacktide smugglers now swap ciphered manifests in the warehouses."',
    },
    {
      'zh-TW': '過路客船『平海號』的水手喝著茶說：「從峰北市出港不久便逼近滄海玄蛟出沒的西南深海，最好結伴護航再闖！」',
      'zh-CN': '过路客船『平海号』的水手喝着茶说：「从峰北市出港不久便逼近沧海玄蛟出没的西南深海，最好结伴护航再闯！」',
      en: 'Sailor off the packet Pinghai warns: "Sailing out from Fengbei City puts you near the Abyssal Sea Serpent’s hunting grounds—bring escort frigates!"',
    },
  ],
  silvercross: [
    {
      'zh-TW': '銀渡渡口的老漁翁指著北面說：「天氣晴朗時，從銀渡北崖能望見靖北港的烽火，也能聽見蜀山分壇劍修晨練的雷鳴。」',
      'zh-CN': '银渡渡口的老渔翁指着北面说：「天气晴朗时，从银渡北崖能望见靖北港的烽火，也能听见蜀山分坛剑修晨练的雷鸣。」',
      en: 'Silvercross ferryman points north: "On clear mornings you can spot Jingbei’s watch-beacons from our cliffs and hear Shushan adepts calling thunder."',
    },
    {
      'zh-TW': '商旅茶肆流傳：「凡是剛從銀渡鎮出發的船長，若先拜訪蜀山分壇領下問劍之託，便能一路從劍潮島揚名至青州！」',
      'zh-CN': '商旅茶肆流传：「凡是刚从银渡镇出发的船长，若先拜访蜀山分坛领下问剑之托，便能一路从剑潮岛扬名至青州！」',
      en: 'Teahouse rumor: "Captains who accept the Silvercross Sanctuary’s Sword-Tide quest earn renown all the way to Qingzhou City."',
    },
  ],
  sheran: [
    {
      'zh-TW': '蛇蚺渡的隱世漁父擺手道：「此地無官稅、無船塢，唯獨偶爾漂來西南深海玄蛟褪下的靈鱗與古船殘寶。」',
      'zh-CN': '蛇蚺渡的隐世渔父摆手道：「此地无官税、无船坞，唯独偶尔漂来西南深海玄蛟褪下的灵鳞与古船残宝。」',
      en: 'Reclusive fisherman at Sheran Cove: "No harbor taxes or shipyards here—just quiet shelter and the occasional relic washed in from the Sea Serpent’s trench."',
    },
    {
      'zh-TW': '渡口石屋留著江湖前輩的墨跡：「北望春雨霸拳樓，東避黑潮斷魂漩，自駕孤舟者可在此避風整帆。」',
      'zh-CN': '渡口石屋留着江湖前辈的墨迹：「北望春雨霸拳楼，东避黑潮断魂漩，自驾孤舟者可在此避风整帆。」',
      en: 'Brush-note on the cove hut: "North lies Chunyu’s Hegemon-Fist Hall, east the Soul-Severing whirlpools—lone captains shelter safe within Sheran Cove."',
    },
  ],
};

// ---------------------------------------------------------------------------
// 14. Open-Sea Wonders (萬洋八大海上奇觀)
// ---------------------------------------------------------------------------

export const SEA_WONDERS: SeaWonderDef[] = [
  {
    id: 'wonder_golden_buoy',
    kind: 'golden_buoy',
    name: {
      'zh-TW': '金鼎萬商古燈塔',
      'zh-CN': '金鼎万商古灯塔',
      en: 'Ancient Golden-Tripod Sea Beacon',
    },
    region: {
      'zh-TW': '商業共和・金鼎東外海',
      'zh-CN': '商业共和・金鼎东外海',
      en: 'Merchant Republic — East Jinding Waters',
    },
    lore: {
      'zh-TW': '商業共和立國初年所鑄的巨型青銅三足鼎燈標，頂端長明琉璃火為萬國商船指引金鼎方孔內海的歸航之路。',
      'zh-CN': '商业共和立国初年所铸的巨型青铜三足鼎灯标，顶端长明琉璃火为万国商船指引金鼎方孔内海的归航之路。',
      en: 'A colossal bronze tripod beacon forged at the dawn of the Merchant Republic; its undying amber flame guides ten thousand merchant sails toward Jinding’s inner lagoon.',
    },
    x: 1100,
    z: -400,
    discoveryRadius: 185,
    rewardSilver: 140,
    rewardNotoriety: 25,
    accentColor: 0xffd25a,
  },
  {
    id: 'wonder_shuntian_arch',
    kind: 'shuntian_arch',
    name: {
      'zh-TW': '順天龍門石闕',
      'zh-CN': '顺天龙门石阙',
      en: 'Dragon-Gate Sea Monolith',
    },
    region: {
      'zh-TW': '順天王朝・東海漕運水道',
      'zh-CN': '顺天王朝・东海漕运水道',
      en: 'Shuntian Dynasty — Eastern Canal Sea-Lane',
    },
    lore: {
      'zh-TW': '兩座拔海百丈的盤龍玄石巨闕，傳說順天開國水師曾於此祭海定鼎，凡穿闕而過的漕船皆奉為得天庇佑。',
      'zh-CN': '两座拔海百丈的盘龙玄石巨阙，传说顺天开国水师曾于此祭海定鼎，凡穿阙而过的漕船皆奉为得天庇佑。',
      en: 'Twin dragon-carved basalt monoliths rising sheer from the waves where Shuntian’s founding armada offered sea-sacrifices; grain barges passing beneath still sound bells for luck.',
    },
    x: 2800,
    z: -3400,
    discoveryRadius: 185,
    rewardSilver: 170,
    rewardNotoriety: 30,
    accentColor: 0xffc864,
  },
  {
    id: 'wonder_jade_torii',
    kind: 'jade_torii',
    name: {
      'zh-TW': '月出沉海朱雀鳥居',
      'zh-CN': '月出沉海朱雀鸟居',
      en: 'Sunken Vermilion Torii',
    },
    region: {
      'zh-TW': '月出帝國・月京近海',
      'zh-CN': '月出帝国・月京近海',
      en: 'Moonrise Empire — Tsukikyo Outer Shoals',
    },
    lore: {
      'zh-TW': '半浸於碧波之中的古朱漆鳥居與玉石燈籠，潮汐漲落間映出朱雀羽光，為影月派與月京水手世代敬奉的海神門扉。',
      'zh-CN': '半浸于碧波之中的古朱漆鸟居与玉石灯笼，潮汐涨落间映出朱雀羽光，为影月派与月京水手世代敬奉的海神门扉。',
      en: 'An ancient vermilion torii standing half-submerged amid jade tide-lanterns; Tsukikyo mariners and Shadow-Moon adepts revere it as the sea-gate of the Vermilion Bird.',
    },
    x: 5186,
    z: -386,
    discoveryRadius: 185,
    rewardSilver: 180,
    rewardNotoriety: 32,
    accentColor: 0xff6247,
  },
  {
    id: 'wonder_frost_spire',
    kind: 'frost_spire',
    name: {
      'zh-TW': '北溟玄冰極光塔',
      'zh-CN': '北溟玄冰极光塔',
      en: 'Boreal Aurora Frost Spire',
    },
    region: {
      'zh-TW': '靖北寒海・極淵冰線',
      'zh-CN': '靖北寒海・极渊冰线',
      en: 'Northern Coalition — Boreal Ice Frontier',
    },
    lore: {
      'zh-TW': '矗立於北溟寒流之中的萬年玄冰尖塔，塔尖常年折射青藍極光，相傳內封古妖殘核，連靖北聯軍亦列為重險奇境。',
      'zh-CN': '矗立于北溟寒流之中的万年玄冰尖塔，塔尖常年折射青蓝极光，相传内封古妖残核，连靖北联军亦列为重险奇境。',
      en: 'An ageless spire of glacial crystal rising from the northern current, refracting cerulean auroras around a sealed demon core charted only by the boldest Coalition captains.',
    },
    x: -2200,
    z: -6800,
    discoveryRadius: 190,
    rewardSilver: 220,
    rewardNotoriety: 40,
    rewardDemonCores: 1,
    accentColor: 0x5ef2ff,
  },
  {
    id: 'wonder_sunken_galleon',
    kind: 'sunken_galleon',
    name: {
      'zh-TW': '黑潮幽靈寶船骸',
      'zh-CN': '黑潮幽灵宝船骸',
      en: 'Phantom Treasure Wreck',
    },
    region: {
      'zh-TW': '黑潮海域・斷魂暗礁',
      'zh-CN': '黑潮海域・断魂暗礁',
      en: 'Blacktide Reaches — Soul-Severing Shoals',
    },
    lore: {
      'zh-TW': '一艘斜插暗礁的舊朝七桅巨型寶船殘骸，夜霧起時船骨泛起碧綠磷火，海盜王盟相傳其艙底仍藏著失落的四海銀票。',
      'zh-CN': '一艘斜插暗礁的旧朝七桅巨型宝船残骸，夜雾起时船骨泛起碧绿磷火，海盗王盟相传其舱底仍藏着失落的四海银票。',
      en: 'The tilted ribs of a seven-masted ancient treasure galleon glowing with emerald sea-fire in the mist; Blacktide corsairs swear lost imperial bullion still rests beneath her keel.',
    },
    x: -5600,
    z: 4800,
    discoveryRadius: 185,
    rewardSilver: 200,
    rewardNotoriety: 36,
    accentColor: 0x3ef5a8,
  },
  {
    id: 'wonder_coral_atoll',
    kind: 'coral_atoll',
    name: {
      'zh-TW': '春雨珊瑚琉璃礁',
      'zh-CN': '春雨珊瑚琉璃礁',
      en: 'Luminous Coral Atoll',
    },
    region: {
      'zh-TW': '長峰民國・東南春雨暖海',
      'zh-CN': '长峰民国・东南春雨暖海',
      en: 'Changfeng Republic — Southeast Warm Current',
    },
    lore: {
      'zh-TW': '由萬年緋紅珊瑚與夜光貝藻織就的環狀琉璃礁群，海水澄澈如鏡，盛產珍稀南珠與入藥靈藻，被譽為南洋最美奇景。',
      'zh-CN': '由万年绯红珊瑚与夜光贝藻织就的环状琉璃礁群，海水澄澈如镜，盛产珍稀南珠与入药灵藻，被誉为南洋最美奇景。',
      en: 'A ring of rose-crimson coral and bioluminescent reefs bathed in Changfeng’s warm current—famed across the southern seas for translucent waters and rare medicinal pearls.',
    },
    x: 5200,
    z: 5200,
    discoveryRadius: 185,
    rewardSilver: 180,
    rewardNotoriety: 32,
    accentColor: 0xff7eb6,
  },
  {
    id: 'wonder_sword_pillar',
    kind: 'sword_pillar',
    name: {
      'zh-TW': '劍潮古劍塚',
      'zh-CN': '剑潮古剑冢',
      en: 'Ancient Sword-Tide Stele',
    },
    region: {
      'zh-TW': '西海極潮・古劍海域',
      'zh-CN': '西海极潮・古剑海域',
      en: 'Western Myriad Sea — Sword-Tide Expanse',
    },
    lore: {
      'zh-TW': '孤立於狂濤之中的巨型石劍碑林，碑身插滿百年前四海劍修遺留的玄鐵名劍，每逢風浪便齊聲龍吟震徹海天。',
      'zh-CN': '孤立于狂涛之中的巨型石剑碑林，碑身插满百年前四海剑修遗留的玄铁名剑，每逢风浪便齐声龙吟震彻海天。',
      en: 'A sea-carved monolith bristling with black-iron blades left by wandering sword-masters of a bygone era; whenever gales rise, the stone stele rings like a chorus of drawn steel.',
    },
    x: -7400,
    z: -1600,
    discoveryRadius: 185,
    rewardSilver: 210,
    rewardNotoriety: 38,
    accentColor: 0xffe07a,
  },
  {
    id: 'wonder_abyssal_arch',
    kind: 'abyssal_arch',
    name: {
      'zh-TW': '滄海玄龍骨門',
      'zh-CN': '沧海玄龙骨门',
      en: 'Leviathan Rib-Arch',
    },
    region: {
      'zh-TW': '西南深海・玄蛟海溝',
      'zh-CN': '西南深海・玄蛟海沟',
      en: 'Southwest Abyssal Trench — Serpent Waters',
    },
    lore: {
      'zh-TW': '由太古滄海巨龍遺骸化成的拱形巨骨海門，深青靈霧繚繞其間，據說唯有跨越此骨門的船長方能窺見萬洋極淵之秘。',
      'zh-CN': '由太古沧海巨龙遗骸化成的拱形巨骨海门，深青灵雾缭绕其间，据说唯有跨越此骨门的船长方能窥见万洋极渊之秘。',
      en: 'An immense sea-arch formed from the fossilized ribs of a primordial leviathan, wreathed in teal abyssal mist—crossing beneath it is a rite of passage for true sea-legends.',
    },
    x: -1800,
    z: 6400,
    discoveryRadius: 190,
    rewardSilver: 240,
    rewardNotoriety: 45,
    rewardDemonCores: 1,
    accentColor: 0x38f5d8,
  },
];

export const SEA_WONDER_BY_ID: Record<string, SeaWonderDef> = Object.fromEntries(
  SEA_WONDERS.map((wonder) => [wonder.id, wonder]),
);

// ---------------------------------------------------------------------------
// 15. Legendary Treasure Maps & Sunken Salvage Sites (萬洋八大傳奇藏寶圖)
// ---------------------------------------------------------------------------

export const TREASURE_MAP_COST = 80;

export const TREASURE_MAP_POOL: TreasureMapTemplate[] = [
  {
    id: 'tmap_jinding_vault',
    rarity: 'rare',
    name: {
      'zh-TW': '金鼎沈銀商船密匣',
      'zh-CN': '金鼎沉银商船密匣',
      en: 'Jinding Sunken Bullion Coffer',
    },
    clue: {
      'zh-TW': '商業共和金鼎島以東深水航道，昔年錢能通神派護銀快船遇暴風沉沒於此。',
      'zh-CN': '商业共和金鼎岛以东深水航道，昔年钱能通神派护银快船遇暴风沉没于此。',
      en: 'East of Jinding Island in open Merchant Republic waters, where a Coin-Transcendent silver packet sank in a squall.',
    },
    x: 1450,
    z: 320,
    rewardSilver: 240,
    rewardNotoriety: 28,
  },
  {
    id: 'tmap_shuntian_seal',
    rarity: 'rare',
    name: {
      'zh-TW': '順天鎮海將軍印',
      'zh-CN': '顺天镇海将军印',
      en: 'Shuntian Sea-Calming General’s Seal',
    },
    clue: {
      'zh-TW': '順天王朝東北漕運外洋，前朝定海水師沉艦遺落的赤金虎符與軍餉箱。',
      'zh-CN': '顺天王朝东北漕运外洋，前朝定海水师沉舰遗落的赤金虎符与军饷箱。',
      en: 'Northeast along Shuntian’s outer grain lane—an imperial bronze-gold command seal lost with an old war junk.',
    },
    x: 3350,
    z: -2600,
    rewardSilver: 280,
    rewardNotoriety: 32,
  },
  {
    id: 'tmap_moonrise_blade',
    rarity: 'epic',
    name: {
      'zh-TW': '月出櫻魂秘刀箱',
      'zh-CN': '月出樱魂秘刀箱',
      en: 'Moonrise Sakura-Soul Blade Chest',
    },
    clue: {
      'zh-TW': '月出帝國月京東北碧波之下，影月派秘藏名刀與銀見山貢銀沉於櫻潮礁外。',
      'zh-CN': '月出帝国月京东北碧波之下，影月派秘藏名刀与银见山贡银沉于樱潮礁外。',
      en: 'Northeast of Tsukikyo beneath the sakura current—a Shadow-Moon lacquer chest of master blades and tribute silver.',
    },
    x: 5700,
    z: -900,
    rewardSilver: 360,
    rewardNotoriety: 42,
    rewardDemonCores: 1,
  },
  {
    id: 'tmap_spring_powder',
    rarity: 'rare',
    name: {
      'zh-TW': '春雨赤焰火藥圖譜',
      'zh-CN': '春雨赤焰火药图谱',
      en: 'Chunyu Crimson-Flame Ordnance Folio',
    },
    clue: {
      'zh-TW': '長峰民國東南春雨暖海，霹靂堂裝運秘製赤焰火藥與機關圖紙的鏢船殘址。',
      'zh-CN': '长峰民国东南春雨暖海，霹雳堂装运秘制赤焰火药与机关图纸的镖船残址。',
      en: 'In Changfeng’s warm southeastern sea, where a Thunderbolt Hall ordnance brig went down with sealed blueprints.',
    },
    x: 4700,
    z: 4400,
    rewardSilver: 290,
    rewardNotoriety: 34,
  },
  {
    id: 'tmap_blacktide_hoard',
    rarity: 'epic',
    name: {
      'zh-TW': '黑潮雙王暗礁寶庫',
      'zh-CN': '黑潮双王暗礁宝库',
      en: 'Blacktide Twin-Kings Reef Hoard',
    },
    clue: {
      'zh-TW': '西南黑潮海域斷魂暗礁外緣，海盜王盟雙王密藏的搶掠官銀與玄妖戰利匣。',
      'zh-CN': '西南黑潮海域断魂暗礁外缘，海盗王盟双王密藏的抢掠官银与玄妖战利匣。',
      en: 'On the fringe of Blacktide’s Soul-Severing shoals—a sunken pirate-king cache of imperial bullion and demon spoils.',
    },
    x: -4900,
    z: 4200,
    rewardSilver: 420,
    rewardNotoriety: 48,
    rewardDemonCores: 1,
  },
  {
    id: 'tmap_sword_relic',
    rarity: 'epic',
    name: {
      'zh-TW': '劍潮古宗秘劍匣',
      'zh-CN': '剑潮古宗秘剑匣',
      en: 'Sword-Tide Ancient Sect Reliquary',
    },
    clue: {
      'zh-TW': '西海極潮古劍海域深處，蜀山先賢鎮海斬妖後封存於海底石龕的玄鐵劍匣。',
      'zh-CN': '西海极潮古剑海域深处，蜀山先贤镇海斩妖后封存于海底石龛的玄铁剑匣。',
      en: 'Deep in the western Sword-Tide expanse—a black-iron Shushan sword reliquary sealed after an ancient demon purge.',
    },
    x: -6800,
    z: -900,
    rewardSilver: 400,
    rewardNotoriety: 45,
    rewardDemonCores: 1,
  },
  {
    id: 'tmap_boreal_crystal',
    rarity: 'legendary',
    name: {
      'zh-TW': '北溟冰髓玄晶庫',
      'zh-CN': '北溟冰髓玄晶库',
      en: 'Boreal Glacial-Marrow Crystal Vault',
    },
    clue: {
      'zh-TW': '靖北寒海極淵冰線之下，沉沒著滿載寒北玄晶與雙枚純化妖核的聯軍破冰寶艦！',
      'zh-CN': '靖北寒海极渊冰线之下，沉没着满载寒北玄晶与双枚纯化妖核的联军破冰宝舰！',
      en: 'Beneath the northern Boreal ice line lies a wrecked Coalition icebreaker packed with glacial crystals and twin Demon Cores!',
    },
    x: -1600,
    z: -6200,
    rewardSilver: 520,
    rewardNotoriety: 60,
    rewardDemonCores: 2,
  },
  {
    id: 'tmap_abyssal_crown',
    rarity: 'legendary',
    name: {
      'zh-TW': '滄海古王沈淵冠',
      'zh-CN': '沧海古王沉渊冠',
      en: 'Abyssal Sea-King’s Sunken Crown',
    },
    clue: {
      'zh-TW': '西南深海玄蛟海溝外洋，相傳太古滄海霸主遺落冠冕與稀世秘寶於此深淵！',
      'zh-CN': '西南深海玄蛟海沟外洋，相传太古沧海霸主遗落冠冕与稀世秘宝于此深渊！',
      en: 'Above the southwest Abyssal Trench where the Sea Serpent prowls—legend tells of a primordial Sea-King’s crown resting below!',
    },
    x: -2400,
    z: 5800,
    rewardSilver: 560,
    rewardNotoriety: 65,
    rewardDemonCores: 2,
  },
];

// ---------------------------------------------------------------------------
// 16. Four-Kingdom Wanted Pirate Lords (四國海域懸賞通緝海盜頭目)
// ---------------------------------------------------------------------------

export const WANTED_BOUNTY_POOL: WantedBountyDef[] = [
  {
    id: 'bounty_blacktide_tu',
    name: {
      'zh-TW': '屠海',
      'zh-CN': '屠海',
      en: 'Tu Hai',
    },
    title: {
      'zh-TW': '黑潮獨眼龍',
      'zh-CN': '黑潮独眼龙',
      en: 'One-Eyed Dragon of Blacktide',
    },
    lore: {
      'zh-TW': '盤踞西南黑潮暗礁的兇悍大海盜，屢劫金鼎商會銀船，商業共和議會高懸重賞通緝其首級。',
      'zh-CN': '盘踞西南黑潮暗礁的凶悍大海盗，屡劫金鼎商会银船，商业共和议会高悬重赏通缉其首级。',
      en: 'A ruthless Blacktide corsair lord preying on Jinding bullion convoys; the Merchant Republic Council has posted a steep bounty on his keel.',
    },
    kingdom: 'republic',
    shipClass: 'brigantine',
    maxHp: 300,
    martialPower: 74,
    rewardSilver: 380,
    rewardNotoriety: 45,
    rewardDemonCores: 0,
    patrolX: -4800,
    patrolZ: 4100,
  },
  {
    id: 'bounty_moon_onimaru',
    name: {
      'zh-TW': '鬼丸',
      'zh-CN': '鬼丸',
      en: 'Onimaru',
    },
    title: {
      'zh-TW': '月出浪人劍豪',
      'zh-CN': '月出浪人剑豪',
      en: 'Moonrise Ronin Blademaster',
    },
    lore: {
      'zh-TW': '叛離月出影月派的流亡劍豪，駕赤焰快艦橫行月京外海，以凌厲拔刀術劫掠東洋秘寶。',
      'zh-CN': '叛离月出影月派的流亡剑豪，驾赤焰快舰横行月京外海，以凌厉拔刀术劫掠东洋秘宝。',
      en: 'A renegade Shadow-Moon swordsman prowling Tsukikyo’s outer waters aboard a crimson frigate, notorious for lethal deck duels.',
    },
    kingdom: 'moonrise',
    shipClass: 'crimson_frigate',
    maxHp: 350,
    martialPower: 82,
    rewardSilver: 460,
    rewardNotoriety: 55,
    rewardDemonCores: 1,
    patrolX: 5500,
    patrolZ: -800,
  },
  {
    id: 'bounty_shuntian_shark',
    name: {
      'zh-TW': '赤鰭',
      'zh-CN': '赤鳍',
      en: 'Crimson Fin',
    },
    title: {
      'zh-TW': '斷魂灣血鯊',
      'zh-CN': '断魂湾血鲨',
      en: 'Blood Shark of Soul-Severing Bay',
    },
    lore: {
      'zh-TW': '專劫順天東海漕運糧茶的玄鐵重艦匪首，甲堅砲猛，朝廷水師懸賞五百兩白銀捉拿。',
      'zh-CN': '专劫顺天东海漕运粮茶的玄铁重舰匪首，甲坚炮猛，朝廷水师悬赏五百两白银捉拿。',
      en: 'Armored ironclad raider terrorizing Shuntian’s eastern grain lanes—Imperial Admiralty offers 500 taels for his capture.',
    },
    kingdom: 'shuntian',
    shipClass: 'ironclad',
    maxHp: 380,
    martialPower: 78,
    rewardSilver: 500,
    rewardNotoriety: 60,
    rewardDemonCores: 1,
    patrolX: 3200,
    patrolZ: -2500,
  },
  {
    id: 'bounty_boreal_hansha',
    name: {
      'zh-TW': '寒煞',
      'zh-CN': '寒煞',
      en: 'Han Sha',
    },
    title: {
      'zh-TW': '北溟玄霜妖將',
      'zh-CN': '北溟玄霜妖将',
      en: 'Boreal Frost-Demon Warlord',
    },
    lore: {
      'zh-TW': '勾結北溟寒妖的叛軍重艦巨寇，座艦覆滿玄霜重甲，靖北四國聯防祭出最高懸賞與雙枚妖核懸賞。',
      'zh-CN': '勾结北溟寒妖的叛军重舰巨寇，座舰覆满玄霜重甲，靖北四国联防祭出最高悬赏与双枚妖核悬赏。',
      en: 'A frost-forged renegade dreadnought warlord allied with Boreal demons—top priority warrant of the Jingbei Four-Kingdom Coalition.',
    },
    kingdom: 'coalition',
    shipClass: 'dragon_dreadnought',
    maxHp: 440,
    martialPower: 86,
    rewardSilver: 620,
    rewardNotoriety: 75,
    rewardDemonCores: 2,
    patrolX: -1700,
    patrolZ: -6100,
  },
];

export const WANTED_BOUNTY_BY_ID: Record<string, WantedBountyDef> = Object.fromEntries(
  WANTED_BOUNTY_POOL.map((b) => [b.id, b]),
);

// ---------------------------------------------------------------------------
// 19. Autonomous Maritime Trade Convoy Routes (萬洋商隊派遣航線)
// ---------------------------------------------------------------------------

export const MAX_ACTIVE_TRADE_ROUTES = 2;

export const TRADE_ROUTES: TradeRouteDef[] = [
  {
    id: 'route_silk_jinding',
    name: {
      'zh-TW': '金鼎⇄青州 絲茶官道',
      'zh-CN': '金鼎⇄青州 丝茶官道',
      en: 'Jinding ⇄ Qingzhou Silk & Tea',
    },
    desc: {
      'zh-TW': '自商業共和金鼎島載運精製海鹽與錦袍東航順天青州，返程滿載雲霞錦緞與名茶，風平浪靜、穩健生財。',
      'zh-CN': '自商业共和金鼎岛载运精制海盐与锦袍东航顺天青州，返程满载云霞锦缎与名茶，风平浪静、稳健生财。',
      en: 'Runs refined Republic sea salt east to Qingzhou and returns laden with Shuntian silk brocade and imperial tea along calm coastal lanes.',
    },
    fromPortId: 'jinding',
    toPortId: 'qingzhou',
    kingdom: 'republic',
    costSilver: 100,
    durationSec: 90,
    baseRewardSilver: 165,
    rewardNotoriety: 12,
    rewardAffinity: 5,
    rewardDemonCores: 0,
  },
  {
    id: 'route_sakura_moon',
    name: {
      'zh-TW': '月京⇄春雨 櫻酒名刀線',
      'zh-CN': '月京⇄春雨 樱酒名刀线',
      en: 'Tsukikyo ⇄ Chunyu Sake & Blades',
    },
    desc: {
      'zh-TW': '橫渡東洋季風航線，以月京花霞秘釀與精鍛名刀換取長峰南嶺靈藥與金砂，利潤豐厚。',
      'zh-CN': '横渡东洋季风航线，以月京花霞秘酿与精锻名刀换取长峰南岭灵药与金砂，利润丰厚。',
      en: 'Crosses the monsoon strait carrying Tsukikyo blossom sake and forged katana in exchange for Changfeng panacea and Jinhu gold sand.',
    },
    fromPortId: 'tsukikyo',
    toPortId: 'chunyu',
    kingdom: 'moonrise',
    costSilver: 180,
    durationSec: 120,
    baseRewardSilver: 310,
    rewardNotoriety: 18,
    rewardAffinity: 8,
    rewardDemonCores: 0,
  },
  {
    id: 'route_jade_spring',
    name: {
      'zh-TW': '春雨⇄龍北 火器翡翠商路',
      'zh-CN': '春雨⇄龙北 火器翡翠商路',
      en: 'Chunyu ⇄ Longbei Jade & Powder',
    },
    desc: {
      'zh-TW': '由長峰民國春雨城押運霹靂火藥材與南嶺翡翠北上順天皇都龍北城，回程承購釜山玄鐵與古窯瓷器。',
      'zh-CN': '由长峰民国春雨城押运霹雳火药材与南岭翡翠北上顺天皇都龙北城，回程承购釜山玄铁与古窑瓷器。',
      en: 'Convoys Changfeng thunder-powder and southern jade north to Longbei, returning with Fushan black iron and royal kiln porcelain.',
    },
    fromPortId: 'chunyu',
    toPortId: 'longbei',
    kingdom: 'changfeng',
    costSilver: 260,
    durationSec: 150,
    baseRewardSilver: 460,
    rewardNotoriety: 24,
    rewardAffinity: 10,
    rewardDemonCores: 0,
  },
  {
    id: 'route_boreal_iron',
    name: {
      'zh-TW': '靖北⇄黑潮 玄鐵秘藥遠航',
      'zh-CN': '靖北⇄黑潮 玄铁秘药远航',
      en: 'Jingbei ⇄ Blacktide Boreal Iron',
    },
    desc: {
      'zh-TW': '縱貫萬洋南北極線的險峻遠洋商隊：北送靈藥玄鐵赴靖北抗妖前線，南返黑潮易得珍稀寒北妖核與南珠！',
      'zh-CN': '纵贯万洋南北极线的险峻远洋商队：北送灵药玄铁赴靖北抗妖前线，南返黑潮易得珍稀寒北妖核与南珠！',
      en: 'A daring pole-to-reef expedition supplying Jingbei’s anti-demon front with iron and elixirs, returning from Blacktide with high bullion and a Northern Demon Core.',
    },
    fromPortId: 'jingbei',
    toPortId: 'blacktide',
    kingdom: 'coalition',
    costSilver: 360,
    durationSec: 180,
    baseRewardSilver: 660,
    rewardNotoriety: 35,
    rewardAffinity: 12,
    rewardDemonCores: 1,
  },
];

export const TRADE_ROUTE_BY_ID: Record<string, TradeRouteDef> = Object.fromEntries(
  TRADE_ROUTES.map((r) => [r.id, r]),
);

// ---------------------------------------------------------------------------
// 20. Captain Milestone Achievements & Equipable Titles (萬洋傳奇成就與稱號)
// ---------------------------------------------------------------------------

export const CAPTAIN_TITLES: CaptainTitleDef[] = [
  {
    id: 'title_first_sail',
    icon: '🌊',
    name: {
      'zh-TW': '初入萬洋',
      'zh-CN': '初入万洋',
      en: 'First Voyage',
    },
    desc: {
      'zh-TW': '啟帆離開金鼎內海，踏上屬於自己的萬洋大航海征途。',
      'zh-CN': '启帆离开金鼎内海，踏上属于自己的万洋大航海征途。',
      en: 'Set sail across the Myriad Seas and log your first port of call.',
    },
    reqKind: 'ports_visited',
    reqTarget: 1,
    rewardSilver: 60,
    rewardNotoriety: 10,
  },
  {
    id: 'title_tycoon',
    icon: '💰',
    name: {
      'zh-TW': '金鼎大商賈',
      'zh-CN': '金鼎大商贾',
      en: 'Golden Tycoon',
    },
    desc: {
      'zh-TW': '庫銀累積達 1,000 兩，或完成至少 1 趟自主遠洋商隊航行。',
      'zh-CN': '库银累积达 1,000 两，或完成至少 1 趟自主远洋商队航行。',
      en: 'Amass 1,000 taels in your treasury or complete at least 1 autonomous trade convoy.',
    },
    reqKind: 'treasury_or_convoy',
    reqTarget: 1000,
    rewardSilver: 120,
    rewardNotoriety: 20,
  },
  {
    id: 'title_patron',
    icon: '👑',
    name: {
      'zh-TW': '四海商主',
      'zh-CN': '四海商主',
      en: 'Port Patron',
    },
    desc: {
      'zh-TW': '於萬洋各港累計商業投資達 5 級，坐擁四海商道分紅。',
      'zh-CN': '于万洋各港累计商业投资达 5 级，坐拥四海商道分红。',
      en: 'Reach 5 total port commercial investment levels across the Myriad Seas.',
    },
    reqKind: 'total_invest',
    reqTarget: 5,
    rewardSilver: 200,
    rewardNotoriety: 30,
  },
  {
    id: 'title_explorer',
    icon: '🔭',
    name: {
      'zh-TW': '萬洋大探險家',
      'zh-CN': '万洋大探险家',
      en: 'Grand Explorer',
    },
    desc: {
      'zh-TW': '親身航抵並發現至少 4 座萬洋海上奇觀秘境。',
      'zh-CN': '亲身航抵并发现至少 4 座万洋海上奇观秘境。',
      en: 'Chart and discover at least 4 canonical Sea Wonders across Fantatopia.',
    },
    reqKind: 'wonders_min',
    reqTarget: 4,
    rewardSilver: 220,
    rewardNotoriety: 35,
  },
  {
    id: 'title_treasure_hunter',
    icon: '🗺️',
    name: {
      'zh-TW': '尋寶船長',
      'zh-CN': '寻宝船长',
      en: 'Treasure Hunter',
    },
    desc: {
      'zh-TW': '依循藏寶圖線索，成功打撈至少 1 處遠洋秘寶沉船。',
      'zh-CN': '依循藏宝图线索，成功打捞至少 1 处远洋秘宝沉船。',
      en: 'Follow a treasure chart and salvage at least 1 sunken ocean hoard.',
    },
    reqKind: 'treasures_min',
    reqTarget: 1,
    rewardSilver: 150,
    rewardNotoriety: 25,
  },
  {
    id: 'title_officer_lord',
    icon: '🎖️',
    name: {
      'zh-TW': '群英薈萃',
      'zh-CN': '群英荟萃',
      en: 'Commander of Heroes',
    },
    desc: {
      'zh-TW': '延攬四國英傑，麾下招募至少 5 名萬洋航海士。',
      'zh-CN': '延揽四国英杰，麾下招募至少 5 名万洋航海士。',
      en: 'Recruit at least 5 naval officers from across the Four Kingdoms into your roster.',
    },
    reqKind: 'officers_min',
    reqTarget: 5,
    rewardSilver: 180,
    rewardNotoriety: 30,
  },
  {
    id: 'title_armada',
    icon: '⚓',
    name: {
      'zh-TW': '四艦統帥',
      'zh-CN': '四舰统帅',
      en: 'Armada Admiral',
    },
    desc: {
      'zh-TW': '編組滿編 3 艘護衛僚艦隨主艦出征，成四艦橫海之勢。',
      'zh-CN': '编组满编 3 艘护卫僚舰随主舰出征，成四舰横海之势。',
      en: 'Commission a full squadron of 3 escort ships to sail alongside your flagship.',
    },
    reqKind: 'escorts_min',
    reqTarget: 3,
    rewardSilver: 240,
    rewardNotoriety: 40,
  },
  {
    id: 'title_warlord',
    icon: '⚔️',
    name: {
      'zh-TW': '破浪戰神',
      'zh-CN': '破浪战神',
      en: 'Broadside Warlord',
    },
    desc: {
      'zh-TW': '於萬洋砲火交鋒中擊沉至少 5 艘敵艦，威震四海。',
      'zh-CN': '于万洋炮火交锋中击沉至少 5 艘敌舰，威震四海。',
      en: 'Sink at least 5 hostile vessels in naval combat across the Myriad Seas.',
    },
    reqKind: 'sunk_min',
    reqTarget: 5,
    rewardSilver: 180,
    rewardNotoriety: 35,
  },
  {
    id: 'title_conqueror',
    icon: '🚩',
    name: {
      'zh-TW': '攻城拔寨',
      'zh-CN': '攻城拔寨',
      en: 'Port Conqueror',
    },
    desc: {
      'zh-TW': '名揚萬洋諸港，累積威名達 150 點以上。',
      'zh-CN': '名扬万洋诸港，累积威名达 150 点以上。',
      en: 'Build your maritime renown to at least 150 across the ports of Fantatopia.',
    },
    reqKind: 'notoriety_min',
    reqTarget: 150,
    rewardSilver: 250,
    rewardNotoriety: 45,
  },
  {
    id: 'title_sect_elder',
    icon: '⛩️',
    name: {
      'zh-TW': '宗門客卿',
      'zh-CN': '宗门客卿',
      en: 'Sect Elder',
    },
    desc: {
      'zh-TW': '與任一萬洋武學宗門的香火好感達 85 點以上，獲奉客卿尊位。',
      'zh-CN': '与任一万洋武学宗门的香火好感达 85 点以上，获奉客卿尊位。',
      en: 'Reach 85+ affinity with any martial sect to be honored as an Elder.',
    },
    reqKind: 'sect_affinity_min',
    reqTarget: 85,
    rewardSilver: 220,
    rewardNotoriety: 40,
  },
  {
    id: 'title_demon_slayer',
    icon: '❄️',
    name: {
      'zh-TW': '靖北鎮妖王',
      'zh-CN': '靖北镇妖王',
      en: 'Boreal Demon Slayer',
    },
    desc: {
      'zh-TW': '挺進寒北抗妖戰線，手握至少 3 枚北溟妖核。',
      'zh-CN': '挺进寒北抗妖战线，手握至少 3 枚北溟妖核。',
      en: 'Brave the northern anti-demon front and hold at least 3 Northern Demon Cores.',
    },
    reqKind: 'demon_cores_min',
    reqTarget: 3,
    rewardSilver: 300,
    rewardNotoriety: 55,
  },
  {
    id: 'title_sovereign',
    icon: '🐉',
    name: {
      'zh-TW': '萬洋霸主',
      'zh-CN': '万洋霸主',
      en: 'Sovereign of the Myriad Seas',
    },
    desc: {
      'zh-TW': '締造不朽航海傳奇：領取至少 6 項其餘萬洋傳奇稱號！',
      'zh-CN': '缔造不朽航海传奇：领取至少 6 项其余万洋传奇称号！',
      en: 'Forge an immortal maritime legend by claiming at least 6 other Captain Titles!',
    },
    reqKind: 'titles_min',
    reqTarget: 6,
    rewardSilver: 500,
    rewardNotoriety: 80,
    rewardDemonCores: 1,
  },
];

export const CAPTAIN_TITLE_BY_ID: Record<string, CaptainTitleDef> = Object.fromEntries(
  CAPTAIN_TITLES.map((t) => [t.id, t]),
);






