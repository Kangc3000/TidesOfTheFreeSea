# Wind sailing

**Status:** implemented · **Updated:** 2026-12-24 · [GDD](../../GDD.md)

Captains control heading and sail trim across the shifting winds of the `3600 × 3200` 萬洋 (`WORLD_HALF_X = 1800`, `WORLD_HALF_Z = 1600`). Heading squarely into the wind slows a vessel to a tack, while catching a beam or broad reach surges the hull forward and heels the masts. Five ship classes handle distinctly, hazardous **斷魂水道** whirlpools pull unwary hulls off course, and **《奇門借風陣》** (`qimen_wind`) bends the gale in the captain's favor. Serves the **Wind Matters on Every Turn** pillar.

## Rules
1. The server advances global `windAngle` slowly over time using deterministic bounded drift across 萬洋 (`[-1800, 1800] × [-1600, 1600]`).
2. Captains step between 3 sail trim states using `W`/`S` (or touch buttons): `0` Furled (`0%`), `1` Battle Sails (`55%`, tightest turn authority), and `2` Full Sails (`100%`, fastest top speed).
3. Wind multiplier is derived from angle `delta` between ship heading and wind direction (`0°` = running downwind, `180°` = dead into the wind): peak `1.35×` on a broad/beam reach (`75°–115°`), `1.18×` downwind, tapering down to `0.48×` dead into the wind.
4. Base speed (`35–44 u/s`) and `turnBonus` derive from the active vessel's class (`skiff`, `sloop`, `junk`, `ironclad`, `treasure`; class roster in [Maritime trade & plunder](../freeport-plunder/design.md)), augmented by **Storm Rigging** (`sailUpgrade` Lv `1–5`) and hired `sailor` / `veteran` crew ([Fantatopia ports & sects](../fantatopia-ports-sects/design.md)).
5. Activating the sect skill **《奇門借風陣》** (`qimen_wind`, `F`) grants a temporary tailwind surge (`windBuffTimer > 0`), overriding headwind penalties and boosting effective sail speed.
6. Three **斷魂水道** whirlpools (`whirlpools[]`) apply radial inward pull (`strength`) and tangential spin inside their `radius`, forcing captains to steer wide or burn Full Sails / `qimen_wind` to break free.
7. Islands and port headlands push colliding ships radially outward along the surface normal and damp forward speed without trapping them.

## Numbers
| Name | Value | Unit | What to watch in playtests |
|---|---|---|---|
| `WORLD_HALF_X` | `1800` | units | East-west span (`3600` total across 萬洋) |
| `WORLD_HALF_Z` | `1600` | units | North-south span (`3200` total, south tropics to northern frost) |
| `WHIRLPOOL_COUNT` | `3` | hazards | Navigational tension through 斷魂水道 |
| `SAIL_THROTTLE` | `[0, 0.55, 1.0]` | ratio | Battle vs Full speed distinction |
| `SPEED_PER_SAIL_LVL` | `4.5` | u/s | Noticeable top-speed gain per rigging level |
| `WIND_MULT_MIN` | `0.48` | × | Dead-into-wind penalty without stalling |
| `WIND_MULT_PEAK` | `1.35` | × | Reach reward noticeable on wake & compass ribbon |
| `TURN_RATE_BATTLE` | `1.45` | rad/s | Ability to swing broadsides cleanly |
| `TURN_RATE_FULL` | `0.95` | rad/s | Encourages dropping to Battle Sails in fights |

## Edge cases
- Ships reaching the outer sea boundary soft-turn and clamp cleanly inside `[-1780, 1780] × [-1580, 1580]`.
- Furled sails (`0`) retain slow rudder pivot (`0.72 rad/s`) so captains can always turn clear of a dock or headland.
- Whirlpool pull falls off smoothly to `0` outside `whirlpool.radius` and never drags docked ships inside safe harbors.

## Open questions
- [ASSUMPTION] Wind shift period (`~90 s` sweep) and whirlpool pull strength allow even a `35 u/s` `ironclad` to escape if steered tangentially at Full Sails.

## History
- 2026-12-24 (v0.2): expanded sea to `3600 × 3200`, added 5 ship-class speed profiles, 3 斷魂水道 whirlpools, and 《奇門借風陣》 wind buff.
- 2026-12-24 (v0.1): designed.
