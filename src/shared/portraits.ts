import type { KingdomId, OfficerDef } from './types';

export interface PortraitAsset {
  key: string;
  url: string;
  fallbackUrl: string;
}

const CODEX_ART = 'https://mud.kangatnewyork.com/static/fantaclient/art';

export const PORTRAIT_CATALOG: Record<string, PortraitAsset> = {
  li_zhenglei: {
    key: 'li_zhenglei',
    url: `${CODEX_ART}/ss_li_zhenglei_bust.webp`,
    fallbackUrl: 'portraits/li_zhenglei.webp',
  },
  shen_qingfeng: {
    key: 'shen_qingfeng',
    url: `${CODEX_ART}/ss_shen_qingfeng_bust.webp`,
    fallbackUrl: 'portraits/li_zhenglei.webp',
  },
  han_zhenyue: {
    key: 'han_zhenyue',
    url: `${CODEX_ART}/hanzhenyue_bust.webp`,
    fallbackUrl: 'portraits/li_zhenglei.webp',
  },
  kong_fang: {
    key: 'kong_fang',
    url: `${CODEX_ART}/wb_kong_fang_bust.webp`,
    fallbackUrl: 'portraits/jia_siqian.webp',
  },
  su_jinling: {
    key: 'su_jinling',
    url: `${CODEX_ART}/wb_su_jinling_bust.webp`,
    fallbackUrl: 'portraits/su_jinling.webp',
  },
  mo_li: {
    key: 'mo_li',
    url: `${CODEX_ART}/tg_moli_bust.webp`,
    fallbackUrl: 'portraits/jia_siqian.webp',
  },
  temba: {
    key: 'temba',
    url: `${CODEX_ART}/temba_bust.webp`,
    fallbackUrl: 'portraits/li_zhenglei.webp',
  },
  tsukihime: {
    key: 'tsukihime',
    url: `${CODEX_ART}/tsukihime_bust.webp`,
    fallbackUrl: 'portraits/su_jinling.webp',
  },
  murakami: {
    key: 'murakami',
    url: `${CODEX_ART}/mk_murakami_bust.webp`,
    fallbackUrl: 'portraits/li_zhenglei.webp',
  },
  onikazemaru: {
    key: 'onikazemaru',
    url: `${CODEX_ART}/kc_onikazemaru_bust.webp`,
    fallbackUrl: 'portraits/li_zhenglei.webp',
  },
  han_yue: {
    key: 'han_yue',
    url: `${CODEX_ART}/zys_han_yue_bust.webp`,
    fallbackUrl: 'portraits/li_zhenglei.webp',
  },
  fan_chong: {
    key: 'fan_chong',
    url: `${CODEX_ART}/zyh_zys_master_fan_bust.webp`,
    fallbackUrl: 'portraits/li_zhenglei.webp',
  },
  su_wendao: {
    key: 'su_wendao',
    url: `${CODEX_ART}/hi_wendao_bust.webp`,
    fallbackUrl: 'portraits/li_zhenglei.webp',
  },
  lu_qingluan: {
    key: 'lu_qingluan',
    url: `${CODEX_ART}/hi_qingluan_bust.webp`,
    fallbackUrl: 'portraits/su_jinling.webp',
  },
  xiao_yumian: {
    key: 'xiao_yumian',
    url: `${CODEX_ART}/hi_yumian_bust.webp`,
    fallbackUrl: 'portraits/su_jinling.webp',
  },
  shen_jiuye: {
    key: 'shen_jiuye',
    url: `${CODEX_ART}/tdm_shen_jiuye_bust.webp`,
    fallbackUrl: 'portraits/jia_siqian.webp',
  },
  meng_jingzhi: {
    key: 'meng_jingzhi',
    url: `${CODEX_ART}/ws_thunder_guest_bust.webp`,
    fallbackUrl: 'portraits/jia_siqian.webp',
  },
  jin_quan: {
    key: 'jin_quan',
    url: `${CODEX_ART}/fg_jinquan_bust.webp`,
    fallbackUrl: 'portraits/jia_siqian.webp',
  },
  hong_zhenshan: {
    key: 'hong_zhenshan',
    url: `${CODEX_ART}/jb_wuguan_master_bust.webp`,
    fallbackUrl: 'portraits/li_zhenglei.webp',
  },
  drake: {
    key: 'drake',
    url: `${CODEX_ART}/bt_drake_bust.webp`,
    fallbackUrl: 'portraits/jia_siqian.webp',
  },
  isabelle: {
    key: 'isabelle',
    url: `${CODEX_ART}/bt_isabelle_bust.webp`,
    fallbackUrl: 'portraits/su_jinling.webp',
  },
  jack: {
    key: 'jack',
    url: `${CODEX_ART}/bt_jack_bust.webp`,
    fallbackUrl: 'portraits/jia_siqian.webp',
  },
  hamada: {
    key: 'hamada',
    url: `${CODEX_ART}/hamada_bust.webp`,
    fallbackUrl: 'portraits/jia_siqian.webp',
  },
  he_fusheng: {
    key: 'he_fusheng',
    url: `${CODEX_ART}/sc_hefusheng_bust.webp`,
    fallbackUrl: 'portraits/jia_siqian.webp',
  },
};

function getCatalogAsset(key: string): PortraitAsset {
  return PORTRAIT_CATALOG[key] ?? PORTRAIT_CATALOG.li_zhenglei;
}

function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

// Ordered keyword table so primary masters match before companion names in combined strings
const BUILDING_NPC_KEYWORDS: ReadonlyArray<readonly [string, string]> = [
  ['賈似錢', 'kong_fang'],
  ['莫離', 'mo_li'],
  ['蘇金玲', 'su_jinling'],
  ['魯大錘', 'he_fusheng'],
  ['李正雷', 'li_zhenglei'],
  ['沈清風', 'shen_qingfeng'],
  ['周奉常', 'kong_fang'],
  ['鄭海圖', 'shen_qingfeng'],
  ['蘇問道', 'su_wendao'],
  ['紀籌', 'su_wendao'],
  ['沈九爺', 'shen_jiuye'],
  ['橘道子', 'temba'],
  ['月姬', 'tsukihime'],
  ['村上龍馬', 'murakami'],
  ['九鬼嘉隆', 'hamada'],
  ['陳文斌', 'meng_jingzhi'],
  ['林默娘', 'xiao_yumian'],
  ['金權', 'jin_quan'],
  ['韓岳', 'han_yue'],
  ['白芷', 'lu_qingluan'],
  ['德雷克', 'drake'],
  ['伊莎貝爾', 'isabelle'],
  ['林鐵算', 'kong_fang'],
  ['周鎮南', 'hong_zhenshan'],
  ['沈清舟', 'he_fusheng'],
  ['凌雲子', 'han_zhenyue'],
];

const KINGDOM_DEFAULT_PORTRAIT: Record<KingdomId, string> = {
  republic: 'kong_fang',
  shuntian: 'li_zhenglei',
  moonrise: 'murakami',
  changfeng: 'jin_quan',
  coalition: 'han_yue',
  outlaw: 'drake',
};

export function getBuildingNpcPortrait(
  npcNameZhTw: string,
  kingdom?: string,
): PortraitAsset {
  for (const [keyword, portraitKey] of BUILDING_NPC_KEYWORDS) {
    if (npcNameZhTw.includes(keyword)) {
      return getCatalogAsset(portraitKey);
    }
  }
  if (kingdom && kingdom in KINGDOM_DEFAULT_PORTRAIT) {
    return getCatalogAsset(KINGDOM_DEFAULT_PORTRAIT[kingdom as KingdomId]);
  }
  return getCatalogAsset('li_zhenglei');
}

// Explicit canon portrait assignments for Legendary, Super, notable Rare, and gendered officers
const OFFICER_PORTRAIT_OVERRIDES: Record<string, string> = {
  // 10 Legendary Officers
  jin_wuyou: 'kong_fang',
  li_qinglian: 'li_zhenglei',
  kagetsu_yukihime: 'tsukihime',
  zhuge_tianji: 'su_wendao',
  yue_zhenbei: 'han_yue',
  xiao_canglang: 'drake',
  dugu_jianchao: 'han_zhenyue',
  wan_qianying: 'su_jinling',
  lei_zhenyu: 'meng_jingzhi',
  hai_wuyai: 'hong_zhenshan',

  // 10 Super Officers
  qian_wanli: 'he_fusheng',
  lu_zhanbo: 'shen_qingfeng',
  minamoto_hayate: 'murakami',
  gongshu_mo: 'mo_li',
  meng_pojun: 'hong_zhenshan',
  yan_jiuyou: 'shen_jiuye',
  di_longxiang: 'han_yue',
  chu_yunhai: 'han_zhenyue',
  luo_yinjin: 'jin_quan',
  shen_xunbao: 'su_wendao',

  // Notable Rare Officers & Gender Disambiguation
  hong_shaniang: 'isabelle',
  su_wanqing: 'xiao_yumian',
  kuroda_ren: 'tsukihime',
  heitian_lian: 'tsukihime',
  shen_canglan: 'shen_qingfeng',
  lin_qingshan: 'kong_fang',
  tie_xuanming: 'fan_chong',
  bai_yutang: 'he_fusheng',
  tachibana_kaede: 'tsukihime',
  mei_yingsha: 'lu_qingluan',
  shi_jinling: 'su_jinling',
  qin_yuzhen: 'xiao_yumian',
  lan_biyu: 'lu_qingluan',
  xu_manman: 'xiao_yumian',
};

const FEMALE_NAME_PATTERN = /[娘姬晴蓮雪影玉燕蓉梅櫻紗玲鸞眠滿芷霞瑤霜婉貞]/;

const FEMALE_POOLS_BY_KINGDOM: Record<KingdomId, readonly string[]> = {
  republic: ['su_jinling', 'lu_qingluan', 'xiao_yumian'],
  shuntian: ['lu_qingluan', 'xiao_yumian', 'su_jinling'],
  moonrise: ['tsukihime', 'lu_qingluan', 'xiao_yumian'],
  changfeng: ['xiao_yumian', 'su_jinling', 'lu_qingluan'],
  coalition: ['lu_qingluan', 'su_jinling', 'isabelle'],
  outlaw: ['isabelle', 'tsukihime', 'su_jinling'],
};

const MALE_POOLS_BY_KINGDOM: Record<KingdomId, readonly string[]> = {
  republic: ['kong_fang', 'he_fusheng', 'jin_quan', 'mo_li'],
  shuntian: ['li_zhenglei', 'shen_qingfeng', 'han_zhenyue', 'su_wendao', 'fan_chong'],
  moonrise: ['murakami', 'temba', 'hamada', 'onikazemaru'],
  changfeng: ['meng_jingzhi', 'hong_zhenshan', 'jin_quan', 'mo_li', 'he_fusheng'],
  coalition: ['han_yue', 'fan_chong', 'hong_zhenshan', 'shen_qingfeng'],
  outlaw: ['drake', 'jack', 'shen_jiuye', 'onikazemaru'],
};

export function getOfficerPortrait(
  officer: Pick<OfficerDef, 'id' | 'kingdom' | 'rarity' | 'name'>,
): PortraitAsset {
  const overrideKey = OFFICER_PORTRAIT_OVERRIDES[officer.id];
  if (overrideKey) {
    return getCatalogAsset(overrideKey);
  }

  const isFemale = FEMALE_NAME_PATTERN.test(officer.name['zh-TW']);
  const pool = isFemale
    ? FEMALE_POOLS_BY_KINGDOM[officer.kingdom]
    : MALE_POOLS_BY_KINGDOM[officer.kingdom];
  const fallbackPool = isFemale
    ? (['su_jinling', 'tsukihime', 'lu_qingluan', 'xiao_yumian', 'isabelle'] as const)
    : (['li_zhenglei', 'kong_fang', 'han_yue', 'drake'] as const);
  const chosenPool = pool && pool.length > 0 ? pool : fallbackPool;
  const idx = hashString(officer.id) % chosenPool.length;
  return getCatalogAsset(chosenPool[idx]);
}

const WANTED_BOUNTY_PORTRAITS: Record<string, string> = {
  bounty_blacktide_tu: 'drake',
  bounty_moon_onimaru: 'onikazemaru',
  bounty_shuntian_shark: 'jack',
  bounty_boreal_hansha: 'fan_chong',
};

const OUTLAW_BOUNTY_POOL = [
  'drake',
  'isabelle',
  'jack',
  'onikazemaru',
  'shen_jiuye',
  'fan_chong',
] as const;

export function getWantedBountyPortrait(bountyId: string): PortraitAsset {
  const mapped = WANTED_BOUNTY_PORTRAITS[bountyId];
  if (mapped) {
    return getCatalogAsset(mapped);
  }
  const idx = hashString(bountyId) % OUTLAW_BOUNTY_POOL.length;
  return getCatalogAsset(OUTLAW_BOUNTY_POOL[idx]);
}

const ENEMY_DUEL_PORTRAITS: Record<string, string> = {
  pirate: 'drake',
  demon: 'onikazemaru',
  moonrise: 'temba',
  shuntian: 'han_yue',
  changfeng: 'meng_jingzhi',
  republic: 'kong_fang',
  coalition: 'fan_chong',
  outlaw: 'drake',
};

export function getEnemyDuelPortrait(faction: string): PortraitAsset {
  const key = ENEMY_DUEL_PORTRAITS[faction] ?? 'jack';
  return getCatalogAsset(key);
}
