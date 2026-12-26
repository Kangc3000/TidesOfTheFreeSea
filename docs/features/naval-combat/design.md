# Naval combat

**Status:** implemented · **Updated:** 2026-12-24 · [GDD](../../GDD.md)

Ships clash across 萬洋 with thunderous port and starboard cannon broadsides, ironclad hull plating, and sect martial/gunpowder techniques (`F`). Positioning perpendicular to an enemy lines up the vessel's full `2–6` cannon battery while minimizing exposure to return fire, and hunting **寒北妖船** (Northern Demon Ships) yields coveted **Demon Cores** (`demonCores`). Serves the **Readable Broadsides & Martial Sect Mastery** pillar.

## Rules
1. Captains fire Port broadside (`Q`), Starboard broadside (`E`), or the side facing their last camera aim / closest threat (`Space`).
2. Each broadside fires `cannonsPerSide` (`2..6` depending on ship class; roster in [Maritime trade & plunder](../freeport-plunder/design.md)) ballistic cannonballs spaced along the hull side with vertical loft, muzzle smoke, recoil impulse, and decaying trauma camera shake.
3. Port and Starboard reload independently (`3.2 s` base, reduced by `0.22 s` per **Heavy Broadsides** `cannonUpgrade` level down to a `2.1 s` floor, plus crew reload bonuses).
4. Incoming hit damage scales by `(1 - dmgReduction)` from the target's ship class (e.g., `ironclad` reduces incoming damage by `20%`), and is halved (`50%`) while **Brace & Patch** (`Shift`, `10 s` cooldown, `2.5 s` brace window + `14%` max HP emergency mend) is active.
5. **Seven sect martial & gunpowder skills** learned in port sects ([Fantatopia ports & sects](../fantatopia-ports-sects/design.md)):
   - `wealth_aura` (財神廟 · passive): amplifies trade profit and silver salvage yield without consuming the `F` cooldown.
   - `tiangong_volley` (天工閣 · `F`): fires an instant bonus mechanism-assisted broadside volley toward the nearest target.
   - `shushan_thunder` (蜀山劍派 · `F`): calls down a sword-thunder strike onto the closest hostile hull in range.
   - `qimen_wind` (奇門航道館 · `F`): summons an auspicious gale buff (`windBuffTimer`, detailed in [Wind sailing](../wind-sailing/design.md)).
   - `kagemoon_slash` (影月流 · `F`): dashes forward with a crescent shadow-blade wave that damages enemies along the bow arc.
   - `thunderbolt_blast` (天雷宗 · `F`): detonates high-explosive thunderbolt shells around nearby foes.
   - `blacktide_fury` (黑潮海盜盟 · `F`): unleashes ruthless outlaw salvo damage with lifesteal/plunder surge.
6. Combat damage is disabled when either attacker or target is inside a safe harbor (`isSafeHarbor === true` and within `harborRadius`); outlaw waters around **黑潮之港** remain open to attack outside dock.
7. When HP reaches `0`, the vessel sinks:
   - Standard ships (`player`, `merchant`, `pirate`) drop a plunder chest worth `50%` of `cargoGold` plus bounty silver (`兩`), awarding `+1` `shipsSunk` and notoriety to `lastAttackerId`.
   - **寒北妖船** (`kind: 'demon'`) patrolling northern frost waters additionally drop a **Demon Core** chest (`isDemonCore: true`), incrementing `demonCores` on pickup for exchange at **靖北港**.
   - Sunk human captains respawn cleanly at **金鼎島** after `4.0 s` with `treasuryGold`, ship class, upgrades, crew, and learned skills intact.

## Numbers
| Name | Value | Unit | What to watch in playtests |
|---|---|---|---|
| `CANNONS_PER_SIDE_RANGE` | `2..6` | cannons | Clear volley escalation from `skiff` (`2`) to `treasure` (`6`) |
| `IRONCLAD_DMG_REDUCTION` | `0.20` | ratio | `−20%` armor makes `ironclad` feel like a frontline tank |
| `HP_PER_HULL_LVL` | `30` | HP | Bonus HP per `hullUpgrade` level (`1..5`) atop class `maxHp` |
| `BASE_CANNON_DMG` | `16` | HP | Per-ball base damage before `cannonUpgrade` & armor |
| `DMG_PER_CANNON_LVL` | `4` | HP | Per-ball gain per `cannonUpgrade` level (`1..5`) |
| `RELOAD_BASE` | `3.2` | s | Rhythm encourages alternating port/starboard arcs |
| `RELOAD_MIN` | `2.1` | s | Floor reload time at max cannon upgrade |
| `BALL_SPEED` | `155` | u/s | Visible ballistic arc and rudder dodge window |
| `BALL_GRAVITY` | `42` | u/s² | ~160–240 unit effective broadside engagement range |
| `BRACE_COOLDOWN` | `10.0` | s | Tactical defensive timing window |

## Edge cases
- Self-hits are ignored via `ownerId`.
- Passive `wealth_aura` displays its active badge on the HUD while pressing `F` notifies the captain if no active-cast skill is equipped.
- Projectiles intersecting island terrain splash and terminate on impact without tunneling through headlands.

## Open questions
- [ASSUMPTION] Sect active skill cooldowns (`12–18 s`) are balanced so broadside positioning remains primary while `F` provides decisive burst or escape moments.

## History
- 2026-12-24 (v0.2): scaled volleys by ship class (`2..6` cannons), added `dmgReduction` armor, 7 sect skills (`F`), and 寒北妖船 Demon Core drops.
- 2026-12-24 (v0.1): designed.
