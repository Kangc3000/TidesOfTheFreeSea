# 萬洋自由潮 / Tides of the Free Sea — Game Design Document

**Version:** 0.7 · **Updated:** 2026-12-26 · [Features](#feature-index) · [Decisions](#decisions) · [Change log](#change-log)

## Summary
**萬洋自由潮 (Tides of the Free Sea)** is a real-time multiplayer 3D maritime trade, exploration, and martial-broadside adventure set across the **萬洋 (Myriad Seas)** of **《幻想國度 Fantatopia》**, inspired by **《大航海時代6》 (Uncharted Waters VI)**. Built directly on the official `60 × 50` Fantatopia world map (`908` land tiles, `54` reef/whirlpool cells) scaled `6×` to a vast **`21,600 × 18,000`** ocean, captains set sail from **金鼎島** across real 3D continents and straits connecting the Four Kingdoms (**商業共和**, **順天王朝**, **月出帝國**, **長峰民國**), **靖北港**, **黑潮之港**, and uncharted discovery islands. Between broadside duels, 斷魂水道 whirlpools, and **寒北妖船** (Northern Demon Ship) hunts at sea, captains press `Tab` to switch between a zoomed local nautical minimap and the full-screen parchment World Chart, dock in interactive Port Towns to trade regional specialties, commission V-formation Escort Ships, upgrade through five 3D ship classes, and learn secret martial/gunpowder techniques from canon sect masters. Every voyage persists seamlessly across sessions in Traditional Chinese (`zh-TW` primary), Simplified Chinese (`zh-CN`), and English (`en`).

| | |
|---|---|
| Genre and camera | 3D third-person maritime adventure & naval sandbox with smooth chase/orbit camera + interactive Port Town modal |
| Audience | Midcore & casual web players drawn to *Uncharted Waters* trade/fleet progression, wuxia sects, and tactile broadside combat |
| Platforms and input | Desktop & mobile browsers (`WASD` sail/rudder, `Q`/`E`/`Space` broadsides, `Shift` brace, `F` sect skill, `Tab`/`M` Minimap ⇄ World Chart, `R`/click dock + touch UI) |
| Session | Drop-in shared 萬洋 (`10–30 min` trade routes, commissions & Demon Ship hunts; cloud-saved ships, escorts, cargo, crew, and skills) |
| Engine | TypeScript + Three.js (`r187`) client with authoritative Node.js 22 WebSocket (`20 Hz`) + `/api/mp/action` HTTP server |
| Scope | Live multiplayer 6× real-map Four-Kingdom fleet & trade sandbox (`v0.5`) |
| References | *Uncharted Waters VI / 大航海時代6* (dual open-sea sailing + interactive port buildings, regional specialty trade booms, multi-ship escort fleet progression), *Sid Meier's Pirates!* (wind reach & broadside positioning), *Fantatopia 幻想國度* (official `60×50` Four-Kingdom world map, canon martial sects, 寒北妖船 & 萬洋 lore) |

## Pillars
1. **Wind Matters on Every Turn.** Heading relative to the live breeze, billowing sails, wind-aligned kingdom pennants, hull class, whirlpool currents, and Qimen wind arts shape every chase and trade run across 萬洋.
2. **Every Haul & Arbitrage Route Creates Tension.** Cross-kingdom specialty trade, rotating +45% Market Booms, unbanked sea salvage, and Northern Demon Cores reward bold voyages while making safe-harbor returns genuinely dramatic.
3. **Readable Broadsides, Escort Volleys & Martial Sect Mastery.** Perpendicular cannon arcs (`2–6` guns per side) pair with V-formation Escort wingmen and one-key (`F`) Fantatopia sect techniques — favoring positioning and timing over twitch aim.
4. **Living Four-Kingdom Ports & Martial Sects.** Docking opens vibrant kingdom ports staffed by canon masters, markets, shipyards, commissions, and taverns, while autonomous merchants, pirates, and the Northern Demon Dreadnought keep 萬洋 alive solo or multiplayer.

## Core loop
```
Depart 金鼎島 → Read Wind & Market Booms → Trade Goods / Hunt Ships & Demon Dreadnought / Chart Islands → Dock at Port Town → Visit Sects, Market, Shipyard & Escort Fleet → Command Stronger Flagships & Escorts
```
- **Seconds:** Trim sails (`W`/`S`), steer across wind lines (`A`/`D`), dodge 斷魂水道 whirlpools, fire port/starboard volleys (`Q`/`E`/`Space`), brace (`Shift`), and unleash sect skills (`F`) ([Wind sailing](features/wind-sailing/design.md), [Naval combat](features/naval-combat/design.md)).
- **Minutes:** Chase rotating Four-Kingdom Market Booms (`+45%`), salvage flotsam and Drift Relics, rally against the Northern Demon Dreadnought, chart discovery islands, hire crew, commission V-formation Escort Ships, and promote hulls from `skiff` to `treasure` ([Maritime trade & plunder](features/freeport-plunder/design.md), [Fantatopia ports & sects](features/fantatopia-ports-sects/design.md)).
- **Session and between sessions:** Signed-in captains persist silver (`兩`), renown (`notoriety`), ships sunk, ship class, escort fleet, cargo hold, crew, learned sect skills, discoveries, and Demon Cores via `/captain_saves/{uid}`, competing on the Hall of Fame and posting in the 聽潮酒館 Tavern board.

## Feature index

| Feature | Status | Scope | Summary | Docs |
|---|---|---|---|---|
| Wind sailing | implemented | MVP | `3600 × 3200` 萬洋, 3 sail trims, dynamic billowed sails & wind-aligned pennants, wind curve, 5 ship speed profiles, 斷魂水道 whirlpools & 《奇門借風陣》 buff | [design](features/wind-sailing/design.md) |
| Naval combat | implemented | MVP | Class-scaled `2–6` gun broadsides, armor reduction, brace mend, 7 sect skills (`F`) & 寒北妖船 Demon Cores | [design](features/naval-combat/design.md) |
| Maritime trade & plunder | implemented | MVP | 金鼎島 start, 16 canon trade goods across 7 ports, salvage banking, `Lv 1–5` refits & 5-class shipyard | [design](features/freeport-plunder/design.md) |
| Fantatopia ports & sects | implemented | MVP | Four Kingdoms + 靖北港 + 黑潮之港 + 2 discovery islands, port buildings, sect masters, 4 crew types & 8 commissions | [design](features/fantatopia-ports-sects/design.md) |
| AI fleet | implemented | MVP | Autonomous Four-Kingdom merchants, Black Tide pirates, and Northern Demon Ships (寒北妖船) patrolling 萬洋 | — |
| Multiplayer sync | implemented | MVP | Shared `20 Hz` authoritative WebSocket ocean + `/api/mp/action` HTTP fallback for port and sea actions | — |
| Dynamic weather & day/night | implemented | v0.3 | 6-min Dawn/Day/Dusk/Night cycle, 4 ocean weather states (`clear`/`monsoon`/`storm`/`frost_mist`), dynamic sky/stars/rain/snow, ship & port lanterns, and ambient sea audio | [design](features/wind-sailing/design.md) |
| Northern Demon Dreadnought | implemented | v0.3 | World Boss `玄冰七尾妖母艦` (`950 HP`) with Glacial Shockwave (`boss_pulse`), shared contributor bounty (`+350 兩`, `+2 妖核`), and periodic northern respawn | [design](features/naval-combat/design.md) |
| Interactive Sea Chart & Auto-Sail | implemented | v0.3 | Full-screen parchment 萬洋總海圖 (`M`), live port trade profit estimator, 3D waypoint column, Auto-Sail helm with whirlpool avoidance, and Drift Relic encounters | [design](features/freeport-plunder/design.md) |
| Escort Fleet & Dynamic Market Booms | implemented | v0.4 | Up to 2 V-formation 3D Escort Ships (`trade_escort` +16 hold, `war_escort` auto-broadside cover, cloud-saved), rotating `+45%` Four-Kingdom Market Booms with golden port halos & clickable HUD ticker, and Voyage Chronicle codex | [design](features/freeport-plunder/design.md) |
| Hall of Fame & Tavern | implemented | MVP | Persistent captain leaderboard, `/captain_saves/{uid}` extended cloud save, and trilingual Tavern dispatches | — |
| Trilingual UI (繁中/簡中/EN) | implemented | MVP | Live instant language toggle (`zh-TW` primary, `zh-CN`, `en`) across all canon names, dialogs, HUD, and logs | — |

## Milestones
1. **M1, playable multiplayer vertical slice (`v0.1`):** Shared TS simulation, Three.js ocean/ship scene, authoritative WebSocket server, persistent captain profiles, Hall of Fame & Tavern · done when: two simultaneous clients sail, fight, bank cargo, and pass automated browser playtest with zero errors.
2. **M2, Fantatopia × Uncharted Waters VI world overhaul (`v0.2`):** Expanded 萬洋 sea, 9 canon ports/islands, 5 ship classes, 16 trade goods, 7 sect skills, 4 crew types, 8 commissions, interactive Port Town modal, and trilingual `zh-TW`/`zh-CN`/`en` UI · done when: captains sail between kingdoms, trade goods, learn sect skills, upgrade ship classes, hunt Demon Ships, and pass `check_docs.py` and end-to-end playtests with zero errors.
3. **M3, Living Sea Atmosphere, Grand Sea Chart & World Boss (`v0.3`):** Dynamic day/night cycle & 4 weather states, ship/port lanterns, rain/frost particles, soaring seabirds & wake foam, Interactive Parchment Sea Chart (`M`) with Trade Profit Advisor & Auto-Sail, Northern Demon Dreadnought World Boss with shared bounties, Drift Relics, floating combat/loot numbers, and procedural ambient sea/storm/horn audio · done when: 11/11 sim tests, multiplayer WebSocket smoke test, and live domain playtest pass cleanly.
4. **M4, Escort Fleet, Four-Kingdom Market Booms & Sail Craft (`v0.4`):** Commissionable 3D V-formation Escort Ships with cargo & combat broadside support (persisted in cloud save), rotating `+45%` Four-Kingdom Market Booms with clickable HUD ticker, Sea Chart highlights & golden port halos, dynamic wind-billowed sails & wind-aligned kingdom pennants, and Voyage Chronicle codex · done when: 14/14 sim tests, live WebSocket smoke test, and live domain playtest pass with zero errors.

## Screens and flow
`Title / Launch Overlay (繁中/簡中/EN) → 萬洋 3D Open-Sea HUD ⇄ Grand Sea Chart Modal (M / Auto-Sail / Trade Boom Advisor) ⇄ Port Town Interactive Modal (Sects / Market / Shipyard & Escorts / Crew / Commissions / Tavern & Voyage Chronicle)`

## Direction
- **Art & architectural silhouette:** Eastern maritime CJK sea-ink (`水墨海圖`), cinnabar seal (`朱砂印章`), aged parchment, and burnished brass UI framing a vibrant 3D 萬洋 (`ACESFilmicToneMapping`, multi-sine specular waves, dynamic Dawn/Day/Dusk/Night celestial lighting, starfield, glowing ship lanterns & harbor beacons, weather particles, and northern frost mist). Five distinct 3D ship silhouettes (`skiff` through multi-masted `treasure` flagship, plus V-formation Escort wingmen and scaled frost-crystal Demon Dreadnought) with dynamically billowing sails and wind-aligned masthead pennants sail between `8` kingdom-specific 3D port architectural styles (`republic`, `shuntian`, `moonrise`, `changfeng`, `coalition`, `outlaw`, `jianchao`, `yingqian`) across the `3600 × 3200` sea.
- **Readability:** Jade safe-harbor rings distinguish peaceful ports from outlaw approaches; golden harbor halos mark active `+45%` Market Booms; swirling foam rings telegraph 斷魂水道 whirlpools; crimson/frost auras mark 寒北妖船 and the Northern Dreadnought; 3D golden waypoint columns guide Auto-Sail; floating damage/loot numbers, HUD compass, weather pill, market ticker, boss HP banner, and full-screen parchment Sea Chart keep every voyage legible.
- **Game feel, audio & localization:** Decaying trauma-squared camera shake, sect-colored skill bursts (lightning, crescent slashes, thunderbolt blasts, gale ribbons), glacial boss shockwaves, procedural Web Audio broadsides, ocean/wind ambient bed, thunder, boss war-horns, and relic chimes, Shake/Flash/Mute accessibility toggles, and zero-reload `zh-TW` / `zh-CN` / `en` switching.

## Decisions

| ID | Date | Decision | Alternatives considered | Why | Affects |
|---|---|---|---|---|---|
| D-001 | 2026-12-24 | Use TypeScript + Three.js (`r187`) + Node.js WebSocket server | Godot 4 Web export, Phaser 2D | Native browser WebSockets, shared TS physics on client and server, clean path to `.glb` assets | All |
| D-002 | 2026-12-24 | Keep safe-harbor salvage banking automatic upon entering safe harbor rings | Manual bank button required before docking | Prevents frustrating menu deaths after long hauls while Port Town modal handles deeper trade/sect actions | [Maritime trade & plunder](features/freeport-plunder/design.md) |
| D-003 | 2026-12-24 | Populate sea with autonomous AI ships alongside human players → expanded in v0.2 to Four-Kingdom merchants, Black Tide pirates, and 寒北妖船 | Empty ocean until 2+ humans join | Guarantees trade convoys, bounties, and Demon Core hunts on first launch for solo or co-op captains | [Naval combat](features/naval-combat/design.md), [Maritime trade & plunder](features/freeport-plunder/design.md) |
| D-004 | 2026-12-24 | Overhaul setting to 《幻想國度 Fantatopia》 Four Kingdoms + 萬洋 with trilingual UI (`zh-TW` primary, `zh-CN`, `en`) | Generic Western Age-of-Sail archipelago | Grounds every port, ship class, trade good, and martial sect in authentic Fantatopia novel canon | All, [Fantatopia ports & sects](features/fantatopia-ports-sects/design.md) |
| D-005 | 2026-12-24 | Adopt *Uncharted Waters VI* dual gameplay loop: real-time 3D open-sea sailing/combat + interactive Port Town modal | Sea-only HUD drawers without port buildings or NPCs | Gives trading, sect apprenticeship, crew hiring, and commissions rich narrative presence without slowing open-sea action | [Maritime trade & plunder](features/freeport-plunder/design.md), [Fantatopia ports & sects](features/fantatopia-ports-sects/design.md) |
| D-006 | 2026-12-24 | Dual WebSocket + `/api/mp/action` HTTP fallback for port & sea actions, backed by `/captain_saves/{uid}` extended cloud save | WebSocket-only state mutations and flat v0.1 profile fields | Ensures port trades, ship purchases, sect learning, and quests succeed reliably even across transient proxy reconnects | [Fantatopia ports & sects](features/fantatopia-ports-sects/design.md), [Maritime trade & plunder](features/freeport-plunder/design.md) |
| D-007 | 2026-12-25 | Add authoritative day/night & weather cycle, shared-bounty World Boss, and client-side Auto-Sail with instant manual override | Client-only cosmetic weather and manual-only steering | Keeps atmosphere synchronized across multiplayer captains, rewards cooperative boss hunting, and makes long cross-kingdom trade runs feel like *Uncharted Waters VI* | All |
| D-008 | 2026-12-25 | Attach Escort Ships as V-formation wingmen on the player's fleet with server-authoritative cargo bonuses and auto-broadsides | Separate AI pathfinding ships that can get lost or stuck on islands | Delivers unmistakable *Uncharted Waters* multi-ship fleet visuals and combat power with zero pathing frustration and minimal snapshot overhead | All |

## Open questions
- **Assumptions to confirm:** `[ASSUMPTION]` Cross-kingdom specialty arbitrage margins, `+45%` Market Boom cadence, escort volley balance, and Demon Ship patrol density in northern waters are tuned for `10–25 min` progression from `skiff` to `junk`/`ironclad` + escorts.
- **Risks:** Single-instance authoritative room (`max=1`) keeps one shared 萬洋 world for concurrent captains; region sharding can split rooms if simultaneous active fleet count exceeds single-room bandwidth.

## Change log
**0.7 (2026-12-26):** Complete 10-Step 3D Graphics Overhaul — Native `2×` HD DPR + 4-tier Quality selector + PMREM sky reflections; dual-layer normal-mapped sparkling ocean; smooth `240×200` sculpted 3D Fantatopia continents + turquoise bays, shoreline surf foam & reef breakers; ~1,100 regional coastal trees (including Moonrise sakura & Northern snow pines); procedural PBR teak wood-plank, ironclad plate, and bamboo-batten sail textures (`sceneTextures.ts`); detailed 3D ship prows, bowsprits, railings & rigging; rich Four-Kingdom 3D port towns (`portBuilder.ts`); V-shaped bow waves, glowing cannonball tracers, wind-drifting smoke plumes & water geysers; silky candlelight lantern glow sprites, golden-hour sun halo, player deck warm `PointLight`, and tightened beach-slope coastline collision.
**0.6 (2026-12-26):** Expanded to all **12 official Fantatopia coastal ports** (added `fengbei` 峰北市, `silvercross` 銀渡鎮, `sheran` 蛇蚺渡), Four-Kingdom Reputation & 4-tier Naval Rank system (`kingdomRep` persisted in cloud save with up to 15% trade perks & free dock repair), Dynamic Sea Encounters (3D crimson-gold signal flares, clickable HUD ticker & Auto-Sail rescue), and instant `Tab` canvas focus.
**0.5 (2026-12-26):** Rebuilt ocean on the official `60 × 50` Fantatopia map (`908` land tiles, `54` reef cells) scaled `6×` (`21,600 × 18,000`), 3D continents & coastline collision, zoomed local parchment minimap, and `Tab` Minimap ⇄ World Chart toggle.
**0.4 (2026-12-25):** V-formation 3D Escort Fleet (`trade_escort` / `war_escort` with cargo bonus, auto-broadside cover, Shipyard commissioning & cloud save persistence), rotating `+45%` Four-Kingdom Market Booms (clickable HUD ticker, Sea Chart highlights & golden port halo), dynamic wind-billowed sails & wind-aligned kingdom pennants, and Voyage Chronicle codex; D-008 logged.
**0.3 (2026-12-25):** Dynamic day/night & 4-state ocean weather, ship/port lanterns, rain/frost particles, seabirds & wake foam, Northern Demon Dreadnought World Boss with shared bounties, Drift Relics, Interactive Parchment Sea Chart (`M`) with Trade Profit Advisor & Auto-Sail, floating combat/loot numbers, and procedural ambient/thunder/boss-horn/relic audio; D-007 logged.
**0.2 (2026-12-24):** 《幻想國度 Fantatopia》 × 《大航海時代6》 world overhaul — expanded 萬洋 ([Wind sailing](features/wind-sailing/design.md)), class broadsides & 7 sect skills ([Naval combat](features/naval-combat/design.md)), 16 trade goods & 5 ship classes ([Maritime trade & plunder](features/freeport-plunder/design.md)), 9 ports/islands, crew & commissions ([Fantatopia ports & sects](features/fantatopia-ports-sects/design.md)), trilingual UI; D-004, D-005, D-006 logged.
**0.1 (2026-12-24):** initial GDD covering wind sailing, naval combat, and Freeport plunder loop.
