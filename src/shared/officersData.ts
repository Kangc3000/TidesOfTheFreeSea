import type { LocalizedText, OfficerDef, OfficerMartialProfile, SectSkillId } from './types';

// ---------------------------------------------------------------------------
// 《萬洋六十名將錄》 — 60 Recruitable Fantatopia Naval Officers
// 20 Regular · 20 Rare · 10 Super · 10 Legendary (5 per port × 12 ports)
// ---------------------------------------------------------------------------

export const OFFICER_LIST: OfficerDef[] = [
  // =========================================================================
  // 1. JINDING ISLAND (金鼎島 · republic) — 1 Reg, 2 Rare, 1 Super, 1 Leg
  // =========================================================================
  {
    id: 'xu_manman',
    rarity: 'regular',
    icon: '📦',
    homePortId: 'jinding',
    kingdom: 'republic',
    cost: 140,
    name: { 'zh-TW': '許滿滿', 'zh-CN': '许满满', en: 'Xu Manman' },
    title: { 'zh-TW': '金鼎碼頭記帳員', 'zh-CN': '金鼎码头记账员', en: 'Jinding Wharf Tally Clerk' },
    role: { 'zh-TW': '貨棧理貨・見習副官', 'zh-CN': '货栈理货・见习副官', en: 'Cargo Tally Quartermaster' },
    quote: {
      'zh-TW': '「每一箱海鹽擺放得嚴絲合縫，船艙自然能多塞進幾袋好貨！」',
      'zh-CN': '「每一箱海盐摆放得严丝合缝，船舱自然能多塞进几袋好货！」',
      en: '"Pack every salt crate flush against the ribs, and the hold always finds room for more!"',
    },
    perkLabel: {
      'zh-TW': '賣貨收益 +7%・貨艙 +3',
      'zh-CN': '卖货收益 +7%・货舱 +3',
      en: '+7% Trade Sell Price · +3 Cargo Hold',
    },
    tradeSellBonus: 0.07,
    holdBonus: 3,
  },
  {
    id: 'lin_qingshan',
    rarity: 'rare',
    icon: '🧮',
    homePortId: 'jinding',
    kingdom: 'republic',
    cost: 180,
    name: {
      'zh-TW': '林青山',
      'zh-CN': '林青山',
      en: 'Lin Qingshan',
    },
    title: {
      'zh-TW': '金鼎算聖',
      'zh-CN': '金鼎算圣',
      en: 'Abacus Sage of Jinding',
    },
    role: {
      'zh-TW': '首席大掌櫃・商運副官',
      'zh-CN': '首席大掌柜・商运副官',
      en: 'Chief Purser & Trade Quartermaster',
    },
    quote: {
      'zh-TW': '「算盤一響，萬洋銀錢皆入艙；艙容多一寸，利潤翻三番。」',
      'zh-CN': '「算盘一响，万洋银钱皆入舱；舱容多一寸，利润翻三番。」',
      en: '"When the abacus clicks, the silver of the Myriad Sea flows aboard—every extra crate is threefold profit."',
    },
    perkLabel: {
      'zh-TW': '賣貨收益 +15%・貨艙 +6',
      'zh-CN': '卖货收益 +15%・货舱 +6',
      en: '+15% Trade Sell Price · +6 Cargo Hold',
    },
    tradeSellBonus: 0.15,
    holdBonus: 6,
  },
  {
    id: 'bai_yutang',
    rarity: 'rare',
    icon: '⚖️',
    homePortId: 'jinding',
    kingdom: 'republic',
    cost: 310,
    name: { 'zh-TW': '白玉堂', 'zh-CN': '白玉堂', en: 'Bai Yutang' },
    title: { 'zh-TW': '四海票號少東', 'zh-CN': '四海票号少东', en: 'Four-Seas Remittance Scion' },
    role: { 'zh-TW': '快航押匯・商務副官', 'zh-CN': '快航押汇・商务副官', en: 'Express Bullion Factor' },
    quote: {
      'zh-TW': '「銀票要比潮水跑得快，哪裡行情起風，我們的船頭便指向哪裡。」',
      'zh-CN': '「银票要比潮水跑得快，哪里行情起风，我们的船头便指向哪里。」',
      en: '"Bank drafts must outrun the tide—wherever prices surge, our bow points first."',
    },
    perkLabel: {
      'zh-TW': '賣貨收益 +12%・航速 +10%',
      'zh-CN': '卖货收益 +12%・航速 +10%',
      en: '+12% Trade Sell Price · +10% Sailing Speed',
    },
    tradeSellBonus: 0.12,
    speedBonus: 0.1,
  },
  {
    id: 'qian_wanli',
    rarity: 'super',
    icon: '🪙',
    homePortId: 'jinding',
    kingdom: 'republic',
    cost: 520,
    unlockReq: {
      kind: 'quest_done',
      questId: 'q_silk_jinding',
      label: {
        'zh-TW': '完成委託《順天錦緞運銷金鼎》',
        'zh-CN': '完成委托《顺天锦缎运销金鼎》',
        en: 'Complete Quest "Shuntian Silk Bolts to Jinding"',
      },
    },
    name: { 'zh-TW': '錢萬里', 'zh-CN': '钱万里', en: 'Qian Wanli' },
    title: { 'zh-TW': '金鼎絲綢大班', 'zh-CN': '金鼎丝绸大班', en: 'Grand Silk Comprador of Jinding' },
    role: { 'zh-TW': '萬洋商盟理事・財運副官', 'zh-CN': '万洋商盟理事・财运副官', en: 'Myriad Sea Syndicate Director' },
    quote: {
      'zh-TW': '「能把順天錦緞準時送抵金鼎的船長，才配與我共執萬洋商印。」',
      'zh-CN': '「能把顺天锦缎准时送抵金鼎的船长，才配与我共执万洋商印。」',
      en: '"Only a captain who delivers Shuntian silk to Jinding on schedule deserves to share the syndicate seal."',
    },
    perkLabel: {
      'zh-TW': '賣貨收益 +20%・貨艙 +10',
      'zh-CN': '卖货收益 +20%・货舱 +10',
      en: '+20% Trade Sell Price · +10 Cargo Hold',
    },
    tradeSellBonus: 0.2,
    holdBonus: 10,
  },
  {
    id: 'jin_wuyou',
    rarity: 'legendary',
    icon: '👑',
    homePortId: 'jinding',
    kingdom: 'republic',
    cost: 880,
    unlockReq: {
      kind: 'total_invest',
      minLevels: 5,
      label: {
        'zh-TW': '四海港口累計投資達 5 級',
        'zh-CN': '四海港口累计投资达 5 级',
        en: 'Reach 5 Total Port Investment Levels',
      },
    },
    name: { 'zh-TW': '金無憂', 'zh-CN': '金无忧', en: 'Jin Wuyou' },
    title: { 'zh-TW': '錢能通神・萬洋大財閥', 'zh-CN': '钱能通神・万洋大财阀', en: 'Sovereign Magnate of the Golden Tripod' },
    role: { 'zh-TW': '商業共和元老・傳奇副官', 'zh-CN': '商业共和元老・传奇副官', en: 'Merchant Republic Arch-Consul' },
    quote: {
      'zh-TW': '「當四海五港皆有你的商號燈火，萬洋風浪也會為金鼎讓道！」',
      'zh-CN': '「当四海五港皆有你的商号灯火，万洋风浪也会为金鼎让道！」',
      en: '"When your guild lanterns glow across five harbors, even the gales of the Myriad Sea bow to Jinding!"',
    },
    perkLabel: {
      'zh-TW': '賣貨收益 +28%・貨艙 +14・打撈劫掠 +22%',
      'zh-CN': '卖货收益 +28%・货舱 +14・打捞劫掠 +22%',
      en: '+28% Trade Sell Price · +14 Cargo Hold · +22% Plunder',
    },
    tradeSellBonus: 0.28,
    holdBonus: 14,
    plunderBonus: 0.22,
  },

  // =========================================================================
  // 2. QINGZHOU CITY (青州城 · shuntian) — 1 Reg, 2 Rare, 1 Super, 1 Leg
  // =========================================================================
  {
    id: 'zhao_xiaohe',
    rarity: 'regular',
    icon: '🎯',
    homePortId: 'qingzhou',
    kingdom: 'shuntian',
    cost: 150,
    name: { 'zh-TW': '趙小河', 'zh-CN': '赵小河', en: 'Zhao Xiaohe' },
    title: { 'zh-TW': '青州水師砲手', 'zh-CN': '青州水师炮手', en: 'Qingzhou Fleet Gunner' },
    role: { 'zh-TW': '舷側測距・砲術見習', 'zh-CN': '舷侧测距・炮术见习', en: 'Broadside Rangefinder' },
    quote: {
      'zh-TW': '「順天火砲講究三點一線，浪高三尺照樣轟碎敵艦桅桿！」',
      'zh-CN': '「顺天火炮讲究三点一线，浪高三尺照样轰碎敌舰桅杆！」',
      en: '"Shuntian gunnery is all about rhythm—even in a three-foot swell we snap enemy masts clean!"',
    },
    perkLabel: {
      'zh-TW': '火砲傷害 +8%・裝填速度 +6%',
      'zh-CN': '火炮伤害 +8%・装填速度 +6%',
      en: '+8% Cannon Damage · +6% Reload Speed',
    },
    cannonDmgBonus: 0.08,
    reloadBonus: 0.06,
  },
  {
    id: 'shen_canglan',
    rarity: 'rare',
    icon: '⚔️',
    homePortId: 'qingzhou',
    kingdom: 'shuntian',
    cost: 320,
    name: {
      'zh-TW': '沈滄瀾',
      'zh-CN': '沈沧澜',
      en: 'Shen Canglan',
    },
    title: {
      'zh-TW': '順天定海校尉',
      'zh-CN': '顺天定海校尉',
      en: 'Shuntian Sea-Calming Commandant',
    },
    role: {
      'zh-TW': '水師砲術教頭・火砲副官',
      'zh-CN': '水师炮术教头・火炮副官',
      en: 'Imperial Gunnery Master',
    },
    quote: {
      'zh-TW': '「青州水師的齊射沒有第二輪機會——裝藥要快，砲口要穩！」',
      'zh-CN': '「青州水师的齐射没有第二轮机会——装药要快，炮口要稳！」',
      en: '"A Shuntian broadside leaves no second chance—load swift, sight true, and shatter the waves!"',
    },
    perkLabel: {
      'zh-TW': '火砲傷害 +14%・裝填速度 +12%',
      'zh-CN': '火炮伤害 +14%・装填速度 +12%',
      en: '+14% Cannon Damage · +12% Reload Speed',
    },
    cannonDmgBonus: 0.14,
    reloadBonus: 0.12,
  },
  {
    id: 'liu_qingfeng',
    rarity: 'rare',
    icon: '📜',
    homePortId: 'qingzhou',
    kingdom: 'shuntian',
    cost: 330,
    name: { 'zh-TW': '柳青鋒', 'zh-CN': '柳青锋', en: 'Liu Qingfeng' },
    title: { 'zh-TW': '青州鹽運押司', 'zh-CN': '青州盐运押司', en: 'Qingzhou Salt-Convoy Marshal' },
    role: { 'zh-TW': '官船護航・防禦副官', 'zh-CN': '官船护航・防御副官', en: 'Imperial Convoy Warden' },
    quote: {
      'zh-TW': '「福船隔艙密如蜂巢，有我在甲板調度，半滴海水也別想滲進底艙。」',
      'zh-CN': '「福船隔舱密如蜂巢，有我在甲板调度，半滴海水也别想渗进底舱。」',
      en: '"With watertight bulkheads under my command, not a drop of brine will breach the bilge."',
    },
    perkLabel: {
      'zh-TW': '減傷 +11%・搶修回復 +16%',
      'zh-CN': '减伤 +11%・抢修回复 +16%',
      en: '+11% Damage Reduction · +16% Brace Heal',
    },
    dmgReduction: 0.11,
    braceHealBonus: 0.16,
  },
  {
    id: 'lu_zhanbo',
    rarity: 'super',
    icon: '🔱',
    homePortId: 'qingzhou',
    kingdom: 'shuntian',
    cost: 540,
    unlockReq: {
      kind: 'quest_done',
      questId: 'q_salt_qingzhou',
      label: {
        'zh-TW': '完成委託《金鼎海鹽輸往青州》',
        'zh-CN': '完成委托《金鼎海盐输往青州》',
        en: 'Complete Quest "Jinding Sea Salt for Qingzhou"',
      },
    },
    name: { 'zh-TW': '陸斬波', 'zh-CN': '陆斩波', en: 'Lu Zhanbo' },
    title: { 'zh-TW': '順天鹽鐵提舉', 'zh-CN': '顺天盐铁提举', en: 'Shuntian Salt & Iron Commissioner' },
    role: { 'zh-TW': '巡海艦隊副督・重砲副官', 'zh-CN': '巡海舰队副督・重炮副官', en: 'Vice-Admiral of the Coastal Patrol' },
    quote: {
      'zh-TW': '「鹽運不斷，軍糧自足！今日起，順天重砲與你同航萬洋。」',
      'zh-CN': '「盐运不断，军粮自足！今日起，顺天重炮与你同航万洋。」',
      en: '"While the salt flows, our fleets never falter! From this day, Shuntian heavy ordnance sails with you."',
    },
    perkLabel: {
      'zh-TW': '火砲傷害 +19%・減傷 +15%',
      'zh-CN': '火炮伤害 +19%・减伤 +15%',
      en: '+19% Cannon Damage · +15% Damage Reduction',
    },
    cannonDmgBonus: 0.19,
    dmgReduction: 0.15,
  },
  {
    id: 'li_qinglian',
    rarity: 'legendary',
    icon: '⚡',
    homePortId: 'qingzhou',
    kingdom: 'shuntian',
    cost: 920,
    unlockReq: {
      kind: 'story_done',
      storyId: 'shushan_blade',
      label: {
        'zh-TW': '完成主線《劍潮鳴淵・蜀山問劍錄》',
        'zh-CN': '完成主线《剑潮鸣渊・蜀山问剑录》',
        en: 'Complete Story "Chronicle of Singing Blades — Mount Shu"',
      },
    },
    name: { 'zh-TW': '李青蓮', 'zh-CN': '李青莲', en: 'Li Qinglian' },
    title: { 'zh-TW': '蜀山劍海大長老', 'zh-CN': '蜀山剑海大长老', en: 'Grand Sword-Elder of Mount Shu' },
    role: { 'zh-TW': '御劍破浪・傳奇劍尊', 'zh-CN': '御剑破浪・传奇剑尊', en: 'Legendary Sword-Sea Sovereign' },
    quote: {
      'zh-TW': '「既已問劍蜀山，便隨我以雷劍斬裂東海狂濤，令諸妖聞風喪膽！」',
      'zh-CN': '「既已问剑蜀山，便随我以雷剑斩裂东海狂涛，令诸妖闻风丧胆！」',
      en: '"You have answered Mount Shu’s trial—now let thunder-forged blades cleave the Eastern Sea!"',
    },
    perkLabel: {
      'zh-TW': '火砲傷害 +26%・絕學冷卻 -26%・對妖首領傷害 +22%',
      'zh-CN': '火炮伤害 +26%・绝学冷却 -26%・对妖首领伤害 +22%',
      en: '+26% Cannon Damage · -26% Skill CD · +22% Boss/Demon Dmg',
    },
    cannonDmgBonus: 0.26,
    skillCdBonus: 0.26,
    bossDmgBonus: 0.22,
  },

  // =========================================================================
  // 3. TSUKIKYO (月京 · moonrise) — 1 Reg, 2 Rare, 1 Super, 1 Leg
  // =========================================================================
  {
    id: 'satou_haru',
    rarity: 'regular',
    icon: '🎐',
    homePortId: 'tsukikyo',
    kingdom: 'moonrise',
    cost: 150,
    name: { 'zh-TW': '佐藤春', 'zh-CN': '佐藤春', en: 'Sato Haru' },
    title: { 'zh-TW': '櫻港測風手', 'zh-CN': '樱港测风手', en: 'Sakura-Harbor Windwatcher' },
    role: { 'zh-TW': '風帆調校・航海見習', 'zh-CN': '风帆调校・航海见习', en: 'Apprentice Sail Trimmer' },
    quote: {
      'zh-TW': '「聽見風鈴急響了嗎？那是順風將至的暗號，快滿帆！」',
      'zh-CN': '「听见风铃急响了吗？那是顺风将至的暗号，快满帆！」',
      en: '"Hear the windchime quicken? A tailwind is rolling in—spread full canvas!"',
    },
    perkLabel: {
      'zh-TW': '航速 +9%',
      'zh-CN': '航速 +9%',
      en: '+9% Sailing Speed',
    },
    speedBonus: 0.09,
  },
  {
    id: 'kuroda_ren',
    rarity: 'rare',
    icon: '🌸',
    homePortId: 'tsukikyo',
    kingdom: 'moonrise',
    cost: 340,
    name: {
      'zh-TW': '黑田蓮',
      'zh-CN': '黑田莲',
      en: 'Kuroda Ren',
    },
    title: {
      'zh-TW': '月出疾風航海士',
      'zh-CN': '月出疾风航海士',
      en: 'Moonrise Gale Navigator',
    },
    role: {
      'zh-TW': '星圖掌舵使・疾風副官',
      'zh-CN': '星图掌舵使・疾风副官',
      en: 'Star-Chart Helmsman',
    },
    quote: {
      'zh-TW': '「月京海風自有節律，順櫻潮而行，連暴雷也追不上我們的船尾。」',
      'zh-CN': '「月京海风自有节律，顺樱潮而行，连暴雷也追不上我们的船尾。」',
      en: '"Tsukikyo’s gales follow a hidden cadence—ride the sakura current, and not even thunder can catch our wake."',
    },
    perkLabel: {
      'zh-TW': '全艦航速 +14%',
      'zh-CN': '全舰航速 +14%',
      en: '+14% Sailing Speed',
    },
    speedBonus: 0.14,
  },
  {
    id: 'tachibana_kaede',
    rarity: 'rare',
    icon: '🍶',
    homePortId: 'tsukikyo',
    kingdom: 'moonrise',
    cost: 330,
    name: { 'zh-TW': '橘楓', 'zh-CN': '橘枫', en: 'Tachibana Kaede' },
    title: { 'zh-TW': '花霞釀坊女當家', 'zh-CN': '花霞酿坊女当家', en: 'Mistress of Hanakasumi Brewery' },
    role: { 'zh-TW': '特產商道・絕學輔助', 'zh-CN': '特产商道・绝学辅助', en: 'Artisan Vintner & Tactician' },
    quote: {
      'zh-TW': '「花霞秘釀不只價抵黃金，飲下一盞更能令武人真氣翻湧不息。」',
      'zh-CN': '「花霞秘酿不只价抵黄金，饮下一盏更能令武人真气翻涌不息。」',
      en: '"Hanakasumi sake is worth more than gold—a single cup rekindles a warrior’s qi."',
    },
    perkLabel: {
      'zh-TW': '賣貨收益 +13%・絕學冷卻 -12%',
      'zh-CN': '卖货收益 +13%・绝学冷却 -12%',
      en: '+13% Trade Sell Price · -12% Skill Cooldown',
    },
    tradeSellBonus: 0.13,
    skillCdBonus: 0.12,
  },
  {
    id: 'minamoto_hayate',
    rarity: 'super',
    icon: '🌙',
    homePortId: 'tsukikyo',
    kingdom: 'moonrise',
    cost: 560,
    unlockReq: {
      kind: 'kingdom_rep',
      kingdom: 'moonrise',
      minRep: 60,
      label: {
        'zh-TW': '月出帝國聲望達 60',
        'zh-CN': '月出帝国声望达 60',
        en: 'Reach 60 Moonrise Empire Reputation',
      },
    },
    name: { 'zh-TW': '源疾風', 'zh-CN': '源疾风', en: 'Minamoto Hayate' },
    title: { 'zh-TW': '月出御前巡海將', 'zh-CN': '月出御前巡海将', en: 'Imperial Moonrise Vanguard' },
    role: { 'zh-TW': '疾風突擊・砲航副官', 'zh-CN': '疾风突击・炮航副官', en: 'Swift-Strike Fleet Commander' },
    quote: {
      'zh-TW': '「得月京朝廷信重者，當配最快的帆與最準的連珠砲！」',
      'zh-CN': '「得月京朝廷信重者，当配最快的帆与最准的连珠炮！」',
      en: '"One trusted by Tsukikyo’s court deserves the swiftest sails and sharpest salvos!"',
    },
    perkLabel: {
      'zh-TW': '航速 +18%・裝填速度 +17%',
      'zh-CN': '航速 +18%・装填速度 +17%',
      en: '+18% Sailing Speed · +17% Reload Speed',
    },
    speedBonus: 0.18,
    reloadBonus: 0.17,
  },
  {
    id: 'kagetsu_yukihime',
    rarity: 'legendary',
    icon: '🌑',
    homePortId: 'tsukikyo',
    kingdom: 'moonrise',
    cost: 950,
    unlockReq: {
      kind: 'story_done',
      storyId: 'moonrise_truth',
      label: {
        'zh-TW': '完成主線《月下真相・影月密卷》',
        'zh-CN': '完成主线《月下真相・影月密卷》',
        en: 'Complete Story "Truth Beneath the Moon — Kagemoon Scroll"',
      },
    },
    name: { 'zh-TW': '影月雪姬', 'zh-CN': '影月雪姬', en: 'Kagetsu Yukihime' },
    title: { 'zh-TW': '影月流宗主・月蝕之影', 'zh-CN': '影月流宗主・月蚀之影', en: 'Grandmaster of the Kagemoon School' },
    role: { 'zh-TW': '月下秘斬・傳奇劍姬', 'zh-CN': '月下秘斩・传奇剑姬', en: 'Legendary Eclipse Blade' },
    quote: {
      'zh-TW': '「既已揭開影月密卷之秘，此刃便為你斬斷萬洋一切虛妄。」',
      'zh-CN': '「既已揭开影月密卷之秘，此刃便为你斩断万洋一切虚妄。」',
      en: '"Having uncovered the Kagemoon Scroll’s truth, my blade shall cleave every shadow on the sea for you."',
    },
    perkLabel: {
      'zh-TW': '航速 +24%・絕學冷卻 -30%・裝填速度 +22%',
      'zh-CN': '航速 +24%・绝学冷却 -30%・装填速度 +22%',
      en: '+24% Speed · -30% Skill CD · +22% Reload Speed',
    },
    speedBonus: 0.24,
    skillCdBonus: 0.3,
    reloadBonus: 0.22,
  },

  // =========================================================================
  // 4. CHUNYU CITY (春雨城 · changfeng) — 1 Reg, 2 Rare, 1 Super, 1 Leg
  // =========================================================================
  {
    id: 'chen_mujiang',
    rarity: 'regular',
    icon: '🪵',
    homePortId: 'chunyu',
    kingdom: 'changfeng',
    cost: 160,
    name: { 'zh-TW': '陳木匠', 'zh-CN': '陈木匠', en: 'Chen Mujiang' },
    title: { 'zh-TW': '春雨船塢修補匠', 'zh-CN': '春雨船坞修补匠', en: 'Chunyu Dockyard Shipwright' },
    role: { 'zh-TW': '緊急堵漏・修船見習', 'zh-CN': '紧急堵漏・修船见习', en: 'Damage-Control Carpenter' },
    quote: {
      'zh-TW': '「只要桐油與杉木夠多，砲眼再大我也能一炷香補平！」',
      'zh-CN': '「只要桐油与杉木够多，炮眼再大我也能一炷香补平！」',
      en: '"Give me tung oil and cedar planks, and I’ll patch any cannon hole before the incense burns down!"',
    },
    perkLabel: {
      'zh-TW': '搶修回復 +12%・減傷 +6%',
      'zh-CN': '抢修回复 +12%・减伤 +6%',
      en: '+12% Brace Heal · +6% Damage Reduction',
    },
    braceHealBonus: 0.12,
    dmgReduction: 0.06,
  },
  {
    id: 'su_wanqing',
    rarity: 'rare',
    icon: '🔧',
    homePortId: 'chunyu',
    kingdom: 'changfeng',
    cost: 360,
    name: {
      'zh-TW': '蘇婉清',
      'zh-CN': '苏婉清',
      en: 'Su Wanqing',
    },
    title: {
      'zh-TW': '春雨火器巧匠',
      'zh-CN': '春雨火器巧匠',
      en: 'Chunyu Artificer Engineer',
    },
    role: {
      'zh-TW': '機關損管大師・工造副官',
      'zh-CN': '机关损管大师・工造副官',
      en: 'Chief Ordnance & Repair Artificer',
    },
    quote: {
      'zh-TW': '「春雨兵工的齒輪從不卡殼，門派絕學與船艙搶修皆交給我調校！」',
      'zh-CN': '「春雨兵工的齿轮从不卡壳，门派绝学与船舱抢修皆交给我调校！」',
      en: '"Chunyu clockwork never jams—leave both sect-art tuning and emergency hull repairs to me!"',
    },
    perkLabel: {
      'zh-TW': '絕學冷卻 -18%・搶修回復 +25%',
      'zh-CN': '绝学冷却 -18%・抢修回复 +25%',
      en: '-18% Sect Skill Cooldown · +25% Brace Heal',
    },
    skillCdBonus: 0.18,
    braceHealBonus: 0.25,
  },
  {
    id: 'he_qiaoshou',
    rarity: 'rare',
    icon: '⚙️',
    homePortId: 'chunyu',
    kingdom: 'changfeng',
    cost: 350,
    name: { 'zh-TW': '何巧手', 'zh-CN': '何巧手', en: 'He Qiaoshou' },
    title: { 'zh-TW': '天工閣連發師', 'zh-CN': '天工阁连发师', en: 'Tiangong Repeater Wright' },
    role: { 'zh-TW': '快裝砲架・火器副官', 'zh-CN': '快装炮架・火器副官', en: 'Rapid-Breech Gunsmith' },
    quote: {
      'zh-TW': '「改良過的齒輪退膛架，能讓每一門重砲少花兩息裝填！」',
      'zh-CN': '「改良过的齿轮退膛架，能让每一门重炮少花两息装填！」',
      en: '"My geared recoil carriages shave precious heartbeats off every broadside reload!"',
    },
    perkLabel: {
      'zh-TW': '裝填速度 +15%・火砲傷害 +11%',
      'zh-CN': '装填速度 +15%・火炮伤害 +11%',
      en: '+15% Reload Speed · +11% Cannon Damage',
    },
    reloadBonus: 0.15,
    cannonDmgBonus: 0.11,
  },
  {
    id: 'gongshu_mo',
    rarity: 'super',
    icon: '🛠️',
    homePortId: 'chunyu',
    kingdom: 'changfeng',
    cost: 550,
    unlockReq: {
      kind: 'quest_done',
      questId: 'q_sake_chunyu',
      label: {
        'zh-TW': '完成委託《花霞秘釀南下春雨》',
        'zh-CN': '完成委托《花霞秘酿南下春雨》',
        en: 'Complete Quest "Hanakasumi Sake South to Chunyu"',
      },
    },
    name: { 'zh-TW': '公輸墨', 'zh-CN': '公输墨', en: 'Gongshu Mo' },
    title: { 'zh-TW': '長峰軍工總監', 'zh-CN': '长峰军工总监', en: 'Changfeng Chief Ordnance Director' },
    role: { 'zh-TW': '天工機關總師・工造名將', 'zh-CN': '天工机关总师・工造名将', en: 'Grand Master of Tiangong Works' },
    quote: {
      'zh-TW': '「好酒配奇巧！飲完這壇花霞釀，我便替你的旗艦裝上天工秘軸！」',
      'zh-CN': '「好酒配奇巧！饮完这坛花霞酿，我便替你的旗舰装上天工秘轴！」',
      en: '"Fine sake fuels fine engineering! After this jar of Hanakasumi, I’ll refit your flagship with Tiangong drives!"',
    },
    perkLabel: {
      'zh-TW': '裝填速度 +20%・絕學冷卻 -20%',
      'zh-CN': '装填速度 +20%・绝学冷却 -20%',
      en: '+20% Reload Speed · -20% Skill Cooldown',
    },
    reloadBonus: 0.2,
    skillCdBonus: 0.2,
  },
  {
    id: 'zhuge_tianji',
    rarity: 'legendary',
    icon: '🧭',
    homePortId: 'chunyu',
    kingdom: 'changfeng',
    cost: 900,
    unlockReq: {
      kind: 'wonders_min',
      count: 4,
      label: {
        'zh-TW': '探索發現至少 4 座萬洋奇觀',
        'zh-CN': '探索发现至少 4 座万洋奇观',
        en: 'Discover at least 4 Sea Wonders',
      },
    },
    name: { 'zh-TW': '諸葛天機', 'zh-CN': '诸葛天机', en: 'Zhuge Tianji' },
    title: { 'zh-TW': '奇門遁甲・萬洋星象師', 'zh-CN': '奇门遁甲・万洋星象师', en: 'Qimen Stargazer of the Myriad Sea' },
    role: { 'zh-TW': '奇門風陣・傳奇軍師', 'zh-CN': '奇门风阵・传奇军师', en: 'Legendary Qimen Strategist' },
    quote: {
      'zh-TW': '「四海奇觀星位已全數歸盤，風向、潮汐、砲火皆在吾掌中推演！」',
      'zh-CN': '「四海奇观星位已全数归盘，风向、潮汐、炮火皆在吾掌中推演！」',
      en: '"Four Sea Wonders aligned upon my astrolabe—wind, tide, and cannon fire now obey my calculations!"',
    },
    perkLabel: {
      'zh-TW': '航速 +22%・絕學冷卻 -28%・搶修回復 +30%',
      'zh-CN': '航速 +22%・绝学冷却 -28%・抢修回复 +30%',
      en: '+22% Speed · -28% Skill CD · +30% Brace Heal',
    },
    speedBonus: 0.22,
    skillCdBonus: 0.28,
    braceHealBonus: 0.3,
  },

  // =========================================================================
  // 5. JINGBEI FORTRESS PORT (靖北港 · coalition) — 1 Reg, 2 Rare, 1 Super, 1 Leg
  // =========================================================================
  {
    id: 'han_shizhong',
    rarity: 'regular',
    icon: '❄️',
    homePortId: 'jingbei',
    kingdom: 'coalition',
    cost: 170,
    name: { 'zh-TW': '韓守忠', 'zh-CN': '韩守忠', en: 'Han Shouzhong' },
    title: { 'zh-TW': '靖北冰哨守兵', 'zh-CN': '靖北冰哨守兵', en: 'Jingbei Frost-Watch Sentinel' },
    role: { 'zh-TW': '寒海瞭望・抗妖見習', 'zh-CN': '寒海瞭望・抗妖见习', en: 'Northern Lookout' },
    quote: {
      'zh-TW': '「北溟寒霧裡妖火一閃，我便能搶先報出妖艦的方位！」',
      'zh-CN': '「北溟寒雾里妖火一闪，我便能抢先报出妖舰的方位！」',
      en: '"The instant demon-fire flickers in the boreal mist, I’ll call out their bearing!"',
    },
    perkLabel: {
      'zh-TW': '對妖艦與首領傷害 +10%・減傷 +6%',
      'zh-CN': '对妖舰与首领伤害 +10%・减伤 +6%',
      en: '+10% Boss & Demon Damage · +6% Damage Reduction',
    },
    bossDmgBonus: 0.1,
    dmgReduction: 0.06,
  },
  {
    id: 'tie_xuanming',
    rarity: 'rare',
    icon: '🛡️',
    homePortId: 'jingbei',
    kingdom: 'coalition',
    cost: 420,
    name: {
      'zh-TW': '鐵玄冥',
      'zh-CN': '铁玄冥',
      en: 'Tie Xuanming',
    },
    title: {
      'zh-TW': '靖北破冰先鋒',
      'zh-CN': '靖北破冰先锋',
      en: 'Jingbei Icebreaker Vanguard',
    },
    role: {
      'zh-TW': '鎮妖鐵壁將軍・抗妖副官',
      'zh-CN': '镇妖铁壁将军・抗妖副官',
      en: 'Anti-Demon Bastion Commander',
    },
    quote: {
      'zh-TW': '「北溟寒妖縱使遮天蔽日，撞上靖北玄鐵盾艦也只能碎成冰渣！」',
      'zh-CN': '「北溟寒妖纵使遮天蔽日，撞上靖北玄铁盾舰也只能碎成冰渣！」',
      en: '"Though northern fiends darken the frost horizon, they will shatter like ice against Jingbei iron!"',
    },
    perkLabel: {
      'zh-TW': '對妖艦與首領傷害 +25%・減傷 +12%',
      'zh-CN': '对妖舰与首领伤害 +25%・减伤 +12%',
      en: '+25% Boss & Demon Damage · +12% Damage Reduction',
    },
    bossDmgBonus: 0.25,
    dmgReduction: 0.12,
  },
  {
    id: 'wei_binghe',
    rarity: 'rare',
    icon: '🧊',
    homePortId: 'jingbei',
    kingdom: 'coalition',
    cost: 370,
    name: { 'zh-TW': '魏冰河', 'zh-CN': '魏冰河', en: 'Wei Binghe' },
    title: { 'zh-TW': '玄鐵醫官校尉', 'zh-CN': '玄铁医官校尉', en: 'Black-Iron Field Surgeon' },
    role: { 'zh-TW': '寒海損管・防禦副官', 'zh-CN': '寒海损管・防御副官', en: 'Coalition Hull & Crew Warden' },
    quote: {
      'zh-TW': '「在北溟打仗，活下來的人才能帶走妖核——船板和兄弟我一個都不丟！」',
      'zh-CN': '「在北溟打仗，活下来的人才能带走妖核——船板和兄弟我一个都不丢！」',
      en: '"In the Boreal Sea, survivors claim the Demon Cores—I lose neither planks nor crew!"',
    },
    perkLabel: {
      'zh-TW': '減傷 +13%・搶修回復 +20%',
      'zh-CN': '减伤 +13%・抢修回复 +20%',
      en: '+13% Damage Reduction · +20% Brace Heal',
    },
    dmgReduction: 0.13,
    braceHealBonus: 0.2,
  },
  {
    id: 'meng_pojun',
    rarity: 'super',
    icon: '🔨',
    homePortId: 'jingbei',
    kingdom: 'coalition',
    cost: 580,
    unlockReq: {
      kind: 'quest_done',
      questId: 'q_iron_jingbei',
      label: {
        'zh-TW': '完成委託《釜山玄鐵馳援靖北》',
        'zh-CN': '完成委托《釜山玄铁驰援靖北》',
        en: 'Complete Quest "Fushan Black Iron for Jingbei Fortress"',
      },
    },
    name: { 'zh-TW': '蒙破軍', 'zh-CN': '蒙破军', en: 'Meng Pojun' },
    title: { 'zh-TW': '釜山玄鐵鑄甲督', 'zh-CN': '釜山玄铁铸甲督', en: 'Fushan Black-Iron Armor Provost' },
    role: { 'zh-TW': '四國聯防重甲・鐵壁名將', 'zh-CN': '四国联防重甲・铁壁名将', en: 'Coalition Siege Bastion Master' },
    quote: {
      'zh-TW': '「多謝你的釜山玄鐵！這層新鑄的鎮妖鋼板，足令敵砲盡數彈開！」',
      'zh-CN': '「多谢你的釜山玄铁！这层新铸的镇妖钢板，足令敌炮尽数弹开！」',
      en: '"Thanks to your Fushan black iron, these freshly forged plates will deflect every demon salvo!"',
    },
    perkLabel: {
      'zh-TW': '減傷 +18%・對妖艦與首領傷害 +22%',
      'zh-CN': '减伤 +18%・对妖舰与首领伤害 +22%',
      en: '+18% Damage Reduction · +22% Boss & Demon Damage',
    },
    dmgReduction: 0.18,
    bossDmgBonus: 0.22,
  },
  {
    id: 'yue_zhenbei',
    rarity: 'legendary',
    icon: '🐉',
    homePortId: 'jingbei',
    kingdom: 'coalition',
    cost: 980,
    unlockReq: {
      kind: 'story_done',
      storyId: 'jingbei_oath',
      label: {
        'zh-TW': '完成主線《靖北盟約・寒溟鎮妖記》',
        'zh-CN': '完成主线《靖北盟约・寒溟镇妖记》',
        en: 'Complete Story "The Jingbei Oath — Northern Demon Watch"',
      },
    },
    name: { 'zh-TW': '岳鎮北', 'zh-CN': '岳镇北', en: 'Yue Zhenbei' },
    title: { 'zh-TW': '靖北四國聯防大元帥', 'zh-CN': '靖北四国联防大元帅', en: 'Grand Marshal of the Jingbei Coalition' },
    role: { 'zh-TW': '鎮海斬妖・傳奇統帥', 'zh-CN': '镇海斩妖・传奇统帅', en: 'Legendary Northern Demon-Slayer' },
    quote: {
      'zh-TW': '「四國盟誓未寒，寒溟妖王豈敢南犯！隨本帥升旗，踏平北溟妖巢！」',
      'zh-CN': '「四国盟誓未寒，寒溟妖王岂敢南犯！随本帅升旗，踏平北溟妖巢！」',
      en: '"The Four Kingdoms’ oath still burns—hoist my banner and crush the Boreal Demon fleet!"',
    },
    perkLabel: {
      'zh-TW': '對妖艦與首領傷害 +32%・減傷 +22%・火砲傷害 +20%',
      'zh-CN': '对妖舰与首领伤害 +32%・减伤 +22%・火炮伤害 +20%',
      en: '+32% Boss/Demon Dmg · +22% Dmg Reduction · +20% Cannon Dmg',
    },
    bossDmgBonus: 0.32,
    dmgReduction: 0.22,
    cannonDmgBonus: 0.2,
  },

  // =========================================================================
  // 6. BLACKTIDE HAVEN (黑潮之港 · outlaw) — 1 Reg, 2 Rare, 1 Super, 1 Leg
  // =========================================================================
  {
    id: 'a_gou_plunder',
    rarity: 'regular',
    icon: '🪝',
    homePortId: 'blacktide',
    kingdom: 'outlaw',
    cost: 145,
    name: { 'zh-TW': '鐵鉤阿狗', 'zh-CN': '铁钩阿狗', en: 'Iron-Hook Agou' },
    title: { 'zh-TW': '黑潮撈寶小卒', 'zh-CN': '黑潮捞宝小卒', en: 'Blacktide Salvage Hand' },
    role: { 'zh-TW': '暗艙搜刮・見習海盜', 'zh-CN': '暗舱搜刮・见习海盗', en: 'Wreckage Scavenger' },
    quote: {
      'zh-TW': '「別急著走，沉船底艙還有兩袋銀錠，讓我一鉤撈上來！」',
      'zh-CN': '「别急着走，沉船底舱还有两袋银锭，让我一钩捞上来！」',
      en: '"Hold the helm! There’s still two sacks of silver in that wreck—let my hook grab ’em!"',
    },
    perkLabel: {
      'zh-TW': '打撈與劫掠銀兩 +10%・航速 +6%',
      'zh-CN': '打捞与劫掠银两 +10%・航速 +6%',
      en: '+10% Plunder Silver · +6% Sailing Speed',
    },
    plunderBonus: 0.1,
    speedBonus: 0.06,
  },
  {
    id: 'hong_shaniang',
    rarity: 'rare',
    icon: '🏴‍☠️',
    homePortId: 'blacktide',
    kingdom: 'outlaw',
    cost: 400,
    name: {
      'zh-TW': '紅砂娘',
      'zh-CN': '红砂娘',
      en: 'Hong Shaniang',
    },
    title: {
      'zh-TW': '黑潮雙刀女梟',
      'zh-CN': '黑潮双刀女枭',
      en: 'Twin-Blade Corsairess of Blacktide',
    },
    role: {
      'zh-TW': '劫掠急先鋒・海盜副官',
      'zh-CN': '劫掠急先锋・海盗副官',
      en: 'Corsair Plunder Captain',
    },
    quote: {
      'zh-TW': '「黑潮的規矩很簡單——跑得比官船快，撈得比龍王多！」',
      'zh-CN': '「黑潮的规矩很简单——跑得比官船快，捞得比龙王多！」',
      en: '"Blacktide’s code is simple—outsail the imperial cutters, and haul more treasure than the Dragon King!"',
    },
    perkLabel: {
      'zh-TW': '打撈與劫掠銀兩 +30%・航速 +10%',
      'zh-CN': '打捞与劫掠银两 +30%・航速 +10%',
      en: '+30% Plunder & Salvage Silver · +10% Speed',
    },
    plunderBonus: 0.3,
    speedBonus: 0.1,
  },
  {
    id: 'du_duyan',
    rarity: 'rare',
    icon: '💣',
    homePortId: 'blacktide',
    kingdom: 'outlaw',
    cost: 360,
    name: { 'zh-TW': '杜獨眼', 'zh-CN': '杜独眼', en: 'One-Eye Du' },
    title: { 'zh-TW': '黑潮烈火砲長', 'zh-CN': '黑潮烈火炮长', en: 'Blacktide Powder-Keg Master' },
    role: { 'zh-TW': '鏈彈火攻・海盜砲官', 'zh-CN': '链弹火攻・海盗炮官', en: 'Corsair Fire-Shot Gunner' },
    quote: {
      'zh-TW': '「加倍火藥、雙倍威勢！管他是商船還是妖艦，先吃我一輪黑火齊射！」',
      'zh-CN': '「加倍火药、双倍威势！管他是商船还是妖舰，先吃我一轮黑火齐射！」',
      en: '"Double powder, double thunder! Merchant or demon, let ’em taste a Blacktide broadside!"',
    },
    perkLabel: {
      'zh-TW': '火砲傷害 +15%・打撈劫掠 +16%',
      'zh-CN': '火炮伤害 +15%・打捞劫掠 +16%',
      en: '+15% Cannon Damage · +16% Plunder Silver',
    },
    cannonDmgBonus: 0.15,
    plunderBonus: 0.16,
  },
  {
    id: 'yan_jiuyou',
    rarity: 'super',
    icon: '🗡️',
    homePortId: 'blacktide',
    kingdom: 'outlaw',
    cost: 590,
    unlockReq: {
      kind: 'quest_done',
      questId: 'q_pirate_hunt',
      label: {
        'zh-TW': '完成委託《清剿黑潮劫掠船》',
        'zh-CN': '完成委托《清剿黑潮劫掠船》',
        en: 'Complete Quest "Cull the Blacktide Raiders"',
      },
    },
    name: { 'zh-TW': '閻九幽', 'zh-CN': '阎九幽', en: 'Yan Jiuyou' },
    title: { 'zh-TW': '斷魂水道黑旗督', 'zh-CN': '断魂水道黑旗督', en: 'Black-Flag Reaver of Soulbreak Strait' },
    role: { 'zh-TW': '以暴制暴・強襲名將', 'zh-CN': '以暴制暴・强袭名将', en: 'Renegade Corsair Tactician' },
    quote: {
      'zh-TW': '「黑潮只服強者！能親手清剿劫掠艦隊的狠角色，我閻九幽甘願效勞！」',
      'zh-CN': '「黑潮只服强者！能亲手清剿劫掠舰队的狠角色，我阎九幽甘愿效劳！」',
      en: '"Blacktide respects only strength! Anyone fierce enough to smash our raiders earns my blade!"',
    },
    perkLabel: {
      'zh-TW': '火砲傷害 +20%・打撈劫掠 +26%',
      'zh-CN': '火炮伤害 +20%・打捞劫掠 +26%',
      en: '+20% Cannon Damage · +26% Plunder Silver',
    },
    cannonDmgBonus: 0.2,
    plunderBonus: 0.26,
  },
  {
    id: 'xiao_canglang',
    rarity: 'legendary',
    icon: '☠️',
    homePortId: 'blacktide',
    kingdom: 'outlaw',
    cost: 960,
    unlockReq: {
      kind: 'story_done',
      storyId: 'blacktide_ledger',
      label: {
        'zh-TW': '完成主線《黑潮暗約・千金奇謀》',
        'zh-CN': '完成主线《黑潮暗约・千金奇谋》',
        en: 'Complete Story "The Blacktide Ledger — Sovereign Gambit"',
      },
    },
    name: { 'zh-TW': '蕭蒼狼', 'zh-CN': '萧苍狼', en: 'Xiao Canglang' },
    title: { 'zh-TW': '萬洋海盜王盟・黑潮狼主', 'zh-CN': '万洋海盗王盟・黑潮狼主', en: 'Wolf-Lord of the Pirate Kings League' },
    role: { 'zh-TW': '黑潮霸主・傳奇梟雄', 'zh-CN': '黑潮霸主・传奇枭雄', en: 'Legendary Corsair Sovereign' },
    quote: {
      'zh-TW': '「既然你連黑潮暗帳都敢翻開，那萬洋七海的財寶便歸我們兩人平分！」',
      'zh-CN': '「既然你连黑潮暗账都敢翻开，那万洋七海的财宝便归我们两人平分！」',
      en: '"Since you dared open the Blacktide Ledger, the riches of all seven seas are ours to split!"',
    },
    perkLabel: {
      'zh-TW': '打撈劫掠 +32%・火砲傷害 +24%・航速 +20%',
      'zh-CN': '打捞劫掠 +32%・火炮伤害 +24%・航速 +20%',
      en: '+32% Plunder Silver · +24% Cannon Dmg · +20% Speed',
    },
    plunderBonus: 0.32,
    cannonDmgBonus: 0.24,
    speedBonus: 0.2,
  },

  // =========================================================================
  // 7. LONGBEI CITY (龍北城 · shuntian) — 2 Reg, 2 Rare, 1 Super, 0 Leg
  // =========================================================================
  {
    id: 'sun_erlang',
    rarity: 'regular',
    icon: '⚓',
    homePortId: 'longbei',
    kingdom: 'shuntian',
    cost: 135,
    name: { 'zh-TW': '孫二郎', 'zh-CN': '孙二郎', en: 'Sun Erlang' },
    title: { 'zh-TW': '龍北港引水員', 'zh-CN': '龙北港引水员', en: 'Longbei Harbor Pilot' },
    role: { 'zh-TW': '暗礁領航・見習舵手', 'zh-CN': '暗礁领航・见习舵手', en: 'Coastal Reef Pilot' },
    quote: {
      'zh-TW': '「龍北外海每道暗流我都閉著眼認得，保準一路平順！」',
      'zh-CN': '「龙北外海每道暗流我都闭着眼认得，保准一路平顺！」',
      en: '"I know every undertow off Longbei blindfolded—smooth sailing guaranteed!"',
    },
    perkLabel: {
      'zh-TW': '航速 +8%・貨艙 +3',
      'zh-CN': '航速 +8%・货舱 +3',
      en: '+8% Sailing Speed · +3 Cargo Hold',
    },
    speedBonus: 0.08,
    holdBonus: 3,
  },
  {
    id: 'gu_tiedan',
    rarity: 'regular',
    icon: '🛡️',
    homePortId: 'longbei',
    kingdom: 'shuntian',
    cost: 165,
    name: { 'zh-TW': '顧鐵膽', 'zh-CN': '顾铁胆', en: 'Gu Tiedan' },
    title: { 'zh-TW': '龍北城防甲士', 'zh-CN': '龙北城防甲士', en: 'Longbei Rampart Guard' },
    role: { 'zh-TW': '舷牆盾手・防禦見習', 'zh-CN': '舷墙盾手・防御见习', en: 'Bulwark Shieldman' },
    quote: {
      'zh-TW': '「砲彈飛來莫慌，舉盾護住龍骨，咱們順天兵從不退後半步！」',
      'zh-CN': '「炮弹飞来莫慌，举盾护住龙骨，咱们顺天兵从不退后半步！」',
      en: '"Hold steady when iron flies—shield the keel and never yield half a pace!"',
    },
    perkLabel: {
      'zh-TW': '減傷 +8%',
      'zh-CN': '减伤 +8%',
      en: '+8% Damage Reduction',
    },
    dmgReduction: 0.08,
  },
  {
    id: 'fang_jinghai',
    rarity: 'rare',
    icon: '🏯',
    homePortId: 'longbei',
    kingdom: 'shuntian',
    cost: 340,
    name: { 'zh-TW': '方靜海', 'zh-CN': '方静海', en: 'Fang Jinghai' },
    title: { 'zh-TW': '龍北水師參軍', 'zh-CN': '龙北水师参军', en: 'Longbei Naval Aide-de-Camp' },
    role: { 'zh-TW': '艦隊統籌・全能副官', 'zh-CN': '舰队统筹・全能副官', en: 'Fleet Logistics Officer' },
    quote: {
      'zh-TW': '「北疆軍需與火砲調度皆有章法，井然有序方能百戰不殆。」',
      'zh-CN': '「北疆军需与火炮调度皆有章法，井然有序方能百战不殆。」',
      en: '"Orderly supply and disciplined broadsides win every campaign on the northern frontier."',
    },
    perkLabel: {
      'zh-TW': '貨艙 +7・裝填速度 +12%',
      'zh-CN': '货舱 +7・装填速度 +12%',
      en: '+7 Cargo Hold · +12% Reload Speed',
    },
    holdBonus: 7,
    reloadBonus: 0.12,
  },
  {
    id: 'tang_xinghe',
    rarity: 'rare',
    icon: '🔥',
    homePortId: 'longbei',
    kingdom: 'shuntian',
    cost: 380,
    name: { 'zh-TW': '唐星河', 'zh-CN': '唐星河', en: 'Tang Xinghe' },
    title: { 'zh-TW': '龍北鎮妖校尉', 'zh-CN': '龙北镇妖校尉', en: 'Longbei Demon-Watch Captain' },
    role: { 'zh-TW': '破妖火砲・前線副官', 'zh-CN': '破妖火炮・前线副官', en: 'Frontline Anti-Demon Gunner' },
    quote: {
      'zh-TW': '「北溟妖艦的寒甲最怕灼熱火彈，看我一輪齊射燒穿妖霧！」',
      'zh-CN': '「北溟妖舰的寒甲最怕灼热火弹，看我一轮齐射烧穿妖雾！」',
      en: '"Boreal demon hulls dread incandescent shot—watch one salvo burn right through their frost!"',
    },
    perkLabel: {
      'zh-TW': '對妖艦與首領傷害 +16%・火砲傷害 +12%',
      'zh-CN': '对妖舰与首领伤害 +16%・火炮伤害 +12%',
      en: '+16% Boss & Demon Dmg · +12% Cannon Dmg',
    },
    bossDmgBonus: 0.16,
    cannonDmgBonus: 0.12,
  },
  {
    id: 'di_longxiang',
    rarity: 'super',
    icon: '🦁',
    homePortId: 'longbei',
    kingdom: 'shuntian',
    cost: 610,
    unlockReq: {
      kind: 'quest_done',
      questId: 'q_demon_hunt',
      label: {
        'zh-TW': '完成委託《北溟鎮妖軍令》',
        'zh-CN': '完成委托《北溟镇妖军令》',
        en: 'Complete Quest "Northern Demon-Quelling Writ"',
      },
    },
    name: { 'zh-TW': '狄龍翔', 'zh-CN': '狄龙翔', en: 'Di Longxiang' },
    title: { 'zh-TW': '順天北疆斬妖督統', 'zh-CN': '顺天北疆斩妖督统', en: 'Shuntian Northern Demon-Bane Provost' },
    role: { 'zh-TW': '鎮妖大將・重砲名將', 'zh-CN': '镇妖大将・重炮名将', en: 'Imperial Demon-Quelling Commander' },
    quote: {
      'zh-TW': '「親手擊沉北溟妖艦的勇將，龍北精銳火砲願為你效力到底！」',
      'zh-CN': '「亲手击沉北溟妖舰的勇将，龙北精锐火炮愿为你效力到底！」',
      en: '"A captain who sinks Boreal demon warships commands the loyalty of Longbei’s finest gunners!"',
    },
    perkLabel: {
      'zh-TW': '對妖艦與首領傷害 +24%・火砲傷害 +18%',
      'zh-CN': '对妖舰与首领伤害 +24%・火炮伤害 +18%',
      en: '+24% Boss & Demon Dmg · +18% Cannon Dmg',
    },
    bossDmgBonus: 0.24,
    cannonDmgBonus: 0.18,
  },

  // =========================================================================
  // 8. SWORD-TIDE ISLE (劍潮島 · shuntian) — 2 Reg, 1 Rare, 1 Super, 1 Leg
  // =========================================================================
  {
    id: 'lin_jianer',
    rarity: 'regular',
    icon: '🗡️',
    homePortId: 'jianchao',
    kingdom: 'shuntian',
    cost: 155,
    name: { 'zh-TW': '林劍兒', 'zh-CN': '林剑儿', en: 'Lin Jian’er' },
    title: { 'zh-TW': '鶚嶼聽劍弟子', 'zh-CN': '鹗屿听剑弟子', en: 'Osprey Islet Sword-Listening Disciple' },
    role: { 'zh-TW': '劍氣催訣・武學見習', 'zh-CN': '剑气催诀・武学见习', en: 'Sword-Qi Acolyte' },
    quote: {
      'zh-TW': '「每日在劍潮礁聽浪練劍，運氣行功自然比常人快上一籌！」',
      'zh-CN': '「每日在剑潮礁听浪练剑，运气行功自然比常人快上一筹！」',
      en: '"Training beside the singing reefs of Sword-Tide sharpens one’s qi recovery!"',
    },
    perkLabel: {
      'zh-TW': '絕學冷卻 -9%',
      'zh-CN': '绝学冷却 -9%',
      en: '-9% Sect Skill Cooldown',
    },
    skillCdBonus: 0.09,
  },
  {
    id: 'mo_cangsong',
    rarity: 'regular',
    icon: '🌊',
    homePortId: 'jianchao',
    kingdom: 'shuntian',
    cost: 175,
    name: { 'zh-TW': '莫蒼松', 'zh-CN': '莫苍松', en: 'Mo Cangsong' },
    title: { 'zh-TW': '劍潮孤嶼守碑人', 'zh-CN': '剑潮孤屿守碑人', en: 'Sword-Tide Stele Keeper' },
    role: { 'zh-TW': '古陣護艦・見習護法', 'zh-CN': '古阵护舰・见习护法', en: 'Ancient Ward Custodian' },
    quote: {
      'zh-TW': '「古劍碑鎮海百年，借其餘韻護船，區區砲火何足懼哉。」',
      'zh-CN': '「古剑碑镇海百年，借其余韵护船，区区炮火何足惧哉。」',
      en: '"The ancient sword stele has calmed these tides for centuries—its aura will steady our hull."',
    },
    perkLabel: {
      'zh-TW': '減傷 +7%・火砲傷害 +6%',
      'zh-CN': '减伤 +7%・火炮伤害 +6%',
      en: '+7% Damage Reduction · +6% Cannon Damage',
    },
    dmgReduction: 0.07,
    cannonDmgBonus: 0.06,
  },
  {
    id: 'ye_guchen',
    rarity: 'rare',
    icon: '⚔️',
    homePortId: 'jianchao',
    kingdom: 'shuntian',
    cost: 375,
    name: { 'zh-TW': '葉孤塵', 'zh-CN': '叶孤尘', en: 'Ye Guchen' },
    title: { 'zh-TW': '蜀山外門劍客', 'zh-CN': '蜀山外门剑客', en: 'Mount Shu Outer-Hall Swordsman' },
    role: { 'zh-TW': '御風破敵・劍道副官', 'zh-CN': '御风破敌・剑道副官', en: 'Wind-Cleaving Duelist' },
    quote: {
      'zh-TW': '「劍意貫入船砲，如長虹貫日；出招要快，收招要狠。」',
      'zh-CN': '「剑意贯入船炮，如长虹贯日；出招要快，收招要狠。」',
      en: '"Channel sword intent through the gunports—strike like a comet, finish clean."',
    },
    perkLabel: {
      'zh-TW': '絕學冷卻 -15%・火砲傷害 +13%',
      'zh-CN': '绝学冷却 -15%・火炮伤害 +13%',
      en: '-15% Skill Cooldown · +13% Cannon Damage',
    },
    skillCdBonus: 0.15,
    cannonDmgBonus: 0.13,
  },
  {
    id: 'chu_yunhai',
    rarity: 'super',
    icon: '🦅',
    homePortId: 'jianchao',
    kingdom: 'shuntian',
    cost: 530,
    unlockReq: {
      kind: 'wonders_min',
      count: 2,
      label: {
        'zh-TW': '探索發現至少 2 座萬洋奇觀',
        'zh-CN': '探索发现至少 2 座万洋奇观',
        en: 'Discover at least 2 Sea Wonders',
      },
    },
    name: { 'zh-TW': '楚雲海', 'zh-CN': '楚云海', en: 'Chu Yunhai' },
    title: { 'zh-TW': '鶚嶼觀潮劍士', 'zh-CN': '鹗屿观潮剑士', en: 'Tide-Watcher Swordsman of Osprey Islet' },
    role: { 'zh-TW': '奇觀巡航・疾風名將', 'zh-CN': '奇观巡航・疾风名将', en: 'Explorer-Duelist of the Outer Reefs' },
    quote: {
      'zh-TW': '「唯有親眼見過萬洋奇觀之人，方知海天之闊與劍道之極！」',
      'zh-CN': '「唯有亲眼见过万洋奇观之人，方知海天之阔与剑道之极！」',
      en: '"Only those who have beheld the Sea Wonders truly grasp the boundless edge of the sword!"',
    },
    perkLabel: {
      'zh-TW': '航速 +17%・絕學冷卻 -19%',
      'zh-CN': '航速 +17%・绝学冷却 -19%',
      en: '+17% Sailing Speed · -19% Skill Cooldown',
    },
    speedBonus: 0.17,
    skillCdBonus: 0.19,
  },
  {
    id: 'dugu_jianchao',
    rarity: 'legendary',
    icon: '🌟',
    homePortId: 'jianchao',
    kingdom: 'shuntian',
    cost: 860,
    unlockReq: {
      kind: 'quest_done',
      questId: 'q_discover_jianchao',
      label: {
        'zh-TW': '完成委託《尋訪劍潮孤嶼》',
        'zh-CN': '完成委托《寻访剑潮孤屿》',
        en: 'Complete Quest "Chart Sword-Tide Isle"',
      },
    },
    name: { 'zh-TW': '獨孤劍潮', 'zh-CN': '独孤剑潮', en: 'Dugu Jianchao' },
    title: { 'zh-TW': '劍潮隱聖・萬劍歸宗', 'zh-CN': '剑潮隐圣・万剑归宗', en: 'Hermit Sword-Saint of Sword-Tide' },
    role: { 'zh-TW': '孤嶼劍尊・傳奇宗師', 'zh-CN': '孤屿剑尊・传奇宗师', en: 'Legendary Blade-Tide Sage' },
    quote: {
      'zh-TW': '「百年來能繪出鶚嶼海圖而來者寥寥無幾——你，值得我再出江湖！」',
      'zh-CN': '「百年来能绘出鹗屿海图而来者寥寥无几——你，值得我再出江湖！」',
      en: '"In a century, few have charted Osprey Islet and reached my shore—you alone are worth returning to the sea for!"',
    },
    perkLabel: {
      'zh-TW': '火砲傷害 +25%・裝填速度 +24%・絕學冷卻 -24%',
      'zh-CN': '火炮伤害 +25%・装填速度 +24%・绝学冷却 -24%',
      en: '+25% Cannon Dmg · +24% Reload Speed · -24% Skill CD',
    },
    cannonDmgBonus: 0.25,
    reloadBonus: 0.24,
    skillCdBonus: 0.24,
  },

  // =========================================================================
  // 9. SHADOW-COIN ISLE (影錢島 · republic) — 2 Reg, 1 Rare, 1 Super, 1 Leg
  // =========================================================================
  {
    id: 'wu_suanpan',
    rarity: 'regular',
    icon: '💰',
    homePortId: 'yingqian',
    kingdom: 'republic',
    cost: 130,
    name: { 'zh-TW': '吳暗算', 'zh-CN': '吴暗算', en: 'Wu Ansuan' },
    title: { 'zh-TW': '影錢夜市牙人', 'zh-CN': '影钱夜市牙人', en: 'Shadow-Coin Night Broker' },
    role: { 'zh-TW': '黑市議價・商務見習', 'zh-CN': '黑市议价・商务见习', en: 'Shadow Market Middleman' },
    quote: {
      'zh-TW': '「天黑以後的成交價，可比白天官市高出整整一成呢！」',
      'zh-CN': '「天黑以后的成交价，可比白天官市高出整整一成呢！」',
      en: '"Prices after nightfall always beat the daytime guild boards by a tidy margin!"',
    },
    perkLabel: {
      'zh-TW': '賣貨收益 +8%・打撈劫掠 +6%',
      'zh-CN': '卖货收益 +8%・打捞劫掠 +6%',
      en: '+8% Trade Sell Price · +6% Plunder Silver',
    },
    tradeSellBonus: 0.08,
    plunderBonus: 0.06,
  },
  {
    id: 'mei_yingsha',
    rarity: 'regular',
    icon: '🎭',
    homePortId: 'yingqian',
    kingdom: 'republic',
    cost: 160,
    name: { 'zh-TW': '梅影紗', 'zh-CN': '梅影纱', en: 'Mei Yingsha' },
    title: { 'zh-TW': '迷霧信使', 'zh-CN': '迷雾信使', en: 'Mist-Veiled Courier' },
    role: { 'zh-TW': '暗線傳訊・疾航見習', 'zh-CN': '暗线传讯・疾航见习', en: 'Covert Despatch Runner' },
    quote: {
      'zh-TW': '「借影錢島的薄霧掩護，無聲無息便能甩開所有追兵。」',
      'zh-CN': '「借影钱岛的薄雾掩护，无声无息便能甩开所有追兵。」',
      en: '"Slip into Shadow-Coin’s fog banks and leave every pursuer grasping at air."',
    },
    perkLabel: {
      'zh-TW': '航速 +8%・絕學冷卻 -6%',
      'zh-CN': '航速 +8%・绝学冷却 -6%',
      en: '+8% Sailing Speed · -6% Skill Cooldown',
    },
    speedBonus: 0.08,
    skillCdBonus: 0.06,
  },
  {
    id: 'shi_jinling',
    rarity: 'rare',
    icon: '💎',
    homePortId: 'yingqian',
    kingdom: 'republic',
    cost: 350,
    name: { 'zh-TW': '史金鈴', 'zh-CN': '史金铃', en: 'Shi Jinling' },
    title: { 'zh-TW': '影錢秘庫鑑寶師', 'zh-CN': '影钱秘库鉴宝师', en: 'Shadow-Coin Vault Appraiser' },
    role: { 'zh-TW': '奇珍估價・財寶副官', 'zh-CN': '奇珍估价・财宝副官', en: 'Relic & Salvage Appraiser' },
    quote: {
      'zh-TW': '「別人當成廢鐵沉木的東西，在我眼裡全是價值連城的古海珍寶！」',
      'zh-CN': '「别人当成废铁沉木的东西，在我眼里全是价值连城的古海珍宝！」',
      en: '"What others toss aside as driftwood, I appraise as priceless relics of the sunken age!"',
    },
    perkLabel: {
      'zh-TW': '賣貨收益 +14%・打撈劫掠 +18%',
      'zh-CN': '卖货收益 +14%・打捞劫掠 +18%',
      en: '+14% Trade Sell Price · +18% Plunder Silver',
    },
    tradeSellBonus: 0.14,
    plunderBonus: 0.18,
  },
  {
    id: 'luo_yinjin',
    rarity: 'super',
    icon: '🏦',
    homePortId: 'yingqian',
    kingdom: 'republic',
    cost: 510,
    unlockReq: {
      kind: 'port_invest',
      portId: 'jinding',
      minLevel: 2,
      label: {
        'zh-TW': '於金鼎島投資達 2 級',
        'zh-CN': '于金鼎岛投资达 2 级',
        en: 'Invest Jinding Island to Level 2',
      },
    },
    name: { 'zh-TW': '羅隱金', 'zh-CN': '罗隐金', en: 'Luo Yinjin' },
    title: { 'zh-TW': '影錢地下銀莊主', 'zh-CN': '影钱地下银庄主', en: 'Master of the Shadow-Coin Clearinghouse' },
    role: { 'zh-TW': '暗帳調度・商運名將', 'zh-CN': '暗账调度・商运名将', en: 'Shadow-Ledger Financier' },
    quote: {
      'zh-TW': '「金鼎明帳、影錢暗庫——你既已入股金鼎，這張影錢金契便歸你掌管！」',
      'zh-CN': '「金鼎明账、影钱暗库——你既已入股金鼎，这张影钱金契便归你掌管！」',
      en: '"Jinding holds the open ledger; Shadow-Coin holds the hidden vault—now both answer to you!"',
    },
    perkLabel: {
      'zh-TW': '賣貨收益 +19%・打撈劫掠 +22%',
      'zh-CN': '卖货收益 +19%・打捞劫掠 +22%',
      en: '+19% Trade Sell Price · +22% Plunder Silver',
    },
    tradeSellBonus: 0.19,
    plunderBonus: 0.22,
  },
  {
    id: 'wan_qianying',
    rarity: 'legendary',
    icon: '🃏',
    homePortId: 'yingqian',
    kingdom: 'republic',
    cost: 840,
    unlockReq: {
      kind: 'quest_done',
      questId: 'q_discover_yingqian',
      label: {
        'zh-TW': '完成委託《探勘影錢迷島》',
        'zh-CN': '完成委托《探勘影钱迷岛》',
        en: 'Complete Quest "Survey Shadow-Coin Isle"',
      },
    },
    name: { 'zh-TW': '萬千影', 'zh-CN': '万千影', en: 'Wan Qianying' },
    title: { 'zh-TW': '影錢島主・無影財神', 'zh-CN': '影钱岛主・无影财神', en: 'Phantom Lord of Shadow-Coin Isle' },
    role: { 'zh-TW': '秘島之主・傳奇奇商', 'zh-CN': '秘岛之主・传奇奇商', en: 'Legendary Phantom Financier' },
    quote: {
      'zh-TW': '「世人皆知金鼎富甲天下，卻不知影錢秘庫才是萬洋真正的金脈！」',
      'zh-CN': '「世人皆知金鼎富甲天下，却不知影钱秘库才是万洋真正的金脉！」',
      en: '"All the world praises Jinding’s wealth, yet Shadow-Coin’s hidden vault is the true artery of the Myriad Sea!"',
    },
    perkLabel: {
      'zh-TW': '賣貨收益 +26%・打撈劫掠 +28%・航速 +20%',
      'zh-CN': '卖货收益 +26%・打捞劫掠 +28%・航速 +20%',
      en: '+26% Trade Sell · +28% Plunder · +20% Speed',
    },
    tradeSellBonus: 0.26,
    plunderBonus: 0.28,
    speedBonus: 0.2,
  },

  // =========================================================================
  // 10. FENGBEI CITY (峰北市 · changfeng) — 2 Reg, 2 Rare, 0 Super, 1 Leg
  // =========================================================================
  {
    id: 'zheng_huoyao',
    rarity: 'regular',
    icon: '🧨',
    homePortId: 'fengbei',
    kingdom: 'changfeng',
    cost: 150,
    name: { 'zh-TW': '鄭火藥', 'zh-CN': '郑火药', en: 'Zheng Huoyao' },
    title: { 'zh-TW': '峰北礦場爆破手', 'zh-CN': '峰北矿场爆破手', en: 'Fengbei Quarry Blaster' },
    role: { 'zh-TW': '精煉火藥・砲術見習', 'zh-CN': '精炼火药・炮术见习', en: 'Powder-Mill Gunner' },
    quote: {
      'zh-TW': '「峰北硝石提純三遍，裝進船砲裡聲震十里！」',
      'zh-CN': '「峰北硝石提纯三遍，装进船炮里声震十里！」',
      en: '"Triple-refined Fengbei saltpeter makes every broadside roar ten leagues across the waves!"',
    },
    perkLabel: {
      'zh-TW': '火砲傷害 +9%',
      'zh-CN': '火炮伤害 +9%',
      en: '+9% Cannon Damage',
    },
    cannonDmgBonus: 0.09,
  },
  {
    id: 'zhou_datie',
    rarity: 'regular',
    icon: '⚒️',
    homePortId: 'fengbei',
    kingdom: 'changfeng',
    cost: 180,
    name: { 'zh-TW': '周打鐵', 'zh-CN': '周打铁', en: 'Zhou Datie' },
    title: { 'zh-TW': '峰北船廠鐵匠', 'zh-CN': '峰北船厂铁匠', en: 'Fengbei Forge Blacksmith' },
    role: { 'zh-TW': '船體加固・工造見習', 'zh-CN': '船体加固・工造见习', en: 'Hull-Plating Smith' },
    quote: {
      'zh-TW': '「多打幾顆玄鐵鉚釘，浪再急、砲再密，船身也不會散架！」',
      'zh-CN': '「多打几颗玄铁铆钉，浪再急、炮再密，船身也不会散架！」',
      en: '"Drive a few extra iron rivets into the ribs and the hull will shrug off storm and shot alike!"',
    },
    perkLabel: {
      'zh-TW': '減傷 +7%・搶修回復 +10%',
      'zh-CN': '减伤 +7%・抢修回复 +10%',
      en: '+7% Damage Reduction · +10% Brace Heal',
    },
    dmgReduction: 0.07,
    braceHealBonus: 0.1,
  },
  {
    id: 'ouyang_zhu',
    rarity: 'rare',
    icon: '🔥',
    homePortId: 'fengbei',
    kingdom: 'changfeng',
    cost: 345,
    name: { 'zh-TW': '歐陽鑄', 'zh-CN': '欧阳铸', en: 'Ouyang Zhu' },
    title: { 'zh-TW': '峰北玄鐵鑄砲師', 'zh-CN': '峰北玄铁铸炮师', en: 'Fengbei Master Cannon-Founder' },
    role: { 'zh-TW': '重砲鍛造・工造副官', 'zh-CN': '重炮锻造・工造副官', en: 'Heavy Ordnance Founder' },
    quote: {
      'zh-TW': '「好鋼要百煉，好砲要千試——經我手校準的砲膛絕不炸膛！」',
      'zh-CN': '「好钢要百炼，好炮要千试——经我手校准的炮膛绝不炸膛！」',
      en: '"Fold the steel a hundred times and proof every barrel—my cannons never falter in battle!"',
    },
    perkLabel: {
      'zh-TW': '火砲傷害 +15%・裝填速度 +11%',
      'zh-CN': '火炮伤害 +15%・装填速度 +11%',
      en: '+15% Cannon Damage · +11% Reload Speed',
    },
    cannonDmgBonus: 0.15,
    reloadBonus: 0.11,
  },
  {
    id: 'lin_cangqiong',
    rarity: 'rare',
    icon: '⚡',
    homePortId: 'fengbei',
    kingdom: 'changfeng',
    cost: 370,
    name: { 'zh-TW': '林蒼穹', 'zh-CN': '林苍穹', en: 'Lin Cangqiong' },
    title: { 'zh-TW': '霹靂堂火雷先鋒', 'zh-CN': '霹雳堂火雷先锋', en: 'Thunderbolt Hall Bombardier' },
    role: { 'zh-TW': '震天雷陣・絕學副官', 'zh-CN': '震天雷阵・绝学副官', en: 'Thunder-Blast Tactician' },
    quote: {
      'zh-TW': '「霹靂堂的火雷從不講道理——敵艦靠近十丈，便教它化作煙火！」',
      'zh-CN': '「霹雳堂的火雷从不讲道理——敌舰靠近十丈，便教它化作烟火！」',
      en: '"Thunderbolt Hall bombs need no subtlety—let any foe within ten lengths burst into sparks!"',
    },
    perkLabel: {
      'zh-TW': '絕學冷卻 -15%・對妖艦與首領傷害 +16%',
      'zh-CN': '绝学冷却 -15%・对妖舰与首领伤害 +16%',
      en: '-15% Skill Cooldown · +16% Boss & Demon Dmg',
    },
    skillCdBonus: 0.15,
    bossDmgBonus: 0.16,
  },
  {
    id: 'lei_zhenyu',
    rarity: 'legendary',
    icon: '🌋',
    homePortId: 'fengbei',
    kingdom: 'changfeng',
    cost: 930,
    unlockReq: {
      kind: 'demon_cores_min',
      count: 2,
      label: {
        'zh-TW': '持有至少 2 枚寒北妖核',
        'zh-CN': '持有至少 2 枚寒北妖核',
        en: 'Possess at least 2 Boreal Demon Cores',
      },
    },
    name: { 'zh-TW': '雷震宇', 'zh-CN': '雷震宇', en: 'Lei Zhenyu' },
    title: { 'zh-TW': '霹靂堂主・煉核砲聖', 'zh-CN': '霹雳堂主・炼核炮圣', en: 'Grandmaster of Thunderbolt Hall' },
    role: { 'zh-TW': '妖核火器・傳奇砲神', 'zh-CN': '妖核火器・传奇炮神', en: 'Legendary Demon-Core Artificer' },
    quote: {
      'zh-TW': '「雙枚寒北妖核入爐！今日我便為你鑄出震懾萬洋的天雷滅妖砲！」',
      'zh-CN': '「双枚寒北妖核入炉！今日我便为你铸出震慑万洋的天雷灭妖炮！」',
      en: '"Two Boreal Demon Cores into the crucible! Today I forge thunder-cannons to shake the Myriad Sea!"',
    },
    perkLabel: {
      'zh-TW': '火砲傷害 +28%・對妖艦與首領傷害 +28%・裝填速度 +20%',
      'zh-CN': '火炮伤害 +28%・对妖舰与首领伤害 +28%・装填速度 +20%',
      en: '+28% Cannon Dmg · +28% Boss/Demon Dmg · +20% Reload',
    },
    cannonDmgBonus: 0.28,
    bossDmgBonus: 0.28,
    reloadBonus: 0.2,
  },

  // =========================================================================
  // 11. SILVERCROSS TOWN (銀渡鎮 · shuntian) — 3 Reg, 1 Rare, 1 Super, 0 Leg
  // =========================================================================
  {
    id: 'xu_duchuan',
    rarity: 'regular',
    icon: '⛵',
    homePortId: 'silvercross',
    kingdom: 'shuntian',
    cost: 120,
    name: { 'zh-TW': '徐渡船', 'zh-CN': '徐渡船', en: 'Xu Duchuan' },
    title: { 'zh-TW': '銀渡老艄公', 'zh-CN': '银渡老艄公', en: 'Silvercross Ferryman' },
    role: { 'zh-TW': '近海操帆・見習水手', 'zh-CN': '近海操帆・见习水手', en: 'Estuary Helmsman' },
    quote: {
      'zh-TW': '「銀渡鎮的潮水早晚兩起，順著浪尖滑過去，省力又飛快！」',
      'zh-CN': '「银渡镇的潮水早晚两起，顺着浪尖滑过去，省力又飞快！」',
      en: '"Catch Silvercross’s twin tides on the crest—effortless and swift!"',
    },
    perkLabel: {
      'zh-TW': '航速 +7%・搶修回復 +8%',
      'zh-CN': '航速 +7%・抢修回复 +8%',
      en: '+7% Sailing Speed · +8% Brace Heal',
    },
    speedBonus: 0.07,
    braceHealBonus: 0.08,
  },
  {
    id: 'ma_xiaoer',
    rarity: 'regular',
    icon: '🧺',
    homePortId: 'silvercross',
    kingdom: 'shuntian',
    cost: 135,
    name: { 'zh-TW': '馬小二', 'zh-CN': '马小二', en: 'Ma Xiao’er' },
    title: { 'zh-TW': '銀渡魚市腳夫', 'zh-CN': '银渡鱼市脚夫', en: 'Silvercross Market Porter' },
    role: { 'zh-TW': '倉儲理貨・商運見習', 'zh-CN': '仓储理货・商运见习', en: 'Deck Cargo Handler' },
    quote: {
      'zh-TW': '「別看我瘦，扛貨碼箱一把好手，船艙多擠出四格不成問題！」',
      'zh-CN': '「别看我瘦，扛货码箱一把好手，船舱多挤出四格不成问题！」',
      en: '"Don’t let my frame fool you—I can stack any hold to squeeze in four extra crates!"',
    },
    perkLabel: {
      'zh-TW': '貨艙 +4・賣貨收益 +6%',
      'zh-CN': '货舱 +4・卖货收益 +6%',
      en: '+4 Cargo Hold · +6% Trade Sell Price',
    },
    holdBonus: 4,
    tradeSellBonus: 0.06,
  },
  {
    id: 'song_qingyun',
    rarity: 'regular',
    icon: '🥁',
    homePortId: 'silvercross',
    kingdom: 'shuntian',
    cost: 155,
    name: { 'zh-TW': '宋青雲', 'zh-CN': '宋青云', en: 'Song Qingyun' },
    title: { 'zh-TW': '銀渡巡檢鼓手', 'zh-CN': '银渡巡检鼓手', en: 'Silvercross Patrol Drummer' },
    role: { 'zh-TW': '戰鼓催裝・砲術見習', 'zh-CN': '战鼓催装・炮术见习', en: 'Broadside Cadence Drummer' },
    quote: {
      'zh-TW': '「咚咚三聲鼓點起，弟兄們裝彈點火整齊劃一！」',
      'zh-CN': '「咚咚三声鼓点起，弟兄们装弹点火整齐划一！」',
      en: '"Three strikes of the war drum and every gun crew loads and fires as one!"',
    },
    perkLabel: {
      'zh-TW': '裝填速度 +9%',
      'zh-CN': '装填速度 +9%',
      en: '+9% Reload Speed',
    },
    reloadBonus: 0.09,
  },
  {
    id: 'qin_yuzhen',
    rarity: 'rare',
    icon: '🪶',
    homePortId: 'silvercross',
    kingdom: 'shuntian',
    cost: 300,
    name: { 'zh-TW': '秦玉貞', 'zh-CN': '秦玉贞', en: 'Qin Yuzhen' },
    title: { 'zh-TW': '銀渡商行女掌櫃', 'zh-CN': '银渡商行女掌柜', en: 'Silvercross Guildmistress' },
    role: { 'zh-TW': '四方商路・貨運副官', 'zh-CN': '四方商路・货运副官', en: 'Crossroads Trade Factor' },
    quote: {
      'zh-TW': '「銀渡鎮居四國通衢，哪座港缺茶絲、哪裡缺鐵料，我閉眼都算得清！」',
      'zh-CN': '「银渡镇居四国通衢，哪座港缺茶丝、哪里缺铁料，我闭眼都算得清！」',
      en: '"Silvercross sits at the crossroads of all four kingdoms—I know every shortage before the merchants do!"',
    },
    perkLabel: {
      'zh-TW': '賣貨收益 +13%・貨艙 +8',
      'zh-CN': '卖货收益 +13%・货舱 +8',
      en: '+13% Trade Sell Price · +8 Cargo Hold',
    },
    tradeSellBonus: 0.13,
    holdBonus: 8,
  },
  {
    id: 'shen_xunbao',
    rarity: 'super',
    icon: '🗺️',
    homePortId: 'silvercross',
    kingdom: 'shuntian',
    cost: 490,
    unlockReq: {
      kind: 'treasures_min',
      count: 1,
      label: {
        'zh-TW': '成功發掘至少 1 處秘寶藏寶圖',
        'zh-CN': '成功发掘至少 1 处秘宝藏宝图',
        en: 'Excavate at least 1 Treasure Map Hoard',
      },
    },
    name: { 'zh-TW': '沈尋寶', 'zh-CN': '沈寻宝', en: 'Shen Xunbao' },
    title: { 'zh-TW': '銀渡古海勘探家', 'zh-CN': '银渡古海勘探家', en: 'Silvercross Ancient-Sea Cartographer' },
    role: { 'zh-TW': '藏寶尋蹤・探險名將', 'zh-CN': '藏宝寻踪・探险名将', en: 'Master Treasure-Chart Navigator' },
    quote: {
      'zh-TW': '「能解開第一份萬洋藏寶圖的船長，才懂我這本古海沉船錄的價值！」',
      'zh-CN': '「能解开第一份万洋藏宝图的船长，才懂我这本古海沉船录的价值！」',
      en: '"A captain who cracks their first treasure map knows the true worth of my sunken-fleet charts!"',
    },
    perkLabel: {
      'zh-TW': '打撈劫掠 +24%・航速 +16%',
      'zh-CN': '打捞劫掠 +24%・航速 +16%',
      en: '+24% Plunder Silver · +16% Sailing Speed',
    },
    plunderBonus: 0.24,
    speedBonus: 0.16,
  },

  // =========================================================================
  // 12. SHERAN COVE (蛇蚺渡 · changfeng) — 3 Reg, 1 Rare, 0 Super, 1 Leg
  // =========================================================================
  {
    id: 'a_man_hunter',
    rarity: 'regular',
    icon: '🐍',
    homePortId: 'sheran',
    kingdom: 'changfeng',
    cost: 140,
    name: { 'zh-TW': '蛇渡阿蠻', 'zh-CN': '蛇渡阿蛮', en: 'Sheran Aman' },
    title: { 'zh-TW': '蛇蚺渡捕蛟手', 'zh-CN': '蛇蚺渡捕蛟手', en: 'Sheran Sea-Serpent Tracker' },
    role: { 'zh-TW': '巨獸獵手・抗妖見習', 'zh-CN': '巨兽猎手・抗妖见习', en: 'Leviathan Harpooner' },
    quote: {
      'zh-TW': '「我們在蛇蚺渡長大的孩子，連十丈海蛇的逆鱗都認得清清楚楚！」',
      'zh-CN': '「我们在蛇蚺渡长大的孩子，连十丈海蛇的逆鳞都认得清清楚楚！」',
      en: '"Growing up in Sheran Cove teaches you exactly where a sea serpent’s weak scales lie!"',
    },
    perkLabel: {
      'zh-TW': '對妖艦與首領傷害 +10%',
      'zh-CN': '对妖舰与首领伤害 +10%',
      en: '+10% Boss & Demon Damage',
    },
    bossDmgBonus: 0.1,
  },
  {
    id: 'lu_caoyao',
    rarity: 'regular',
    icon: '🌿',
    homePortId: 'sheran',
    kingdom: 'changfeng',
    cost: 150,
    name: { 'zh-TW': '盧草藥', 'zh-CN': '卢草药', en: 'Lu Caoyao' },
    title: { 'zh-TW': '南洋採藥郎中', 'zh-CN': '南洋采药郎中', en: 'Southern Cove Herbalist' },
    role: { 'zh-TW': '船醫損管・回復見習', 'zh-CN': '船医损管・回复见习', en: 'Shipboard Herbalist' },
    quote: {
      'zh-TW': '「南洋奇草止血奇快，配我這壺青松脂，傷船傷員一併救回！」',
      'zh-CN': '「南洋奇草止血奇快，配我这壶青松脂，伤船伤员一并救回！」',
      en: '"Southern herbs knit wounds fast, and my pine-resin pitch seals splintered timber just as quick!"',
    },
    perkLabel: {
      'zh-TW': '搶修回復 +14%',
      'zh-CN': '抢修回复 +14%',
      en: '+14% Brace Heal',
    },
    braceHealBonus: 0.14,
  },
  {
    id: 'deng_haifeng',
    rarity: 'regular',
    icon: '🐚',
    homePortId: 'sheran',
    kingdom: 'changfeng',
    cost: 165,
    name: { 'zh-TW': '鄧海風', 'zh-CN': '邓海风', en: 'Deng Haifeng' },
    title: { 'zh-TW': '蛇蚺灣採珠客', 'zh-CN': '蛇蚺湾采珠客', en: 'Sheran Bay Pearl-Diver' },
    role: { 'zh-TW': '沉寶打撈・見習潛手', 'zh-CN': '沉宝打捞・见习潜手', en: 'Free-Diving Salvager' },
    quote: {
      'zh-TW': '「一口氣潛進深海十丈，沉船寶箱裡最亮的那顆夜明珠逃不過我的眼！」',
      'zh-CN': '「一口气潜进深海十丈，沉船宝箱里最亮的那颗夜明珠逃不过我的眼！」',
      en: '"Ten fathoms down on a single breath—not a single sunken pearl escapes my eyes!"',
    },
    perkLabel: {
      'zh-TW': '打撈與劫掠銀兩 +10%・貨艙 +3',
      'zh-CN': '打捞与劫掠银两 +10%・货舱 +3',
      en: '+10% Plunder Silver · +3 Cargo Hold',
    },
    plunderBonus: 0.1,
    holdBonus: 3,
  },
  {
    id: 'lan_biyu',
    rarity: 'rare',
    icon: '🌊',
    homePortId: 'sheran',
    kingdom: 'changfeng',
    cost: 340,
    name: { 'zh-TW': '藍碧玉', 'zh-CN': '蓝碧玉', en: 'Lan Biyu' },
    title: { 'zh-TW': '蛇蚺渡碧浪女俠', 'zh-CN': '蛇蚺渡碧浪女侠', en: 'Jade-Wave Heroine of Sheran' },
    role: { 'zh-TW': '南洋遊俠・疾戰副官', 'zh-CN': '南洋游侠・疾战副官', en: 'Southern Reef Privateer' },
    quote: {
      'zh-TW': '「南洋浪高礁險，敢與海蛟爭鋒的船長，才配掛上我藍碧玉的旗號！」',
      'zh-CN': '「南洋浪高礁险，敢与海蛟争锋的船长，才配挂上我蓝碧玉的旗号！」',
      en: '"Among Sheran’s reefs and serpents, only bold captains earn the right to sail under my pennant!"',
    },
    perkLabel: {
      'zh-TW': '航速 +12%・火砲傷害 +12%',
      'zh-CN': '航速 +12%・火炮伤害 +12%',
      en: '+12% Sailing Speed · +12% Cannon Damage',
    },
    speedBonus: 0.12,
    cannonDmgBonus: 0.12,
  },
  {
    id: 'hai_wuyai',
    rarity: 'legendary',
    icon: '🔱',
    homePortId: 'sheran',
    kingdom: 'changfeng',
    cost: 910,
    unlockReq: {
      kind: 'sunk_min',
      count: 8,
      label: {
        'zh-TW': '累計擊沉至少 8 艘敵艦',
        'zh-CN': '累计击沉至少 8 艘敌舰',
        en: 'Sink at least 8 Enemy Ships',
      },
    },
    name: { 'zh-TW': '海無涯', 'zh-CN': '海无涯', en: 'Hai Wuya' },
    title: { 'zh-TW': '南洋屠蛟霸主・無涯海聖', 'zh-CN': '南洋屠蛟霸主・无涯海圣', en: 'Boundless Sea-Saint & Serpent Slayer' },
    role: { 'zh-TW': '百戰提督・傳奇戰神', 'zh-CN': '百战提督・传奇战神', en: 'Legendary Sea-Battle Warlord' },
    quote: {
      'zh-TW': '「八艘敵艦沉沒在你砲火之下——好！隨我直搗海蛟淵，揚名萬洋！」',
      'zh-CN': '「八艘敌舰沉没在你炮火之下——好！随我直捣海蛟渊，扬名万洋！」',
      en: '"Eight enemy hulls sent to the abyss by your guns—splendid! Now sail with me and claim the Myriad Sea!"',
    },
    perkLabel: {
      'zh-TW': '火砲傷害 +26%・對妖艦與首領傷害 +26%・減傷 +18%',
      'zh-CN': '火炮伤害 +26%・对妖舰与首领伤害 +26%・减伤 +18%',
      en: '+26% Cannon Dmg · +26% Boss/Demon Dmg · +18% Dmg Reduction',
    },
    cannonDmgBonus: 0.26,
    bossDmgBonus: 0.26,
    dmgReduction: 0.18,
  },
];

export const OFFICER_DEFS: Record<string, OfficerDef> = Object.fromEntries(
  OFFICER_LIST.map((o) => [o.id, o]),
);

// ---------------------------------------------------------------------------
// 《門派船舷近戰絕學》 — 7 Iconic Fantatopia Close-Quarters Sect Duel Arts
// ---------------------------------------------------------------------------

export const SECT_DUEL_ARTS: Record<SectSkillId, LocalizedText> = {
  shushan_thunder: {
    'zh-TW': '《蜀山・九霄劍雨》',
    'zh-CN': '《蜀山・九霄剑雨》',
    en: 'Mount Shu: Nine-Heavens Sword Rain',
  },
  kagemoon_slash: {
    'zh-TW': '《影月・居合一閃》',
    'zh-CN': '《影月・居合一闪》',
    en: 'Kagemoon: Iai Flash-Draw',
  },
  tiangong_volley: {
    'zh-TW': '《天工・霹靂掌雷》',
    'zh-CN': '《天工・霹雳掌雷》',
    en: 'Tiangong: Thunderbolt Palm',
  },
  wealth_aura: {
    'zh-TW': '《錢能通神・金鐘破財掌》',
    'zh-CN': '《钱能通神・金钟破财掌》',
    en: 'Coin-Transcendent: Golden Bell Palm',
  },
  qimen_wind: {
    'zh-TW': '《奇門・八卦困龍鎖》',
    'zh-CN': '《奇门・八卦困龙锁》',
    en: 'Qimen: Eight-Trigram Dragon Lock',
  },
  blacktide_fury: {
    'zh-TW': '《黑潮・雙刀血煞斬》',
    'zh-CN': '《黑潮・双刀血煞斩》',
    en: 'Blacktide: Twin-Blade Blood Cleave',
  },
  thunderbolt_blast: {
    'zh-TW': '《靖北・玄冰裂甲勁》',
    'zh-CN': '《靖北・玄冰裂甲劲》',
    en: 'Jingbei: Boreal Armor-Rending Force',
  },
};

export function getOfficerMartialProfile(officer: OfficerDef): OfficerMartialProfile {
  const baseByRarity: Record<OfficerDef['rarity'], number> = {
    regular: 44,
    rare: 60,
    super: 76,
    legendary: 88,
  };
  let power = baseByRarity[officer.rarity];
  const hasCombat = Boolean(officer.cannonDmgBonus || officer.bossDmgBonus || officer.dmgReduction);
  const hasTactical = Boolean(officer.plunderBonus || officer.skillCdBonus);
  const hasTrade = Boolean(officer.tradeSellBonus || officer.holdBonus);

  if (hasCombat) power += 10;
  if (hasTactical) power += 4;
  if (hasTrade && !hasCombat && !hasTactical) power -= 4;

  let hash = 0;
  for (let i = 0; i < officer.id.length; i++) {
    hash = (hash * 31 + officer.id.charCodeAt(i)) % 7;
  }
  const martialPower = Math.max(38, Math.min(98, power + hash));

  const titleRole = `${officer.title['zh-TW']}${officer.role['zh-TW']}`;
  const isQimenArchetype =
    titleRole.includes('奇門') || titleRole.includes('文聖') || titleRole.includes('星象');

  let sectStyle: SectSkillId;
  switch (officer.kingdom) {
    case 'republic':
      sectStyle =
        isQimenArchetype || (officer.skillCdBonus && !officer.tradeSellBonus)
          ? 'qimen_wind'
          : 'wealth_aura';
      break;
    case 'shuntian':
      sectStyle =
        isQimenArchetype || (officer.skillCdBonus && !officer.cannonDmgBonus)
          ? 'qimen_wind'
          : 'shushan_thunder';
      break;
    case 'moonrise':
      sectStyle = 'kagemoon_slash';
      break;
    case 'changfeng':
      sectStyle = isQimenArchetype ? 'qimen_wind' : 'tiangong_volley';
      break;
    case 'coalition':
      sectStyle = 'thunderbolt_blast';
      break;
    case 'outlaw':
      sectStyle = 'blacktide_fury';
      break;
  }

  return {
    martialPower,
    sectStyle,
    duelArtName: SECT_DUEL_ARTS[sectStyle],
  };
}
