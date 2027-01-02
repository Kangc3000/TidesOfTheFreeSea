import type { LangCode, LocalizedText } from './types';

export const DEFAULT_LANG: LangCode = 'zh-TW';

export const SUPPORTED_LANGS: { code: LangCode; label: string }[] = [
  { code: 'zh-TW', label: '繁中' },
  { code: 'zh-CN', label: '簡中' },
  { code: 'en', label: 'EN' },
];

export function loc(
  text: LocalizedText | undefined,
  lang: LangCode = DEFAULT_LANG,
): string {
  return text?.[lang] ?? text?.['zh-TW'] ?? '';
}

export const UI_STRINGS: Record<string, LocalizedText> = {
  // -------------------------------------------------------------------------
  // Game Title, Subtitle & Launch Screen
  // -------------------------------------------------------------------------
  game_title: {
    'zh-TW': '萬洋自由潮',
    'zh-CN': '万洋自由潮',
    en: 'Tides of the Free Sea',
  },
  game_subtitle: {
    'zh-TW': '幻想國度・四國萬洋大航海傳奇',
    'zh-CN': '幻想国度・四国万洋大航海传奇',
    en: 'Fantatopia — Chronicles of the Four Kingdoms & Myriad Sea',
  },
  world_lore_intro: {
    'zh-TW':
      '金鼎方孔映萬商，順天雲帆連滄海；月京落櫻伴拔刀，春雨火器震南洋。北溟風雪中《靖北盟約》共抗七尾妖艦，黑潮暗礁間海盜雙王縱橫劫掠——揚帆吧，書寫屬於你的萬洋傳奇！',
    'zh-CN':
      '金鼎方孔映万商，顺天云帆连沧海；月京落樱伴拔刀，春雨火器震南洋。北溟风雪中《靖北盟约》共抗七尾妖舰，黑潮暗礁间海盗双王纵横劫掠——扬帆吧，书写属于你的万洋传奇！',
    en: 'From Jinding’s coin-shaped lagoon and Shuntian’s treasure junks to Tsukikyo’s sakura dojos and Chunyu’s gunpowder guilds—trade across four realms, master seven sect arts, brave Blacktide corsairs, and defend Jingbei Fortress against the northern demon fleet!',
  },
  launch_captain_name: {
    'zh-TW': '船長名號',
    'zh-CN': '船长名号',
    en: 'Captain Name',
  },
  launch_captain_placeholder: {
    'zh-TW': '輸入船長名號（如：沈萬三、月見蒼）',
    'zh-CN': '输入船长名号（如：沈万三、月见苍）',
    en: 'Enter Captain Name',
  },
  launch_ship_color: {
    'zh-TW': '船身旗幟配色',
    'zh-CN': '船身旗帜配色',
    en: 'Hull & Pennant Color',
  },
  launch_set_sail: {
    'zh-TW': '揚帆啟航',
    'zh-CN': '扬帆启航',
    en: 'Set Sail',
  },
  launch_google_signin: {
    'zh-TW': '以 Google 帳號登入（雲端存檔）',
    'zh-CN': '以 Google 账号登录（云端存档）',
    en: 'Sign in with Google (Cloud Save)',
  },
  launch_signout: {
    'zh-TW': '登出帳號',
    'zh-CN': '登出账号',
    en: 'Sign Out',
  },
  launch_signed_in_as: {
    'zh-TW': '已登入雲端船籍：{name}',
    'zh-CN': '已登录云端船籍：{name}',
    en: 'Cloud Registry: {name}',
  },
  launch_guest_notice: {
    'zh-TW': '訪客模式可直接出航（本機自動保存進度，登入可同步雲端名人堂）',
    'zh-CN': '访客模式可直接出航（本机自动保存进度，登录可同步云端名人堂）',
    en: 'Guest captains sail immediately with local save; sign in anytime for cloud sync & Hall of Fame.',
  },
  launch_codex_link: {
    'zh-TW': '幻想國度圖鑑 Codex',
    'zh-CN': '幻想国度图鉴 Codex',
    en: 'Fantatopia World Codex',
  },
  launch_feature_trade: {
    'zh-TW': '⚖️ 四國特產套利貿易',
    'zh-CN': '⚖️ 四国特产套利贸易',
    en: '⚖️ Four-Kingdoms Arbitrage Trade',
  },
  launch_feature_sects: {
    'zh-TW': '⚡ 七大門派海上絕學',
    'zh-CN': '⚡ 七大门派海上绝学',
    en: '⚡ Seven Sect Naval Martial Arts',
  },
  launch_feature_ships: {
    'zh-TW': '⛵ 五大艦種至九桅寶船',
    'zh-CN': '⛵ 五大舰种至九桅宝船',
    en: '⛵ Five Ship Classes up to Treasure Ship',
  },

  // -------------------------------------------------------------------------
  // HUD & Top Status Bar
  // -------------------------------------------------------------------------
  hud_hull: {
    'zh-TW': '船體耐久',
    'zh-CN': '船体耐久',
    en: 'Hull HP',
  },
  hud_salvage_silver: {
    'zh-TW': '海撈浮銀',
    'zh-CN': '海捞浮银',
    en: 'Unbanked Salvage',
  },
  hud_treasury: {
    'zh-TW': '庫銀',
    'zh-CN': '库银',
    en: 'Treasury',
  },
  unit_tael: {
    'zh-TW': '兩',
    'zh-CN': '两',
    en: 'taels',
  },
  unit_crate: {
    'zh-TW': '箱',
    'zh-CN': '箱',
    en: 'crates',
  },
  hud_renown: {
    'zh-TW': '聲望',
    'zh-CN': '声望',
    en: 'Renown',
  },
  hud_ships_sunk: {
    'zh-TW': '擊沉',
    'zh-CN': '击沉',
    en: 'Sunk',
  },
  hud_cargo_hold: {
    'zh-TW': '貨艙',
    'zh-CN': '货舱',
    en: 'Cargo Hold',
  },
  hud_demon_cores: {
    'zh-TW': '妖核',
    'zh-CN': '妖核',
    en: 'Demon Cores',
  },
  hud_online_captains: {
    'zh-TW': '在線船長：{count}',
    'zh-CN': '在线船长：{count}',
    en: 'Captains Online: {count}',
  },
  conn_live: {
    'zh-TW': '即時連線',
    'zh-CN': '即时连线',
    en: 'Connected',
  },
  conn_http: {
    'zh-TW': '海圖巡航',
    'zh-CN': '海图巡航',
    en: 'Sea Chart Sync',
  },
  conn_connecting: {
    'zh-TW': '連線中',
    'zh-CN': '连线中',
    en: 'Connecting',
  },
  conn_offline: {
    'zh-TW': '單機海域',
    'zh-CN': '单机海域',
    en: 'Solo Sea',
  },
  badge_safe_harbor: {
    'zh-TW': '安全港域',
    'zh-CN': '安全港域',
    en: 'Safe Harbor',
  },
  badge_open_sea: {
    'zh-TW': '外海爭鋒',
    'zh-CN': '外海争锋',
    en: 'Open Sea',
  },
  badge_outlaw_cove: {
    'zh-TW': '法外暗礁港',
    'zh-CN': '法外暗礁港',
    en: 'Lawless Cove',
  },

  // -------------------------------------------------------------------------
  // Navigation, Wind, Sails & Combat Controls Bar
  // -------------------------------------------------------------------------
  hud_wind: {
    'zh-TW': '風勢',
    'zh-CN': '风势',
    en: 'Wind',
  },
  hud_wind_mult: {
    'zh-TW': '受風 ×{mult}',
    'zh-CN': '受风 ×{mult}',
    en: 'Wind ×{mult}',
  },
  hud_qimen_active: {
    'zh-TW': '奇門順風 {sec}s',
    'zh-CN': '奇门顺风 {sec}s',
    en: 'Qimen Gale {sec}s',
  },
  hud_speed_knots: {
    'zh-TW': '{knots} 節',
    'zh-CN': '{knots} 节',
    en: '{knots} kn',
  },
  sail_0: {
    'zh-TW': '收帆停泊',
    'zh-CN': '收帆停泊',
    en: 'Sails Furled',
  },
  sail_1: {
    'zh-TW': '戰帆半張',
    'zh-CN': '战帆半张',
    en: 'Battle Sails',
  },
  sail_2: {
    'zh-TW': '滿帆破浪',
    'zh-CN': '满帆破浪',
    en: 'Full Sails',
  },
  ctrl_steer: {
    'zh-TW': '操舵 A/D · 升降帆 W/S',
    'zh-CN': '操舵 A/D · 升降帆 W/S',
    en: 'Steer A/D · Sails W/S',
  },
  ctrl_port_fire: {
    'zh-TW': '左舷齊射 Q',
    'zh-CN': '左舷齐射 Q',
    en: 'Port Broadside Q',
  },
  ctrl_starboard_fire: {
    'zh-TW': '右舷齊射 E',
    'zh-CN': '右舷齐射 E',
    en: 'Starboard Broadside E',
  },
  ctrl_auto_fire: {
    'zh-TW': '近敵齊射 Space',
    'zh-CN': '近敌齐射 Space',
    en: 'Auto Broadside Space',
  },
  ctrl_brace: {
    'zh-TW': '護舷搶修 Shift',
    'zh-CN': '护舷抢修 Shift',
    en: 'Brace & Repair Shift',
  },
  ctrl_skill: {
    'zh-TW': '門派絕學 F',
    'zh-CN': '门派绝学 F',
    en: 'Sect Skill F',
  },
  ctrl_skill_none: {
    'zh-TW': '未習絕學（入港拜訪門派）',
    'zh-CN': '未习绝学（入港拜访门派）',
    en: 'No Sect Skill (Visit a Port Sect)',
  },
  ctrl_skill_passive: {
    'zh-TW': '被動運轉中',
    'zh-CN': '被动运转中',
    en: 'Passive Active',
  },
  ctrl_ready: {
    'zh-TW': '就緒',
    'zh-CN': '就绪',
    en: 'Ready',
  },
  prompt_enter_port: {
    'zh-TW': '⚓ 入港訪問：{port}',
    'zh-CN': '⚓ 入港访问：{port}',
    en: '⚓ Enter Port: {port}',
  },
  prompt_enter_port_hint: {
    'zh-TW': '點擊按鈕或按 [R / Enter] 靠岸進城',
    'zh-CN': '点击按钮或按 [R / Enter] 靠岸进城',
    en: 'Click or press [R / Enter] to dock in town',
  },
  hud_minimap_title: {
    'zh-TW': '萬洋海圖',
    'zh-CN': '万洋海图',
    en: 'Myriad Sea Chart',
  },
  hud_respawning: {
    'zh-TW': '座艦沉沒！正由金鼎救難船拖回整修（{sec} 秒）…',
    'zh-CN': '座舰沉没！正由金鼎救难船拖回整修（{sec} 秒）…',
    en: 'Vessel sunk! Rescue tug towing back to harbor ({sec}s)…',
  },

  // -------------------------------------------------------------------------
  // Commission / Quest Tracker
  // -------------------------------------------------------------------------
  quest_tracker_title: {
    'zh-TW': '當前委託',
    'zh-CN': '当前委托',
    en: 'Active Commission',
  },
  quest_none: {
    'zh-TW': '無委託（可於港口「航海委託」承接）',
    'zh-CN': '无委托（可于港口「航海委托」承接）',
    en: 'No active commission (Accept one in Port)',
  },
  quest_ready_claim: {
    'zh-TW': '可領賞！入港即可交付',
    'zh-CN': '可领赏！入港即可交付',
    en: 'Complete! Claim reward in Port',
  },
  quest_progress_fmt: {
    'zh-TW': '進度：{cur} / {max}',
    'zh-CN': '进度：{cur} / {max}',
    en: 'Progress: {cur} / {max}',
  },

  // -------------------------------------------------------------------------
  // Port Town Modal — Tabs & Headers
  // -------------------------------------------------------------------------
  tab_town: {
    'zh-TW': '城內拜訪',
    'zh-CN': '城内拜访',
    en: 'Port Landmarks & Sects',
  },
  tab_market: {
    'zh-TW': '市舶交易所',
    'zh-CN': '市舶交易所',
    en: 'Trade Exchange',
  },
  tab_shipyard: {
    'zh-TW': '造船與改裝',
    'zh-CN': '造船与改装',
    en: 'Shipyard & Refit',
  },
  tab_crew: {
    'zh-TW': '水手招募',
    'zh-CN': '水手招募',
    en: 'Crew Roster',
  },
  tab_quests: {
    'zh-TW': '航海委託',
    'zh-CN': '航海委托',
    en: 'Commissions',
  },
  tab_tavern: {
    'zh-TW': '酒館與名人堂',
    'zh-CN': '酒馆与名人堂',
    en: 'Tavern & Hall of Fame',
  },
  btn_leave_port: {
    'zh-TW': '出港揚帆',
    'zh-CN': '出港扬帆',
    en: 'Set Sail from Port',
  },
  port_safe_repaired: {
    'zh-TW': '座艦已靠泊整修，海撈浮銀已存入庫銀',
    'zh-CN': '座舰已靠泊整修，海捞浮银已存入库银',
    en: 'Hull moored & serviced; sea salvage banked to Treasury',
  },

  // -------------------------------------------------------------------------
  // Port Town — Landmarks, NPCs & Sect Skills
  // -------------------------------------------------------------------------
  town_select_building: {
    'zh-TW': '選擇城內名勝或門派駐地拜訪',
    'zh-CN': '选择城内名胜或门派驻地拜访',
    en: 'Select a landmark or sect hall to visit',
  },
  town_sect_arsenal: {
    'zh-TW': '已習得門派絕學',
    'zh-CN': '已习得门派绝学',
    en: 'Learned Sect Arts',
  },
  skill_learned: {
    'zh-TW': '已習得',
    'zh-CN': '已习得',
    en: 'Learned',
  },
  skill_equip: {
    'zh-TW': '裝備絕學',
    'zh-CN': '装备绝学',
    en: 'Equip Skill',
  },
  skill_equipped: {
    'zh-TW': '已裝備',
    'zh-CN': '已装备',
    en: 'Equipped',
  },
  skill_passive_always: {
    'zh-TW': '被動常駐',
    'zh-CN': '被动常驻',
    en: 'Always Active (Passive)',
  },
  skill_cooldown_sec: {
    'zh-TW': '調息 {sec} 秒',
    'zh-CN': '调息 {sec} 秒',
    en: '{sec}s Cooldown',
  },
  choice_visited: {
    'zh-TW': '已領取',
    'zh-CN': '已领取',
    en: 'Claimed',
  },
  choice_cost_fmt: {
    'zh-TW': '花費 {gold} 兩',
    'zh-CN': '花费 {gold} 两',
    en: 'Cost: {gold} taels',
  },

  // -------------------------------------------------------------------------
  // Port Town — Trade Exchange (Market)
  // -------------------------------------------------------------------------
  market_specialty_badge: {
    'zh-TW': '本港特產',
    'zh-CN': '本港特产',
    en: 'Local Specialty',
  },
  market_demand_badge: {
    'zh-TW': '高價收購',
    'zh-CN': '高价收购',
    en: 'High Demand',
  },
  market_foreign_badge: {
    'zh-TW': '異國奇貨',
    'zh-CN': '异国奇货',
    en: 'Foreign Import',
  },
  market_wealth_bonus_note: {
    'zh-TW': '🪙 《財氣通神》生效中：所有賣出價格已含 +20% 加成！',
    'zh-CN': '🪙 《财气通神》生效中：所有卖出价格已含 +20% 加成！',
    en: '🪙 Aura of Sovereign Wealth active: all sell prices include +20% bonus!',
  },
  market_buy_price: {
    'zh-TW': '買入價',
    'zh-CN': '买入价',
    en: 'Buy',
  },
  market_sell_price: {
    'zh-TW': '賣出價',
    'zh-CN': '卖出价',
    en: 'Sell',
  },
  market_owned_qty: {
    'zh-TW': '持有：{qty}',
    'zh-CN': '持有：{qty}',
    en: 'In Hold: {qty}',
  },
  market_cargo_cap: {
    'zh-TW': '貨艙容量：{used} / {cap} 箱',
    'zh-CN': '货舱容量：{used} / {cap} 箱',
    en: 'Cargo Hold: {used} / {cap} crates',
  },
  btn_buy_1: {
    'zh-TW': '買入 1',
    'zh-CN': '买入 1',
    en: 'Buy 1',
  },
  btn_buy_5: {
    'zh-TW': '買入 5',
    'zh-CN': '买入 5',
    en: 'Buy 5',
  },
  btn_sell_1: {
    'zh-TW': '賣出 1',
    'zh-CN': '卖出 1',
    en: 'Sell 1',
  },
  btn_sell_all: {
    'zh-TW': '賣出全部',
    'zh-CN': '卖出全部',
    en: 'Sell All',
  },

  // -------------------------------------------------------------------------
  // Port Town — Shipyard & Refit
  // -------------------------------------------------------------------------
  shipyard_no_dock: {
    'zh-TW': '本港無大型乾塢（請前往金鼎島、青州城、月京、春雨城、靖北港或黑潮之港購艦改裝）',
    'zh-CN': '本港无大型干坞（请前往金鼎岛、青州城、月京、春雨城、靖北港或黑潮之港购舰改装）',
    en: 'No major drydock here (Visit Jinding, Qingzhou, Tsukikyo, Chunyu, Jingbei, or Blacktide to purchase or refit ships).',
  },
  shipyard_fleet_header: {
    'zh-TW': '萬洋艦種建造與換乘',
    'zh-CN': '万洋舰种建造与换乘',
    en: 'Ship Construction & Flagship Commissioning',
  },
  shipyard_upgrades_header: {
    'zh-TW': '座艦永久強化改裝',
    'zh-CN': '座舰永久强化改装',
    en: 'Permanent Ship Refits',
  },
  ship_current: {
    'zh-TW': '當前座艦',
    'zh-CN': '当前座舰',
    en: 'Current Flagship',
  },
  ship_purchase: {
    'zh-TW': '購入換乘（{cost} 兩）',
    'zh-CN': '购入换乘（{cost} 两）',
    en: 'Commission ({cost} taels)',
  },
  ship_free_switch: {
    'zh-TW': '換乘此艦',
    'zh-CN': '换乘此舰',
    en: 'Board Vessel',
  },
  ship_stats_line: {
    'zh-TW': '耐久 {hp} · 貨艙 {cargo} · 水手位 {crew} · 單舷火砲 {guns} · 基礎航速 {spd} · 減傷 {dr}%',
    'zh-CN': '耐久 {hp} · 货舱 {cargo} · 水手位 {crew} · 单舷火炮 {guns} · 基础航速 {spd} · 减伤 {dr}%',
    en: 'HP {hp} · Hold {cargo} · Crew {crew} · Guns/side {guns} · Speed {spd} · Armor {dr}%',
  },
  upgrade_level_fmt: {
    'zh-TW': 'Lv.{lvl}',
    'zh-CN': 'Lv.{lvl}',
    en: 'Lv.{lvl}',
  },
  upgrade_maxed: {
    'zh-TW': '已滿級',
    'zh-CN': '已满级',
    en: 'Max Level',
  },
  upgrade_btn_fmt: {
    'zh-TW': '強化至 Lv.{next}（{cost} 兩）',
    'zh-CN': '强化至 Lv.{next}（{cost} 两）',
    en: 'Upgrade to Lv.{next} ({cost} taels)',
  },
  upgrade_desc_hull: {
    'zh-TW': '每級提升最大船體耐久 +35 並強化護舷修復量',
    'zh-CN': '每级提升最大船体耐久 +35 并强化护舷修复量',
    en: '+35 Max Hull HP & stronger Brace repairs per level',
  },
  upgrade_desc_cannon: {
    'zh-TW': '每級提升兩舷火砲齊射威力 +14%',
    'zh-CN': '每级提升两舷火炮齐射威力 +14%',
    en: '+14% Broadside cannon damage per level',
  },
  upgrade_desc_sail: {
    'zh-TW': '每級提升巡航極速 +6% 與轉向靈活度',
    'zh-CN': '每级提升巡航极速 +6% 与转向灵活度',
    en: '+6% Top sailing speed & rudder agility per level',
  },

  // -------------------------------------------------------------------------
  // Port Town — Crew Roster
  // -------------------------------------------------------------------------
  crew_slots_fmt: {
    'zh-TW': '座艦水手編制：{used} / {cap} 隊',
    'zh-CN': '座舰水手编制：{used} / {cap} 队',
    en: 'Crew Berths Filled: {used} / {cap}',
  },
  crew_hire: {
    'zh-TW': '招募（{cost} 兩）',
    'zh-CN': '招募（{cost} 两）',
    en: 'Hire ({cost} taels)',
  },
  crew_dismiss: {
    'zh-TW': '解僱',
    'zh-CN': '解雇',
    en: 'Dismiss',
  },
  crew_hired_badge: {
    'zh-TW': '已招募',
    'zh-CN': '已招募',
    en: 'On Roster',
  },
  crew_blacktide_only: {
    'zh-TW': '僅限【黑潮之港】招募',
    'zh-CN': '仅限【黑潮之港】招募',
    en: 'Recruited only at Blacktide Haven',
  },

  // -------------------------------------------------------------------------
  // Port Town — Commissions (Quests)
  // -------------------------------------------------------------------------
  quest_accept: {
    'zh-TW': '承接委託',
    'zh-CN': '承接委托',
    en: 'Accept Commission',
  },
  quest_in_progress: {
    'zh-TW': '進行中',
    'zh-CN': '进行中',
    en: 'In Progress',
  },
  quest_claim: {
    'zh-TW': '交付領賞',
    'zh-CN': '交付领赏',
    en: 'Claim Reward',
  },
  quest_go_target_port: {
    'zh-TW': '前往目標港：{port}',
    'zh-CN': '前往目标港：{port}',
    en: 'Destination: {port}',
  },
  quest_reward_fmt: {
    'zh-TW': '賞銀 {gold} 兩 · 聲望 +{renown}',
    'zh-CN': '赏银 {gold} 两 · 声望 +{renown}',
    en: 'Reward: {gold} taels · +{renown} Renown',
  },
  quest_kind_trade: {
    'zh-TW': '商貿押運',
    'zh-CN': '商贸押运',
    en: 'Trade Delivery',
  },
  quest_kind_bounty: {
    'zh-TW': '討伐懸賞',
    'zh-CN': '讨伐悬赏',
    en: 'Naval Bounty',
  },
  quest_kind_discovery: {
    'zh-TW': '秘境探勘',
    'zh-CN': '秘境探勘',
    en: 'Sea Discovery',
  },

  // -------------------------------------------------------------------------
  // Tavern, Hall of Fame & Settings
  // -------------------------------------------------------------------------
  tavern_leaderboard_title: {
    'zh-TW': '萬洋風雲名人堂',
    'zh-CN': '万洋风云名人堂',
    en: 'Myriad Sea Hall of Fame',
  },
  tavern_discoveries_title: {
    'zh-TW': '航海探索圖鑑（{count} / {total}）',
    'zh-CN': '航海探索图鉴（{count} / {total}）',
    en: 'Charted Ports & Wonders ({count} / {total})',
  },
  settings_title: {
    'zh-TW': '航海儀表與音效設定',
    'zh-CN': '航海仪表与音效设定',
    en: 'Helm, Visual & Audio Settings',
  },
  setting_camera_shake: {
    'zh-TW': '砲擊鏡頭震動',
    'zh-CN': '炮击镜头震动',
    en: 'Broadside Camera Shake',
  },
  setting_reduce_flash: {
    'zh-TW': '降低雷火閃光特效',
    'zh-CN': '降低雷火闪光特效',
    en: 'Reduce Muzzle & Lightning Flash',
  },
  setting_audio_volume: {
    'zh-TW': '主音量',
    'zh-CN': '主音量',
    en: 'Master Volume',
  },
  setting_audio_mute: {
    'zh-TW': '靜音',
    'zh-CN': '静音',
    en: 'Mute Audio',
  },

  // -------------------------------------------------------------------------
  // Floating Sea Callouts & Combat / Economy Notifications
  // -------------------------------------------------------------------------
  callout_banked_silver: {
    'zh-TW': '⚓ 入港結算：海撈浮銀 +{gold} 兩已存入庫銀！',
    'zh-CN': '⚓ 入港结算：海捞浮银 +{gold} 两已存入库银！',
    en: '⚓ Safe Harbor: Banked +{gold} taels into Treasury!',
  },
  callout_chest_pickup: {
    'zh-TW': '撈起海上寶箱：浮銀 +{gold} 兩',
    'zh-CN': '捞起海上宝箱：浮银 +{gold} 两',
    en: 'Salvaged sea chest: +{gold} taels',
  },
  callout_chest_good: {
    'zh-TW': '撈獲漂流船貨：【{good}】×1！',
    'zh-CN': '捞获漂流船货：【{good}】×1！',
    en: 'Salvaged floating cargo: {good} ×1!',
  },
  callout_demon_core: {
    'zh-TW': '🔮 奪獲【寒北妖核】！可至靖北港帥府換取重賞！',
    'zh-CN': '🔮 夺获【寒北妖核】！可至靖北港帅府换取重赏！',
    en: '🔮 Looted a Northern Demon Core! Turn it in at Jingbei Fortress!',
  },
  callout_sunk_ship: {
    'zh-TW': '💥 擊沉【{target}】！聲望 +{renown}',
    'zh-CN': '💥 击沉【{target}】！声望 +{renown}',
    en: '💥 Sank {target}! +{renown} Renown',
  },
  callout_port_discovery: {
    'zh-TW': '🧭 新航路開闢：發現【{port}】！賞銀 +{gold} 兩 · 聲望 +{renown}',
    'zh-CN': '🧭 新航路开辟：发现【{port}】！赏银 +{gold} 两 · 声望 +{renown}',
    en: '🧭 New Port Charted: {port}! +{gold} taels · +{renown} Renown',
  },
  callout_skill_cast: {
    'zh-TW': '施展門派絕學：{skill}！',
    'zh-CN': '施展门派绝学：{skill}！',
    en: 'Unleashed Sect Art: {skill}!',
  },
  callout_quest_complete: {
    'zh-TW': '📜 達成航海委託【{title}】！獲賞 {gold} 兩、聲望 +{renown}！',
    'zh-CN': '📜 达成航海委托【{title}】！获赏 {gold} 两、声望 +{renown}！',
    en: '📜 Commission Completed [{title}]! +{gold} taels, +{renown} Renown!',
  },
  callout_whirlpool_warn: {
    'zh-TW': '🌀 誤入斷魂漩渦！拉滿風帆衝出漩心！',
    'zh-CN': '🌀 误入断魂漩涡！拉满风帆冲出漩心！',
    en: '🌀 Caught in a Soul-Severing Whirlpool! Raise full sails to break free!',
  },
  callout_not_enough_gold: {
    'zh-TW': '庫銀不足！',
    'zh-CN': '库银不足！',
    en: 'Insufficient Treasury silver!',
  },
  callout_cargo_full: {
    'zh-TW': '貨艙已滿！請先出售貨物或換乘更大船艦。',
    'zh-CN': '货舱已满！请先出售货物或换乘更大船舰。',
    en: 'Cargo hold is full! Sell goods or upgrade to a larger ship.',
  },
  callout_no_demon_core: {
    'zh-TW': '尚未持有寒北妖核（可於北溟海域擊沉寒北妖艦奪取）',
    'zh-CN': '尚未持有寒北妖核（可于北溟海域击沉寒北妖舰夺取）',
    en: 'No Northern Demon Cores carried (Sink Northern Demon Ships near Jingbei to loot one).',
  },

  // -------------------------------------------------------------------------
  // Phase 3: Day/Night Phases, Weather, World Boss HUD, Sea Chart & Auto-Sail
  // -------------------------------------------------------------------------
  timeDawn: {
    'zh-TW': '晨曦',
    'zh-CN': '晨曦',
    en: 'Dawn',
  },
  timeDay: {
    'zh-TW': '晴晝',
    'zh-CN': '晴昼',
    en: 'Midday',
  },
  timeDusk: {
    'zh-TW': '殘陽',
    'zh-CN': '残阳',
    en: 'Dusk',
  },
  timeNight: {
    'zh-TW': '星夜',
    'zh-CN': '星夜',
    en: 'Starlit Night',
  },
  weatherClear: {
    'zh-TW': '晴空萬里',
    'zh-CN': '晴空万里',
    en: 'Clear Skies',
  },
  weatherMonsoon: {
    'zh-TW': '季風疾浪',
    'zh-CN': '季风疾浪',
    en: 'Brisk Monsoon',
  },
  weatherStorm: {
    'zh-TW': '暴雨雷鳴',
    'zh-CN': '暴雨雷鸣',
    en: 'Squall & Thunder',
  },
  weatherFrostMist: {
    'zh-TW': '寒北靈霧',
    'zh-CN': '寒北灵雾',
    en: 'Northern Frost Mist',
  },
  bossBannerTitle: {
    'zh-TW': '寒北妖艦王 · 玄冰七尾妖母艦',
    'zh-CN': '寒北妖舰王 · 玄冰七尾妖母舰',
    en: 'Northern Dreadnought · Frost-Tail Flagship',
  },
  bossSetCourse: {
    'zh-TW': '鎖定討伐航線',
    'zh-CN': '锁定讨伐航线',
    en: 'Plot Intercept Course',
  },
  bossRewardHint: {
    'zh-TW': '參戰同享 350 兩與 2 枚妖核',
    'zh-CN': '参战同享 350 两与 2 枚妖核',
    en: 'Shared Bounty: 350 silver & 2 Demon Cores',
  },
  btnSeaChart: {
    'zh-TW': '萬洋海圖',
    'zh-CN': '万洋海图',
    en: 'Sea Chart',
  },
  seaChartTitle: {
    'zh-TW': '萬洋四國總海圖',
    'zh-CN': '万洋四国总海图',
    en: 'Grand Chart of the Myriad Seas',
  },
  seaChartSubtitle: {
    'zh-TW': '點擊任一港口檢視行情與設定自動航線（按 Tab 或 M 切換小地圖／全圖）',
    'zh-CN': '点击任一港口查看行情与设定自动航线（按 Tab 或 M 切换小地图／全图）',
    en: 'Click any port to inspect trade prices & plot Auto-Sail (Press Tab or M to toggle Minimap / World Map)',
  },
  minimapTabHint: {
    'zh-TW': 'Tab 切換全圖',
    'zh-CN': 'Tab 切换全图',
    en: 'Tab: World Map',
  },
  seaChartAutoSail: {
    'zh-TW': '自動航行至此港',
    'zh-CN': '自动航行至此港',
    en: 'Auto-Sail to Port',
  },
  seaChartCancelAuto: {
    'zh-TW': '取消自動航行',
    'zh-CN': '取消自动航线',
    en: 'Cancel Auto-Sail',
  },
  seaChartDistance: {
    'zh-TW': '航程距離',
    'zh-CN': '航程距离',
    en: 'Distance',
  },
  seaChartUnitZhang: {
    'zh-TW': '丈',
    'zh-CN': '丈',
    en: 'leagues',
  },
  seaChartSpecialties: {
    'zh-TW': '本港特產（買進）',
    'zh-CN': '本港特产（买进）',
    en: 'Local Specialties (Buy)',
  },
  seaChartDemands: {
    'zh-TW': '高價收購（賣出）',
    'zh-CN': '高价收购（卖出）',
    en: 'High Demand (Sell)',
  },
  seaChartHoldProfit: {
    'zh-TW': '貨艙預估獲利',
    'zh-CN': '货舱预估获利',
    en: 'Est. Cargo Profit Here',
  },
  seaChartNoCargo: {
    'zh-TW': '貨艙目前無商貨',
    'zh-CN': '货舱目前无商货',
    en: 'No trade cargo aboard',
  },
  seaChartClickPort: {
    'zh-TW': '點選左側海圖上的港口或妖艦王標記',
    'zh-CN': '点选左侧海图上的港口或妖舰王标记',
    en: 'Select a port or the Dreadnought marker on the chart',
  },
  seaChartLegendYou: {
    'zh-TW': '本艦位置',
    'zh-CN': '本舰位置',
    en: 'Your Ship',
  },
  seaChartLegendBoss: {
    'zh-TW': '寒北妖艦王',
    'zh-CN': '寒北妖舰王',
    en: 'Demon Dreadnought',
  },
  seaChartLegendRelic: {
    'zh-TW': '漂流秘寶',
    'zh-CN': '漂流秘宝',
    en: 'Drift Relic',
  },
  seaChartLegendWhirlpool: {
    'zh-TW': '斷魂漩渦',
    'zh-CN': '断魂漩涡',
    en: 'Whirlpool',
  },
  autoSailActive: {
    'zh-TW': '自動航行 → {target}（{dist} 丈）',
    'zh-CN': '自动航行 → {target}（{dist} 丈）',
    en: 'Auto-Sail → {target} ({dist} leagues)',
  },
  autoSailArrived: {
    'zh-TW': '已抵達 {target} 外港，自動航行結束。',
    'zh-CN': '已抵达 {target} 外港，自动航行结束。',
    en: 'Arrived off {target}. Auto-Sail disengaged.',
  },
  autoSailCancelled: {
    'zh-TW': '已改為手動掌舵。',
    'zh-CN': '已改为手动掌舵。',
    en: 'Manual helm engaged.',
  },
  dmgCrit: {
    'zh-TW': '破甲重創',
    'zh-CN': '破甲重创',
    en: 'Heavy Hit',
  },
  relicFound: {
    'zh-TW': '秘寶加護',
    'zh-CN': '秘宝加护',
    en: 'Relic Blessing',
  },

  // -------------------------------------------------------------------------
  // Phase 4: Escort Fleet, Dynamic Four-Kingdom Market Booms & Voyage Codex
  // -------------------------------------------------------------------------
  escortSectionTitle: {
    'zh-TW': '艦隊編組・護航副艦',
    'zh-CN': '舰队编组・护航副舰',
    en: 'Escort Fleet (Wingmen)',
  },
  escortSectionHint: {
    'zh-TW': '可於船塢編組最多 3 艘護航副艦組成四艦大艦隊，隨旗艦列陣航行、擴充艙容與護航火力。',
    'zh-CN': '可于船坞编组最多 3 艘护航副舰组成四舰大舰队，随旗舰列阵航行、扩充舱容与护航火力。',
    en: 'Commission up to 3 escort ships at shipyards for a 4-ship armada—sail in formation, expand cargo hold, and deliver broadside cover.',
  },
  escortBuyBtn: {
    'zh-TW': '編組出航',
    'zh-CN': '编组出航',
    en: 'Commission',
  },
  escortDismissBtn: {
    'zh-TW': '解編退銀',
    'zh-CN': '解编退银',
    en: 'Dismiss (+40%)',
  },
  escortFull: {
    'zh-TW': '副艦編制已滿（3 / 3）',
    'zh-CN': '副舰编制已满（3 / 3）',
    en: 'Escort Slots Full (3 / 3)',
  },
  escortHudLabel: {
    'zh-TW': '副艦',
    'zh-CN': '副舰',
    en: 'Escorts',
  },
  escortNone: {
    'zh-TW': '尚未編組護航副艦',
    'zh-CN': '尚未编组护航副舰',
    en: 'No escort ships commissioned',
  },
  marketBoomTag: {
    'zh-TW': '🔥 熱銷 +45%',
    'zh-CN': '🔥 热销 +45%',
    en: '🔥 Boom +45%',
  },
  marketTickerPrefix: {
    'zh-TW': '商市快訊',
    'zh-CN': '商市快讯',
    en: 'Market Boom',
  },
  marketBoomTimeLeft: {
    'zh-TW': '剩餘 {sec} 秒',
    'zh-CN': '剩余 {sec} 秒',
    en: '{sec}s left',
  },
  codexSummaryTitle: {
    'zh-TW': '萬洋航行圖鑑',
    'zh-CN': '万洋航行图鉴',
    en: 'Voyage Chronicle',
  },
  codexPortsVisited: {
    'zh-TW': '已探訪港島',
    'zh-CN': '已探访港岛',
    en: 'Ports Charted',
  },
  codexSectsLearned: {
    'zh-TW': '已習得絕學',
    'zh-CN': '已习得绝学',
    en: 'Sect Arts Learned',
  },
  codexFleetSize: {
    'zh-TW': '護航副艦編隊',
    'zh-CN': '护航副舰编队',
    en: 'Escort Wingmen',
  },

  // -------------------------------------------------------------------------
  // Phase 6: Four-Kingdom Reputation & Sea Encounters
  // -------------------------------------------------------------------------
  repLabel: {
    'zh-TW': '國度聲望',
    'zh-CN': '国度声望',
    en: 'Kingdom Standing',
  },
  repPerkFmt: {
    'zh-TW': '買 -{disc}%・賣 +{bonus}%',
    'zh-CN': '买 -{disc}%・卖 +{bonus}%',
    en: 'Buy -{disc}% · Sell +{bonus}%',
  },
  repFreeRepair: {
    'zh-TW': '免費入港修船',
    'zh-CN': '免费入港修船',
    en: 'Free Dock Repair',
  },
  encounterTickerPrefix: {
    'zh-TW': '海上急訊',
    'zh-CN': '海上急讯',
    en: 'Sea Signal',
  },
  encounterSetCourse: {
    'zh-TW': '馳援航線',
    'zh-CN': '驰援航线',
    en: 'Plot Rescue Course',
  },
  seaChartLegendEncounter: {
    'zh-TW': '海上急訊',
    'zh-CN': '海上急讯',
    en: 'Sea Signal',
  },

  // -------------------------------------------------------------------------
  // Graphics Quality Settings
  // -------------------------------------------------------------------------
  setting_quality: {
    'zh-TW': '畫面品質',
    'zh-CN': '画面品质',
    en: 'Graphics Quality',
  },
  quality_low: {
    'zh-TW': '省電 (1×)',
    'zh-CN': '省电 (1×)',
    en: 'Low (1×)',
  },
  quality_medium: {
    'zh-TW': '標準 (1.5×)',
    'zh-CN': '标准 (1.5×)',
    en: 'Medium (1.5×)',
  },
  quality_high: {
    'zh-TW': '高畫質 (2× 高清)',
    'zh-CN': '高画质 (2× 高清)',
    en: 'High (2× HD)',
  },
  quality_ultra: {
    'zh-TW': '極致 (原生 2.5×)',
    'zh-CN': '极致 (原生 2.5×)',
    en: 'Ultra (2.5×)',
  },

  // -------------------------------------------------------------------------
  // Phase 8: Fleet Formations & Maritime Honors (Achievements)
  // -------------------------------------------------------------------------
  formationLine: {
    'zh-TW': '破浪縱陣 (+12% 航速)',
    'zh-CN': '破浪纵阵 (+12% 航速)',
    en: 'Line Ahead (+12% Speed)',
  },
  formationWedge: {
    'zh-TW': '火網鋒矢 (+15% 砲傷)',
    'zh-CN': '火网锋矢 (+15% 炮伤)',
    en: 'Attack Wedge (+15% Dmg)',
  },
  formationCrane: {
    'zh-TW': '護商鶴翼 (-15% 承傷)',
    'zh-CN': '护商鹤翼 (-15% 承伤)',
    en: 'Crane Guard (-15% Taken)',
  },
  formationShortLine: {
    'zh-TW': '破浪縱陣',
    'zh-CN': '破浪纵阵',
    en: 'Line Ahead',
  },
  formationShortWedge: {
    'zh-TW': '火網鋒矢',
    'zh-CN': '火网锋矢',
    en: 'Attack Wedge',
  },
  formationShortCrane: {
    'zh-TW': '護商鶴翼',
    'zh-CN': '护商鹤翼',
    en: 'Crane Guard',
  },
  achTitle: {
    'zh-TW': '萬洋航海勳章',
    'zh-CN': '万洋航海勋章',
    en: 'Maritime Honors',
  },
  achExplorer: {
    'zh-TW': '四海行者 (6 港)',
    'zh-CN': '四海行者 (6 港)',
    en: 'Sea Explorer (6 Ports)',
  },
  achSlayer: {
    'zh-TW': '斬妖先鋒 (擊沉 3 艦)',
    'zh-CN': '斩妖先锋 (击沉 3 舰)',
    en: 'Demon Vanguard (3 Sunk)',
  },
  achTycoon: {
    'zh-TW': '萬商巨賈 (1000 兩)',
    'zh-CN': '万商巨贾 (1000 两)',
    en: 'Grand Merchant (1000+)',
  },
  achAdmiral: {
    'zh-TW': '艦隊提督 (2 副艦)',
    'zh-CN': '舰队提督 (2 副舰)',
    en: 'Fleet Admiral (2 Escorts)',
  },
  achMaster: {
    'zh-TW': '宗門傳人 (2 絕學)',
    'zh-CN': '宗门传人 (2 绝学)',
    en: 'Sect Disciple (2 Arts)',
  },
  achNoble: {
    'zh-TW': '四國國士 (聲望 80)',
    'zh-CN': '四国国士 (声望 80)',
    en: 'Realm Envoy (80 Rep)',
  },

  // -------------------------------------------------------------------------
  // Phase 9: Canon Sect Storylines, Harbor Rumors & Abyssal Jade Leviathan
  // -------------------------------------------------------------------------
  storySectionTitle: {
    'zh-TW': '四國門派奇遇主線',
    'zh-CN': '四国门派奇遇主线',
    en: 'Canon Sect Storylines',
  },
  storyChapterFmt: {
    'zh-TW': '第 {n} / {total} 幕',
    'zh-CN': '第 {n} / {total} 幕',
    en: 'Chapter {n} / {total}',
  },
  storyCompleted: {
    'zh-TW': '已圓滿完結',
    'zh-CN': '已圆满完结',
    en: 'Chronicle Complete',
  },
  storyAdvanceBtn: {
    'zh-TW': '推進劇情・領取賞賜',
    'zh-CN': '推进剧情・领取赏赐',
    en: 'Advance Chapter',
  },
  storyPlotBtn: {
    'zh-TW': '航線指引',
    'zh-CN': '航线指引',
    en: 'Plot Course',
  },
  storyNeedPortFmt: {
    'zh-TW': '請航行至 {port} 推進',
    'zh-CN': '请航行至 {port} 推进',
    en: 'Sail to {port} to advance',
  },
  btnHearRumor: {
    'zh-TW': '🍵 打聽本港江湖傳聞',
    'zh-CN': '🍵 打听本港江湖传闻',
    en: '🍵 Hear Harbor Rumors',
  },
  serpentName: {
    'zh-TW': '滄海玄蛟・萬洋玄鱗',
    'zh-CN': '沧海玄蛟・万洋玄鳞',
    en: 'Abyssal Jade Leviathan',
  },
  serpentRewardHint: {
    'zh-TW': '參戰同享 320 兩、1 妖核與四國聲望',
    'zh-CN': '参战同享 320 两、1 妖核与四国声望',
    en: 'Shared Bounty: 320 silver, 1 Core & Realm Rep',
  },
  seaChartLegendSerpent: {
    'zh-TW': '滄海玄蛟',
    'zh-CN': '沧海玄蛟',
    en: 'Sea Leviathan',
  },

  // -------------------------------------------------------------------------
  // Phase 10 (v1.0): Bulk Market Actions, Shipyard Repair & Combat Lock HUD
  // -------------------------------------------------------------------------
  marketBuyMax: {
    'zh-TW': '買滿',
    'zh-CN': '买满',
    en: 'Buy Max',
  },
  marketSellAll: {
    'zh-TW': '全售',
    'zh-CN': '全售',
    en: 'Sell All',
  },
  shipyardRepairTitle: {
    'zh-TW': '船體緊急修補',
    'zh-CN': '船体紧急修补',
    en: 'Emergency Hull Repair',
  },
  shipyardRepairBtn: {
    'zh-TW': '🔧 修補船體（{cost} 兩）',
    'zh-CN': '🔧 修补船体（{cost} 两）',
    en: '🔧 Repair Hull ({cost} silver)',
  },
  shipyardRepairFree: {
    'zh-TW': '🔧 免費修補船體',
    'zh-CN': '🔧 免费修补船体',
    en: '🔧 Free Hull Repair',
  },
  shipyardHullFull: {
    'zh-TW': '船體完好無損',
    'zh-CN': '船体完好无损',
    en: 'Hull Full',
  },
  combatLockPort: {
    'zh-TW': '🎯 左舷鎖定：{target}（按 Q 齊射！）',
    'zh-CN': '🎯 左舷锁定：{target}（按 Q 齐射！）',
    en: '🎯 Port Lock: {target} (Press Q!)',
  },
  combatLockStarboard: {
    'zh-TW': '🎯 右舷鎖定：{target}（按 E 齊射！）',
    'zh-CN': '🎯 右舷锁定：{target}（按 E 齐射！）',
    en: '🎯 Starboard Lock: {target} (Press E!)',
  },

  // -------------------------------------------------------------------------
  // Phase 11 (v1.1): Mobile & Tablet Responsive UX/UI Overhaul
  // -------------------------------------------------------------------------
  hudExpand: {
    'zh-TW': '展開狀態',
    'zh-CN': '展开状态',
    en: 'Expand HUD',
  },
  hudMinimize: {
    'zh-TW': '收合狀態',
    'zh-CN': '收合状态',
    en: 'Minimize HUD',
  },
  hudMenu: {
    'zh-TW': '選單',
    'zh-CN': '菜单',
    en: 'Menu',
  },
  hudClearView: {
    'zh-TW': '透明視野',
    'zh-CN': '透明视野',
    en: 'Clear View',
  },
  touchSailUp: {
    'zh-TW': '揚帆',
    'zh-CN': '扬帆',
    en: 'Sail +',
  },
  touchSailDown: {
    'zh-TW': '收帆',
    'zh-CN': '收帆',
    en: 'Sail −',
  },
  touchBrace: {
    'zh-TW': '護舷',
    'zh-CN': '护舷',
    en: 'Brace',
  },
  touchChart: {
    'zh-TW': '海圖',
    'zh-CN': '海图',
    en: 'Chart',
  },

  // -------------------------------------------------------------------------
  // Phase 12 (v1.2): Gamepad / Controller Support, Fullscreen & Lighting Toggle
  // -------------------------------------------------------------------------
  fullscreenEnter: {
    'zh-TW': '全螢幕',
    'zh-CN': '全屏',
    en: 'Fullscreen',
  },
  fullscreenExit: {
    'zh-TW': '退出全螢幕',
    'zh-CN': '退出全屏',
    en: 'Exit Fullscreen',
  },
  gamepadConnected: {
    'zh-TW': '🎮 已偵測到手把控制器',
    'zh-CN': '🎮 已检测到手柄控制器',
    en: '🎮 Controller connected',
  },
  launchTouchControlsHtml: {
    'zh-TW': '<span>◀▶ 操舵轉向</span><span>▲▼ 升降風帆</span><span>💥 一鍵齊射</span><span>🤏 雙指縮放視角</span>',
    'zh-CN': '<span>◀▶ 操舵转向</span><span>▲▼ 升降风帆</span><span>💥 一键齐射</span><span>🤏 双指缩放视角</span>',
    en: '<span>◀▶ Steer</span><span>▲▼ Sails</span><span>💥 Auto Broadside</span><span>🤏 Pinch Zoom</span>',
  },
  launchGamepadControlsHtml: {
    'zh-TW': '<span>左搖桿 操舵</span><span>十字鍵 升降帆</span><span>LT/RT 左右齊射</span><span>LB 護舷 · Y 絕學</span><span>View 海圖</span>',
    'zh-CN': '<span>左摇杆 操舵</span><span>十字键 升降帆</span><span>LT/RT 左右齐射</span><span>LB 护舷 · Y 绝学</span><span>View 海图</span>',
    en: '<span>L-Stick Steer</span><span>D-Pad Sails</span><span>LT/RT Broadsides</span><span>LB Brace · Y Skill</span><span>View Chart</span>',
  },
  lightAuto: {
    'zh-TW': '🌓 自動晝夜',
    'zh-CN': '🌓 自动昼夜',
    en: '🌓 Auto Sky',
  },
  lightNight: {
    'zh-TW': '🌙 月夜燈火',
    'zh-CN': '🌙 月夜灯火',
    en: '🌙 Night Glow',
  },
  lightDusk: {
    'zh-TW': '🌅 金暉黃昏',
    'zh-CN': '🌅 金晖黄昏',
    en: '🌅 Golden Dusk',
  },
  lightDay: {
    'zh-TW': '☀️ 正午晴海',
    'zh-CN': '☀️ 正午晴海',
    en: '☀️ Bright Day',
  },

  // -------------------------------------------------------------------------
  // Phase 13 (v1.3): Tavern Crew Feast & High Morale Buff
  // -------------------------------------------------------------------------
  tavernFeastTitle: {
    'zh-TW': '🍻 酒館豪飲饗宴',
    'zh-CN': '🍻 酒馆豪饮盛宴',
    en: '🍻 Tavern Crew Feast',
  },
  tavernFeastDesc: {
    'zh-TW': '請全艦水手痛飲美酒！立即恢復 25 耐久，並獲得 3 分鐘「士氣如虹」（航速 +12%、裝填 +15%、護舷搶修 +20%）。',
    'zh-CN': '请全舰水手痛饮美酒！立即恢复 25 耐久，并获得 3 分钟“士气如虹”（航速 +12%、装填 +15%、护舷抢修 +20%）。',
    en: 'Buy a round for the crew! Instantly restores 25 HP and grants 3 min High Morale (+12% Speed, +15% Reload, +20% Brace Heal).',
  },
  tavernFeastBtn: {
    'zh-TW': '🍻 請客痛飲（35 兩）',
    'zh-CN': '🍻 请客痛饮（35 两）',
    en: '🍻 Treat Crew (35 Silver)',
  },
  tavernFeastActive: {
    'zh-TW': '🍻 士氣如虹',
    'zh-CN': '🍻 士气如虹',
    en: '🍻 High Morale',
  },

  // -------------------------------------------------------------------------
  // Phase 14 (v1.4): Myriad Sea Wonders & Explorer Codex
  // -------------------------------------------------------------------------
  wondersTitle: {
    'zh-TW': '🔭 萬洋奇觀圖鑑',
    'zh-CN': '🔭 万洋奇观图鉴',
    en: '🔭 Myriad Sea Wonders',
  },
  wondersSubtitle: {
    'zh-TW': '探索遍布四國萬洋的八大傳奇奇觀，點選「設定航線」自動航向未知海域！',
    'zh-CN': '探索遍布四国万洋的八大传奇奇观，点选“设定航线”自动航向未知海域！',
    en: 'Discover 8 legendary landmarks across the Myriad Seas. Click Plot Course to auto-sail!',
  },
  wonderUncharted: {
    'zh-TW': '未探索奇觀',
    'zh-CN': '未探索奇观',
    en: 'Uncharted Wonder',
  },
  wonderCharted: {
    'zh-TW': '★ 已紀錄',
    'zh-CN': '★ 已记录',
    en: '★ Charted',
  },
  wonderPlotCourse: {
    'zh-TW': '🧭 鎖定航線',
    'zh-CN': '🧭 锁定航线',
    en: '🧭 Plot Course',
  },
  wonderGrandExplorer: {
    'zh-TW': '🌟 萬洋大探險家（全奇觀制霸！）',
    'zh-CN': '🌟 万洋大探险家（全奇观制霸！）',
    en: '🌟 Grand Explorer (All Wonders Charted!)',
  },
  chartLegendWonder: {
    'zh-TW': '✦ 海上奇觀',
    'zh-CN': '✦ 海上奇观',
    en: '✦ Sea Wonder',
  },

  // -------------------------------------------------------------------------
  // Phase 15 (v1.5): Legendary Naval Officers
  // -------------------------------------------------------------------------
  officersSectionTitle: {
    'zh-TW': '🎖️ 萬洋名將副官',
    'zh-CN': '🎖️ 万洋名将副官',
    en: '🎖️ Legendary Naval Officers',
  },
  officersSectionSubtitle: {
    'zh-TW': '於四國名港尋訪名將招募為副官，隨時於港口任命 1 位出戰提供艦隊專屬加成！',
    'zh-CN': '于四国名港寻访名将招募为副官，随时于港口任命 1 位出战提供舰队专属加成！',
    en: 'Recruit iconic officers at their home ports and appoint 1 active First Mate for fleet-wide perks!',
  },
  officerRecruitBtn: {
    'zh-TW': '招募副官',
    'zh-CN': '招募副官',
    en: 'Recruit',
  },
  officerAssignBtn: {
    'zh-TW': '🎖️ 任命出戰',
    'zh-CN': '🎖️ 任命出战',
    en: '🎖️ Appoint',
  },
  officerActiveBadge: {
    'zh-TW': '★ 出戰中',
    'zh-CN': '★ 出战中',
    en: '★ Active',
  },
  officerSailToPort: {
    'zh-TW': '🧭 前往尋訪',
    'zh-CN': '🧭 前往寻访',
    en: '🧭 Sail to Port',
  },
  officerHudPrefix: {
    'zh-TW': '🎖️ 副官：',
    'zh-CN': '🎖️ 副官：',
    en: '🎖️ First Mate: ',
  },
  officerNone: {
    'zh-TW': '未任命副官',
    'zh-CN': '未任命副官',
    en: 'No First Mate',
  },

  // -------------------------------------------------------------------------
  // Phase 16 (v1.6): Port Investment & Maritime Dividends
  // -------------------------------------------------------------------------
  investTitle: {
    'zh-TW': '🏛️ 港埠商會投資',
    'zh-CN': '🏛️ 港埠商会投资',
    en: '🏛️ Port Guild Investment',
  },
  investSubtitle: {
    'zh-TW': '投資銀兩提升港埠繁榮度，永久享有進貨折扣、賣價加成與每分鐘商棧分紅！',
    'zh-CN': '投资银两提升港埠繁荣度，永久享有进货折扣、卖价加成与每分钟商栈分红！',
    en: 'Invest silver to grow port prosperity—unlock permanent trade perks and periodic guild dividends!',
  },
  investBtn: {
    'zh-TW': '💰 投資繁榮',
    'zh-CN': '💰 投资繁荣',
    en: '💰 Invest',
  },
  investMaxed: {
    'zh-TW': '👑 已達最高繁榮（港埠商主）',
    'zh-CN': '👑 已达最高繁荣（港埠商主）',
    en: '👑 Max Prosperity (Port Patron)',
  },
  investPatronBadge: {
    'zh-TW': '👑 港埠商主 · 免費搶修',
    'zh-CN': '👑 港埠商主 · 免费抢修',
    en: '👑 Port Patron · Free Repair',
  },
  investBuyDisc: {
    'zh-TW': '進貨折扣',
    'zh-CN': '进货折扣',
    en: 'Buy Discount',
  },
  investSellBonus: {
    'zh-TW': '賣價加成',
    'zh-CN': '卖价加成',
    en: 'Sell Bonus',
  },
  investDividendRate: {
    'zh-TW': '全洋商棧分紅',
    'zh-CN': '全洋商栈分红',
    en: 'Guild Dividend',
  },
  investPerMin: {
    'zh-TW': '兩／分鐘',
    'zh-CN': '两／分钟',
    en: 'silver / min',
  },
  chartLegendPatron: {
    'zh-TW': '👑 商主港埠',
    'zh-CN': '👑 商主港埠',
    en: '👑 Patron Port',
  },

  // -------------------------------------------------------------------------
  // Phase 17 (v1.7): Legendary Treasure Maps
  // -------------------------------------------------------------------------
  treasureMapTitle: {
    'zh-TW': '🗺️ 神秘藏寶圖',
    'zh-CN': '🗺️ 神秘藏宝图',
    en: '🗺️ Mysterious Treasure Map',
  },
  treasureMapDesc: {
    'zh-TW': '向酒館老水手打探傳奇沉船座標（80 兩），依海圖 ✖ 標記航往尋寶贏取巨額銀兩與妖核！',
    'zh-CN': '向酒馆老水手打探传奇沉船坐标（80 两），依海图 ✖ 标记航往寻宝赢取巨额银两与妖核！',
    en: 'Buy a secret shipwreck chart (80 silver) from the tavern cartographer and sail to the ✖ mark for huge spoils!',
  },
  treasureMapBuyBtn: {
    'zh-TW': '🗺️ 購買藏寶圖（80 兩）',
    'zh-CN': '🗺️ 购买藏宝图（80 两）',
    en: '🗺️ Buy Treasure Map (80 Silver)',
  },
  treasureMapActiveLabel: {
    'zh-TW': '✖ 進行中尋寶',
    'zh-CN': '✖ 进行中寻宝',
    en: '✖ Active Treasure Hunt',
  },
  treasureMapSailBtn: {
    'zh-TW': '🧭 鎖定尋寶航線',
    'zh-CN': '🧭 锁定寻宝航线',
    en: '🧭 Sail to Treasure',
  },
  treasureMapFoundCount: {
    'zh-TW': '已尋獲寶藏',
    'zh-CN': '已寻获宝藏',
    en: 'Treasures Found',
  },
  chartLegendTreasure: {
    'zh-TW': '✖ 藏寶座標',
    'zh-CN': '✖ 藏宝坐标',
    en: '✖ Treasure X',
  },

  // -------------------------------------------------------------------------
  // Phase 18 (v1.8): Tactical Broadside Ammo Types
  // -------------------------------------------------------------------------
  ammoRound: {
    'zh-TW': '鐵彈',
    'zh-CN': '铁弹',
    en: 'Round',
  },
  ammoChain: {
    'zh-TW': '鏈彈',
    'zh-CN': '链弹',
    en: 'Chain',
  },
  ammoFire: {
    'zh-TW': '火油',
    'zh-CN': '火油',
    en: 'Fire',
  },
  ammoRoundDesc: {
    'zh-TW': '實心鐵彈（均衡破甲傷害）',
    'zh-CN': '实心铁弹（均衡破甲伤害）',
    en: 'Iron Round Shot (Balanced Hull Damage)',
  },
  ammoChainDesc: {
    'zh-TW': '破帆鏈彈（命中緩速 -40%）',
    'zh-CN': '破帆链弹（命中减速 -40%）',
    en: 'Chain Shot (-40% Enemy Speed)',
  },
  ammoFireDesc: {
    'zh-TW': '春雨火油彈（點燃船艙持續灼燒）',
    'zh-CN': '春雨火油弹（点燃船舱持续灼烧）',
    en: 'Fire Shot (Ignites Hull Burn DoT)',
  },

  // -------------------------------------------------------------------------
  // Phase 19 (v1.9): Legendary Bow Figureheads
  // -------------------------------------------------------------------------
  figureheadsTitle: {
    'zh-TW': '🐉 傳奇船首像鍛造',
    'zh-CN': '🐉 传奇船首像锻造',
    en: '🐉 Legendary Bow Figureheads',
  },
  figureheadsSubtitle: {
    'zh-TW': '為座艦船頭鑄造四國神獸與御用尊像，3D 實裝於船首並賦予全艦永久光環！',
    'zh-CN': '为座舰船头铸造四国神兽与御用尊像，3D 实装于船首并赋予全舰永久光环！',
    en: "Forge mythical figureheads mounted in 3D on your ship's bow for permanent fleet auras!",
  },
  figureheadForgeBtn: {
    'zh-TW': '🔨 鑄造裝備',
    'zh-CN': '🔨 铸造装备',
    en: '🔨 Forge & Mount',
  },
  figureheadEquipBtn: {
    'zh-TW': '⚓ 裝備船首',
    'zh-CN': '⚓ 装备船首',
    en: '⚓ Mount',
  },
  figureheadActiveBadge: {
    'zh-TW': '★ 已實裝船首',
    'zh-CN': '★ 已实装船首',
    en: '★ Mounted',
  },

  // -------------------------------------------------------------------------
  // Phase 20 (v2.0): 60-Officer Roster — Filters, Rarity & Unlock Quests
  // -------------------------------------------------------------------------
  officerFilterHere: {
    'zh-TW': '📍 本港可募',
    'zh-CN': '📍 本港可募',
    en: '📍 This Port',
  },
  officerFilterAll: {
    'zh-TW': '全部',
    'zh-CN': '全部',
    en: 'All',
  },
  officerFilterRecruited: {
    'zh-TW': '已招募',
    'zh-CN': '已招募',
    en: 'Recruited',
  },
  officerRarityRegular: {
    'zh-TW': '普通',
    'zh-CN': '普通',
    en: 'Regular',
  },
  officerRarityRare: {
    'zh-TW': '稀有',
    'zh-CN': '稀有',
    en: 'Rare',
  },
  officerRaritySuper: {
    'zh-TW': '超稀有',
    'zh-CN': '超稀有',
    en: 'Super',
  },
  officerRarityLegendary: {
    'zh-TW': '傳說',
    'zh-CN': '传说',
    en: 'Legendary',
  },
  officerQuestLocked: {
    'zh-TW': '🔒 解鎖試煉',
    'zh-CN': '🔒 解锁试炼',
    en: '🔒 Unlock Quest',
  },
  officerQuestCleared: {
    'zh-TW': '✅ 試煉已通過',
    'zh-CN': '✅ 试炼已通过',
    en: '✅ Quest Cleared',
  },
  officerNeedQuestBtn: {
    'zh-TW': '🔒 需先完成試煉',
    'zh-CN': '🔒 需先完成试炼',
    en: '🔒 Solve Quest First',
  },
  officerEmptyFilter: {
    'zh-TW': '此篩選條件下尚無副官。',
    'zh-CN': '此筛选条件下尚无副官。',
    en: 'No officers match this filter.',
  },

  // -------------------------------------------------------------------------
  // Phase 21 (v2.1): 3-Slot Officer Bridge Deck & Star Promotion
  // -------------------------------------------------------------------------
  officerSlotNavigator: {
    'zh-TW': '🧭 領航長',
    'zh-CN': '🧭 领航长',
    en: '🧭 Navigator',
  },
  officerSlotGunner: {
    'zh-TW': '⚔️ 砲術長',
    'zh-CN': '⚔️ 炮术长',
    en: '⚔️ Master Gunner',
  },
  officerSlotQuartermaster: {
    'zh-TW': '⚖️ 大掌櫃',
    'zh-CN': '⚖️ 大掌柜',
    en: '⚖️ Quartermaster',
  },
  officerSlotEmpty: {
    'zh-TW': '空席（待任命）',
    'zh-CN': '空席（待任命）',
    en: 'Empty Post',
  },
  officerPromoteBtn: {
    'zh-TW': '⬆️ 升星',
    'zh-CN': '⬆️ 升星',
    en: '⬆️ Promote',
  },
  officerMaxStars: {
    'zh-TW': '★★★ 滿星巔峰',
    'zh-CN': '★★★ 满星巅峰',
    en: '★★★ Max Stars',
  },
  officerDeckTitle: {
    'zh-TW': '⚓ 旗艦艦橋三席（全席加成疊加）',
    'zh-CN': '⚓ 旗舰舰桥三席（全席加成叠加）',
    en: '⚓ Flagship Bridge (3 Stacked Posts)',
  },
  officerUnassignBtn: {
    'zh-TW': '卸任',
    'zh-CN': '卸任',
    en: 'Remove',
  },

  // -------------------------------------------------------------------------
  // Phase 22 (v2.2): Custom Ship Cabins & 10 Ship Classes
  // -------------------------------------------------------------------------
  cabinsTitle: {
    'zh-TW': '🏗️ 自由船艙改裝（大航海時代式配艙）',
    'zh-CN': '🏗️ 自由船舱改装（大航海时代式配舱）',
    en: '🏗️ Custom Ship Cabins',
  },
  cabinsSubtitle: {
    'zh-TW': '依艦種艙位自由加裝貨艙、重砲艙、兵艙、裝甲艙、艦醫室或瞭望艙，同類船艙效果可疊加！',
    'zh-CN': '依舰种舱位自由加装货舱、重炮舱、兵舱、装甲舱、舰医室或瞭望舱，同类船舱效果可叠加！',
    en: 'Customize your ship’s cabin slots with Cargo, Gun Deck, Quarters, Armor, Infirmary, or Navigator modules—effects stack!',
  },
  cabinSlotLabel: {
    'zh-TW': '艙位',
    'zh-CN': '舱位',
    en: 'Slot',
  },
  cabinEmpty: {
    'zh-TW': '空置艙位（待改裝）',
    'zh-CN': '空置舱位（待改装）',
    en: 'Empty Slot',
  },
  cabinInstallBtn: {
    'zh-TW': '改裝',
    'zh-CN': '改装',
    en: 'Install',
  },

  // -------------------------------------------------------------------------
  // Phase 23 + Phase 24 (v2.4): Long-Range Artillery, Boarding & Port Siege
  // -------------------------------------------------------------------------
  btnLongShot: {
    'zh-TW': '遠距砲擊',
    'zh-CN': '远距炮击',
    en: 'Long Shot',
  },
  btnBoarding: {
    'zh-TW': '接舷肉搏',
    'zh-CN': '接舷肉搏',
    en: 'Boarding',
  },
  touchLongShot: {
    'zh-TW': '🎯 遠砲',
    'zh-CN': '🎯 远炮',
    en: '🎯 Long',
  },
  touchBoard: {
    'zh-TW': '⚔️ 接舷',
    'zh-CN': '⚔️ 接舷',
    en: '⚔️ Board',
  },
  portSiegeTitle: {
    'zh-TW': '🏰 港埠要塞防務',
    'zh-CN': '🏰 港埠要塞防务',
    en: '🏰 Harbor Fortifications',
  },
  portSiegeBombardBtn: {
    'zh-TW': '💥 砲擊攻港（敵對開戰）',
    'zh-CN': '💥 炮击攻港（敌对开战）',
    en: '💥 Bombard Port (Siege)',
  },
  portSiegeOccupiedBy: {
    'zh-TW': '🚩 暫時佔領中：',
    'zh-CN': '🚩 暂时占领中：',
    en: '🚩 Occupied by: ',
  },
  portSiegePerks: {
    'zh-TW': '佔領紅利：買貨 -15% · 賣貨 +20% · 免費修船 · 友軍岸砲',
    'zh-CN': '占领红利：买货 -15% · 卖货 +20% · 免费修船 · 友军岸炮',
    en: 'Occupation Perks: -15% Buy · +20% Sell · Free Repair · Friendly Batteries',
  },
  portSiegePeaceful: {
    'zh-TW': '和平防務完好',
    'zh-CN': '和平防务完好',
    en: 'Peaceful Garrison',
  },
  chartLegendOccupied: {
    'zh-TW': '🚩 佔領港埠',
    'zh-CN': '🚩 占领港埠',
    en: '🚩 Occupied Port',
  },

  // -------------------------------------------------------------------------
  // Phase 25 (v2.5): Kingdom, Port & 7-Sect Affinity
  // -------------------------------------------------------------------------
  affinityTitle: {
    'zh-TW': '🤝 港埠支持度與國家外交',
    'zh-CN': '🤝 港埠支持度与国家外交',
    en: '🤝 Port Support & Kingdom Diplomacy',
  },
  affinityPortLabel: {
    'zh-TW': '本港支持度',
    'zh-CN': '本港支持度',
    en: 'Port Support',
  },
  affinityKingdomLabel: {
    'zh-TW': '國家友好度',
    'zh-CN': '国家友好度',
    en: 'Kingdom Relations',
  },
  affinityDonatePortBtn: {
    'zh-TW': '🤝 捐助求和（60 兩）',
    'zh-CN': '🤝 捐助求和（60 两）',
    en: '🤝 Gift & Parley (60 Silver)',
  },
  sectAffinityTitle: {
    'zh-TW': '⛩️ 七大門派友好度',
    'zh-CN': '⛩️ 七大门派友好度',
    en: '⛩️ Seven Sects Affinity',
  },
  sectDonateBtn: {
    'zh-TW': '🙏 拜會贈禮（80 兩）',
    'zh-CN': '🙏 拜会赠礼（80 两）',
    en: '🙏 Offer Gift (80 Silver)',
  },
  sectPerkHint: {
    'zh-TW': '門派友好提升可縮短絕學冷卻（最高 -20%）並強化威能（最高 +25%）',
    'zh-CN': '门派友好提升可缩短绝学冷却（最高 -20%）并强化威能（最高 +25%）',
    en: 'Higher Sect Affinity cuts skill cooldown (up to -20%) & boosts power (up to +25%)',
  },

  // -------------------------------------------------------------------------
  // Phase 26 (v2.6): Cabin NPC Synergy, Officer Martial Rating & Boarding Duel
  // -------------------------------------------------------------------------
  cabinOfficerLabel: {
    'zh-TW': '駐艙副官（+50% 艙室效果）',
    'zh-CN': '驻舱副官（+50% 舱室效果）',
    en: 'Room Officer (+50% Room Bonus)',
  },
  cabinOfficerEmpty: {
    'zh-TW': '未指派副官',
    'zh-CN': '未指派副官',
    en: 'Unassigned',
  },
  officerMartialLabel: {
    'zh-TW': '武力',
    'zh-CN': '武力',
    en: 'Martial',
  },
  boardingDuelBanner: {
    'zh-TW': '⚔️ 武將單挑 → 一擁而上！',
    'zh-CN': '⚔️ 武将单挑 → 一拥而上！',
    en: '⚔️ Champion Duel → All-Out Melee!',
  },

  // -------------------------------------------------------------------------
  // Phase 27 (v2.7): Duel Clash Banner & Wanted Pirate Lords Bounty Board
  // -------------------------------------------------------------------------
  bountyBoardTitle: {
    'zh-TW': '☠️ 四海懸賞通緝榜',
    'zh-CN': '☠️ 四海悬赏通缉榜',
    en: '☠️ Myriad Sea Wanted Bounties',
  },
  bountyBoardSubtitle: {
    'zh-TW': '擊沉或接舷討伐活躍中的傳奇大海盜，贏取高額賞銀、國家友好與免費藏寶圖！',
    'zh-CN': '击沉或接舷讨伐活跃中的传奇大海盗，赢取高额赏银、国家友好与免费藏宝图！',
    en: 'Hunt active Pirate Lords for huge silver bounties, Kingdom Affinity & free Treasure Maps!',
  },
  bountyHuntBtn: {
    'zh-TW': '🧭 鎖定追緝航線',
    'zh-CN': '🧭 锁定追缉航线',
    en: '🧭 Hunt Target',
  },
  bountyMartialLabel: {
    'zh-TW': '敵將武力',
    'zh-CN': '敌将武力',
    en: 'Enemy Martial',
  },
  chartLegendBounty: {
    'zh-TW': '☠️ 懸賞大海盜',
    'zh-CN': '☠️ 悬赏大海盗',
    en: '☠️ Wanted Lord',
  },
  duelWinStamp: {
    'zh-TW': '🔥 單挑大勝！士氣沸騰',
    'zh-CN': '🔥 单挑大胜！士气沸腾',
    en: '🔥 DUEL VICTORY!',
  },
  duelDrawStamp: {
    'zh-TW': '⚔️ 勢均力敵',
    'zh-CN': '⚔️ 势均力敌',
    en: '⚔️ EVEN CLASH',
  },
  duelLossStamp: {
    'zh-TW': '🛡️ 惜敗退守',
    'zh-CN': '🛡️ 惜败退守',
    en: '🛡️ PUSHED BACK',
  },

  // -------------------------------------------------------------------------
  // Phase 28 (v2.8): 3 Escort Slots & 5 Escort Classes (4-Ship Armada)
  // -------------------------------------------------------------------------
  escortArmadaSummary: {
    'zh-TW': '⚓ 四艦大艦隊編組（最多 3 艘副艦）',
    'zh-CN': '⚓ 四舰大舰队编组（最多 3 艘副舰）',
    en: '⚓ 4-Ship Armada (Up to 3 Escorts)',
  },
  escortSlotFmt: {
    'zh-TW': '副艦第 {slot} 號位',
    'zh-CN': '副舰第 {slot} 号位',
    en: 'Escort Slot #{slot}',
  },
  escortArmadaClassesHint: {
    'zh-TW': '五大專業副艦艦種：商運鏢船、戰列護艦、疾風快帆、春雨火艦、玄鐵堡壘',
    'zh-CN': '五大专业副舰舰种：商运镖船、战列护舰、疾风快帆、春雨火舰、玄铁堡垒',
    en: '5 Specialized Escort Classes: Merchant, War Frigate, Fast Clipper, Fire Frigate & Iron Bastion',
  },

  // -------------------------------------------------------------------------
  // Phase 29 (v2.9): Autonomous Trade Convoys (自動遠航商隊派遣)
  // -------------------------------------------------------------------------
  convoyTitle: {
    'zh-TW': '⛵ 萬洋商隊派遣（自動跑商）',
    'zh-CN': '⛵ 万洋商队派遣（自动跑商）',
    en: '⛵ Autonomous Trade Convoys',
  },
  convoySubtitle: {
    'zh-TW': '投入本金並可指派已招募副官帶隊遠航跑商，最多同時派遣 2 支商隊自動賺取豐厚銀兩與聲望！',
    'zh-CN': '投入本金并可指派已招募副官带队远航跑商，最多同时派遣 2 支商队自动赚取丰厚银两与声望！',
    en: 'Invest capital & optionally assign a recruited Officer to run up to 2 automated trade convoys for passive silver & renown!',
  },
  convoyDispatchBtn: {
    'zh-TW': '⛵ 派遣商隊',
    'zh-CN': '⛵ 派遣商队',
    en: '⛵ Dispatch Convoy',
  },
  convoyRunningLabel: {
    'zh-TW': '航行返港中',
    'zh-CN': '航行返港中',
    en: 'En Route',
  },
  convoyEnvoyNone: {
    'zh-TW': '無帶隊副官（基礎收益）',
    'zh-CN': '无带队副官（基础收益）',
    en: 'No Envoy (Base Return)',
  },
  convoyHudPrefix: {
    'zh-TW': '⛵ 商隊：',
    'zh-CN': '⛵ 商队：',
    en: '⛵ Convoy: ',
  },

  // -------------------------------------------------------------------------
  // Phase 30 (v3.0): Captain Achievements & Equipable Titles
  // -------------------------------------------------------------------------
  titlesSectionTitle: {
    'zh-TW': '🏆 萬洋傳奇成就與稱號',
    'zh-CN': '🏆 万洋传奇成就与称号',
    en: '🏆 Maritime Achievements & Titles',
  },
  titlesSectionSubtitle: {
    'zh-TW': '達成四海里程碑領取高額賞銀，並佩戴專屬稱號顯示於 3D 旗艦銘牌與名人堂！',
    'zh-CN': '达成四海里程碑领取高额赏银，并佩戴专属称号显示于 3D 旗舰铭牌与名人堂！',
    en: 'Complete Myriad Sea milestones for silver bounties & equip prestigious titles on your 3D flagship nameplate!',
  },
  titleClaimBtn: {
    'zh-TW': '🎁 領取賞銀與稱號',
    'zh-CN': '🎁 领取赏银与称号',
    en: '🎁 Claim Reward & Title',
  },
  titleEquipBtn: {
    'zh-TW': '👑 佩戴稱號',
    'zh-CN': '👑 佩戴称号',
    en: '👑 Equip Title',
  },
  titleEquippedBadge: {
    'zh-TW': '★ 佩戴中',
    'zh-CN': '★ 佩戴中',
    en: '★ Equipped',
  },
  titleLockedLabel: {
    'zh-TW': '進行中',
    'zh-CN': '进行中',
    en: 'In Progress',
  },

  // -------------------------------------------------------------------------
  // Phase 31 (v3.1): Fleet Supplies & Sea Foraging
  // -------------------------------------------------------------------------
  suppliesLabel: {
    'zh-TW': '補給',
    'zh-CN': '补给',
    en: 'Supplies',
  },
  suppliesWellProvisioned: {
    'zh-TW': '飽滿 (+5%航速)',
    'zh-CN': '饱满 (+5%航速)',
    en: 'Well-Fed (+5% Spd)',
  },
  suppliesLow: {
    'zh-TW': '補給告急',
    'zh-CN': '补给告急',
    en: 'Low Rations',
  },
  suppliesDepleted: {
    'zh-TW': '斷糧缺水',
    'zh-CN': '断粮缺水',
    en: 'Out of Supplies',
  },
  resupplyBtn: {
    'zh-TW': '🍞 補充艦隊補給',
    'zh-CN': '🍞 补充舰队补给',
    en: '🍞 Resupply Fleet',
  },
  resupplyFull: {
    'zh-TW': '🍞 補給滿倉',
    'zh-CN': '🍞 补给满仓',
    en: '🍞 Supplies Full',
  },
  gatherSuppliesBtn: {
    'zh-TW': '🎣 汲水捕魚',
    'zh-CN': '🎣 汲水捕鱼',
    en: '🎣 Gather Supplies',
  },

  // -------------------------------------------------------------------------
  // Phase 32 (v3.2): Four-Kingdom Maritime Bank & Cargo Insurance
  // -------------------------------------------------------------------------
  bankSectionTitle: {
    'zh-TW': '🏦 四國海事銀行與遠洋保險',
    'zh-CN': '🏦 四国海事银行与远洋保险',
    en: '🏦 Maritime Bank & Cargo Insurance',
  },
  bankSectionSubtitle: {
    'zh-TW': '存銀每分鐘生息 2%（大掌櫃 +0.5%），遠洋貨運險於沉船時理賠 80% 貨值',
    'zh-CN': '存银每分钟生息 2%（大掌柜 +0.5%），远洋货运险于沉船时理赔 80% 货值',
    en: 'Deposits earn 2%/min interest (+0.5% w/ Quartermaster); Cargo Insurance pays 80% on sink',
  },
  bankBalanceLabel: {
    'zh-TW': '銀行存銀',
    'zh-CN': '银行存银',
    en: 'Bank Vault',
  },
  bankDeposit100: {
    'zh-TW': '存 100 兩',
    'zh-CN': '存 100 两',
    en: 'Deposit 100',
  },
  bankDeposit500: {
    'zh-TW': '存 500 兩',
    'zh-CN': '存 500 两',
    en: 'Deposit 500',
  },
  bankDepositHalf: {
    'zh-TW': '存半數',
    'zh-CN': '存半数',
    en: 'Deposit Half',
  },
  bankWithdraw100: {
    'zh-TW': '領 100 兩',
    'zh-CN': '领 100 两',
    en: 'Withdraw 100',
  },
  bankWithdrawAll: {
    'zh-TW': '全部提領',
    'zh-CN': '全部提领',
    en: 'Withdraw All',
  },
  insuranceTitle: {
    'zh-TW': '🛡️ 遠洋貨運險（10分鐘）',
    'zh-CN': '🛡️ 远洋货运险（10分钟）',
    en: '🛡️ Voyage Cargo Insurance (10m)',
  },
  insuranceBuyBtn: {
    'zh-TW': '🛡️ 投保（50 兩）',
    'zh-CN': '🛡️ 投保（50 两）',
    en: '🛡️ Insure Cargo (50)',
  },
  insuranceActiveBadge: {
    'zh-TW': '🛡️ 已投保',
    'zh-CN': '🛡️ 已投保',
    en: '🛡️ Insured',
  },
  insuranceUninsured: {
    'zh-TW': '未投保',
    'zh-CN': '未投保',
    en: 'Uninsured',
  },

  // -------------------------------------------------------------------------
  // Phase 34 (v3.4): Officer Bond Levels, Gifts & Deck Sparring Duels
  // -------------------------------------------------------------------------
  officerBondLabel: {
    'zh-TW': '羈絆',
    'zh-CN': '羁绊',
    en: 'Bond',
  },
  officerGiftBtn: {
    'zh-TW': '🎁 贈禮 (60兩)',
    'zh-CN': '🎁 赠礼 (60两)',
    en: '🎁 Gift (60)',
  },
  officerSparBtn: {
    'zh-TW': '⚔️ 切磋',
    'zh-CN': '⚔️ 切磋',
    en: '⚔️ Spar',
  },
  officerBondMax: {
    'zh-TW': '❤️ 羈絆圓滿',
    'zh-CN': '❤️ 羁绊圆满',
    en: '❤️ Bond Maxed',
  },

  // -------------------------------------------------------------------------
  // Phase 36 (v3.6): Four-Kingdom Letters of Marque (四海私掠特許狀)
  // -------------------------------------------------------------------------
  marqueSectionTitle: {
    'zh-TW': '📜 四國私掠特許狀',
    'zh-CN': '📜 四国私掠特许状',
    en: '📜 Letter of Marque',
  },
  marqueSignBtn: {
    'zh-TW': '📜 簽署本國特許狀',
    'zh-CN': '📜 签署本国特许状',
    en: '📜 Sign Letter of Marque',
  },
  marqueRevokeBtn: {
    'zh-TW': '解除特許（自由海商）',
    'zh-CN': '解除特许（自由海商）',
    en: 'Renounce (Free Captain)',
  },
  marqueActiveLabel: {
    'zh-TW': '現行特許',
    'zh-CN': '现行特许',
    en: 'Active Charter',
  },
  marqueNoneLabel: {
    'zh-TW': '自由海商（未簽署）',
    'zh-CN': '自由海商（未签署）',
    en: 'Free Captain (None)',
  },
  marqueFreeHint: {
    'zh-TW': '親和 ≥40 免費',
    'zh-CN': '亲和 ≥40 免费',
    en: 'Free at 40+ Affinity',
  },
};

export function t(
  lang: LangCode,
  key: string,
  vars?: Record<string, string | number>,
): string {
  const entry = UI_STRINGS[key];
  let template = entry?.[lang] ?? entry?.['zh-TW'] ?? key;
  if (vars) {
    template = template.replace(/\{(\w+)\}/g, (_match, token: string) => {
      const val = vars[token];
      return val !== undefined ? String(val) : `{${token}}`;
    });
  }
  return template;
}
