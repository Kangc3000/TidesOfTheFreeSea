# Maritime trade & plunder

**Status:** implemented · **Updated:** 2026-12-24 · [GDD](../../GDD.md)

Inspired by *Uncharted Waters VI* (《大航海時代6》), captains build their fortune through both Four-Kingdom commodity arbitrage and high-seas salvage. Every voyage starts at **金鼎島** with `200` 兩 in `treasuryGold` aboard a nimble `skiff`, scaling up through five distinct 3D ship classes (`skiff` → `sloop` → `junk` → `ironclad` → `treasure`) and `Lv 1–5` shipyard refits. Unbanked salvage silver (`cargoGold`) remains at risk on the open sea until banked inside a safe harbor. Serves the **Every Haul & Arbitrage Route Creates Tension** pillar.

## Rules
1. **Starting endowment & currency:** New captains launch at **金鼎島** aboard a `skiff` with `200` 兩 `treasuryGold` and `0` unbanked `cargoGold`.
2. **16 canon trade goods & regional arbitrage:** Across `7` dockable ports ([Fantatopia ports & sects](../fantatopia-ports-sects/design.md)), markets buy and sell `16` Fantatopia commodities spanning four categories (`provision`, `luxury`, `ore`, `relic`).
   - Buying a port's local `specialtyGoods` offers discounted origin pricing; selling goods matching a destination port's `demandGoods` yields a high demand premium (boosted further by `wealth_aura` and merchant crew).
   - Total carried units across `cargoItems` cannot exceed the ship's `cargoCap` (`12..45`).
3. **Flotsam, plunder & Demon Core salvage:**
   - Open waters spawn drifting flotsam chests (`25–60` 兩 or stray trade crates `goodId`) collected within `18` units into unbanked `cargoGold` / `cargoItems`.
   - Sinking rival or AI ships drops plunder chests; sinking **寒北妖船** drops **Demon Core** chests (`isDemonCore: true`), stored in `demonCores` for turn-in at **靖北港** ([Naval combat](../naval-combat/design.md)).
   - Entering any safe harbor (`isSafeHarbor === true` within `harborRadius`) automatically banks `cargoGold` into `treasuryGold`, awards `+1` notoriety per `2` 兩 banked, and repairs hull HP at `12 HP/s`.
4. **Five-class Shipyard roster (`buy_ship`):** Captains purchase permanent hull promotions using `treasuryGold` at port shipyards:
   - `skiff` (輕舟): `120` HP, `12` cargo, `38` base speed, `2` cannons/side, `0%` dmg reduction, `0` 兩 (starter).
   - `sloop` (快帆船): `165` HP, `18` cargo, `44` base speed, `3` cannons/side, `0%` dmg reduction, `300` 兩.
   - `junk` (福船商艦): `240` HP, `30` cargo, `39` base speed, `4` cannons/side, `0%` dmg reduction, `800` 兩.
   - `ironclad` (鐵甲戰艦): `400` HP, `22` cargo, `35` base speed, `5` cannons/side, `20%` dmg reduction, `1600` 兩.
   - `treasure` (萬洋寶船): `350` HP, `45` cargo, `42` base speed, `6` cannons/side, `0%` dmg reduction, `3000` 兩.
5. **Shipyard refits (`upgrade`):** **Hull Plating** (`hull`), **Heavy Broadsides** (`cannon`), and **Storm Rigging** (`sail`) each upgrade from `Lv 1` to `Lv 5` at `100 × currentLevel` 兩 (`100`, `200`, `300`, `400` 兩) and carry across ship class upgrades.

## Numbers
| Name | Value | Unit | What to watch in playtests |
|---|---|---|---|
| `STARTING_TREASURY_GOLD` | `200` | 兩 | Enough to buy first specialty cargo load at 金鼎島 |
| `TRADE_GOOD_COUNT` | `16` | goods | Distinct profitable routes across all 4 kingdoms |
| `SHIP_SKIFF` | `120 / 12 / 38 / 2 / 0` | HP/cargo/spd/gun/兩 | Nimble starter craft at 金鼎島 |
| `SHIP_SLOOP` | `165 / 18 / 44 / 3 / 300` | HP/cargo/spd/gun/兩 | Fastest courier & scout (`44 u/s`) |
| `SHIP_JUNK` | `240 / 30 / 39 / 4 / 800` | HP/cargo/spd/gun/兩 | Mid-game bulk Four-Kingdom trader |
| `SHIP_IRONCLAD` | `400 / 22 / 35 / 5 / 1600` | HP/cargo/spd/gun/兩 | `−20%` incoming damage northern warship |
| `SHIP_TREASURE` | `350 / 45 / 42 / 6 / 3000` | HP/cargo/spd/gun/兩 | Flagship cargo capacity & 6-gun broadside |
| `CHEST_PICKUP_RADIUS` | `18` | units | Forgiving pickup at full sail |
| `HARBOR_REPAIR_RATE` | `12` | HP/s | Brisk turnaround while trading in port |
| `UPGRADE_MAX_LEVEL` | `5` | level | Bounded refit progression (`100 × level` 兩) |

## Edge cases
- Sinking drops `50%` of unbanked `cargoGold` (rounded down) plus bounty silver, leaving `treasuryGold`, owned `shipClass`, and `Lv 1–5` upgrades safely intact.
- Purchasing a ship with smaller `cargoCap` than current `cargoUsed` is rejected cleanly until excess goods are sold.
- Note: folder slug remains `freeport-plunder` for link stability after renaming from v0.1 *Freeport plunder*.

## Open questions
- [ASSUMPTION] Specialty-to-demand route margins (`~1.45×–1.85×` per cross-kingdom leg) outpace random flotsam scooping once a captain upgrades to a `30`-cargo `junk`.

## History
- 2026-12-24 (v0.2): renamed title to *Maritime trade & plunder* (slug `freeport-plunder` preserved); added `200` 兩的金鼎島 start, 16 canon trade goods, 7-port arbitrage, Demon Core salvage, and 5-class shipyard progression.
- 2026-12-24 (v0.1): designed as *Freeport plunder*.
