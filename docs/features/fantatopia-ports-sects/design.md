# Fantatopia ports & sects

**Status:** implemented · **Updated:** 2026-12-24 · [GDD](../../GDD.md)

Across the `3600 × 3200` 萬洋, nine ports and uncharted islands embody the Four Kingdoms, the Northern Border Coalition, and the outlaw Black Tide waters of 《幻想國度 Fantatopia》. Docking inside a harbor opens an *Uncharted Waters VI*-style interactive Port Town modal where captains visit canon sect masters, accept commissions, recruit specialized crew, and uncover secret martial arts. Serves the **Living Four-Kingdom Ports & Martial Sects** pillar.

## Rules
1. **Nine canon ports & landmarks** span 萬洋 (`7` dockable ports + `2` discovery-only islands):
   - **金鼎島** (`republic`, 自由共和國 · starting home port, safe harbor):財神廟, 天工造船廠, 萬洋商會, 聽潮酒館.
   - **天機港** (`republic`, 自由共和國 · safe harbor): 天工閣分舵, 奇門航道館, 海市碼頭.
   - **紫宸港** (`shuntian`, 順天帝國 · safe harbor): 蜀山劍派駐港道場 (`shushan_thunder`), 順天市舶司, 御用船塢.
   - **月華港** (`moonrise`, 日昇王國 · safe harbor): 影月流道場 (`kagemoon_slash`), 神社祈潮殿, 南洋香料市.
   - **天風港** (`changfeng`, 長風王國 · safe harbor): 天雷宗鑄砲堂 (`thunderbolt_blast`), 長風商棧, 馴風船廠.
   - **靖北港** (`coalition`, 靖北聯盟 · safe harbor): 鎮妖司行轅 (Demon Core exchange), 寒鐵軍械庫, 北境補給站.
   - **黑潮之港** (`outlaw`, 黑潮海域 · outlaw port, non-safe open approaches): 黑潮海盜盟 (`blacktide_fury`), 暗市黑坊, 亡命酒肆 (exclusive `pcrew` recruitment).
   - **劍潮島** (`jianchao`) & **影錢島** (`yingqian`): `2` uncharted discovery-only islands (`isDiscoveryOnly: true`); sailing within harbor radius logs a first-time discovery event, granting Discovery Gold and Renown (`notoriety`).
2. **Interactive Port Buildings & Choices:** Each dockable port presents `2–4` canon buildings (`market`, `sect`, `hall`, `tavern`, `shipyard`, `shrine`) staffed by a named NPC or sect master with trilingual greeting, lore note, and interactive choices:
   - `learn_skill`: learn one of the `7` sect skills (`wealth_aura`, `tiangong_volley`, `shushan_thunder`, `qimen_wind`, `kagemoon_slash`, `thunderbolt_blast`, `blacktide_fury`), then equip any learned skill (`equip_skill`) for open-sea activation ([Naval combat](../naval-combat/design.md), [Wind sailing](../wind-sailing/design.md)).
   - `heal_blessing`: restore ship hull to `maxHp` and receive a sea blessing.
   - `exchange_core`: turn in salvaged `demonCores` at 靖北港 for silver (`兩`) and renown ([Naval combat](../naval-combat/design.md)).
   - `intel_gold`, `wager`, and `lore`: gather trade/route intel, gamble silver in port taverns, or read Fantatopia chronicle notes.
3. **Crew recruitment (`hire_crew` / `dismiss_crew`):** Captains hire up to their ship class's `crewCap` from `4` specialist crew types (`sailor`, `guard`, `veteran`, and黑潮之港-exclusive `pcrew`), stacking passive bonuses to sailing, broadside reload/defense, and plunder yield.
4. **Commissions (`accept_quest` / `claim_quest`):** `8` repeatable/milestone commissions across three categories — `trade` (deliver `goodQty` of `goodId` to `targetPortId`), `bounty` (sink `targetCount` `pirate` or `demon` vessels), and `discovery` (chart uncharted islands) — pay out `rewardGold` (`兩`) and `rewardRenown`.
5. **Dual-transport persistence:** Port actions dispatch over live WebSocket with automatic `/api/mp/action` HTTP fallback, persisting extended captain state (`shipClass`, `cargoItems`, `crew`, `sectSkill`, `learnedSkills`, `discoveries`, `visitedEvents`, `demonCores`) to `/captain_saves/{uid}`.

## Numbers
| Name | Value | Unit | What to watch in playtests |
|---|---|---|---|
| `TOTAL_PORTS_AND_ISLANDS` | `9` | locations | `7` dockable ports + `2` discovery islands across `3600 × 3200` |
| `SAFE_HARBOR_COUNT` | `6` | ports | Outlaw 黑潮之港 remains high-risk outside dock |
| `CREW_SAILOR_COST` | `120` | 兩 | Early speed/trim hire (`sailor`) |
| `CREW_GUARD_COST` | `260` | 兩 | Mid-tier combat/boarding defense (`guard`) |
| `CREW_PCRW_COST` | `450` | 兩 | 黑潮之港-exclusive raider specialist (`pcrew`) |
| `CREW_VETERAN_COST` | `520` | 兩 | Elite all-round officer (`veteran`) |
| `SECT_SKILL_COUNT` | `7` | skills | Distinct kingdom/sect build identities |
| `COMMISSION_COUNT` | `8` | quests | Balanced mix of `trade`, `bounty`, and `discovery` |

## Edge cases
- Crew roster cannot exceed the active vessel's `crewCap`; switching to a smaller ship class trims or blocks excess hires until slots are free.
- Discovery islands (`isDiscoveryOnly`) trigger discovery rewards once per captain (`discoveries[]`), preventing repeat-farming by circling the shore.
- `pcrew` (`黑潮水手`) validates `onlyPortId === 'blacktide'` (黑潮之港) on the authoritative server.

## Open questions
- [ASSUMPTION] Commission payouts and sect tuition costs are tuned so a captain trading outward from 金鼎島 can afford their first `sailor` and sect initiation within `5–8 min`.

## History
- 2026-12-24: designed and implemented for v0.2 Fantatopia world overhaul.
