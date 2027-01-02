import assert from 'node:assert/strict';
import {
  BOARDING_COOLDOWN,
  BOARDING_RANGE,
  CHAIN_SHOT_CRIPPLE_SEC,
  CHAIN_SHOT_DAMAGE_MULT,
  CHAIN_SHOT_SLOW_MULT,
  DEMON_BOSS_ID,
  FIRE_SHOT_BURN_SEC,
  FIRE_SHOT_DAMAGE_MULT,
  FIRE_SHOT_DPS,
  LONG_SHOT_COOLDOWN,
  LONG_SHOT_RANGE,
  MAX_OFFICER_STARS,
  OFFICER_GIFT_BOND_GAIN,
  OFFICER_GIFT_COST,
  OFFICER_SLOTS,
  OFFICER_SPAR_BOND_GAIN,
  PORT_BATTERY_RANGE,
  PORT_CAPTURE_NOTORIETY_REWARD,
  PORT_CAPTURE_SILVER_REWARD,
  PORT_OCCUPY_DURATION_SEC,
  SEA_SERPENT_ID,
  TAVERN_FEAST_COST,
  TAVERN_FEAST_DURATION_SEC,
  TAVERN_FEAST_HEAL_HP,
  WORLD_HALF_X,
  WORLD_HALF_Z,
  activateSectSkill,
  applyPortAction,
  applyShipInput,
  applyUpgrade,
  attemptBoarding,
  cannonDamageForShip,
  cargoUsedCount,
  checkOfficerUnlock,
  checkTitleUnlocked,
  computeTradeRouteExpectedSilver,
  computeWindMultiplier,
  createShip,
  createWorld,
  damagePortFort,
  findNearestDockablePort,
  findNearestWater,
  fireBroadside,
  fireLongShot,
  getCombinedCabinBonuses,
  getCombinedEscortBonuses,
  getCombinedOfficerBonuses,
  getFormationModifiers,
  getMarqueBonuses,
  getOfficerBondTier,
  getOfficerPromoteCost,
  getOfficerStarMultiplier,
  getShipCrewCap,
  getShipMaxSupplies,
  getTimePhase,
  INSURANCE_COST,
  INSURANCE_DURATION_MS,
  repairHullCost,
  serializeWorld,
  spawnFlotsamChest,
  spawnWantedPirateLord,
  stepSimulation,
  SUPPLY_GATHER_COOLDOWN,
  triggerGatherSupplies,
  WANTED_RESPAWN_DELAY_SEC,
} from '../src/shared/sim';
import {
  gridToWorldX,
  gridToWorldZ,
  isLandCell,
  isLandWorld,
} from '../src/shared/fantatopiaMap';
import type { WeatherKind } from '../src/shared/types';
import {
  CABIN_DEFS,
  CABIN_LIST,
  CAPTAIN_TITLE_BY_ID,
  CAPTAIN_TITLES,
  ESCORT_DEFS,
  ESCORT_LIST,
  FIGUREHEAD_DEFS,
  FIGUREHEAD_LIST,
  LETTER_OF_MARQUE_COST,
  LETTERS_OF_MARQUE,
  MARKET_EVENT_POOL,
  MAX_ACTIVE_TRADE_ROUTES,
  MAX_ESCORTS,
  MAX_PORT_INVEST_LEVEL,
  OFFICER_DEFS,
  OFFICER_LIST,
  PORT_BY_ID,
  PORT_DONATE_COST,
  PORT_INVEST_BUY_DISCOUNT_PER_LV,
  PORT_INVEST_COSTS,
  PORT_INVEST_DIVIDEND_PER_LV,
  PORT_INVEST_NOTORIETY_REWARD,
  PORT_INVEST_REP_REWARD,
  PORT_INVEST_SELL_BONUS_PER_LV,
  PORTS,
  QUEST_BY_ID,
  SEA_WONDER_BY_ID,
  SEA_WONDERS,
  SECT_DONATE_COST,
  SECT_DUEL_ARTS,
  SECT_SKILLS,
  SHIP_CLASS_ORDER,
  SHIP_CLASSES,
  STARTER_TREASURY,
  STORY_CHAIN_BY_ID,
  STORY_CHAINS,
  TRADE_ROUTE_BY_ID,
  TRADE_ROUTES,
  TREASURE_MAP_COST,
  TREASURE_MAP_POOL,
  WANTED_BOUNTY_BY_ID,
  WANTED_BOUNTY_POOL,
  getAffinityTier,
  getKingdomRank,
  getNextPortInvestCost,
  getOfficerMartialProfile,
  getPortBuyPrice,
  getPortSellPrice,
  getSectAffinityTier,
  getTotalInvestLevels,
  portHasShipyard,
} from '../src/shared/worldData';
import {
  CAMERA_YAW_RATE_RAD_PER_SEC,
  CAMERA_ZOOM_RATE_UNITS_PER_SEC,
  GamepadPoller,
  applyRadialDeadzone,
  type GamepadLike,
} from '../src/client/gamepad';

function testWindCurveAndQimenBuff(): void {
  const wind = 0; // blowing toward +Z
  const downwind = computeWindMultiplier(0, wind);
  const beamReach = computeWindMultiplier(Math.PI / 2, wind);
  const inIrons = computeWindMultiplier(Math.PI, wind);

  assert.ok(beamReach > downwind, `Beam reach (${beamReach}) should beat downwind (${downwind})`);
  assert.ok(downwind > inIrons, `Downwind (${downwind}) should beat into-wind (${inIrons})`);
  assert.ok(inIrons >= 0.47 && inIrons <= 0.5, `In-irons should be ~0.48x, got ${inIrons}`);
  assert.ok(beamReach >= 1.32 && beamReach <= 1.36, `Beam reach should be ~1.35x, got ${beamReach}`);

  const world = createWorld(0);
  world.ships.clear();

  const buffed = createShip({
    id: 'qimen-buffed',
    name: 'WindRider',
    color: '#6bf0b8',
    x: 0,
    z: -400,
    heading: Math.PI, // dead into wind
  });
  buffed.sailLevel = 2;
  buffed.windBuffTimer = 5.0;

  const unbuffed = createShip({
    id: 'qimen-normal',
    name: 'HeadwindSlug',
    color: '#c83e32',
    x: 80,
    z: -400,
    heading: Math.PI, // dead into wind
  });
  unbuffed.sailLevel = 2;

  world.ships.set(buffed.id, buffed);
  world.ships.set(unbuffed.id, unbuffed);

  for (let i = 0; i < 15; i++) {
    stepSimulation(world, 0.05);
  }

  assert.ok(
    buffed.windMult >= 1.5,
    `Ship with active windBuffTimer moving dead into wind should have windMult >= 1.5, got ${buffed.windMult}`,
  );
  assert.ok(
    buffed.speed > unbuffed.speed * 2,
    `Buffed speed (${buffed.speed}) should far exceed unbuffed in-irons speed (${unbuffed.speed})`,
  );
}

function testJindingCollisionAndSafeHarborBanking(): void {
  const jinding = PORT_BY_ID.jinding;
  assert.ok(jinding, 'jinding port must exist');
  assert.ok(STARTER_TREASURY > 0, 'STARTER_TREASURY should be positive');

  const world = createWorld(0);
  world.ships.clear();

  // 1) Spawn inside 金鼎島 island radius -> pushed outside jinding.radius + 9.5
  const collidingShip = createShip({
    id: 'p-collide',
    name: 'ReefTester',
    color: '#c9962a',
    x: jinding.x + 30,
    z: jinding.z,
    heading: Math.PI,
  });
  world.ships.set(collidingShip.id, collidingShip);
  stepSimulation(world, 0.05);

  const distAfterPush = Math.hypot(collidingShip.x - jinding.x, collidingShip.z - jinding.z);
  assert.ok(
    distAfterPush >= jinding.radius + 9.5,
    `Ship inside Jinding radius should be pushed outside ${jinding.radius + 9.5}, got ${distAfterPush}`,
  );

  // 2) Ship inside 金鼎島 harborRadius -> banks cargoGold, awards notoriety, repairs HP
  world.ships.clear();
  let bankedGold = 0;
  const harborShip = createShip({
    id: 'p-harbor',
    name: 'JindingMerchant',
    color: '#248a6b',
    x: jinding.x + 100,
    z: jinding.z,
    heading: 0,
    treasuryGold: STARTER_TREASURY,
  });
  harborShip.cargoGold = 80;
  harborShip.hp = 60;
  world.ships.set(harborShip.id, harborShip);

  const nearest = findNearestDockablePort(harborShip.x, harborShip.z, PORTS);
  assert.equal(nearest?.id, 'jinding', 'findNearestDockablePort should identify jinding');

  const initialTreasury = harborShip.treasuryGold;
  stepSimulation(world, 0.1, {
    onCargoBanked: (_s, gold) => {
      bankedGold += gold;
    },
  });

  assert.equal(harborShip.inSafeHarbor, true);
  assert.equal(harborShip.dockedPortId, 'jinding');
  assert.equal(harborShip.cargoGold, 0);
  assert.equal(harborShip.treasuryGold, initialTreasury + 80);
  assert.equal(bankedGold, 80);
  assert.ok(harborShip.notoriety >= 40, `Expected notoriety >= 40, got ${harborShip.notoriety}`);
  assert.ok(harborShip.hp > 60, `Expected HP repair above 60, got ${harborShip.hp}`);
}

function testTradeArbitrageWealthAuraAndQuest(): void {
  const jinding = PORT_BY_ID.jinding;
  const qingzhou = PORT_BY_ID.qingzhou;
  const quest = QUEST_BY_ID.q_salt_qingzhou;
  assert.ok(jinding && qingzhou && quest, 'Required ports and quest must exist');

  const world = createWorld(0);
  world.ships.clear();

  const ship = createShip({
    id: 'p-trader',
    name: 'SaltCaptain',
    color: '#c9962a',
    x: jinding.x + 100,
    z: jinding.z,
    treasuryGold: 400,
  });
  world.ships.set(ship.id, ship);
  stepSimulation(world, 0.05);
  assert.equal(ship.dockedPortId, 'jinding');

  // Accept quest 'q_salt_qingzhou'
  const acceptRes = applyPortAction(world, ship, {
    action: 'accept_quest',
    questId: 'q_salt_qingzhou',
  });
  assert.equal(acceptRes.ok, true, `accept_quest failed: ${acceptRes.error}`);
  assert.equal(ship.activeQuestId, 'q_salt_qingzhou');

  // Buy 4 'sea_salt' at Jinding's cheap specialty price
  const expectedUnitBuy = getPortBuyPrice(jinding, 'sea_salt');
  const goldBeforeBuy = ship.treasuryGold;
  const buyRes = applyPortAction(world, ship, {
    action: 'buy_good',
    goodId: 'sea_salt',
    qty: 4,
  });
  assert.equal(buyRes.ok, true, `buy_good failed: ${buyRes.error}`);
  assert.equal(ship.cargoItems.sea_salt, 4);
  assert.equal(goldBeforeBuy - ship.treasuryGold, expectedUnitBuy * 4);

  // Move to Qingzhou harbor
  ship.x = qingzhou.x + 100;
  ship.z = qingzhou.z;
  stepSimulation(world, 0.05);
  assert.equal(ship.dockedPortId, 'qingzhou');

  // Compare sell revenue WITHOUT 'wealth_aura' using a reference ship
  const shipNoAura = createShip({
    id: 'p-trader-noaura',
    name: 'PlainMerchant',
    color: '#236ea8',
    x: qingzhou.x + 100,
    z: qingzhou.z,
    treasuryGold: 100,
  });
  shipNoAura.cargoItems = { sea_salt: 4 };
  world.ships.set(shipNoAura.id, shipNoAura);
  stepSimulation(world, 0.05);

  const noAuraBefore = shipNoAura.treasuryGold;
  const sellNoAura = applyPortAction(world, shipNoAura, {
    action: 'sell_good',
    goodId: 'sea_salt',
    qty: 4,
  });
  assert.equal(sellNoAura.ok, true);
  const earnedWithoutAura = shipNoAura.treasuryGold - noAuraBefore;
  assert.equal(earnedWithoutAura, getPortSellPrice(qingzhou, 'sea_salt', false) * 4);

  // Now sell 4 'sea_salt' WITH 'wealth_aura' on our quest ship
  ship.learnedSkills = ['wealth_aura'];
  const auraBefore = ship.treasuryGold;
  const sellWithAura = applyPortAction(world, ship, {
    action: 'sell_good',
    goodId: 'sea_salt',
    qty: 4,
  });
  assert.equal(sellWithAura.ok, true, `sell_good failed: ${sellWithAura.error}`);
  const earnedWithAura = ship.treasuryGold - auraBefore;
  assert.equal(earnedWithAura, getPortSellPrice(qingzhou, 'sea_salt', true) * 4);

  // Verify ~20% bonus
  const ratio = earnedWithAura / earnedWithoutAura;
  assert.ok(
    ratio >= 1.18 && ratio <= 1.23,
    `Expected wealth_aura sell revenue (~20% higher), got ${earnedWithAura} vs ${earnedWithoutAura} (ratio ${ratio})`,
  );

  // Verify quest progress >= 4 & claim reward
  assert.ok(ship.questProgress >= 4, `Expected questProgress >= 4, got ${ship.questProgress}`);
  const goldBeforeClaim = ship.treasuryGold;
  const claimRes = applyPortAction(world, ship, { action: 'claim_quest' });
  assert.equal(claimRes.ok, true, `claim_quest failed: ${claimRes.error}`);
  assert.equal(ship.activeQuestId, null);
  assert.ok(
    ship.treasuryGold >= goldBeforeClaim + quest.rewardGold,
    `Expected treasuryGold to increase by at least ${quest.rewardGold}`,
  );
}

function testShipyardAndCrewGating(): void {
  const jinding = PORT_BY_ID.jinding;
  const blacktide = PORT_BY_ID.blacktide;
  const world = createWorld(0);
  world.ships.clear();

  const ship = createShip({
    id: 'p-shipyard',
    name: 'Dockmaster',
    color: '#c83e32',
    x: jinding.x + 100,
    z: jinding.z,
    treasuryGold: 500,
  });
  world.ships.set(ship.id, ship);
  stepSimulation(world, 0.05);
  assert.equal(ship.dockedPortId, 'jinding');

  // Buy Lateen Sloop (cost 300, skiff trade-in 0 -> 200 left)
  const buyShipRes = applyPortAction(world, ship, {
    action: 'buy_ship',
    shipClass: 'sloop',
  });
  assert.equal(buyShipRes.ok, true, `buy_ship sloop failed: ${buyShipRes.error}`);
  assert.equal(ship.shipClass, 'sloop');
  assert.equal(ship.treasuryGold, 200);
  assert.equal(ship.maxHp, 165);
  assert.equal(ship.cargoCap, 18);
  assert.equal(ship.crewCap, 2);

  // Upgrade hull -> level 2, maxHp === 200
  const upRes = applyUpgrade(ship, 'hull');
  assert.equal(upRes.ok, true, `applyUpgrade hull failed: ${upRes.error}`);
  assert.equal(upRes.level, 2);
  assert.equal(ship.maxHp, 200);

  // Ensure enough silver to test port-gating & cap-gating cleanly
  ship.treasuryGold = 1500;

  // Hiring 'pcrew' at jinding must fail
  const hirePcrewJinding = applyPortAction(world, ship, {
    action: 'hire_crew',
    crewId: 'pcrew',
  });
  assert.equal(hirePcrewJinding.ok, false, 'Hiring pcrew outside Blacktide Haven must fail');

  // Move to blacktide harbor
  ship.x = blacktide.x + 95;
  ship.z = blacktide.z;
  stepSimulation(world, 0.05);
  assert.equal(ship.dockedPortId, 'blacktide');

  // Hiring 'pcrew' at blacktide succeeds
  const hirePcrewBlacktide = applyPortAction(world, ship, {
    action: 'hire_crew',
    crewId: 'pcrew',
  });
  assert.equal(hirePcrewBlacktide.ok, true, `Hiring pcrew at Blacktide failed: ${hirePcrewBlacktide.error}`);
  assert.ok(ship.crew.includes('pcrew'));

  // Fill remaining crewCap (2)
  const hireSailor = applyPortAction(world, ship, {
    action: 'hire_crew',
    crewId: 'sailor',
  });
  assert.equal(hireSailor.ok, true, `Hiring second crew failed: ${hireSailor.error}`);
  assert.equal(ship.crew.length, 2);

  // Hiring beyond crewCap (2) fails
  const hireOverCap = applyPortAction(world, ship, {
    action: 'hire_crew',
    crewId: 'guard',
  });
  assert.equal(hireOverCap.ok, false, 'Hiring beyond crewCap must fail');
  assert.equal(ship.crew.length, 2);
}

function testNpcLearnSkillAndActivate(): void {
  const jinding = PORT_BY_ID.jinding;
  const world = createWorld(0);
  world.ships.clear();

  const player = createShip({
    id: 'p-sect',
    name: 'ArtificerCaptain',
    color: '#ff8b3d',
    x: jinding.x + 100,
    z: jinding.z,
    treasuryGold: 200,
  });
  world.ships.set(player.id, player);
  stepSimulation(world, 0.05);
  assert.equal(player.dockedPortId, 'jinding');

  // Learn 'tiangong_volley' from Master Mo Li at jinding_tiangong
  const learnRes = applyPortAction(world, player, {
    action: 'interact_npc',
    buildingId: 'jinding_tiangong',
    choiceId: 'jinding_learn_tiangong',
  });
  assert.equal(learnRes.ok, true, `interact_npc learn failed: ${learnRes.error}`);
  assert.ok(player.learnedSkills.includes('tiangong_volley'));
  assert.equal(player.sectSkill, 'tiangong_volley');

  // Move player outside safe harbor in open Myriad Sea and place a pirate ship within 180u
  const openSea = findNearestWater(gridToWorldX(30), gridToWorldZ(15));
  player.x = openSea.x;
  player.z = openSea.z;
  player.inSafeHarbor = false;
  player.dockedPortId = null;

  const piratePos = findNearestWater(openSea.x + 120, openSea.z);
  const pirate = createShip({
    id: 'pirate-target',
    name: 'TargetRaider',
    kind: 'pirate',
    color: '#2e343c',
    x: piratePos.x,
    z: piratePos.z,
    heading: Math.PI,
  });
  world.ships.set(pirate.id, pirate);
  stepSimulation(world, 0.05);

  assert.equal(player.inSafeHarbor, false);
  assert.equal(pirate.inSafeHarbor, false);

  const pirateHpBefore = pirate.hp;
  const skillRes = activateSectSkill(world, player);
  assert.equal(skillRes.ok, true, `activateSectSkill failed: ${skillRes.error}`);
  assert.ok(player.skillCooldown > 0, `Expected skillCooldown > 0, got ${player.skillCooldown}`);
  assert.ok(pirate.hp < pirateHpBefore, `Expected pirate HP (${pirate.hp}) < ${pirateHpBefore}`);
}

function testJingbeiDemonCoreExchange(): void {
  const jingbei = PORT_BY_ID.jingbei;
  const world = createWorld(0);
  world.ships.clear();

  const ship = createShip({
    id: 'p-jingbei',
    name: 'DemonSlayer',
    color: '#62c3ff',
    x: jingbei.x + 100,
    z: jingbei.z,
    treasuryGold: 100,
  });
  ship.demonCores = 1;
  world.ships.set(ship.id, ship);
  stepSimulation(world, 0.05);
  assert.equal(ship.dockedPortId, 'jingbei');

  const goldBefore = ship.treasuryGold;
  const res = applyPortAction(world, ship, {
    action: 'interact_npc',
    buildingId: 'jingbei_zhenyao',
    choiceId: 'jingbei_exchange_core',
  });
  assert.equal(res.ok, true, `exchange_core failed: ${res.error}`);
  assert.equal(ship.demonCores, 0);
  assert.ok(
    ship.treasuryGold - goldBefore >= 200,
    `Expected treasuryGold to increase by >= 200, got +${ship.treasuryGold - goldBefore}`,
  );
}

function testDemonShipSinkDropsDemonCore(): void {
  const world = createWorld(0);
  world.ships.clear();
  world.chests = [];

  const openSea = findNearestWater(gridToWorldX(30), gridToWorldZ(15));
  const player = createShip({
    id: 'p-hunter',
    name: 'NorthernHunter',
    color: '#236ea8',
    x: openSea.x,
    z: openSea.z,
    heading: 0,
  });
  const demon = createShip({
    id: 'demon-victim',
    name: '寒北冥骨妖船・鬼哭',
    kind: 'demon',
    shipClass: 'junk',
    color: '#7a49ff',
    x: openSea.x + 26,
    z: openSea.z,
    heading: 0,
  });
  demon.hp = 10;
  demon.braceCooldown = 10;
  world.ships.set(player.id, player);
  world.ships.set(demon.id, demon);

  // port at heading=0 points +X toward demon at openSea.x + 26
  const fired = fireBroadside(world, player, 'port');
  assert.equal(fired, true);

  for (let i = 0; i < 40; i++) {
    stepSimulation(world, 0.05);
    if (!demon.alive) break;
  }

  assert.equal(demon.alive, false, 'Demon ship should have sunk');
  const demonCoreChest = world.chests.find((c) => c.isDemonCore === true && c.isPlunder === true);
  assert.ok(demonCoreChest, 'Sinking a demon ship must drop a chest with isDemonCore && isPlunder');
}

function testDiscoveryIslandCharting(): void {
  const jianchao = PORT_BY_ID.jianchao;
  assert.ok(jianchao, 'jianchao discovery island must exist');

  const world = createWorld(0);
  world.ships.clear();

  const outsideWater = findNearestWater(jianchao.x + jianchao.harborRadius + 60, jianchao.z);
  const ship = createShip({
    id: 'p-explorer',
    name: 'SwordSeeker',
    color: '#7d4996',
    x: outsideWater.x,
    z: outsideWater.z,
    treasuryGold: 100,
  });
  world.ships.set(ship.id, ship);
  stepSimulation(world, 0.05);
  assert.equal(ship.discoveries.includes('jianchao'), false);

  const goldBefore = ship.treasuryGold;
  const insideWater = findNearestWater(jianchao.x + 100, jianchao.z);
  ship.x = insideWater.x;
  ship.z = insideWater.z;
  const events = stepSimulation(world, 0.05);

  assert.ok(ship.discoveries.includes('jianchao'), 'jianchao should be recorded in ship.discoveries');
  assert.ok(ship.treasuryGold > goldBefore, 'Discovery gold should be awarded');
  assert.ok(
    events.some((e) => e.type === 'discovery' && (!e.portId || e.portId === 'jianchao')),
    'A discovery event should be emitted',
  );
}

function testWeatherAndDayNightCycle(): void {
  assert.equal(getTimePhase(0.05), 'dawn');
  assert.equal(getTimePhase(0.3), 'day');
  assert.equal(getTimePhase(0.62), 'dusk');
  assert.equal(getTimePhase(0.85), 'night');

  const world = createWorld(0);
  world.ships.clear();

  const initialTimeOfDay = world.timeOfDay;
  stepSimulation(world, 0.1);
  assert.ok(
    world.timeOfDay > initialTimeOfDay,
    `Expected world.timeOfDay to advance from ${initialTimeOfDay}, got ${world.timeOfDay}`,
  );

  const validWeathers: WeatherKind[] = ['clear', 'monsoon', 'storm', 'frost_mist'];
  const prevWeather = world.weather;
  world.weatherTimer = 0.05;
  const events = stepSimulation(world, 0.1);

  assert.notEqual(world.weather, prevWeather, 'Weather should transition to a different WeatherKind');
  assert.ok(
    validWeathers.includes(world.weather),
    `Weather (${world.weather}) must be a valid WeatherKind`,
  );
  assert.ok(
    events.some((e) => e.type === 'weather_change' && e.text === world.weather),
    'A weather_change event should be emitted for the new weather',
  );
}

function testNorthernDemonBossLifecycle(): void {
  const world = createWorld(0);
  const boss = world.ships.get(DEMON_BOSS_ID);
  assert.ok(boss, 'Northern Demon Dreadnought world boss must exist on createWorld()');
  assert.equal(boss.isBoss, true);
  assert.equal(boss.alive, true);
  assert.ok(boss.maxHp >= 900, `Expected boss maxHp >= 900, got ${boss.maxHp}`);

  // Isolate boss and test player to avoid unrelated AI interference
  for (const id of Array.from(world.ships.keys())) {
    if (id !== DEMON_BOSS_ID) {
      world.ships.delete(id);
    }
  }

  // Place player within 120 units east (+X) of boss, outside Jingbei safe harbor
  const player = createShip({
    id: 'p-boss-hunter',
    name: 'DreadnoughtSlayer',
    color: '#62c3ff',
    x: boss.x + 80,
    z: boss.z,
    heading: Math.PI / 2,
    treasuryGold: 100,
  });
  player.learnedSkills = ['tiangong_volley'];
  player.sectSkill = 'tiangong_volley';
  assert.equal(player.inSafeHarbor, false, 'Player near boss must be outside safe harbor');
  world.ships.set(player.id, player);

  const playerHpBefore = player.hp;
  boss.bossPulseCooldown = 0.05;
  const pulseEvents = stepSimulation(world, 0.1);

  assert.ok(
    pulseEvents.some((e) => e.type === 'boss_pulse' && e.shipId === DEMON_BOSS_ID),
    'A boss_pulse event should be emitted when player is nearby',
  );
  assert.ok(
    player.hp < playerHpBefore,
    `Expected player HP (${player.hp}) < ${playerHpBefore} after Glacial Shockwave`,
  );

  // Deal lethal damage to the boss via sect skill
  const goldBefore = player.treasuryGold;
  const notorietyBefore = player.notoriety;
  const coresBefore = player.demonCores;

  boss.hp = 15;
  boss.braceCooldown = 10;
  player.x = boss.x + 80;
  player.z = boss.z;
  player.skillCooldown = 0;
  player.input.useSkill = true;

  const defeatEvents = stepSimulation(world, 0.05);

  assert.ok(
    defeatEvents.some((e) => e.type === 'boss_defeat' && e.targetId === DEMON_BOSS_ID),
    'A boss_defeat event should be emitted when boss is slain',
  );
  assert.equal(
    player.treasuryGold,
    goldBefore + 350,
    'Contributing player should receive +350 treasuryGold',
  );
  assert.ok(
    player.notoriety >= notorietyBefore + 45,
    `Expected player notoriety to increase by at least 45 (got +${player.notoriety - notorietyBefore})`,
  );
  assert.equal(
    player.demonCores,
    coresBefore + 2,
    'Contributing player should receive +2 demonCores',
  );
  assert.ok(
    world.bossRespawnTimer > 0,
    `Expected world.bossRespawnTimer > 0, got ${world.bossRespawnTimer}`,
  );
  assert.equal(world.ships.has(DEMON_BOSS_ID), false, 'Defeated boss should be removed until respawn');

  // Fast-forward boss respawn timer and verify boss respawns alive with boss_spawn event
  world.bossRespawnTimer = 0.05;
  const respawnEvents = stepSimulation(world, 0.1);

  assert.ok(
    respawnEvents.some((e) => e.type === 'boss_spawn' && e.shipId === DEMON_BOSS_ID),
    'A boss_spawn event should be emitted on boss respawn',
  );
  const respawnedBoss = world.ships.get(DEMON_BOSS_ID);
  assert.ok(respawnedBoss, 'Respawned boss should exist in world.ships');
  assert.equal(respawnedBoss.isBoss, true);
  assert.equal(respawnedBoss.alive, true);
}

function testSeaRelicChestPickup(): void {
  const world = createWorld(0);
  assert.ok(
    world.chests.some((c) => c.isRelic === true),
    'createWorld() should spawn at least one sea relic chest',
  );

  world.ships.clear();
  world.chests = [];

  const openSea = findNearestWater(gridToWorldX(30), gridToWorldZ(15));
  const relic = spawnFlotsamChest(world, {
    x: openSea.x,
    z: openSea.z,
    gold: 165,
    isPlunder: false,
    isRelic: true,
  });
  assert.equal(relic.isRelic, true);

  const player = createShip({
    id: 'p-relic-seeker',
    name: 'RelicHunter',
    color: '#c9962a',
    x: relic.x,
    z: relic.z,
    heading: 0,
  });
  player.hp = player.maxHp - 40;
  const hpBefore = player.hp;
  const cargoGoldBefore = player.cargoGold;
  const notorietyBefore = player.notoriety;

  world.ships.set(player.id, player);
  const events = stepSimulation(world, 0.1);

  assert.ok(
    player.cargoGold > cargoGoldBefore,
    `Expected cargoGold to increase from ${cargoGoldBefore}, got ${player.cargoGold}`,
  );
  assert.equal(
    player.notoriety,
    notorietyBefore + 15,
    'Picking up a relic chest should increase notoriety by 15',
  );
  assert.ok(
    player.hp > hpBefore,
    `Expected player HP (${player.hp}) to heal above ${hpBefore}`,
  );
  assert.ok(
    player.windBuffTimer >= 10,
    `Expected windBuffTimer >= 10, got ${player.windBuffTimer}`,
  );
  assert.ok(
    events.some((e) => e.type === 'pickup' && e.shipId === player.id),
    'A pickup event should be emitted for the relic chest',
  );
}

function testEscortFleetCommissionAndCargo(): void {
  const jinding = PORT_BY_ID.jinding;
  assert.ok(jinding, 'jinding port must exist');
  assert.equal(MAX_ESCORTS, 3, 'MAX_ESCORTS must be 3');

  const world = createWorld(0);
  world.ships.clear();

  const ship = createShip({
    id: 'p-escort-fleet',
    name: 'FleetCommander',
    color: '#c9962a',
    x: jinding.x + 100,
    z: jinding.z,
    treasuryGold: 3000,
  });
  world.ships.set(ship.id, ship);
  stepSimulation(world, 0.05);
  assert.equal(ship.dockedPortId, 'jinding');

  const baseCap = ship.cargoCap;

  // Commission 'trade_escort'
  const tradeRes = applyPortAction(world, ship, {
    action: 'buy_escort',
    escortKind: 'trade_escort',
  });
  assert.equal(tradeRes.ok, true, `buy_escort trade_escort failed: ${tradeRes.error}`);
  assert.equal(ship.escorts.length, 1);
  assert.equal(ship.cargoCap, baseCap + ESCORT_DEFS.trade_escort.cargoBonus);
  assert.equal(ship.treasuryGold, 3000 - ESCORT_DEFS.trade_escort.cost);

  // Commission 'war_escort'
  const warRes = applyPortAction(world, ship, {
    action: 'buy_escort',
    escortKind: 'war_escort',
  });
  assert.equal(warRes.ok, true, `buy_escort war_escort failed: ${warRes.error}`);
  assert.equal(ship.escorts.length, 2);
  assert.equal(ship.cargoCap, baseCap + 16 + 6);
  assert.equal(
    ship.treasuryGold,
    3000 - ESCORT_DEFS.trade_escort.cost - ESCORT_DEFS.war_escort.cost,
  );

  // Commission 3rd escort ('fast_clipper') -> succeeds (MAX_ESCORTS = 3)
  const thirdRes = applyPortAction(world, ship, {
    action: 'buy_escort',
    escortKind: 'fast_clipper',
  });
  assert.equal(thirdRes.ok, true, `buy_escort fast_clipper failed: ${thirdRes.error}`);
  assert.equal(ship.escorts.length, MAX_ESCORTS);

  // Attempt a 4th commission -> must fail (MAX_ESCORTS = 3)
  const fourthRes = applyPortAction(world, ship, {
    action: 'buy_escort',
    escortKind: 'trade_escort',
  });
  assert.equal(fourthRes.ok, false, 'Commissioning beyond MAX_ESCORTS must fail');
  assert.equal(ship.escorts.length, MAX_ESCORTS);

  // Dismiss escort index 0 ('trade_escort')
  const goldBeforeDismiss = ship.treasuryGold;
  const dismissRes = applyPortAction(world, ship, {
    action: 'dismiss_escort',
    escortIndex: 0,
  });
  assert.equal(dismissRes.ok, true, `dismiss_escort failed: ${dismissRes.error}`);
  assert.equal(ship.escorts.length, 2);
  assert.deepStrictEqual(ship.escorts, ['war_escort', 'fast_clipper']);
  assert.equal(
    ship.treasuryGold,
    goldBeforeDismiss + Math.floor(ESCORT_DEFS.trade_escort.cost * 0.4),
  );
  assert.equal(
    ship.cargoCap,
    baseCap + ESCORT_DEFS.war_escort.cargoBonus + ESCORT_DEFS.fast_clipper.cargoBonus,
  );
}

function testEscortCombatVolley(): void {
  const world = createWorld(0);
  world.ships.clear();
  world.projectiles = [];

  const openSea = findNearestWater(gridToWorldX(30), gridToWorldZ(15));
  const player = createShip({
    id: 'p-escort-volley',
    name: 'EscortVanguard',
    color: '#236ea8',
    x: openSea.x,
    z: openSea.z,
    heading: 0,
    escorts: ['war_escort'],
  });
  player.escortCooldowns = [0];
  assert.equal(player.inSafeHarbor, false, 'Player must be outside safe harbor');

  const piratePos = findNearestWater(openSea.x + 80, openSea.z);
  const pirate = createShip({
    id: 'pirate-escort-target',
    name: 'EscortTargetRaider',
    kind: 'pirate',
    color: '#2e343c',
    x: piratePos.x,
    z: piratePos.z,
    heading: Math.PI,
  });
  assert.equal(pirate.inSafeHarbor, false, 'Pirate must be outside safe harbor');

  world.ships.set(player.id, player);
  world.ships.set(pirate.id, pirate);

  const events = stepSimulation(world, 0.1);

  const escortProj = world.projectiles.find(
    (p) => p.ownerId === player.id && p.damage === ESCORT_DEFS.war_escort.cannonDmg,
  );
  assert.ok(
    escortProj,
    'Expected a projectile spawned by war_escort with ownerId === player.id and war_escort cannonDmg',
  );
  assert.ok(
    events.some((e) => e.type === 'fire' && e.shipId === player.id),
    'Expected a fire event emitted for player escort volley',
  );
}

function testMarketBoomSellMultiplierAndRotation(): void {
  assert.ok(MARKET_EVENT_POOL.length > 1, 'MARKET_EVENT_POOL must have multiple events');
  const world = createWorld(0);
  world.ships.clear();

  assert.ok(world.marketEvent !== null, 'createWorld() should initialize world.marketEvent');
  const prevEvent = world.marketEvent;
  const prevId = prevEvent.id;

  const port = PORT_BY_ID[prevEvent.portId];
  const goodId = prevEvent.goodIds[0];
  assert.ok(port, `Booming port ${prevEvent.portId} must exist`);
  assert.ok(goodId, 'Booming event must have at least one goodId');

  const boomSellPrice = getPortSellPrice(port, goodId, false, prevEvent);
  const normalSellPrice = getPortSellPrice(port, goodId, false, null);
  assert.ok(
    boomSellPrice > normalSellPrice,
    `Expected boom sell price (${boomSellPrice}) > normal sell price (${normalSellPrice})`,
  );

  world.marketEventTimer = 0.05;
  const events = stepSimulation(world, 0.1);

  assert.ok(world.marketEvent !== null, 'world.marketEvent should remain populated after rotation');
  assert.notEqual(world.marketEvent.id, prevId, 'Market event should rotate to a new event id');
  assert.ok(
    events.some((e) => e.type === 'market_boom' && e.portId === world.marketEvent?.portId),
    'A market_boom event should be emitted upon rotation',
  );
}

function testFantatopiaMapAndLandCollision(): void {
  assert.equal(WORLD_HALF_X, 10800, 'WORLD_HALF_X must be 10800 (6x larger)');
  assert.equal(WORLD_HALF_Z, 9000, 'WORLD_HALF_Z must be 9000 (6x larger)');

  assert.strictEqual(PORTS.length, 12, 'Expected all 12 canonical Fantatopia ports');
  for (const port of PORTS) {
    assert.equal(
      isLandWorld(port.x, port.z),
      false,
      `Port ${port.id} at (${port.x}, ${port.z}) must sit in open water`,
    );
  }

  assert.equal(isLandCell(50, 20), true, 'Cell (50, 20) in Eastern Shuntian continent must be land');
  assert.equal(isLandCell(30, 15), false, 'Cell (30, 15) in Myriad Sea must be open water');

  const world = createWorld(0);
  world.ships.clear();

  const startX = gridToWorldX(40);
  const startZ = gridToWorldZ(20);
  assert.equal(isLandWorld(startX, startZ), false, 'Coastline start cell (40, 20) must be open water');
  assert.equal(isLandCell(41, 20), true, 'Adjacent Shuntian cell (41, 20) must be land');

  const ship = createShip({
    id: 'p-coast-test',
    name: 'CoastlineGlider',
    color: '#236ea8',
    x: startX,
    z: startZ,
    heading: Math.PI / 2, // east (+X) toward Shuntian coastline
  });
  ship.sailLevel = 2;
  world.ships.set(ship.id, ship);

  // Step simulation for 2.0s (40 x 0.05s)
  for (let i = 0; i < 40; i++) {
    stepSimulation(world, 0.05);
  }

  assert.equal(
    isLandWorld(ship.x, ship.z),
    false,
    `Ship at (${ship.x.toFixed(1)}, ${ship.z.toFixed(1)}) must not enter Shuntian land`,
  );
}

function testNewOfficialPorts12(): void {
  assert.strictEqual(PORTS.length, 12, 'Expected 12 official Fantatopia ports');

  const fengbei = PORT_BY_ID['fengbei'];
  assert.ok(fengbei, 'PORT_BY_ID["fengbei"] must exist');
  assert.strictEqual(portHasShipyard('fengbei'), true, 'fengbei must have a shipyard');

  const silvercross = PORT_BY_ID['silvercross'];
  assert.ok(silvercross, 'PORT_BY_ID["silvercross"] must exist');
  assert.strictEqual(silvercross.kingdom, 'shuntian', 'silvercross must belong to shuntian');

  const sheran = PORT_BY_ID['sheran'];
  assert.ok(sheran, 'PORT_BY_ID["sheran"] must exist');
  assert.strictEqual(sheran.isDiscoveryOnly, true, 'sheran must have isDiscoveryOnly === true');

  for (const p of PORTS) {
    assert.strictEqual(
      isLandWorld(p.x, p.z),
      false,
      `Port ${p.id} at (${p.x}, ${p.z}) must sit in open water`,
    );
  }
}

function testKingdomReputationRanksAndPerks(): void {
  assert.strictEqual(getKingdomRank(0).tier, 0, 'rep 0 should be tier 0');
  assert.strictEqual(getKingdomRank(30).tier, 1, 'rep 30 should be tier 1');
  const rank80 = getKingdomRank(80);
  assert.strictEqual(rank80.tier, 2, 'rep 80 should be tier 2');
  assert.strictEqual(rank80.freeRepair, true, 'tier 2 rank must grant freeRepair === true');
  const rank150 = getKingdomRank(150);
  assert.strictEqual(rank150.tier, 3, 'rep 150 should be tier 3');
  assert.strictEqual(rank150.discountPct, 15, 'tier 3 rank must grant discountPct === 15');

  const jinding = PORT_BY_ID['jinding'];
  assert.ok(jinding, 'jinding port must exist');
  const buyGoodId = 'merchant_brocade';
  const sellGoodId = 'silk_bolt';
  assert.ok(
    getPortBuyPrice(jinding, buyGoodId, 100) < getPortBuyPrice(jinding, buyGoodId, 0),
    'Higher kingdom rep should discount port buy price',
  );
  assert.ok(
    getPortSellPrice(jinding, sellGoodId, false, null, 100) >
      getPortSellPrice(jinding, sellGoodId, false, null, 0),
    'Higher kingdom rep should boost port sell price',
  );

  const world = createWorld(0);
  world.ships.clear();

  const ship = createShip({
    id: 'p-rep-tester',
    name: 'RepCaptain',
    color: '#c9962a',
    x: jinding.x + 100,
    z: jinding.z,
    treasuryGold: 500,
  });
  world.ships.set(ship.id, ship);
  stepSimulation(world, 0.05);
  assert.strictEqual(ship.dockedPortId, 'jinding');

  const buyRes = applyPortAction(world, ship, {
    action: 'buy_good',
    goodId: 'sea_salt',
    qty: 2,
  });
  assert.strictEqual(buyRes.ok, true, `buy_good failed: ${buyRes.error}`);

  const sellRes = applyPortAction(world, ship, {
    action: 'sell_good',
    goodId: 'sea_salt',
    qty: 2,
  });
  assert.strictEqual(sellRes.ok, true, `sell_good failed: ${sellRes.error}`);
  assert.ok(
    ship.kingdomRep.republic >= 2,
    `Expected ship.kingdomRep.republic >= 2 after selling 2 units at jinding, got ${ship.kingdomRep.republic}`,
  );

  ship.kingdomRep.republic = 90;
  ship.hp = ship.maxHp - 50;
  stepSimulation(world, 0.1);
  assert.strictEqual(
    ship.hp,
    ship.maxHp,
    `Expected free dock repair to restore ship.hp (${ship.hp}) to maxHp (${ship.maxHp})`,
  );
}

function testSeaEncounterSpawnAndRescue(): void {
  const world = createWorld(0);
  assert.ok(world.seaEncounter !== null, 'createWorld(0) must initialize world.seaEncounter');

  const enc = world.seaEncounter;
  world.ships.clear();

  const player = createShip({
    id: 'p-encounter-rescuer',
    name: 'SeaRescuer',
    color: '#248a6b',
    x: enc.x,
    z: enc.z,
    treasuryGold: 100,
  });
  world.ships.set(player.id, player);

  const goldBefore = player.treasuryGold;
  const repBefore = player.kingdomRep[enc.kingdom] ?? 0;

  const events = stepSimulation(world, 0.1);

  assert.strictEqual(
    player.treasuryGold,
    goldBefore + enc.rewardGold,
    `Expected treasuryGold to increase by ${enc.rewardGold}`,
  );
  assert.strictEqual(
    player.kingdomRep[enc.kingdom],
    repBefore + enc.rewardRep,
    `Expected kingdomRep[${enc.kingdom}] to increase by ${enc.rewardRep}`,
  );
  assert.ok(
    events.some((e) => e.type === 'encounter_clear' && e.shipId === player.id),
    'An encounter_clear event must be emitted upon clearing the sea encounter',
  );
  assert.strictEqual(
    world.seaEncounter,
    null,
    'world.seaEncounter must be cleared (null) after rescue',
  );
}

function testFleetFormationsAtSea(): void {
  assert.strictEqual(getFormationModifiers('line').speedMult, 1.12);
  assert.strictEqual(getFormationModifiers('wedge').dmgMult, 1.15);
  assert.strictEqual(getFormationModifiers('crane').incomingDmgReduction, 0.15);

  const world = createWorld(0);
  world.ships.clear();

  const openSea = findNearestWater(gridToWorldX(30), gridToWorldZ(15));
  const lineShip = createShip({
    id: 'p-form-line',
    name: 'LineVanguard',
    color: '#236ea8',
    x: openSea.x,
    z: openSea.z,
    heading: Math.PI / 2,
  });
  const wedgeShip = createShip({
    id: 'p-form-wedge',
    name: 'WedgeSpear',
    color: '#c83e32',
    x: openSea.x,
    z: openSea.z + 80,
    heading: Math.PI / 2,
  });

  // Verify ships at open sea are NOT docked and default to 'line'
  assert.strictEqual(lineShip.dockedPortId, null, 'Ship at open sea must not be docked');
  assert.strictEqual(lineShip.formation, 'line', 'Default formation must be line');

  // Switch formations at open sea via applyPortAction
  const toWedge = applyPortAction(world, lineShip, {
    action: 'set_formation',
    formation: 'wedge',
  });
  assert.strictEqual(toWedge.ok, true, `set_formation wedge failed: ${toWedge.error}`);
  assert.strictEqual(lineShip.formation, 'wedge');
  assert.ok(toWedge.messageI18n?.['zh-TW'] && toWedge.messageI18n?.['zh-CN'] && toWedge.messageI18n?.en);

  const toCrane = applyPortAction(world, lineShip, {
    action: 'set_formation',
    formation: 'crane',
  });
  assert.strictEqual(toCrane.ok, true, `set_formation crane failed: ${toCrane.error}`);
  assert.strictEqual(lineShip.formation, 'crane');

  const toLine = applyPortAction(world, lineShip, {
    action: 'set_formation',
    formation: 'line',
  });
  assert.strictEqual(toLine.ok, true, `set_formation line failed: ${toLine.error}`);
  assert.strictEqual(lineShip.formation, 'line');

  // Set wedgeShip to 'wedge' at open sea
  const setWedge = applyPortAction(world, wedgeShip, {
    action: 'set_formation',
    formation: 'wedge',
  });
  assert.strictEqual(setWedge.ok, true);
  assert.strictEqual(wedgeShip.formation, 'wedge');

  lineShip.sailLevel = 2;
  wedgeShip.sailLevel = 2;
  world.ships.set(lineShip.id, lineShip);
  world.ships.set(wedgeShip.id, wedgeShip);

  for (let i = 0; i < 20; i++) {
    stepSimulation(world, 0.05);
  }

  assert.ok(
    lineShip.speed > wedgeShip.speed,
    `Line formation speed (${lineShip.speed.toFixed(2)}) must exceed wedge formation speed (${wedgeShip.speed.toFixed(2)}) under identical sail & wind`,
  );

  const snap = serializeWorld(world, []);
  const serializedWedge = snap.ships.find((s) => s.id === wedgeShip.id);
  assert.strictEqual(serializedWedge?.formation, 'wedge', 'serializeWorld must include ship formation');
}

function testSeaSerpentLifecycle(): void {
  const world = createWorld(0);
  const serpent = world.ships.get(SEA_SERPENT_ID);
  assert.ok(serpent, 'Abyssal Sea Serpent world boss must exist on createWorld(0)');
  assert.strictEqual(serpent.alive, true, 'Sea Serpent must spawn alive');
  assert.strictEqual(serpent.isSeaSerpent, true, 'Sea Serpent must have isSeaSerpent === true');
  assert.strictEqual(serpent.isBoss, true, 'Sea Serpent must have isBoss === true');
  assert.strictEqual(serpent.maxHp, 780, 'Sea Serpent must have maxHp === 780');

  // Isolate serpent and test player to avoid unrelated AI interference
  for (const id of Array.from(world.ships.keys())) {
    if (id !== SEA_SERPENT_ID) {
      world.ships.delete(id);
    }
  }

  const player = createShip({
    id: 'p-serpent-hunter',
    name: 'SerpentSlayer',
    color: '#10b981',
    x: serpent.x + 90,
    z: serpent.z,
    heading: Math.PI / 2,
    treasuryGold: 100,
  });
  player.learnedSkills = ['tiangong_volley'];
  player.sectSkill = 'tiangong_volley';
  assert.strictEqual(player.inSafeHarbor, false, 'Player near serpent must be outside safe harbor');
  world.ships.set(player.id, player);

  const playerHpBefore = player.hp;
  serpent.bossPulseCooldown = 0.05;
  const pulseEvents = stepSimulation(world, 0.1);

  assert.ok(
    pulseEvents.some((e) => e.type === 'boss_pulse' && e.shipId === SEA_SERPENT_ID),
    'A boss_pulse event should be emitted when player is nearby',
  );
  assert.ok(
    player.hp < playerHpBefore,
    `Expected player HP (${player.hp}) < ${playerHpBefore} after Tidal Surge`,
  );

  // Deal lethal damage to the serpent via tiangong_volley skill
  const goldBefore = player.treasuryGold;
  const notorietyBefore = player.notoriety;
  const coresBefore = player.demonCores;
  const repBefore = {
    republic: player.kingdomRep.republic,
    shuntian: player.kingdomRep.shuntian,
    moonrise: player.kingdomRep.moonrise,
    changfeng: player.kingdomRep.changfeng,
  };

  serpent.hp = 10;
  serpent.braceCooldown = 10;
  player.x = serpent.x + 90;
  player.z = serpent.z;
  player.skillCooldown = 0;
  player.input.useSkill = true;

  const defeatEvents = stepSimulation(world, 0.05);

  assert.ok(
    defeatEvents.some((e) => e.type === 'boss_defeat' && e.targetId === SEA_SERPENT_ID),
    'A boss_defeat event should be emitted when Sea Serpent is slain',
  );
  assert.strictEqual(
    player.treasuryGold,
    goldBefore + 320,
    'Contributing player should receive +320 treasuryGold',
  );
  assert.ok(
    player.notoriety >= notorietyBefore + 40,
    `Expected player notoriety to increase by at least 40 (got +${player.notoriety - notorietyBefore})`,
  );
  assert.strictEqual(
    player.demonCores,
    coresBefore + 1,
    'Contributing player should receive +1 demonCores',
  );
  assert.strictEqual(
    player.kingdomRep.republic,
    repBefore.republic + 15,
    'Expected +15 republic rep on Sea Serpent defeat',
  );
  assert.strictEqual(
    player.kingdomRep.shuntian,
    repBefore.shuntian + 15,
    'Expected +15 shuntian rep on Sea Serpent defeat',
  );
  assert.strictEqual(
    player.kingdomRep.moonrise,
    repBefore.moonrise + 15,
    'Expected +15 moonrise rep on Sea Serpent defeat',
  );
  assert.strictEqual(
    player.kingdomRep.changfeng,
    repBefore.changfeng + 15,
    'Expected +15 changfeng rep on Sea Serpent defeat',
  );
  assert.ok(
    world.serpentRespawnTimer > 0,
    `Expected world.serpentRespawnTimer > 0, got ${world.serpentRespawnTimer}`,
  );
  assert.strictEqual(
    world.ships.has(SEA_SERPENT_ID),
    false,
    'Defeated Sea Serpent should be removed until respawn',
  );

  // Fast-forward serpent respawn timer and verify serpent respawns alive with boss_spawn event
  world.serpentRespawnTimer = 0.05;
  const respawnEvents = stepSimulation(world, 0.1);

  assert.ok(
    respawnEvents.some((e) => e.type === 'boss_spawn' && e.shipId === SEA_SERPENT_ID),
    'A boss_spawn event should be emitted on Sea Serpent respawn',
  );
  const respawnedSerpent = world.ships.get(SEA_SERPENT_ID);
  assert.ok(respawnedSerpent, 'Respawned Sea Serpent should exist in world.ships');
  assert.strictEqual(respawnedSerpent.alive, true);
  assert.strictEqual(respawnedSerpent.isSeaSerpent, true);
  assert.strictEqual(respawnedSerpent.isBoss, true);
}

function testCanonStoryChainProgression(): void {
  assert.strictEqual(STORY_CHAINS.length, 4, 'Expected 4 canonical story chains');

  const silvercross = PORT_BY_ID['silvercross'];
  const jianchao = PORT_BY_ID['jianchao'];
  assert.ok(silvercross && jianchao, 'silvercross and jianchao ports must exist');

  const world = createWorld(0);
  world.ships.clear();

  const dockWater = findNearestWater(silvercross.x + 100, silvercross.z);
  const player = createShip({
    id: 'p-story-traveler',
    name: 'ShushanEnvoy',
    color: '#236ea8',
    x: dockWater.x,
    z: dockWater.z,
    treasuryGold: 100,
  });
  world.ships.set(player.id, player);
  stepSimulation(world, 0.05);
  assert.strictEqual(player.dockedPortId, 'silvercross', 'Player must be docked at silvercross');

  const goldBefore = player.treasuryGold;
  const ch1Res = applyPortAction(world, player, {
    action: 'advance_story',
    storyId: 'shushan_blade',
  });
  assert.strictEqual(ch1Res.ok, true, `advance_story ch1 failed: ${ch1Res.error}`);
  assert.strictEqual(player.storyProgress['shushan_blade'], 1);
  assert.strictEqual(
    player.treasuryGold,
    goldBefore + 140,
    'Expected +140 treasuryGold after Chapter 1 of shushan_blade',
  );
  assert.ok(
    player.kingdomRep.shuntian >= 10,
    `Expected kingdomRep.shuntian >= 10, got ${player.kingdomRep.shuntian}`,
  );

  // Attempt to advance Chapter 2 while still at silvercross -> must fail
  const ch2Fail = applyPortAction(world, player, {
    action: 'advance_story',
    storyId: 'shushan_blade',
  });
  assert.strictEqual(ch2Fail.ok, false, 'Advancing Chapter 2 while still at silvercross must fail');

  // Move player into jianchao discovery harbor
  const jianchaoWater = findNearestWater(jianchao.x + 100, jianchao.z);
  player.x = jianchaoWater.x;
  player.z = jianchaoWater.z;
  stepSimulation(world, 0.1);

  const ch2Res = applyPortAction(world, player, {
    action: 'advance_story',
    storyId: 'shushan_blade',
  });
  assert.strictEqual(ch2Res.ok, true, `advance_story ch2 at jianchao failed: ${ch2Res.error}`);
  assert.strictEqual(player.storyProgress['shushan_blade'], 2);
}

function testPortRumorsDiscoveryBonus(): void {
  const jinding = PORT_BY_ID['jinding'];
  assert.ok(jinding, 'jinding port must exist');

  const world = createWorld(0);
  world.ships.clear();

  const dockWater = findNearestWater(jinding.x + 100, jinding.z);
  const player = createShip({
    id: 'p-rumor-listener',
    name: 'TavernListener',
    color: '#c9962a',
    x: dockWater.x,
    z: dockWater.z,
  });
  world.ships.set(player.id, player);
  stepSimulation(world, 0.05);
  assert.strictEqual(player.dockedPortId, 'jinding', 'Player must be docked at jinding');

  const notorietyBefore = player.notoriety;
  const repBefore = player.kingdomRep.republic;

  const firstRumor = applyPortAction(world, player, { action: 'hear_rumor' });
  assert.strictEqual(firstRumor.ok, true, `hear_rumor 1st call failed: ${firstRumor.error}`);
  assert.ok(
    firstRumor.messageI18n &&
      firstRumor.messageI18n['zh-TW'] &&
      firstRumor.messageI18n['zh-CN'] &&
      firstRumor.messageI18n.en,
    'hear_rumor must return localized messageI18n',
  );
  assert.strictEqual(
    player.notoriety,
    notorietyBefore + 5,
    'First hear_rumor at jinding should increase notoriety by 5',
  );
  assert.strictEqual(
    player.kingdomRep.republic,
    repBefore + 3,
    'First hear_rumor at jinding should increase kingdomRep.republic by 3',
  );

  // Second call at jinding -> deduplicated bonus
  const secondRumor = applyPortAction(world, player, { action: 'hear_rumor' });
  assert.strictEqual(secondRumor.ok, true, `hear_rumor 2nd call failed: ${secondRumor.error}`);
  assert.strictEqual(
    player.notoriety,
    notorietyBefore + 5,
    'Second hear_rumor at jinding must not award duplicate notoriety',
  );
  assert.strictEqual(
    player.kingdomRep.republic,
    repBefore + 3,
    'Second hear_rumor at jinding must not award duplicate kingdomRep.republic',
  );
}

function testShipyardHullRepair(): void {
  const jinding = PORT_BY_ID['jinding'];
  assert.ok(jinding, 'jinding port must exist');

  const world = createWorld(0);
  world.ships.clear();

  const dockWater = findNearestWater(jinding.x + 100, jinding.z);
  const player = createShip({
    id: 'p-hull-repair',
    name: 'DrydockCaptain',
    color: '#c9962a',
    x: dockWater.x,
    z: dockWater.z,
    treasuryGold: 500,
  });
  world.ships.set(player.id, player);
  stepSimulation(world, 0.05);
  assert.strictEqual(player.dockedPortId, 'jinding', 'Player must be docked at jinding');

  player.hp = player.maxHp - 60;
  const cost = repairHullCost(player, false);
  assert.strictEqual(cost, 27, `Expected repairHullCost to be 27, got ${cost}`);

  const repairRes = applyPortAction(world, player, { action: 'repair_hull' });
  assert.strictEqual(repairRes.ok, true, `repair_hull failed: ${repairRes.error}`);
  assert.strictEqual(player.hp, player.maxHp, 'Player hull must be restored to maxHp');
  assert.strictEqual(
    player.treasuryGold,
    500 - cost,
    `Expected treasuryGold to be ${500 - cost}, got ${player.treasuryGold}`,
  );
  assert.strictEqual(repairRes.event?.type, 'upgrade', 'repair_hull should emit an upgrade event');

  // Calling repair_hull again at full HP must fail
  const fullRes = applyPortAction(world, player, { action: 'repair_hull' });
  assert.strictEqual(fullRes.ok, false, 'repair_hull at full HP must fail');

  // High kingdom reputation grants free repair
  player.kingdomRep.republic = 90;
  assert.strictEqual(getKingdomRank(player.kingdomRep.republic).freeRepair, true);
  player.hp = player.maxHp - 40;
  const goldBeforeFree = player.treasuryGold;
  const freeRes = applyPortAction(world, player, { action: 'repair_hull' });
  assert.strictEqual(freeRes.ok, true, `free repair_hull failed: ${freeRes.error}`);
  assert.strictEqual(player.hp, player.maxHp, 'Free repair must restore hull to maxHp');
  assert.strictEqual(
    player.treasuryGold,
    goldBeforeFree,
    'Free repair must not deduct treasuryGold',
  );
}

function testBulkMarketTradeAndMaxHold(): void {
  const jinding = PORT_BY_ID['jinding'];
  assert.ok(jinding, 'jinding port must exist');
  const goodId = jinding.specialtyGoods[0];
  assert.ok(goodId, 'jinding must have at least one specialty good');

  const world = createWorld(0);
  world.ships.clear();

  const dockWater = findNearestWater(jinding.x + 100, jinding.z);
  const player = createShip({
    id: 'p-bulk-trader',
    name: 'BulkMerchant',
    color: '#236ea8',
    x: dockWater.x,
    z: dockWater.z,
    treasuryGold: 2000,
  });
  world.ships.set(player.id, player);
  stepSimulation(world, 0.05);
  assert.strictEqual(player.dockedPortId, 'jinding', 'Player must be docked at jinding');

  const buyRes = applyPortAction(world, player, { action: 'buy_good', goodId, qty: 8 });
  assert.strictEqual(buyRes.ok, true, `bulk buy_good failed: ${buyRes.error}`);
  assert.strictEqual(player.cargoItems[goodId], 8, 'Expected 8 units of specialty good in hold');
  assert.strictEqual(cargoUsedCount(player.cargoItems), 8, 'Expected cargoUsedCount === 8');

  const sellRes = applyPortAction(world, player, { action: 'sell_good', goodId, qty: 8 });
  assert.strictEqual(sellRes.ok, true, `bulk sell_good failed: ${sellRes.error}`);
  assert.strictEqual(player.cargoItems[goodId] ?? 0, 0, 'Expected 0 units remaining after selling 8');
  assert.strictEqual(cargoUsedCount(player.cargoItems), 0, 'Expected cargoUsedCount === 0');
  assert.ok(
    player.kingdomRep.republic >= 8,
    `Expected kingdomRep.republic >= 8 after selling 8 units, got ${player.kingdomRep.republic}`,
  );
}

function testGamepadRadialDeadzone(): void {
  // Inside deadzone (DEFAULT_STICK_DEADZONE = 0.22) -> exact zero vector
  assert.deepStrictEqual(applyRadialDeadzone(0, 0), { x: 0, y: 0 });
  assert.deepStrictEqual(applyRadialDeadzone(0.12, -0.14), { x: 0, y: 0 });
  assert.deepStrictEqual(applyRadialDeadzone(0.22, 0), { x: 0, y: 0 });

  // Smooth rescaled output outside deadzone (starts near 0 at rim edge, reaches 1 at outer rim)
  const edge = applyRadialDeadzone(0.225, 0);
  const low = applyRadialDeadzone(0.35, 0);
  const mid = applyRadialDeadzone(0.65, 0);
  const rim = applyRadialDeadzone(1, 0);
  assert.ok(edge.x > 0 && edge.x < 0.02, `Expected smooth near-zero output just outside deadzone, got ${edge.x}`);
  assert.ok(low.x > edge.x && low.x < 0.35, `Expected rescaled low output < raw 0.35, got ${low.x}`);
  assert.ok(mid.x > low.x && mid.x < 0.65, `Expected monotonic rescaled mid output, got ${mid.x}`);
  assert.ok(Math.abs(rim.x - 1) < 1e-9 && rim.y === 0, `Expected full rim output (1, 0), got (${rim.x}, ${rim.y})`);

  // Never clips diagonals to axes and preserves radial angle
  const diag = applyRadialDeadzone(0.6, 0.6);
  const diagMag = Math.hypot(diag.x, diag.y);
  assert.ok(diag.x > 0 && diag.y > 0, 'Diagonal input must remain non-zero on both axes');
  assert.ok(Math.abs(diag.x - diag.y) < 1e-9, `45° diagonal symmetry must be preserved, got (${diag.x}, ${diag.y})`);
  assert.ok(diagMag > 0 && diagMag < 1, `Expected 0 < diagMag < 1, got ${diagMag}`);

  const asym = applyRadialDeadzone(-0.5, 0.25);
  assert.ok(asym.x < 0 && asym.y > 0, 'Asymmetric diagonal must retain both signs');
  assert.ok(Math.abs(asym.x / asym.y - -2) < 1e-9, `Radial ratio (-2) must be preserved, got ${asym.x / asym.y}`);

  // Corner input with raw magnitude > 1.0 must clamp smoothly to magnitude <= 1.0 without axis clipping
  const corner = applyRadialDeadzone(1, 1);
  const cornerMag = Math.hypot(corner.x, corner.y);
  assert.ok(cornerMag <= 1 + 1e-9 && cornerMag >= 1 - 1e-9, `Expected corner magnitude clamped to 1.0, got ${cornerMag}`);
  assert.ok(Math.abs(corner.x - corner.y) < 1e-9 && corner.x > 0.7, 'Corner diagonal must stay balanced');
}

function testGamepadPollerMappingAndEdgeTriggers(): void {
  const makeButtons = () => Array.from({ length: 16 }, () => ({ pressed: false, value: 0 }));
  let pads: Array<GamepadLike | null> = [];
  const poller = new GamepadPoller(() => pads);

  // Disconnected -> neutral state
  const disconnected = poller.poll(0.05);
  assert.strictEqual(disconnected.connected, false);
  assert.strictEqual(disconnected.steer, 0);
  assert.strictEqual(disconnected.cameraYawDelta, 0);
  assert.strictEqual(disconnected.cameraZoomDelta, 0);

  const mockPad: GamepadLike = {
    id: 'Fantatopia Mock Controller',
    connected: true,
    mapping: 'standard',
    axes: [0, 0, 0, 0],
    buttons: makeButtons(),
  };
  pads = [mockPad];

  // Left stick inside deadzone -> neutral steer; left -> +1; right -> -1
  mockPad.axes = [-0.15, 0, 0, 0];
  assert.strictEqual(poller.poll(0.05).steer, 0, 'Stick noise inside deadzone must not steer');
  mockPad.axes = [-0.7, 0, 0, 0];
  assert.strictEqual(poller.poll(0.05).steer, 1, 'Left stick deflection must steer +1 (port)');
  mockPad.axes = [0.7, 0, 0, 0];
  assert.strictEqual(poller.poll(0.05).steer, -1, 'Right stick deflection must steer -1 (starboard)');

  // D-pad left/right -> +1 / -1
  mockPad.axes = [0, 0, 0, 0];
  mockPad.buttons[14]!.pressed = true;
  assert.strictEqual(poller.poll(0.05).steer, 1, 'D-pad left (btn 14) must steer +1');
  mockPad.buttons[14]!.pressed = false;
  mockPad.buttons[15]!.pressed = true;
  assert.strictEqual(poller.poll(0.05).steer, -1, 'D-pad right (btn 15) must steer -1');
  mockPad.buttons[15]!.pressed = false;
  assert.strictEqual(poller.poll(0.05).steer, 0);

  // Edge-triggered actions fire ONLY on press frame, NOT while held
  mockPad.buttons[12]!.pressed = true; // D-pad up -> sailUpPressed
  mockPad.buttons[6]!.value = 0.85; // LT analog -> firePortPressed
  mockPad.buttons[7]!.value = 0.85; // RT analog -> fireStarboardPressed
  mockPad.buttons[3]!.pressed = true; // Y -> skillPressed
  mockPad.buttons[4]!.pressed = true; // LB -> bracePressed
  mockPad.buttons[8]!.pressed = true; // View -> toggleChartPressed

  const pressFrame = poller.poll(0.05);
  assert.strictEqual(pressFrame.connected, true);
  assert.strictEqual(pressFrame.activeThisFrame, true);
  assert.strictEqual(pressFrame.sailUpPressed, true);
  assert.strictEqual(pressFrame.firePortPressed, true);
  assert.strictEqual(pressFrame.fireStarboardPressed, true);
  assert.strictEqual(pressFrame.skillPressed, true);
  assert.strictEqual(pressFrame.bracePressed, true);
  assert.strictEqual(pressFrame.toggleChartPressed, true);

  const heldFrame = poller.poll(0.05);
  assert.strictEqual(heldFrame.sailUpPressed, false, 'sailUpPressed must not re-fire while held');
  assert.strictEqual(heldFrame.firePortPressed, false, 'firePortPressed must not re-fire while held');
  assert.strictEqual(heldFrame.fireStarboardPressed, false, 'fireStarboardPressed must not re-fire while held');
  assert.strictEqual(heldFrame.skillPressed, false, 'skillPressed must not re-fire while held');
  assert.strictEqual(heldFrame.bracePressed, false, 'bracePressed must not re-fire while held');
  assert.strictEqual(heldFrame.toggleChartPressed, false, 'toggleChartPressed must not re-fire while held');

  // Release then press again (using X/B face buttons for port/starboard) -> fires again once
  mockPad.buttons = makeButtons();
  const releaseFrame = poller.poll(0.05);
  assert.strictEqual(releaseFrame.activeThisFrame, false);

  mockPad.buttons[2]!.pressed = true; // X -> firePortPressed
  mockPad.buttons[1]!.pressed = true; // B -> fireStarboardPressed
  const facePress = poller.poll(0.05);
  assert.strictEqual(facePress.firePortPressed, true);
  assert.strictEqual(facePress.fireStarboardPressed, true);
  assert.strictEqual(poller.poll(0.05).firePortPressed, false);
  mockPad.buttons = makeButtons();
  poller.poll(0.05);

  // Right-stick camera deltas scale smoothly with radial deadzone and dtSec
  mockPad.axes = [0, 0, 0.1, -0.1];
  const deadCam = poller.poll(0.05);
  assert.strictEqual(deadCam.cameraYawDelta, 0);
  assert.strictEqual(deadCam.cameraZoomDelta, 0);

  mockPad.axes = [0, 0, 0.7, -0.5];
  const expectedRight = applyRadialDeadzone(0.7, -0.5);
  const camSmallDt = poller.poll(0.05);
  const camDoubleDt = poller.poll(0.1);
  assert.ok(camSmallDt.cameraYawDelta > 0, 'Positive right-stick X must yield positive cameraYawDelta');
  assert.ok(camSmallDt.cameraZoomDelta < 0, 'Negative right-stick Y must yield negative cameraZoomDelta');
  assert.ok(
    Math.abs(camSmallDt.cameraYawDelta - expectedRight.x * CAMERA_YAW_RATE_RAD_PER_SEC * 0.05) < 1e-9,
  );
  assert.ok(
    Math.abs(camSmallDt.cameraZoomDelta - expectedRight.y * CAMERA_ZOOM_RATE_UNITS_PER_SEC * 0.05) < 1e-9,
  );
  assert.ok(
    Math.abs(camDoubleDt.cameraYawDelta - camSmallDt.cameraYawDelta * 2) < 1e-9,
    'cameraYawDelta must scale linearly with dtSec',
  );
  assert.ok(
    Math.abs(camDoubleDt.cameraZoomDelta - camSmallDt.cameraZoomDelta * 2) < 1e-9,
    'cameraZoomDelta must scale linearly with dtSec',
  );
}

function testTavernCrewFeastMoraleBuff(): void {
  const jinding = PORT_BY_ID.jinding;
  assert.ok(jinding, 'jinding port must exist');
  assert.strictEqual(TAVERN_FEAST_COST, 35);
  assert.strictEqual(TAVERN_FEAST_DURATION_SEC, 180);
  assert.strictEqual(TAVERN_FEAST_HEAL_HP, 25);

  const world = createWorld(0);
  world.ships.clear();

  // 1) Fails when not docked at a port
  const openSea = findNearestWater(gridToWorldX(30), gridToWorldZ(15));
  const atSeaShip = createShip({
    id: 'p-feast-sea',
    name: 'OpenSeaCaptain',
    color: '#c9962a',
    x: openSea.x,
    z: openSea.z,
    treasuryGold: 100,
  });
  world.ships.set(atSeaShip.id, atSeaShip);
  const notDockedRes = applyPortAction(world, atSeaShip, { action: 'treat_crew' });
  assert.strictEqual(notDockedRes.ok, false, 'treat_crew should fail when not docked at a port');
  assert.strictEqual(atSeaShip.crewFeastTimer, 0);

  // 2) Fails when docked with insufficient silver (< 35)
  const dockWater = findNearestWater(jinding.x + 100, jinding.z);
  const poorShip = createShip({
    id: 'p-feast-poor',
    name: 'BrokeCaptain',
    color: '#236ea8',
    x: dockWater.x,
    z: dockWater.z,
    treasuryGold: TAVERN_FEAST_COST - 1,
  });
  world.ships.set(poorShip.id, poorShip);
  const poorRes = applyPortAction(world, poorShip, { action: 'treat_crew' });
  assert.strictEqual(poorRes.ok, false, 'treat_crew should fail with insufficient silver');
  assert.strictEqual(poorShip.treasuryGold, TAVERN_FEAST_COST - 1);
  assert.strictEqual(poorShip.crewFeastTimer, 0);

  // 3) Succeeds when docked with >= 35 silver: deducts 35, heals +25 (capped at maxHp), sets crewFeastTimer = 180
  poorShip.treasuryGold = 100;
  poorShip.hp = poorShip.maxHp - 40;
  const feastRes = applyPortAction(world, poorShip, { action: 'treat_crew' });
  assert.strictEqual(feastRes.ok, true, `treat_crew failed: ${feastRes.error}`);
  assert.strictEqual(poorShip.treasuryGold, 100 - TAVERN_FEAST_COST);
  assert.strictEqual(poorShip.hp, poorShip.maxHp - 40 + TAVERN_FEAST_HEAL_HP);
  assert.strictEqual(poorShip.crewFeastTimer, TAVERN_FEAST_DURATION_SEC);

  // Cap check: healing when near maxHp must not exceed maxHp
  poorShip.hp = poorShip.maxHp - 5;
  const capRes = applyPortAction(world, poorShip, { action: 'treat_crew' });
  assert.strictEqual(capRes.ok, true);
  assert.strictEqual(poorShip.hp, poorShip.maxHp, 'Tavern feast heal must cap at maxHp');

  // Serialization check
  const snap = serializeWorld(world, []);
  const serialized = snap.ships.find((s) => s.id === poorShip.id);
  assert.ok(serialized, 'Serialized ship must exist');
  assert.strictEqual(serialized.crewFeastTimer, TAVERN_FEAST_DURATION_SEC);

  // 4) Compare High Morale vs normal ship in open sea: timer decay, sailing speed (+12%), cannon reload (+15%), brace heal (+20%)
  world.ships.clear();
  const buffed = createShip({
    id: 'p-feast-buffed',
    name: 'FeastedCrew',
    color: '#c83e32',
    x: openSea.x,
    z: openSea.z,
    heading: Math.PI / 2,
  });
  buffed.sailLevel = 2;
  buffed.crewFeastTimer = TAVERN_FEAST_DURATION_SEC;

  const normal = createShip({
    id: 'p-feast-normal',
    name: 'NormalCrew',
    color: '#248a6b',
    x: openSea.x,
    z: openSea.z + 80,
    heading: Math.PI / 2,
  });
  normal.sailLevel = 2;

  world.ships.set(buffed.id, buffed);
  world.ships.set(normal.id, normal);

  // Cannon reload rate check (+15% reload speed => cooldown = base / 1.15)
  assert.strictEqual(fireBroadside(world, buffed, 'port'), true);
  assert.strictEqual(fireBroadside(world, normal, 'port'), true);
  assert.ok(
    buffed.portCooldown < normal.portCooldown,
    `Buffed reload (${buffed.portCooldown}) should be shorter than normal (${normal.portCooldown})`,
  );
  const reloadRatio = normal.portCooldown / buffed.portCooldown;
  assert.ok(
    Math.abs(reloadRatio - 1.15) < 0.01,
    `Expected reload speed ratio ~1.15, got ${reloadRatio}`,
  );
  world.projectiles = [];

  // Brace emergency repair heal check (+20% brace heal)
  buffed.hp = 20;
  normal.hp = 20;
  buffed.input.brace = true;
  normal.input.brace = true;

  for (let i = 0; i < 40; i++) {
    stepSimulation(world, 0.05);
  }

  assert.ok(
    buffed.crewFeastTimer < TAVERN_FEAST_DURATION_SEC && buffed.crewFeastTimer > 0,
    `Expected crewFeastTimer to decay over ticks, got ${buffed.crewFeastTimer}`,
  );
  assert.ok(
    buffed.hp > normal.hp,
    `Buffed brace heal HP (${buffed.hp}) should exceed normal brace heal HP (${normal.hp})`,
  );
  const speedRatio = buffed.speed / normal.speed;
  assert.ok(
    speedRatio > 1.1 && speedRatio < 1.14,
    `Expected High Morale speed ratio ~1.12, got ${speedRatio} (${buffed.speed} vs ${normal.speed})`,
  );
}

function testSeaWondersDiscoveryAndRewards(): void {
  assert.strictEqual(SEA_WONDERS.length, 8, 'Expected exactly 8 canonical Fantatopia sea wonders');
  assert.strictEqual(
    Object.keys(SEA_WONDER_BY_ID).length,
    8,
    'SEA_WONDER_BY_ID must map all 8 sea wonders',
  );

  for (const w of SEA_WONDERS) {
    assert.strictEqual(
      isLandWorld(w.x, w.z),
      false,
      `Sea Wonder ${w.id} at (${w.x}, ${w.z}) must sit in open water`,
    );
    assert.ok(w.name['zh-TW'] && w.name['zh-CN'] && w.name.en, `Wonder ${w.id} must have trilingual name`);
    assert.ok(w.lore['zh-TW'] && w.lore['zh-CN'] && w.lore.en, `Wonder ${w.id} must have trilingual lore`);
  }

  const world = createWorld(0);
  world.ships.clear();
  world.seaEncounter = null;

  const buoy = SEA_WONDER_BY_ID['wonder_golden_buoy'];
  assert.ok(buoy, 'wonder_golden_buoy must exist');

  const player = createShip({
    id: 'p-wonder-explorer',
    name: 'WonderExplorer',
    color: '#c9962a',
    x: buoy.x + 20,
    z: buoy.z,
    treasuryGold: 100,
    notoriety: 10,
  });
  world.ships.set(player.id, player);

  const firstEvents = stepSimulation(world, 0.05);
  assert.ok(
    player.discoveries.includes('wonder_golden_buoy'),
    'Player discoveries must include wonder_golden_buoy after sailing into range',
  );
  assert.strictEqual(
    player.treasuryGold,
    100 + 140,
    'Discovering wonder_golden_buoy must award +140 silver',
  );
  assert.strictEqual(
    player.notoriety,
    10 + 25,
    'Discovering wonder_golden_buoy must award +25 renown',
  );
  const wonderEvt = firstEvents.find(
    (e) =>
      e.type === 'wonder_discovered' &&
      e.shipId === player.id &&
      e.wonderId === 'wonder_golden_buoy',
  );
  assert.ok(wonderEvt, 'A wonder_discovered event must be emitted for wonder_golden_buoy');
  assert.ok(
    wonderEvt.textI18n?.['zh-TW'] && wonderEvt.textI18n?.['zh-CN'] && wonderEvt.textI18n?.en,
    'wonder_discovered event must include trilingual textI18n',
  );

  // Subsequent ticks inside the same wonder radius must NOT double-award
  const secondEvents = stepSimulation(world, 0.05);
  assert.strictEqual(
    player.treasuryGold,
    240,
    'Subsequent ticks inside wonder_golden_buoy must not double-award silver',
  );
  assert.strictEqual(
    player.notoriety,
    35,
    'Subsequent ticks inside wonder_golden_buoy must not double-award renown',
  );
  assert.strictEqual(
    secondEvents.some((e) => e.type === 'wonder_discovered'),
    false,
    'Subsequent ticks must not re-emit wonder_discovered',
  );

  // Discovering the 8th wonder grants its own rewards + Grand Explorer completion bonus (+400 silver, +60 renown)
  const finalWonder = SEA_WONDER_BY_ID['wonder_abyssal_arch'];
  assert.ok(finalWonder, 'wonder_abyssal_arch must exist');
  for (const w of SEA_WONDERS) {
    if (w.id !== finalWonder.id && !player.discoveries.includes(w.id)) {
      player.discoveries.push(w.id);
    }
  }
  assert.strictEqual(player.discoveries.length, 7, 'Player should have 7 of 8 wonders before final discovery');

  const goldBeforeFinal = player.treasuryGold;
  const renownBeforeFinal = player.notoriety;
  const coresBeforeFinal = player.demonCores;

  player.x = finalWonder.x;
  player.z = finalWonder.z;
  const finalEvents = stepSimulation(world, 0.05);

  assert.ok(
    player.discoveries.includes(finalWonder.id),
    'Final wonder must be recorded in player.discoveries',
  );
  assert.strictEqual(
    player.treasuryGold,
    goldBeforeFinal + finalWonder.rewardSilver + 400,
    'Discovering the 8th wonder must award its silver plus +400 Grand Explorer bonus',
  );
  assert.strictEqual(
    player.notoriety,
    renownBeforeFinal + finalWonder.rewardNotoriety + 60,
    'Discovering the 8th wonder must award its renown plus +60 Grand Explorer bonus',
  );
  assert.strictEqual(
    player.demonCores,
    coresBeforeFinal + (finalWonder.rewardDemonCores ?? 0),
    'Discovering wonder_abyssal_arch must award +1 demonCore',
  );
  assert.ok(
    finalEvents.some(
      (e) =>
        e.type === 'wonder_discovered' &&
        e.shipId === player.id &&
        e.wonderId === finalWonder.id,
    ),
    'A wonder_discovered event must be emitted for the 8th wonder',
  );
}

function testOfficerRecruitAndTradePerks(): void {
  assert.strictEqual(OFFICER_LIST.length, 60, 'Expected exactly 60 canonical Fantatopia naval officers');
  for (const officer of OFFICER_LIST) {
    assert.ok(
      PORT_BY_ID[officer.homePortId],
      `Officer ${officer.id} homePortId (${officer.homePortId}) must exist in PORT_BY_ID`,
    );
    assert.ok(officer.name['zh-TW'] && officer.name['zh-CN'] && officer.name.en);
    assert.ok(officer.title['zh-TW'] && officer.title['zh-CN'] && officer.title.en);
    assert.ok(officer.role['zh-TW'] && officer.role['zh-CN'] && officer.role.en);
    assert.ok(officer.quote['zh-TW'] && officer.quote['zh-CN'] && officer.quote.en);
    assert.ok(officer.perkLabel['zh-TW'] && officer.perkLabel['zh-CN'] && officer.perkLabel.en);
  }

  const jinding = PORT_BY_ID.jinding;
  const qingzhou = PORT_BY_ID.qingzhou;
  assert.ok(jinding && qingzhou);

  const world = createWorld(0);
  world.ships.clear();
  world.marketEvent = null;

  // 1) Fails at wrong port (Qingzhou instead of Jinding)
  const qzDock = findNearestWater(qingzhou.x + 100, qingzhou.z);
  const ship = createShip({
    id: 'p-officer-trade',
    name: 'AbacusCaptain',
    color: '#c9962a',
    x: qzDock.x,
    z: qzDock.z,
    treasuryGold: 500,
  });
  world.ships.set(ship.id, ship);
  const wrongPortRes = applyPortAction(world, ship, {
    action: 'recruit_officer',
    officerId: 'lin_qingshan',
  });
  assert.strictEqual(wrongPortRes.ok, false, 'Recruiting lin_qingshan at wrong port must fail');
  assert.strictEqual(ship.recruitedOfficers.length, 0);
  assert.strictEqual(ship.activeOfficerId, null);

  // 2) Fails at Jinding with insufficient silver (< 180)
  const jdDock = findNearestWater(jinding.x + 100, jinding.z);
  ship.x = jdDock.x;
  ship.z = jdDock.z;
  ship.treasuryGold = OFFICER_DEFS.lin_qingshan.cost - 1;
  const poorRes = applyPortAction(world, ship, {
    action: 'recruit_officer',
    officerId: 'lin_qingshan',
  });
  assert.strictEqual(poorRes.ok, false, 'Recruiting lin_qingshan with insufficient silver must fail');
  assert.strictEqual(ship.treasuryGold, OFFICER_DEFS.lin_qingshan.cost - 1);

  // 3) Succeeds at Jinding with >= 180 silver, deducts 180, auto-assigns, +6 cargoCap
  const baseCap = ship.cargoCap;
  ship.treasuryGold = 400;
  let stateChangedCount = 0;
  const recruitRes = applyPortAction(
    world,
    ship,
    { action: 'recruit_officer', officerId: 'lin_qingshan' },
    {
      onCaptainStateChanged: () => {
        stateChangedCount += 1;
      },
    },
  );
  assert.strictEqual(recruitRes.ok, true, `Recruiting lin_qingshan failed: ${recruitRes.error}`);
  assert.strictEqual(ship.treasuryGold, 400 - 180);
  assert.deepStrictEqual(ship.recruitedOfficers, ['lin_qingshan']);
  assert.strictEqual(ship.activeOfficerId, 'lin_qingshan');
  assert.strictEqual(ship.cargoCap, baseCap + 6, 'Lin Qingshan must boost cargoCap by +6');
  assert.strictEqual(stateChangedCount, 1, 'onCaptainStateChanged should fire on officer recruit');

  // Duplicate recruitment must fail
  const dupRes = applyPortAction(world, ship, {
    action: 'recruit_officer',
    officerId: 'lin_qingshan',
  });
  assert.strictEqual(dupRes.ok, false, 'Duplicate officer recruitment must fail');

  // 4) Market sell proceeds boosted by +15% vs reference ship without officer
  ship.x = qzDock.x;
  ship.z = qzDock.z;
  ship.cargoItems = { sea_salt: 10 };

  const baseline = createShip({
    id: 'p-officer-baseline',
    name: 'BaselineTrader',
    color: '#236ea8',
    x: qzDock.x,
    z: qzDock.z,
    treasuryGold: 100,
  });
  baseline.cargoItems = { sea_salt: 10 };
  world.ships.set(baseline.id, baseline);

  const baseBefore = baseline.treasuryGold;
  const baseSell = applyPortAction(world, baseline, {
    action: 'sell_good',
    goodId: 'sea_salt',
    qty: 10,
  });
  assert.strictEqual(baseSell.ok, true);
  const baseProceeds = baseline.treasuryGold - baseBefore;

  const linBefore = ship.treasuryGold;
  const linSell = applyPortAction(world, ship, {
    action: 'sell_good',
    goodId: 'sea_salt',
    qty: 10,
  });
  assert.strictEqual(linSell.ok, true);
  const linProceeds = ship.treasuryGold - linBefore;

  assert.strictEqual(
    linProceeds,
    getPortSellPrice(qingzhou, 'sea_salt', false, null, 0, 0.15) * 10,
  );
  const ratio = linProceeds / baseProceeds;
  assert.ok(
    ratio >= 1.13 && ratio <= 1.18,
    `Expected Lin Qingshan sell proceeds ~15% higher, got ${linProceeds} vs ${baseProceeds} (ratio ${ratio})`,
  );
}

function testOfficerAssignSwapAndCombatPerks(): void {
  const jinding = PORT_BY_ID.jinding;
  const qingzhou = PORT_BY_ID.qingzhou;
  assert.ok(jinding && qingzhou);

  const world = createWorld(0);
  world.ships.clear();

  const jdDock = findNearestWater(jinding.x + 100, jinding.z);
  const qzDock = findNearestWater(qingzhou.x + 100, qingzhou.z);

  const ship = createShip({
    id: 'p-officer-combat',
    name: 'AdmiralTester',
    color: '#c83e32',
    x: jdDock.x,
    z: jdDock.z,
    treasuryGold: 1000,
  });
  world.ships.set(ship.id, ship);
  const baseCap = ship.cargoCap;

  // Recruit Lin Qingshan at Jinding
  const r1 = applyPortAction(world, ship, {
    action: 'recruit_officer',
    officerId: 'lin_qingshan',
  });
  assert.strictEqual(r1.ok, true, `Recruit lin_qingshan failed: ${r1.error}`);
  assert.strictEqual(ship.cargoCap, baseCap + 6);

  // Sail to Qingzhou and recruit Shen Canglan (auto-fills 2nd bridge post: gunner)
  ship.x = qzDock.x;
  ship.z = qzDock.z;
  const r2 = applyPortAction(world, ship, {
    action: 'recruit_officer',
    officerId: 'shen_canglan',
  });
  assert.strictEqual(r2.ok, true, `Recruit shen_canglan failed: ${r2.error}`);
  assert.deepStrictEqual(ship.recruitedOfficers, ['lin_qingshan', 'shen_canglan']);
  assert.strictEqual(ship.officerDeck.navigator, 'lin_qingshan');
  assert.strictEqual(ship.officerDeck.gunner, 'shen_canglan');
  assert.strictEqual(ship.cargoCap, baseCap + 6, 'Lin Qingshan remains on bridge so +6 holdBonus stays active');

  // Unassign Lin Qingshan from navigator slot -> removes +6 holdBonus, activeOfficerId falls back to gunner
  const clearNav = applyPortAction(world, ship, {
    action: 'assign_officer',
    officerId: null,
    officerSlot: 'navigator',
  });
  assert.strictEqual(clearNav.ok, true, `clear navigator failed: ${clearNav.error}`);
  assert.strictEqual(ship.activeOfficerId, 'shen_canglan');
  assert.strictEqual(ship.cargoCap, baseCap, 'Unassigning Lin Qingshan removes +6 holdBonus');

  // Re-assign Lin Qingshan to navigator at Qingzhou (any port)
  const swapLin = applyPortAction(world, ship, {
    action: 'assign_officer',
    officerId: 'lin_qingshan',
    officerSlot: 'navigator',
  });
  assert.strictEqual(swapLin.ok, true, `assign_officer lin_qingshan failed: ${swapLin.error}`);
  assert.strictEqual(ship.activeOfficerId, 'lin_qingshan');
  assert.strictEqual(ship.cargoCap, baseCap + 6);

  // Clear both bridge slots -> activeOfficerId becomes null
  const unassignNav = applyPortAction(world, ship, {
    action: 'assign_officer',
    officerId: null,
    officerSlot: 'navigator',
  });
  const unassignGun = applyPortAction(world, ship, {
    action: 'assign_officer',
    officerId: null,
    officerSlot: 'gunner',
  });
  assert.strictEqual(unassignNav.ok, true, `assign_officer null navigator failed: ${unassignNav.error}`);
  assert.strictEqual(unassignGun.ok, true, `assign_officer null gunner failed: ${unassignGun.error}`);
  assert.strictEqual(ship.activeOfficerId, null);
  assert.strictEqual(ship.cargoCap, baseCap);

  // Assign Shen Canglan at Qingzhou
  const swapShen = applyPortAction(world, ship, {
    action: 'assign_officer',
    officerId: 'shen_canglan',
  });
  assert.strictEqual(swapShen.ok, true, `assign_officer shen_canglan failed: ${swapShen.error}`);
  assert.strictEqual(ship.activeOfficerId, 'shen_canglan');

  // Compare cannon damage & reload speed against an identical baseline ship
  const openSea = findNearestWater(gridToWorldX(30), gridToWorldZ(15));
  ship.x = openSea.x;
  ship.z = openSea.z;
  ship.inSafeHarbor = false;

  const baseline = createShip({
    id: 'p-officer-combat-base',
    name: 'BaselineGunner',
    color: '#248a6b',
    x: openSea.x,
    z: openSea.z + 80,
  });
  world.ships.set(baseline.id, baseline);

  const baseDmg = cannonDamageForShip(baseline);
  const shenDmg = cannonDamageForShip(ship);
  assert.ok(
    shenDmg > baseDmg,
    `Shen Canglan cannon damage (${shenDmg}) must exceed baseline (${baseDmg})`,
  );

  world.projectiles = [];
  assert.strictEqual(fireBroadside(world, baseline, 'port'), true);
  assert.strictEqual(fireBroadside(world, ship, 'port'), true);
  assert.ok(
    ship.portCooldown < baseline.portCooldown,
    `Shen Canglan reload (${ship.portCooldown}) must be faster than baseline (${baseline.portCooldown})`,
  );
  const reloadRatio = baseline.portCooldown / ship.portCooldown;
  assert.ok(
    Math.abs(reloadRatio - 1.12) < 0.01,
    `Expected reload speed ratio ~1.12, got ${reloadRatio}`,
  );

  // Verify serializeWorld preserves recruitedOfficers and activeOfficerId
  const snap = serializeWorld(world, []);
  const serialized = snap.ships.find((s) => s.id === ship.id);
  assert.ok(serialized, 'Serialized ship must exist');
  assert.deepStrictEqual(serialized.recruitedOfficers, ['lin_qingshan', 'shen_canglan']);
  assert.strictEqual(serialized.activeOfficerId, 'shen_canglan');
}

function testPortInvestmentPerksAndPatronRepair(): void {
  const jinding = PORT_BY_ID.jinding;
  assert.ok(jinding, 'jinding port must exist');
  assert.strictEqual(MAX_PORT_INVEST_LEVEL, 5);
  assert.deepStrictEqual([...PORT_INVEST_COSTS], [150, 300, 520, 800, 1200]);
  assert.strictEqual(getNextPortInvestCost(0), 150);
  assert.strictEqual(getNextPortInvestCost(4), 1200);
  assert.strictEqual(getNextPortInvestCost(5), null);

  const world = createWorld(0);
  world.ships.clear();
  world.marketEvent = null;

  // 1) Fails when undocked in open sea
  const openSea = findNearestWater(gridToWorldX(30), gridToWorldZ(15));
  const ship = createShip({
    id: 'p-invest-patron',
    name: 'GuildPatron',
    color: '#c9962a',
    x: openSea.x,
    z: openSea.z,
    treasuryGold: 5000,
  });
  world.ships.set(ship.id, ship);

  const undockedRes = applyPortAction(world, ship, { action: 'invest_port' });
  assert.strictEqual(undockedRes.ok, false, 'invest_port must fail when not docked');
  assert.strictEqual(ship.portInvestments.jinding ?? 0, 0);

  // 2) Fails when docked at jinding with insufficient silver (< 150)
  const jdDock = findNearestWater(jinding.x + 100, jinding.z);
  ship.x = jdDock.x;
  ship.z = jdDock.z;
  ship.treasuryGold = 149;

  const poorRes = applyPortAction(world, ship, { action: 'invest_port' });
  assert.strictEqual(poorRes.ok, false, 'invest_port must fail with insufficient silver');
  assert.strictEqual(ship.treasuryGold, 149);
  assert.strictEqual(ship.portInvestments.jinding ?? 0, 0);

  // 3) Succeeds at jinding: deducts 150 -> Lv 1, +25 kingdom rep, +15 renown, fires callback
  ship.treasuryGold = 5000;
  let stateChanged = 0;
  const lv1Res = applyPortAction(
    world,
    ship,
    { action: 'invest_port' },
    {
      onCaptainStateChanged: () => {
        stateChanged += 1;
      },
    },
  );
  assert.strictEqual(lv1Res.ok, true, `invest_port Lv 1 failed: ${lv1Res.error}`);
  assert.strictEqual(ship.treasuryGold, 5000 - 150);
  assert.strictEqual(ship.portInvestments.jinding, 1);
  assert.strictEqual(ship.kingdomRep.republic, PORT_INVEST_REP_REWARD);
  assert.strictEqual(ship.notoriety, PORT_INVEST_NOTORIETY_REWARD);
  assert.strictEqual(stateChanged, 1);
  assert.ok(
    lv1Res.messageI18n?.['zh-TW'] && lv1Res.messageI18n?.['zh-CN'] && lv1Res.messageI18n?.en,
    'invest_port must return trilingual messageI18n',
  );

  // 4) Trade price perks: Lv 1 lowers buy price by -4% and raises sell price by +3%
  // Use silk_bolt (basePrice = 110) so rounding clearly reflects -4% and +3%
  const baseBuy = getPortBuyPrice(jinding, 'silk_bolt', 0, 0);
  const lv1Buy = getPortBuyPrice(jinding, 'silk_bolt', 0, 1);
  assert.ok(
    lv1Buy < baseBuy,
    `Expected Lv 1 buy price (${lv1Buy}) < base buy price (${baseBuy})`,
  );
  assert.strictEqual(
    lv1Buy,
    Math.max(1, Math.round(baseBuy * (1 - PORT_INVEST_BUY_DISCOUNT_PER_LV))),
    'Lv 1 buy price should reflect -4% discount',
  );

  const baseSell = getPortSellPrice(jinding, 'silk_bolt', false, null, 0, 0, 0);
  const lv1Sell = getPortSellPrice(jinding, 'silk_bolt', false, null, 0, 0, 1);
  assert.ok(
    lv1Sell > baseSell,
    `Expected Lv 1 sell price (${lv1Sell}) > base sell price (${baseSell})`,
  );
  assert.strictEqual(
    lv1Sell,
    Math.max(1, Math.round(baseSell * (1 + PORT_INVEST_SELL_BONUS_PER_LV))),
    'Lv 1 sell price should reflect +3% sell bonus',
  );

  // 5) Upgrade from Lv 1 -> Lv 5, verify cap at Lv 5 and Patron celebration text
  let lastRes = lv1Res;
  for (let lv = 1; lv < MAX_PORT_INVEST_LEVEL; lv++) {
    lastRes = applyPortAction(world, ship, { action: 'invest_port' });
    assert.strictEqual(lastRes.ok, true, `invest_port to Lv ${lv + 1} failed: ${lastRes.error}`);
    assert.strictEqual(ship.portInvestments.jinding, lv + 1);
  }
  assert.ok(
    lastRes.messageI18n?.['zh-TW'].includes('港埠商主'),
    'Lv 5 investment message must celebrate 港埠商主',
  );

  const capFail = applyPortAction(world, ship, { action: 'invest_port' });
  assert.strictEqual(capFail.ok, false, 'invest_port must fail once port reaches Lv 5');
  assert.strictEqual(ship.portInvestments.jinding, MAX_PORT_INVEST_LEVEL);

  // 6) Lv 5 Port Patron grants FREE repair_hull even with 0 kingdom rep
  ship.kingdomRep.republic = 0;
  assert.strictEqual(getKingdomRank(ship.kingdomRep.republic).freeRepair, false);
  ship.hp = ship.maxHp - 50;
  const goldBeforeRepair = ship.treasuryGold;
  const repairRes = applyPortAction(world, ship, { action: 'repair_hull' });
  assert.strictEqual(repairRes.ok, true, `Lv 5 patron repair_hull failed: ${repairRes.error}`);
  assert.strictEqual(ship.hp, ship.maxHp, 'Hull must be fully repaired');
  assert.strictEqual(
    ship.treasuryGold,
    goldBeforeRepair,
    'Lv 5 Port Patron repair_hull must cost 0 silver even at 0 kingdom rep',
  );
}

function testPortInvestmentPeriodicDividendPayout(): void {
  const world = createWorld(0);
  world.ships.clear();
  world.seaEncounter = null;

  const openSea = findNearestWater(gridToWorldX(30), gridToWorldZ(15));
  const player = createShip({
    id: 'p-dividend-tycoon',
    name: 'DividendTycoon',
    color: '#236ea8',
    x: openSea.x,
    z: openSea.z,
    treasuryGold: 200,
    portInvestments: {
      jinding: 3,
      qingzhou: 2,
      invalid_port_id: 4,
    },
  });
  world.ships.set(player.id, player);

  // Sanitization strips unknown port IDs and preserves valid ones
  assert.deepStrictEqual(player.portInvestments, { jinding: 3, qingzhou: 2 });
  assert.strictEqual(getTotalInvestLevels(player.portInvestments), 5);
  assert.strictEqual(player.dividendTimer, 60);

  // Verify serializeWorld preserves portInvestments
  const snap = serializeWorld(world, []);
  const serialized = snap.ships.find((s) => s.id === player.id);
  assert.ok(serialized, 'Serialized player must exist');
  assert.deepStrictEqual(serialized.portInvestments, { jinding: 3, qingzhou: 2 });

  // Simulate 60 seconds (600 ticks * 0.1s) and check dividend payout (+40 silver = 5 * 8)
  const expectedPayout = 5 * PORT_INVEST_DIVIDEND_PER_LV;
  assert.strictEqual(expectedPayout, 40);

  let stateChangedCount = 0;
  const dividendEvents: ReturnType<typeof stepSimulation> = [];
  for (let i = 0; i < 601; i++) {
    const evts = stepSimulation(world, 0.1, {
      onCaptainStateChanged: (s) => {
        if (s.id === player.id) stateChangedCount += 1;
      },
    });
    for (const e of evts) {
      if (e.type === 'dividend_payout' && e.shipId === player.id) {
        dividendEvents.push(e);
      }
    }
  }

  assert.strictEqual(
    dividendEvents.length,
    1,
    `Expected exactly 1 dividend_payout event over 60s, got ${dividendEvents.length}`,
  );
  assert.strictEqual(dividendEvents[0]!.amount, expectedPayout);
  assert.ok(
    dividendEvents[0]!.textI18n?.['zh-TW'] &&
      dividendEvents[0]!.textI18n?.['zh-CN'] &&
      dividendEvents[0]!.textI18n?.en,
    'dividend_payout event must include trilingual textI18n',
  );
  assert.strictEqual(
    player.treasuryGold,
    200 + expectedPayout,
    `Expected treasuryGold to increase by +${expectedPayout}, got ${player.treasuryGold}`,
  );
  assert.ok(stateChangedCount >= 1, 'onCaptainStateChanged must fire on dividend payout');
  assert.ok(
    player.dividendTimer > 59 && player.dividendTimer <= 60,
    `Expected dividendTimer reset near 60, got ${player.dividendTimer}`,
  );
}

function testTreasureMapPurchaseAndSalvage(): void {
  assert.strictEqual(TREASURE_MAP_COST, 80, 'TREASURE_MAP_COST must be 80');
  assert.strictEqual(TREASURE_MAP_POOL.length, 8, 'TREASURE_MAP_POOL must have 8 sites');

  // 1) Verify every single treasure site is wide-open water (!isLandWorld at center & radius 150)
  for (const t of TREASURE_MAP_POOL) {
    assert.strictEqual(
      isLandWorld(t.x, t.z),
      false,
      `Treasure site ${t.id} (${t.x}, ${t.z}) must be in open water`,
    );
    for (let a = 0; a < 8; a++) {
      const ang = (a / 8) * Math.PI * 2;
      const sx = t.x + Math.cos(ang) * 150;
      const sz = t.z + Math.sin(ang) * 150;
      assert.strictEqual(
        isLandWorld(sx, sz),
        false,
        `Treasure site ${t.id} ring sample (${Math.round(sx)}, ${Math.round(sz)}) within radius 150 must be open water`,
      );
    }
    assert.ok(
      t.name['zh-TW'] && t.name['zh-CN'] && t.name.en,
      `Treasure site ${t.id} must have trilingual name`,
    );
    assert.ok(
      t.clue['zh-TW'] && t.clue['zh-CN'] && t.clue.en,
      `Treasure site ${t.id} must have trilingual clue`,
    );
  }

  const jinding = PORT_BY_ID.jinding;
  assert.ok(jinding, 'jinding port must exist');

  const world = createWorld(0);
  world.ships.clear();
  world.seaEncounter = null;

  // 2) Undocked purchase must fail
  const openSea = findNearestWater(gridToWorldX(30), gridToWorldZ(15));
  const ship = createShip({
    id: 'p-treasure-hunter',
    name: 'TreasureSeeker',
    color: '#c9962a',
    x: openSea.x,
    z: openSea.z,
    treasuryGold: 200,
    shipClass: 'junk',
    crew: ['pcrew'],
    recruitedOfficers: ['hong_shaniang'],
    activeOfficerId: 'hong_shaniang',
  });
  world.ships.set(ship.id, ship);
  assert.strictEqual(ship.activeTreasureMap, null);
  assert.strictEqual(ship.treasuresFound, 0);

  const undockedRes = applyPortAction(world, ship, { action: 'buy_treasure_map' });
  assert.strictEqual(undockedRes.ok, false, 'buy_treasure_map must fail when not docked');

  // 3) Docked with < 80 silver must fail
  const jdDock = findNearestWater(jinding.x + 100, jinding.z);
  ship.x = jdDock.x;
  ship.z = jdDock.z;
  ship.treasuryGold = TREASURE_MAP_COST - 1;

  const poorRes = applyPortAction(world, ship, { action: 'buy_treasure_map' });
  assert.strictEqual(poorRes.ok, false, 'buy_treasure_map must fail with < 80 silver');
  assert.strictEqual(ship.treasuryGold, TREASURE_MAP_COST - 1);
  assert.strictEqual(ship.activeTreasureMap, null);

  // 4) Docked with >= 80 silver succeeds
  ship.treasuryGold = 200;
  let stateChanged = 0;
  const buyRes = applyPortAction(
    world,
    ship,
    { action: 'buy_treasure_map' },
    {
      onCaptainStateChanged: () => {
        stateChanged += 1;
      },
    },
  );
  assert.strictEqual(buyRes.ok, true, `buy_treasure_map failed: ${buyRes.error}`);
  assert.strictEqual(ship.treasuryGold, 200 - TREASURE_MAP_COST);
  const getActiveMap = () => ship.activeTreasureMap;
  const activeMap = getActiveMap();
  assert.ok(activeMap, 'activeTreasureMap must be assigned on purchase');
  assert.strictEqual(stateChanged, 1);
  assert.ok(
    buyRes.messageI18n?.['zh-TW'].includes(activeMap.name['zh-TW']) &&
      buyRes.messageI18n?.['zh-CN'].includes(activeMap.name['zh-CN']) &&
      buyRes.messageI18n?.en.includes(activeMap.name.en),
    'buy_treasure_map must return trilingual messageI18n containing the treasure name',
  );

  // 5) Buying a duplicate while holding an active map must fail
  const dupRes = applyPortAction(world, ship, { action: 'buy_treasure_map' });
  assert.strictEqual(dupRes.ok, false, 'buy_treasure_map must reject duplicate active map');
  assert.strictEqual(dupRes.error, 'You already hold an active treasure map!');
  assert.strictEqual(ship.treasuryGold, 200 - TREASURE_MAP_COST);

  // 6) Verify serializeWorld preserves activeTreasureMap & treasuresFound
  const snapBefore = serializeWorld(world, []);
  const serializedBefore = snapBefore.ships.find((s) => s.id === ship.id);
  assert.ok(serializedBefore, 'Serialized ship must exist');
  assert.strictEqual(serializedBefore.activeTreasureMap?.id, activeMap.id);
  assert.strictEqual(serializedBefore.treasuresFound, 0);

  // 7) Sail to (map.x, map.z) to salvage treasure and verify plunderBonus scaling (pcrew 25% + Hong Shaniang 30% = 1.55x)
  const targetMap = activeMap;
  const goldBefore = ship.treasuryGold;
  const renownBefore = ship.notoriety;
  const coresBefore = ship.demonCores;

  ship.x = targetMap.x + 100;
  ship.z = targetMap.z;
  const expectedSilver = Math.round(targetMap.rewardSilver * (1 + 0.25 + 0.3));

  const events = stepSimulation(world, 0.05, {
    onCaptainStateChanged: (s) => {
      if (s.id === ship.id) stateChanged += 1;
    },
  });

  const foundEvt = events.find((e) => e.type === 'treasure_found' && e.shipId === ship.id);
  assert.ok(foundEvt, 'Sailing within 145u of active treasure site must emit treasure_found');
  assert.strictEqual(foundEvt.x, targetMap.x);
  assert.strictEqual(foundEvt.z, targetMap.z);
  assert.strictEqual(foundEvt.amount, expectedSilver);
  assert.ok(
    foundEvt.textI18n?.['zh-TW'] && foundEvt.textI18n?.['zh-CN'] && foundEvt.textI18n?.en,
    'treasure_found event must include trilingual textI18n',
  );

  assert.strictEqual(
    ship.treasuryGold,
    goldBefore + expectedSilver,
    `Expected treasuryGold +${expectedSilver} (with pcrew + Hong Shaniang plunderBonus), got +${ship.treasuryGold - goldBefore}`,
  );
  assert.strictEqual(ship.notoriety, renownBefore + targetMap.rewardNotoriety);
  assert.strictEqual(ship.demonCores, coresBefore + targetMap.rewardDemonCores);
  assert.strictEqual(ship.treasuresFound, 1);
  assert.strictEqual(getActiveMap(), null);
  assert.ok(stateChanged >= 2, 'onCaptainStateChanged must fire on treasure salvage');
}

function testTacticalAmmoChainShotSlowsTarget(): void {
  const world = createWorld(0);
  world.ships.clear();
  world.seaEncounter = null;

  const openSea = findNearestWater(gridToWorldX(30), gridToWorldZ(15));
  const shooter = createShip({
    id: 'p-ammo-chain-shooter',
    name: 'ChainGunner',
    color: '#236ea8',
    x: openSea.x,
    z: openSea.z,
    heading: 0,
    shipClass: 'sloop',
  });
  // Place target directly to port (+X when heading === 0)
  const crippledTarget = createShip({
    id: 'p-ammo-chain-target',
    name: 'CrippledTarget',
    color: '#c83e32',
    x: openSea.x + 34,
    z: openSea.z,
    heading: 0,
    shipClass: 'sloop',
  });
  const controlTarget = createShip({
    id: 'p-ammo-chain-control',
    name: 'ControlTarget',
    color: '#248a6b',
    x: openSea.x - 160,
    z: openSea.z,
    heading: 0,
    shipClass: 'sloop',
  });

  crippledTarget.sailLevel = 2;
  controlTarget.sailLevel = 2;
  world.ships.set(shooter.id, shooter);
  world.ships.set(crippledTarget.id, crippledTarget);
  world.ships.set(controlTarget.id, controlTarget);

  assert.strictEqual(shooter.ammoType, 'round', 'Ships must default to round shot');

  applyShipInput(shooter, { ammoType: 'chain', firePort: true });
  assert.strictEqual(shooter.ammoType, 'chain', 'applyShipInput must switch ship ammoType to chain');

  // Step 1 tick to spawn the chain-shot broadside
  stepSimulation(world, 0.05);
  assert.ok(world.projectiles.length > 0, 'Chain-shot broadside must spawn projectiles');
  const expectedChainDmg = Math.max(1, Math.round(cannonDamageForShip(shooter) * CHAIN_SHOT_DAMAGE_MULT));
  for (const p of world.projectiles) {
    assert.strictEqual(p.ammoType, 'chain', 'Spawned projectiles must carry ammoType === "chain"');
    assert.strictEqual(p.damage, expectedChainDmg, 'Chain shot damage must scale by CHAIN_SHOT_DAMAGE_MULT');
  }

  // Verify snapshot serialization of ammoType on ship & projectiles
  const midSnap = serializeWorld(world, []);
  const serializedShooter = midSnap.ships.find((s) => s.id === shooter.id);
  assert.strictEqual(serializedShooter?.ammoType, 'chain', 'serializeWorld must include ship ammoType');
  assert.ok(
    midSnap.projectiles.length > 0 && midSnap.projectiles.every((p) => p.ammoType === 'chain'),
    'serializeWorld must include projectile ammoType',
  );

  // Step until chain shot impacts crippledTarget
  for (let i = 0; i < 15 && crippledTarget.sailCrippleTimer <= 0; i++) {
    stepSimulation(world, 0.05);
  }
  assert.ok(
    crippledTarget.sailCrippleTimer > 0 && crippledTarget.sailCrippleTimer <= CHAIN_SHOT_CRIPPLE_SEC,
    `Chain shot hit must apply sailCrippleTimer (got ${crippledTarget.sailCrippleTimer})`,
  );

  const hitSnap = serializeWorld(world, []);
  const serializedTarget = hitSnap.ships.find((s) => s.id === crippledTarget.id);
  assert.ok(
    (serializedTarget?.sailCrippleTimer ?? 0) > 0,
    'serializeWorld must include positive sailCrippleTimer on crippled target',
  );

  // Let both targets accelerate to cruise speed while crippledTarget is still slowed
  for (let i = 0; i < 30; i++) {
    stepSimulation(world, 0.05);
  }
  assert.ok(crippledTarget.sailCrippleTimer > 0, 'Target should still be crippled during speed comparison');
  assert.ok(controlTarget.speed > 5, 'Control ship must be moving at full sail');

  const speedRatio = crippledTarget.speed / controlTarget.speed;
  assert.ok(
    speedRatio <= CHAIN_SHOT_SLOW_MULT + 0.06 && speedRatio >= CHAIN_SHOT_SLOW_MULT - 0.06,
    `Crippled ship speed ratio (${speedRatio.toFixed(3)}) must be ~${CHAIN_SHOT_SLOW_MULT} (-40% speed)`,
  );
}

function testTacticalAmmoFireShotIgnitesBurnDoT(): void {
  const world = createWorld(0);
  world.ships.clear();
  world.seaEncounter = null;

  const openSea = findNearestWater(gridToWorldX(30), gridToWorldZ(15));
  const shooter = createShip({
    id: 'p-ammo-fire-shooter',
    name: 'FireGunner',
    color: '#c83e32',
    x: openSea.x,
    z: openSea.z,
    heading: 0,
    shipClass: 'sloop',
  });
  const normalTarget = createShip({
    id: 'p-ammo-fire-target',
    name: 'WoodenVessel',
    color: '#c9962a',
    x: openSea.x + 34,
    z: openSea.z,
    heading: 0,
    shipClass: 'treasure',
  });
  world.ships.set(shooter.id, shooter);
  world.ships.set(normalTarget.id, normalTarget);

  applyShipInput(shooter, { ammoType: 'fire', firePort: true });
  assert.strictEqual(shooter.ammoType, 'fire', 'applyShipInput must switch ship ammoType to fire');

  stepSimulation(world, 0.05);
  assert.ok(world.projectiles.length > 0, 'Fire-shot broadside must spawn projectiles');
  const expectedFireDmg = Math.max(1, Math.round(cannonDamageForShip(shooter) * FIRE_SHOT_DAMAGE_MULT));
  for (const p of world.projectiles) {
    assert.strictEqual(p.ammoType, 'fire', 'Spawned projectiles must carry ammoType === "fire"');
    assert.strictEqual(p.damage, expectedFireDmg, 'Fire shot damage must scale by FIRE_SHOT_DAMAGE_MULT');
  }

  for (let i = 0; i < 15 && normalTarget.burnTimer <= 0; i++) {
    stepSimulation(world, 0.05);
  }
  assert.ok(
    normalTarget.burnTimer > 0 && normalTarget.burnTimer <= FIRE_SHOT_BURN_SEC,
    `Fire shot hit must ignite burnTimer (got ${normalTarget.burnTimer})`,
  );
  assert.strictEqual(normalTarget.lastAttackerId, shooter.id, 'Fire shot hit must record lastAttackerId');

  // Clear any remaining in-flight projectiles before measuring pure burn DoT
  world.projectiles.length = 0;

  const snapBurning = serializeWorld(world, []);
  const serNormal = snapBurning.ships.find((s) => s.id === normalTarget.id);
  assert.ok((serNormal?.burnTimer ?? 0) > 0, 'serializeWorld must include positive burnTimer');

  // Compare 2.0s of burn DoT on a normal ship vs a Demon Boss ship
  const demonTarget = createShip({
    id: 'ai-ammo-fire-demon',
    name: 'DemonTarget',
    kind: 'demon',
    color: '#4de8ff',
    x: openSea.x + 260,
    z: openSea.z,
    heading: 0,
    shipClass: 'treasure',
  });
  demonTarget.isBoss = true;
  demonTarget.maxHp = 600;
  demonTarget.hp = 600;
  demonTarget.burnTimer = 2.0;
  demonTarget.lastAttackerId = shooter.id;
  demonTarget.inSafeHarbor = false;
  demonTarget.sailLevel = 0;
  world.ships.set(demonTarget.id, demonTarget);

  normalTarget.hp = 600;
  normalTarget.maxHp = 600;
  normalTarget.burnTimer = 2.0;
  normalTarget.inSafeHarbor = false;

  for (let i = 0; i < 20; i++) {
    stepSimulation(world, 0.1);
  }

  const normalBurnLoss = 600 - normalTarget.hp;
  const demonBurnLoss = 600 - demonTarget.hp;
  assert.ok(
    Math.abs(normalBurnLoss - FIRE_SHOT_DPS * 2.0) < 0.5,
    `Normal ship should take ~${FIRE_SHOT_DPS * 2.0} burn damage over 2s (got ${normalBurnLoss.toFixed(2)})`,
  );
  assert.ok(
    Math.abs(demonBurnLoss - 12 * 2.0) < 0.5,
    `Demon/Boss ship should take ~24 burn damage over 2s (got ${demonBurnLoss.toFixed(2)})`,
  );
  assert.ok(
    demonBurnLoss > normalBurnLoss,
    `Demon/Boss burn DoT (${demonBurnLoss.toFixed(1)}) must exceed normal burn DoT (${normalBurnLoss.toFixed(1)})`,
  );
  assert.strictEqual(normalTarget.burnTimer, 0, 'burnTimer must expire cleanly to 0');
  assert.strictEqual(demonTarget.burnTimer, 0, 'Demon burnTimer must expire cleanly to 0');

  // Verify entering safe harbor extinguishes burnTimer cleanly
  const jinding = PORT_BY_ID.jinding;
  assert.ok(jinding, 'jinding port must exist');
  const safePos = findNearestWater(jinding.x + 100, jinding.z);
  normalTarget.x = safePos.x;
  normalTarget.z = safePos.z;
  normalTarget.burnTimer = FIRE_SHOT_BURN_SEC;
  stepSimulation(world, 0.05);
  assert.strictEqual(normalTarget.inSafeHarbor, true, 'Ship at Jinding harbor must be in safe harbor');
  assert.strictEqual(normalTarget.burnTimer, 0, 'Safe harbor must extinguish burnTimer cleanly');
}

function testFigureheadBuyEquipAndMaxHpRegen(): void {
  assert.strictEqual(FIGUREHEAD_LIST.length, 5, 'Must define all 5 Legendary Ship Figureheads');
  for (const fh of FIGUREHEAD_LIST) {
    assert.ok(
      fh.name['zh-TW'] && fh.name['zh-CN'] && fh.name.en,
      `Figurehead ${fh.id} must have trilingual name`,
    );
    assert.ok(
      fh.desc['zh-TW'] && fh.desc['zh-CN'] && fh.desc.en,
      `Figurehead ${fh.id} must have trilingual desc`,
    );
    assert.ok(
      fh.perkLabel['zh-TW'] && fh.perkLabel['zh-CN'] && fh.perkLabel.en,
      `Figurehead ${fh.id} must have trilingual perkLabel`,
    );
  }

  const jinding = PORT_BY_ID.jinding;
  assert.ok(jinding, 'jinding port must exist');

  const world = createWorld(0);
  world.ships.clear();
  world.seaEncounter = null;

  const dockPos = findNearestWater(jinding.x + 100, jinding.z);
  const ship = createShip({
    id: 'p-fh-qilin',
    name: 'QilinCaptain',
    color: '#5ef2d6',
    x: dockPos.x,
    z: dockPos.z,
    shipClass: 'sloop',
    treasuryGold: 200,
    demonCores: 0,
  });
  world.ships.set(ship.id, ship);
  stepSimulation(world, 0.05);
  assert.strictEqual(ship.dockedPortId, 'jinding');
  const baseMaxHp = ship.maxHp;

  // 1) Fails without sufficient silver
  const poorRes = applyPortAction(world, ship, {
    action: 'buy_figurehead',
    figureheadId: 'jade_qilin',
  });
  assert.strictEqual(poorRes.ok, false, 'Buying jade_qilin without enough silver must fail');

  // 2) Fails with enough silver (480) but 0 demonCores
  ship.treasuryGold = FIGUREHEAD_DEFS.jade_qilin.costSilver;
  const noCoreRes = applyPortAction(world, ship, {
    action: 'buy_figurehead',
    figureheadId: 'jade_qilin',
  });
  assert.strictEqual(noCoreRes.ok, false, 'Buying jade_qilin without 1 Demon Core must fail');
  assert.strictEqual(ship.ownedFigureheads.length, 0);

  // 3) Succeeds with 480 silver + 1 Demon Core
  ship.demonCores = 1;
  ship.hp = baseMaxHp - 20;
  let stateChanged = 0;
  const buyRes = applyPortAction(
    world,
    ship,
    { action: 'buy_figurehead', figureheadId: 'jade_qilin' },
    {
      onCaptainStateChanged: () => {
        stateChanged += 1;
      },
    },
  );
  assert.strictEqual(buyRes.ok, true, `buy_figurehead jade_qilin failed: ${buyRes.error}`);
  assert.strictEqual(ship.treasuryGold, 0, 'Should deduct 480 silver');
  assert.strictEqual(ship.demonCores, 0, 'Should deduct 1 Demon Core');
  assert.deepStrictEqual(ship.ownedFigureheads, ['jade_qilin']);
  assert.strictEqual(ship.activeFigureheadId, 'jade_qilin');
  assert.strictEqual(ship.maxHp, baseMaxHp + 45, 'jade_qilin must increase maxHp by +45');
  assert.strictEqual(ship.hp, baseMaxHp - 20 + 45, 'Buying jade_qilin must cleanly heal gained maxHp delta');
  assert.strictEqual(stateChanged, 1);
  assert.ok(
    buyRes.messageI18n?.['zh-TW'] && buyRes.messageI18n?.['zh-CN'] && buyRes.messageI18n?.en,
    'buy_figurehead must return trilingual messageI18n',
  );

  // Duplicate purchase must fail
  ship.treasuryGold = 1000;
  ship.demonCores = 2;
  const dupRes = applyPortAction(world, ship, {
    action: 'buy_figurehead',
    figureheadId: 'jade_qilin',
  });
  assert.strictEqual(dupRes.ok, false, 'Buying already-owned figurehead must fail');

  // 4) Move to open sea & verify passive HP regen (+3 HP/sec when not burning)
  const openSea = findNearestWater(gridToWorldX(30), gridToWorldZ(15));
  ship.x = openSea.x;
  ship.z = openSea.z;
  ship.inSafeHarbor = false;
  ship.dockedPortId = null;
  ship.burnTimer = 0;
  ship.hp = ship.maxHp - 40;
  const hpBeforeRegen = ship.hp;

  for (let i = 0; i < 20; i++) {
    stepSimulation(world, 0.1); // 2.0s total -> +6 HP
  }
  const gained = ship.hp - hpBeforeRegen;
  assert.ok(
    Math.abs(gained - 6) < 0.25,
    `jade_qilin should passively regen ~6 HP over 2s (got +${gained.toFixed(2)})`,
  );

  // 5) Return to port, unequip and re-equip via equip_figurehead
  ship.x = dockPos.x;
  ship.z = dockPos.z;
  ship.hp = ship.maxHp;
  const unequipRes = applyPortAction(world, ship, {
    action: 'equip_figurehead',
    figureheadId: null,
  });
  assert.strictEqual(unequipRes.ok, true, `Unequip figurehead failed: ${unequipRes.error}`);
  assert.strictEqual(ship.activeFigureheadId, null);
  assert.strictEqual(ship.maxHp, baseMaxHp, 'Unequipping jade_qilin must restore base maxHp');
  assert.strictEqual(ship.hp, baseMaxHp, 'HP must be clamped to new maxHp on unequip');

  const reequipRes = applyPortAction(world, ship, {
    action: 'equip_figurehead',
    figureheadId: 'jade_qilin',
  });
  assert.strictEqual(reequipRes.ok, true, `Re-equip figurehead failed: ${reequipRes.error}`);
  assert.strictEqual(ship.activeFigureheadId, 'jade_qilin');
  assert.strictEqual(ship.maxHp, baseMaxHp + 45, 'Re-equipping jade_qilin must restore +45 maxHp');
}

function testFigureheadTradeAndSpeedPerks(): void {
  const qingzhou = PORT_BY_ID.qingzhou;
  assert.ok(qingzhou, 'qingzhou port must exist');

  const world = createWorld(0);
  world.ships.clear();
  world.seaEncounter = null;
  world.marketEvent = null;

  const qzDock = findNearestWater(qingzhou.x + 100, qingzhou.z);

  // 1) golden_tripod: +12% trade sell price
  const plainTrader = createShip({
    id: 'p-fh-plain-trader',
    name: 'PlainTrader',
    color: '#236ea8',
    x: qzDock.x,
    z: qzDock.z,
    treasuryGold: 100,
    cargoItems: { sea_salt: 5 },
  });
  const tripodTrader = createShip({
    id: 'p-fh-tripod-trader',
    name: 'TripodTrader',
    color: '#ffd25a',
    x: qzDock.x,
    z: qzDock.z,
    treasuryGold: 100,
    cargoItems: { sea_salt: 5 },
    ownedFigureheads: ['golden_tripod'],
    activeFigureheadId: 'golden_tripod',
  });
  world.ships.set(plainTrader.id, plainTrader);
  world.ships.set(tripodTrader.id, tripodTrader);

  const sellPlain = applyPortAction(world, plainTrader, {
    action: 'sell_good',
    goodId: 'sea_salt',
    qty: 5,
  });
  const sellTripod = applyPortAction(world, tripodTrader, {
    action: 'sell_good',
    goodId: 'sea_salt',
    qty: 5,
  });
  assert.strictEqual(sellPlain.ok, true);
  assert.strictEqual(sellTripod.ok, true);

  const plainEarned = plainTrader.treasuryGold - 100;
  const tripodEarned = tripodTrader.treasuryGold - 100;
  const expectedTripodEarned = getPortSellPrice(qingzhou, 'sea_salt', false, null, 0, 0.12, 0) * 5;
  assert.strictEqual(
    tripodEarned,
    expectedTripodEarned,
    `golden_tripod sell revenue (${tripodEarned}) must equal +12% sell price (${expectedTripodEarned})`,
  );
  assert.ok(
    tripodEarned > plainEarned,
    `golden_tripod revenue (${tripodEarned}) must exceed plain revenue (${plainEarned})`,
  );

  // 2) azure_dragon: +12% sailing speed
  const openSea = findNearestWater(gridToWorldX(30), gridToWorldZ(15));
  const plainSailor = createShip({
    id: 'p-fh-plain-sailor',
    name: 'PlainSailor',
    color: '#236ea8',
    x: openSea.x,
    z: openSea.z,
    heading: 0,
    shipClass: 'sloop',
  });
  const dragonSailor = createShip({
    id: 'p-fh-dragon-sailor',
    name: 'DragonSailor',
    color: '#34d399',
    x: openSea.x + 120,
    z: openSea.z,
    heading: 0,
    shipClass: 'sloop',
    ownedFigureheads: ['azure_dragon'],
    activeFigureheadId: 'azure_dragon',
  });
  plainSailor.sailLevel = 2;
  dragonSailor.sailLevel = 2;
  world.ships.set(plainSailor.id, plainSailor);
  world.ships.set(dragonSailor.id, dragonSailor);

  for (let i = 0; i < 40; i++) {
    stepSimulation(world, 0.05);
  }
  const speedRatio = dragonSailor.speed / plainSailor.speed;
  assert.ok(
    Math.abs(speedRatio - 1.12) < 0.02,
    `azure_dragon speed ratio (${speedRatio.toFixed(3)}) must be ~1.12 (+12% speed)`,
  );

  // 3) Verify serializeWorld cleanly includes ownedFigureheads & activeFigureheadId
  const snap = serializeWorld(world, []);
  const serTripod = snap.ships.find((s) => s.id === tripodTrader.id);
  const serDragon = snap.ships.find((s) => s.id === dragonSailor.id);
  const serPlain = snap.ships.find((s) => s.id === plainSailor.id);
  assert.deepStrictEqual(serTripod?.ownedFigureheads, ['golden_tripod']);
  assert.strictEqual(serTripod?.activeFigureheadId, 'golden_tripod');
  assert.deepStrictEqual(serDragon?.ownedFigureheads, ['azure_dragon']);
  assert.strictEqual(serDragon?.activeFigureheadId, 'azure_dragon');
  assert.deepStrictEqual(serPlain?.ownedFigureheads, []);
  assert.strictEqual(serPlain?.activeFigureheadId, null);
}

function testSixtyOfficerRosterIntegrityAndQuestGating(): void {
  assert.strictEqual(OFFICER_LIST.length, 60, 'Expected exactly 60 officers in OFFICER_LIST');

  const rarityCounts = { regular: 0, rare: 0, super: 0, legendary: 0 };
  for (const officer of OFFICER_LIST) {
    rarityCounts[officer.rarity] += 1;
    assert.ok(
      PORT_BY_ID[officer.homePortId],
      `Officer ${officer.id} homePortId (${officer.homePortId}) must exist`,
    );

    if (officer.rarity === 'regular' || officer.rarity === 'rare') {
      assert.strictEqual(
        officer.unlockReq,
        undefined,
        `${officer.rarity} officer ${officer.id} must not have an unlockReq`,
      );
    } else {
      assert.ok(
        officer.unlockReq,
        `${officer.rarity} officer ${officer.id} must have a valid unlockReq`,
      );
      const req = officer.unlockReq;
      assert.ok(
        req.label['zh-TW'] && req.label['zh-CN'] && req.label.en,
        `Officer ${officer.id} unlockReq must have trilingual label`,
      );
      if (req.kind === 'quest_done') {
        assert.ok(
          QUEST_BY_ID[req.questId],
          `Officer ${officer.id} quest_done references unknown questId: ${req.questId}`,
        );
      } else if (req.kind === 'story_done') {
        assert.ok(
          STORY_CHAIN_BY_ID[req.storyId],
          `Officer ${officer.id} story_done references unknown storyId: ${req.storyId}`,
        );
      } else if (req.kind === 'port_invest') {
        assert.ok(
          PORT_BY_ID[req.portId],
          `Officer ${officer.id} port_invest references unknown portId: ${req.portId}`,
        );
      }
    }
  }

  assert.strictEqual(rarityCounts.regular, 20, `Expected 20 regular officers, got ${rarityCounts.regular}`);
  assert.strictEqual(rarityCounts.rare, 20, `Expected 20 rare officers, got ${rarityCounts.rare}`);
  assert.strictEqual(rarityCounts.super, 10, `Expected 10 super officers, got ${rarityCounts.super}`);
  assert.strictEqual(
    rarityCounts.legendary,
    10,
    `Expected 10 legendary officers, got ${rarityCounts.legendary}`,
  );

  const world = createWorld(0);
  world.ships.clear();

  // 1) Super officer with quest_done requirement: must fail before quest completion even with 1000 silver
  const superQuestOfficer = OFFICER_LIST.find(
    (o) => o.rarity === 'super' && o.unlockReq?.kind === 'quest_done',
  );
  assert.ok(
    superQuestOfficer && superQuestOfficer.unlockReq?.kind === 'quest_done',
    'Expected at least one super officer with a quest_done unlockReq',
  );
  const superPort = PORT_BY_ID[superQuestOfficer.homePortId];
  assert.ok(superPort, `Home port ${superQuestOfficer.homePortId} must exist`);
  const superDock = findNearestWater(superPort.x + 100, superPort.z);

  const captain = createShip({
    id: 'p-officer-gating',
    name: 'TrialCaptain',
    color: '#c9962a',
    x: superDock.x,
    z: superDock.z,
    treasuryGold: 2000,
  });
  world.ships.set(captain.id, captain);

  assert.strictEqual(checkOfficerUnlock(captain, superQuestOfficer).unlocked, false);
  const lockedSuperRes = applyPortAction(world, captain, {
    action: 'recruit_officer',
    officerId: superQuestOfficer.id,
  });
  assert.strictEqual(
    lockedSuperRes.ok,
    false,
    `Recruiting ${superQuestOfficer.id} must fail before completing quest ${superQuestOfficer.unlockReq.questId}`,
  );
  assert.ok(lockedSuperRes.messageI18n?.['zh-TW'].includes('🔒'));
  assert.strictEqual(captain.treasuryGold, 2000, 'Failed unlock check must not deduct silver');

  // Complete the required quest through accept_quest + claim_quest so completedQuests is recorded
  const reqQuestId = superQuestOfficer.unlockReq.questId;
  const reqQuest = QUEST_BY_ID[reqQuestId];
  assert.ok(reqQuest, `Required quest ${reqQuestId} must exist`);
  const acceptRes = applyPortAction(world, captain, { action: 'accept_quest', questId: reqQuestId });
  assert.strictEqual(acceptRes.ok, true, `accept_quest failed: ${acceptRes.error}`);
  captain.questProgress =
    reqQuest.kind === 'trade'
      ? (reqQuest.goodQty ?? 1)
      : reqQuest.kind === 'bounty'
        ? (reqQuest.targetCount ?? 1)
        : 1;
  const claimRes = applyPortAction(world, captain, { action: 'claim_quest', questId: reqQuestId });
  assert.strictEqual(claimRes.ok, true, `claim_quest failed: ${claimRes.error}`);
  assert.ok(
    captain.completedQuests.includes(reqQuestId),
    `completedQuests must record ${reqQuestId} after claim_quest`,
  );
  assert.strictEqual(checkOfficerUnlock(captain, superQuestOfficer).unlocked, true);

  const unlockedSuperRes = applyPortAction(world, captain, {
    action: 'recruit_officer',
    officerId: superQuestOfficer.id,
  });
  assert.strictEqual(
    unlockedSuperRes.ok,
    true,
    `Recruiting ${superQuestOfficer.id} must succeed once quest is completed: ${unlockedSuperRes.error}`,
  );
  assert.ok(captain.recruitedOfficers.includes(superQuestOfficer.id));

  // Verify serializeWorld preserves completedQuests
  const snap = serializeWorld(world, []);
  const serialized = snap.ships.find((s) => s.id === captain.id);
  assert.ok(serialized?.completedQuests.includes(reqQuestId), 'serializeWorld must include completedQuests');

  // 2) Legendary officer with story_done requirement: must fail at stage 0, succeed once stage >= 3
  const legStoryOfficer = OFFICER_LIST.find(
    (o) => o.rarity === 'legendary' && o.unlockReq?.kind === 'story_done',
  );
  assert.ok(
    legStoryOfficer && legStoryOfficer.unlockReq?.kind === 'story_done',
    'Expected at least one legendary officer with a story_done unlockReq',
  );
  const legPort = PORT_BY_ID[legStoryOfficer.homePortId];
  assert.ok(legPort, `Home port ${legStoryOfficer.homePortId} must exist`);
  const legDock = findNearestWater(legPort.x + 100, legPort.z);
  captain.x = legDock.x;
  captain.z = legDock.z;
  captain.treasuryGold = 2000;

  assert.strictEqual(checkOfficerUnlock(captain, legStoryOfficer).unlocked, false);
  const lockedLegRes = applyPortAction(world, captain, {
    action: 'recruit_officer',
    officerId: legStoryOfficer.id,
  });
  assert.strictEqual(
    lockedLegRes.ok,
    false,
    `Recruiting ${legStoryOfficer.id} must fail at story stage 0`,
  );

  captain.storyProgress[legStoryOfficer.unlockReq.storyId] = 3;
  assert.strictEqual(checkOfficerUnlock(captain, legStoryOfficer).unlocked, true);
  const unlockedLegRes = applyPortAction(world, captain, {
    action: 'recruit_officer',
    officerId: legStoryOfficer.id,
  });
  assert.strictEqual(
    unlockedLegRes.ok,
    true,
    `Recruiting ${legStoryOfficer.id} must succeed once storyProgress >= 3: ${unlockedLegRes.error}`,
  );
  assert.ok(captain.recruitedOfficers.includes(legStoryOfficer.id));
}

function testOfficerThreeSlotDeckStacking(): void {
  assert.deepStrictEqual([...OFFICER_SLOTS], ['navigator', 'gunner', 'quartermaster']);

  const qingzhou = PORT_BY_ID.qingzhou;
  assert.ok(qingzhou, 'qingzhou port must exist');

  const world = createWorld(0);
  world.ships.clear();
  world.seaEncounter = null;
  world.marketEvent = null;

  const qzDock = findNearestWater(qingzhou.x + 100, qingzhou.z);
  const ship = createShip({
    id: 'p-deck-3slot',
    name: 'BridgeCommander',
    color: '#c9962a',
    x: qzDock.x,
    z: qzDock.z,
    shipClass: 'sloop',
    treasuryGold: 500,
    recruitedOfficers: ['lin_qingshan', 'shen_canglan', 'kuroda_ren'],
  });
  world.ships.set(ship.id, ship);
  const baseCap = ship.cargoCap;

  // Assign 3 distinct officers to the 3 bridge posts
  const a1 = applyPortAction(world, ship, {
    action: 'assign_officer',
    officerId: 'lin_qingshan',
    officerSlot: 'quartermaster',
  });
  const a2 = applyPortAction(world, ship, {
    action: 'assign_officer',
    officerId: 'shen_canglan',
    officerSlot: 'gunner',
  });
  const a3 = applyPortAction(world, ship, {
    action: 'assign_officer',
    officerId: 'kuroda_ren',
    officerSlot: 'navigator',
  });
  assert.strictEqual(a1.ok, true, `assign quartermaster failed: ${a1.error}`);
  assert.strictEqual(a2.ok, true, `assign gunner failed: ${a2.error}`);
  assert.strictEqual(a3.ok, true, `assign navigator failed: ${a3.error}`);

  assert.deepStrictEqual(ship.officerDeck, {
    navigator: 'kuroda_ren',
    gunner: 'shen_canglan',
    quartermaster: 'lin_qingshan',
  });
  assert.strictEqual(ship.activeOfficerId, 'kuroda_ren');

  // Verify combined bonuses stack all 3 officers simultaneously
  const combined = getCombinedOfficerBonuses(ship);
  assert.strictEqual(combined.holdBonus, 6, 'Lin Qingshan holdBonus (+6) must apply');
  assert.ok(Math.abs(combined.tradeSellBonus - 0.15) < 1e-9, 'Lin Qingshan tradeSellBonus (+15%) must apply');
  assert.ok(Math.abs(combined.cannonDmgBonus - 0.14) < 1e-9, 'Shen Canglan cannonDmgBonus (+14%) must apply');
  assert.ok(Math.abs(combined.speedBonus - 0.14) < 1e-9, 'Kuroda Ren speedBonus (+14%) must apply');

  // 1) holdBonus on cargoCap
  assert.strictEqual(ship.cargoCap, baseCap + 6, 'ship.cargoCap must reflect Lin Qingshan +6 holdBonus');

  // 2) tradeSellBonus on market sell_good
  ship.cargoItems = { sea_salt: 10 };
  const goldBeforeSell = ship.treasuryGold;
  const sellRes = applyPortAction(world, ship, { action: 'sell_good', goodId: 'sea_salt', qty: 10 });
  assert.strictEqual(sellRes.ok, true);
  assert.strictEqual(
    ship.treasuryGold - goldBeforeSell,
    getPortSellPrice(qingzhou, 'sea_salt', false, null, 0, 0.15) * 10,
    '3-slot deck must apply Lin Qingshan +15% tradeSellBonus',
  );

  // 3) cannonDmgBonus + speedBonus compared against baseline ship in open sea
  const openSea = findNearestWater(gridToWorldX(30), gridToWorldZ(15));
  ship.x = openSea.x;
  ship.z = openSea.z;
  ship.heading = 0;
  ship.sailLevel = 2;
  ship.inSafeHarbor = false;

  const baseline = createShip({
    id: 'p-deck-baseline',
    name: 'BaselineSloop',
    color: '#236ea8',
    x: openSea.x + 120,
    z: openSea.z,
    heading: 0,
    shipClass: 'sloop',
  });
  baseline.sailLevel = 2;
  world.ships.set(baseline.id, baseline);

  assert.ok(
    cannonDamageForShip(ship) > cannonDamageForShip(baseline),
    '3-slot deck cannonDamageForShip must include Shen Canglan +14% cannonDmgBonus',
  );

  for (let i = 0; i < 40; i++) {
    stepSimulation(world, 0.05);
  }
  const speedRatio = ship.speed / baseline.speed;
  assert.ok(
    Math.abs(speedRatio - 1.14) < 0.02,
    `3-slot deck speed ratio (${speedRatio.toFixed(3)}) must reflect Kuroda Ren +14% speedBonus`,
  );

  // 4) Moving an officer to another slot must clear the old slot (no duplicates)
  ship.x = qzDock.x;
  ship.z = qzDock.z;
  const moveRes = applyPortAction(world, ship, {
    action: 'assign_officer',
    officerId: 'lin_qingshan',
    officerSlot: 'navigator',
  });
  assert.strictEqual(moveRes.ok, true, `moving lin_qingshan failed: ${moveRes.error}`);
  assert.deepStrictEqual(ship.officerDeck, {
    navigator: 'lin_qingshan',
    gunner: 'shen_canglan',
    quartermaster: null,
  });
  assert.strictEqual(ship.activeOfficerId, 'lin_qingshan');

  // 5) Verify serializeWorld preserves officerDeck
  const snap = serializeWorld(world, []);
  const serialized = snap.ships.find((s) => s.id === ship.id);
  assert.ok(serialized, 'Serialized ship must exist');
  assert.deepStrictEqual(serialized.officerDeck, {
    navigator: 'lin_qingshan',
    gunner: 'shen_canglan',
    quartermaster: null,
  });
}

function testOfficerStarPromotionScaling(): void {
  assert.strictEqual(MAX_OFFICER_STARS, 3);
  assert.strictEqual(getOfficerStarMultiplier(1), 1.0);
  assert.strictEqual(getOfficerStarMultiplier(2), 1.25);
  assert.strictEqual(getOfficerStarMultiplier(3), 1.55);

  const linDef = OFFICER_DEFS.lin_qingshan;
  const qianDef = OFFICER_DEFS.qian_wanli;
  assert.ok(linDef && qianDef, 'lin_qingshan and qian_wanli must exist');
  assert.strictEqual(linDef.rarity, 'rare');
  assert.strictEqual(qianDef.rarity, 'super');

  assert.deepStrictEqual(getOfficerPromoteCost(linDef, 1), {
    silver: Math.round(linDef.cost * 0.75),
    cores: 0,
  });
  assert.deepStrictEqual(getOfficerPromoteCost(linDef, 2), {
    silver: Math.round(linDef.cost * 1.4),
    cores: 0,
  });
  assert.strictEqual(getOfficerPromoteCost(linDef, 3), null);

  assert.deepStrictEqual(getOfficerPromoteCost(qianDef, 1), {
    silver: Math.round(qianDef.cost * 0.75),
    cores: 0,
  });
  assert.deepStrictEqual(getOfficerPromoteCost(qianDef, 2), {
    silver: Math.round(qianDef.cost * 1.4),
    cores: 1,
  });
  assert.strictEqual(getOfficerPromoteCost(qianDef, 3), null);

  const qingzhou = PORT_BY_ID.qingzhou;
  assert.ok(qingzhou, 'qingzhou port must exist');

  const world = createWorld(0);
  world.ships.clear();
  world.seaEncounter = null;
  world.marketEvent = null;

  const qzDock = findNearestWater(qingzhou.x + 100, qingzhou.z);
  const ship = createShip({
    id: 'p-officer-stars',
    name: 'StarAdmiral',
    color: '#ffd25a',
    x: qzDock.x,
    z: qzDock.z,
    shipClass: 'sloop',
    treasuryGold: 3000,
    demonCores: 0,
    recruitedOfficers: ['lin_qingshan', 'qian_wanli'],
    officerDeck: { navigator: null, gunner: null, quartermaster: 'lin_qingshan' },
  });
  world.ships.set(ship.id, ship);

  const sloopBaseCap = 18;
  assert.strictEqual(ship.officerStars.lin_qingshan, 1);
  assert.strictEqual(ship.cargoCap, sloopBaseCap + 6, '★1 Lin Qingshan gives +6 holdBonus');

  // Promote Lin Qingshan ★1 -> ★2 (135 silver, 0 cores)
  let stateChanges = 0;
  const goldBefore2 = ship.treasuryGold;
  const promo2 = applyPortAction(
    world,
    ship,
    { action: 'promote_officer', officerId: 'lin_qingshan' },
    { onCaptainStateChanged: () => { stateChanges += 1; } },
  );
  assert.strictEqual(promo2.ok, true, `promote ★1->★2 failed: ${promo2.error}`);
  assert.strictEqual(ship.officerStars.lin_qingshan, 2);
  assert.strictEqual(ship.treasuryGold, goldBefore2 - Math.round(linDef.cost * 0.75));
  assert.strictEqual(stateChanges, 1);
  assert.ok(promo2.messageI18n?.['zh-TW'] && promo2.messageI18n?.['zh-CN'] && promo2.messageI18n?.en);
  assert.strictEqual(
    getCombinedOfficerBonuses(ship).holdBonus,
    Math.round(6 * 1.25),
    '★2 holdBonus must scale by 1.25x (rounded = 8)',
  );
  assert.strictEqual(ship.cargoCap, sloopBaseCap + Math.round(6 * 1.25));
  assert.ok(
    Math.abs(getCombinedOfficerBonuses(ship).tradeSellBonus - 0.15 * 1.25) < 1e-9,
    '★2 tradeSellBonus must scale by 1.25x',
  );

  // Promote Lin Qingshan ★2 -> ★3 (252 silver, 0 cores)
  const goldBefore3 = ship.treasuryGold;
  const promo3 = applyPortAction(world, ship, { action: 'promote_officer', officerId: 'lin_qingshan' });
  assert.strictEqual(promo3.ok, true, `promote ★2->★3 failed: ${promo3.error}`);
  assert.strictEqual(ship.officerStars.lin_qingshan, 3);
  assert.strictEqual(ship.treasuryGold, goldBefore3 - Math.round(linDef.cost * 1.4));
  assert.strictEqual(
    getCombinedOfficerBonuses(ship).holdBonus,
    Math.round(6 * 1.55),
    '★3 holdBonus must scale by 1.55x (rounded = 9)',
  );
  assert.strictEqual(ship.cargoCap, sloopBaseCap + Math.round(6 * 1.55));
  assert.ok(
    Math.abs(getCombinedOfficerBonuses(ship).tradeSellBonus - 0.15 * 1.55) < 1e-9,
    '★3 tradeSellBonus must scale by 1.55x',
  );

  // Verify ★3 tradeSellBonus applies to actual market sale
  ship.cargoItems = { sea_salt: 10 };
  const goldBeforeSale = ship.treasuryGold;
  const sellStar3 = applyPortAction(world, ship, { action: 'sell_good', goodId: 'sea_salt', qty: 10 });
  assert.strictEqual(sellStar3.ok, true);
  assert.strictEqual(
    ship.treasuryGold - goldBeforeSale,
    getPortSellPrice(qingzhou, 'sea_salt', false, null, 0, 0.15 * 1.55) * 10,
    '★3 Lin Qingshan must boost sell proceeds by 1.55x tradeSellBonus',
  );

  // Promoting beyond ★3 must be blocked
  const promoOver = applyPortAction(world, ship, { action: 'promote_officer', officerId: 'lin_qingshan' });
  assert.strictEqual(promoOver.ok, false, 'Promoting beyond ★3 must fail');
  assert.strictEqual(ship.officerStars.lin_qingshan, 3);

  // Super officer Qian Wanli: ★1->★2 costs silver only; ★2->★3 requires 1 Demon Core
  const q1 = applyPortAction(world, ship, { action: 'promote_officer', officerId: 'qian_wanli' });
  assert.strictEqual(q1.ok, true, `promote qian_wanli ★1->★2 failed: ${q1.error}`);
  assert.strictEqual(ship.officerStars.qian_wanli, 2);

  const q2NoCore = applyPortAction(world, ship, { action: 'promote_officer', officerId: 'qian_wanli' });
  assert.strictEqual(q2NoCore.ok, false, 'Super officer ★2->★3 must fail without 1 Demon Core');
  assert.strictEqual(ship.officerStars.qian_wanli, 2);

  ship.demonCores = 1;
  const goldBeforeQ3 = ship.treasuryGold;
  const q2WithCore = applyPortAction(world, ship, { action: 'promote_officer', officerId: 'qian_wanli' });
  assert.strictEqual(q2WithCore.ok, true, `promote qian_wanli ★2->★3 failed: ${q2WithCore.error}`);
  assert.strictEqual(ship.officerStars.qian_wanli, 3);
  assert.strictEqual(ship.demonCores, 0, 'Super officer ★2->★3 must deduct 1 Demon Core');
  assert.strictEqual(ship.treasuryGold, goldBeforeQ3 - Math.round(qianDef.cost * 1.4));

  // Verify serializeWorld preserves officerStars
  const snap = serializeWorld(world, []);
  const serialized = snap.ships.find((s) => s.id === ship.id);
  assert.ok(serialized, 'Serialized ship must exist');
  assert.deepStrictEqual(serialized.officerStars, {
    lin_qingshan: 3,
    qian_wanli: 3,
  });
}

function testTenShipClassesDefinitionsAndPurchase(): void {
  assert.strictEqual(SHIP_CLASS_ORDER.length, 10, 'Expected exactly 10 canonical ship classes');
  assert.strictEqual(
    Object.keys(SHIP_CLASSES).length,
    10,
    'SHIP_CLASSES must define all 10 ship classes',
  );

  const statSignatures = new Set<string>();
  for (const id of SHIP_CLASS_ORDER) {
    const def = SHIP_CLASSES[id];
    assert.ok(def, `Missing ShipClassDef for ${id}`);
    assert.ok(
      def.name['zh-TW'] && def.name['zh-CN'] && def.name.en,
      `Ship class ${id} must have trilingual name`,
    );
    assert.ok(
      def.blurb['zh-TW'] && def.blurb['zh-CN'] && def.blurb.en,
      `Ship class ${id} must have trilingual blurb`,
    );
    assert.ok(
      Number.isInteger(def.cabinSlots) && def.cabinSlots >= 1 && def.cabinSlots <= 4,
      `Ship class ${id} must have valid cabinSlots 1..4, got ${def.cabinSlots}`,
    );
    const sig = `${def.maxHp}:${def.cargoCap}:${def.crewCap}:${def.baseSpeed}:${def.cannonsPerSide}:${def.cost}`;
    assert.strictEqual(
      statSignatures.has(sig),
      false,
      `Ship class ${id} must have distinct stats`,
    );
    statSignatures.add(sig);
  }

  const world = createWorld(0);
  world.ships.clear();
  const jinding = PORT_BY_ID.jinding;
  assert.ok(jinding, 'jinding port must exist');
  const dockPos = findNearestWater(jinding.x + 100, jinding.z);

  const ship = createShip({
    id: 'p-ten-ships',
    name: 'ImperialAdmiral',
    color: '#c9962a',
    x: dockPos.x,
    z: dockPos.z,
    treasuryGold: 5000,
  });
  world.ships.set(ship.id, ship);
  stepSimulation(world, 0.05);
  assert.strictEqual(ship.dockedPortId, 'jinding');

  const buyRes = applyPortAction(world, ship, {
    action: 'buy_ship',
    shipClass: 'dragon_dreadnought',
  });
  assert.strictEqual(buyRes.ok, true, `buy_ship dragon_dreadnought failed: ${buyRes.error}`);
  assert.strictEqual(ship.shipClass, 'dragon_dreadnought');
  assert.strictEqual(SHIP_CLASSES[ship.shipClass].cannonsPerSide, 7);
  assert.strictEqual(ship.maxHp, 520);
  assert.strictEqual(ship.hp, 520);
  assert.strictEqual(ship.crewCap, 5);
  assert.strictEqual(getShipCrewCap(ship), 5);
  assert.strictEqual(SHIP_CLASSES[ship.shipClass].cabinSlots, 4);
  assert.strictEqual(ship.treasuryGold, 5000 - 4500);

  // Verify broadside fires 7 cannonballs per side on dragon_dreadnought
  ship.inSafeHarbor = false;
  world.projectiles = [];
  assert.strictEqual(fireBroadside(world, ship, 'starboard'), true);
  assert.strictEqual(
    world.projectiles.length,
    7,
    'dragon_dreadnought broadside must fire 7 projectiles per side',
  );
}

function testShipCabinsInstallAndStackingPerks(): void {
  assert.strictEqual(CABIN_LIST.length, 6, 'Expected exactly 6 functional ship cabins');
  for (const c of CABIN_LIST) {
    assert.strictEqual(c.cost, 120, `Cabin ${c.id} must cost 120 taels`);
    assert.ok(c.name['zh-TW'] && c.name['zh-CN'] && c.name.en, `Cabin ${c.id} trilingual name`);
    assert.ok(c.desc['zh-TW'] && c.desc['zh-CN'] && c.desc.en, `Cabin ${c.id} trilingual desc`);
    assert.ok(
      c.perkLabel['zh-TW'] && c.perkLabel['zh-CN'] && c.perkLabel.en,
      `Cabin ${c.id} trilingual perkLabel`,
    );
  }

  const world = createWorld(0);
  world.ships.clear();
  const jinding = PORT_BY_ID.jinding;
  assert.ok(jinding, 'jinding port must exist');
  const dockPos = findNearestWater(jinding.x + 100, jinding.z);

  const ship = createShip({
    id: 'p-cabins',
    name: 'MasterShipwright',
    color: '#236ea8',
    shipClass: 'dragon_dreadnought',
    x: dockPos.x,
    z: dockPos.z,
    treasuryGold: 1000,
  });
  world.ships.set(ship.id, ship);
  stepSimulation(world, 0.05);
  assert.strictEqual(ship.dockedPortId, 'jinding');

  const baseCargo = ship.cargoCap; // 38
  const baseMaxHp = ship.maxHp; // 520
  const baseCrewCap = getShipCrewCap(ship); // 5
  const baseCannonDmg = cannonDamageForShip(ship); // 16

  // Slot 0: cargo_hold (+10 cargo, -120 silver)
  const r0 = applyPortAction(world, ship, {
    action: 'install_cabin',
    cabinSlotIndex: 0,
    cabinId: 'cargo_hold',
  });
  assert.strictEqual(r0.ok, true, `install cargo_hold failed: ${r0.error}`);
  assert.strictEqual(ship.treasuryGold, 1000 - CABIN_DEFS.cargo_hold.cost);
  assert.strictEqual(ship.cargoCap, baseCargo + 10);

  // Slot 1: armor_bulkhead (+35 maxHp, +6% dmgReduction, -120 silver)
  const r1 = applyPortAction(world, ship, {
    action: 'install_cabin',
    cabinSlotIndex: 1,
    cabinId: 'armor_bulkhead',
  });
  assert.strictEqual(r1.ok, true, `install armor_bulkhead failed: ${r1.error}`);
  assert.strictEqual(ship.treasuryGold, 1000 - 240);
  assert.strictEqual(ship.maxHp, baseMaxHp + 35);
  assert.strictEqual(ship.hp, baseMaxHp + 35, 'Installing armor_bulkhead must heal gained maxHp delta');

  // Slot 2: crew_quarters (+1 crewCap, +15% plunder, -120 silver)
  const r2 = applyPortAction(world, ship, {
    action: 'install_cabin',
    cabinSlotIndex: 2,
    cabinId: 'crew_quarters',
  });
  assert.strictEqual(r2.ok, true, `install crew_quarters failed: ${r2.error}`);
  assert.strictEqual(ship.treasuryGold, 1000 - 360);
  assert.strictEqual(getShipCrewCap(ship), baseCrewCap + 1);
  assert.strictEqual(ship.crewCap, baseCrewCap + 1);

  // Slot 3: gun_deck (+12% cannonDmg, +8% reload, -120 silver)
  const r3 = applyPortAction(world, ship, {
    action: 'install_cabin',
    cabinSlotIndex: 3,
    cabinId: 'gun_deck',
  });
  assert.strictEqual(r3.ok, true, `install gun_deck failed: ${r3.error}`);
  assert.strictEqual(ship.treasuryGold, 1000 - 480);
  assert.strictEqual(
    cannonDamageForShip(ship),
    Math.round(baseCannonDmg * 1.12),
    'gun_deck cabin must increase cannon damage by +12%',
  );

  // Verify combined cabin bonuses
  const bonuses = getCombinedCabinBonuses(ship.shipCabins);
  assert.strictEqual(bonuses.cargoBonus, 10);
  assert.strictEqual(bonuses.maxHpBonus, 35);
  assert.strictEqual(bonuses.crewCapBonus, 1);
  assert.ok(Math.abs(bonuses.cannonDmgBonus - 0.12) < 1e-9);
  assert.ok(Math.abs(bonuses.reloadBonus - 0.08) < 1e-9);
  assert.ok(Math.abs(bonuses.dmgReduction - 0.06) < 1e-9);
  assert.ok(Math.abs(bonuses.plunderBonus - 0.15) < 1e-9);

  // Enforce cabinSlots cap (4 slots on dragon_dreadnought -> index 4 or omitted must fail)
  const rOverIdx = applyPortAction(world, ship, {
    action: 'install_cabin',
    cabinSlotIndex: 4,
    cabinId: 'crows_nest',
  });
  assert.strictEqual(rOverIdx.ok, false, 'Installing beyond cabinSlots cap must fail');

  const rOverAppend = applyPortAction(world, ship, {
    action: 'install_cabin',
    cabinId: 'crows_nest',
  });
  assert.strictEqual(rOverAppend.ok, false, 'Appending when all cabinSlots are full must fail');

  // Verify serializeWorld preserves shipCabins
  const snap = serializeWorld(world, []);
  const serialized = snap.ships.find((s) => s.id === ship.id);
  assert.ok(serialized, 'Serialized ship must exist');
  assert.deepStrictEqual(serialized.shipCabins, [
    'cargo_hold',
    'armor_bulkhead',
    'crew_quarters',
    'gun_deck',
  ]);
}

function testLongRangeArtilleryHighArcShot(): void {
  const world = createWorld(0);
  world.ships.clear();
  world.seaEncounter = null;

  const openSea = findNearestWater(gridToWorldX(30), gridToWorldZ(15));
  const shooter = createShip({
    id: 'p-longshot-shooter',
    name: 'LongShotCaptain',
    color: '#236ea8',
    shipClass: 'crimson_frigate',
    x: openSea.x,
    z: openSea.z,
    heading: 0,
  });
  const target = createShip({
    id: 'pirate-longshot-target',
    name: 'DistantPirate',
    kind: 'pirate',
    shipClass: 'brigantine',
    color: '#c83e32',
    x: openSea.x + 450,
    z: openSea.z,
    heading: 0,
  });
  // Keep target stationary during test flight
  target.sailLevel = 0;
  world.ships.set(shooter.id, shooter);
  world.ships.set(target.id, target);

  assert.strictEqual(LONG_SHOT_RANGE, 520);
  assert.strictEqual(LONG_SHOT_COOLDOWN, 6.5);
  assert.strictEqual(shooter.longShotCd, 0);

  const fired = fireLongShot(world, shooter);
  assert.strictEqual(fired, true, 'fireLongShot must succeed when off cooldown');
  assert.ok(shooter.longShotCd > 0, 'fireLongShot must set longShotCd > 0');
  assert.strictEqual(
    fireLongShot(world, shooter),
    false,
    'fireLongShot must fail while on cooldown',
  );

  const highArcShells = world.projectiles.filter(
    (p) => p.ownerId === shooter.id && p.isHighArc === true,
  );
  assert.strictEqual(highArcShells.length, 2, 'fireLongShot must spawn 2 high-arc shells');

  // Verify serialization preserves isHighArc and longShotCd
  const snap = serializeWorld(world, []);
  const sShip = snap.ships.find((s) => s.id === shooter.id);
  assert.ok(sShip && sShip.longShotCd > 0, 'Serialized ship must include longShotCd > 0');
  assert.strictEqual(
    snap.projectiles.filter((p) => p.isHighArc === true).length,
    2,
    'Serialized projectiles must preserve isHighArc',
  );

  // Step simulation until shells impact the target 450u away
  const hpBefore = target.hp;
  let hitCount = 0;
  for (let i = 0; i < 60; i++) {
    // Pin target position so AI steering does not wander away from 450u test spot
    target.x = openSea.x + 450;
    target.z = openSea.z;
    target.speed = 0;
    const evts = stepSimulation(world, 0.05);
    for (const e of evts) {
      if (e.type === 'hit' && e.shipId === shooter.id && e.targetId === target.id) {
        hitCount += 1;
      }
    }
  }
  assert.ok(hitCount >= 1, `Expected at least 1 long-range hit at 450u, got ${hitCount}`);
  assert.ok(
    target.hp < hpBefore,
    `Target HP (${target.hp}) must drop below ${hpBefore} after long-range artillery impact`,
  );
}

function testCloseRangeBoardingCombatAndPlunder(): void {
  const world = createWorld(0);
  world.ships.clear();
  world.seaEncounter = null;

  const openSea = findNearestWater(gridToWorldX(30), gridToWorldZ(15));
  const boarder = createShip({
    id: 'p-boarder',
    name: 'BoardingCaptain',
    color: '#c83e32',
    shipClass: 'brigantine',
    x: openSea.x,
    z: openSea.z,
    treasuryGold: 100,
    crew: ['pcrew', 'veteran'],
    recruitedOfficers: ['hong_shaniang'],
    activeOfficerId: 'hong_shaniang',
  });
  const enemy = createShip({
    id: 'pirate-board-target',
    name: 'BlacktideRaider',
    kind: 'pirate',
    shipClass: 'ironclad',
    color: '#2e343c',
    x: openSea.x + 150, // beyond BOARDING_RANGE (115)
    z: openSea.z,
  });
  world.ships.set(boarder.id, boarder);
  world.ships.set(enemy.id, enemy);

  assert.strictEqual(BOARDING_RANGE, 115);
  assert.strictEqual(BOARDING_COOLDOWN, 8.0);

  // Fails beyond 115u without consuming cooldown
  const tooFar = attemptBoarding(world, boarder);
  assert.strictEqual(tooFar, false, 'attemptBoarding must fail beyond 115u');
  assert.strictEqual(boarder.boardingCd, 0, 'Failed boarding must not consume boardingCd');
  assert.strictEqual(boarder.treasuryGold, 100);

  // Move within 100u -> succeeds!
  enemy.x = openSea.x + 95;
  const enemyHpBefore = enemy.hp;
  let stateChanged = 0;
  const boarded = attemptBoarding(world, boarder, {
    onCaptainStateChanged: (s) => {
      if (s.id === boarder.id) stateChanged += 1;
    },
  });
  assert.strictEqual(boarded, true, 'attemptBoarding must succeed within 100u');
  assert.strictEqual(boarder.boardingCd, BOARDING_COOLDOWN);
  assert.ok(enemy.hp < enemyHpBefore, 'Boarding must deal direct crew-scaled melee damage');
  assert.ok(boarder.treasuryGold > 100, 'Boarding must steal immediate silver into treasuryGold');
  assert.ok(
    enemy.sailCrippleTimer >= 2.5,
    `Boarding must apply sailCrippleTimer >= 2.5, got ${enemy.sailCrippleTimer}`,
  );
  assert.strictEqual(stateChanged, 1, 'onCaptainStateChanged must fire on boarding');

  const clashEvt = world.pendingEvents.find(
    (e) => e.type === 'boarding_clash' && e.shipId === boarder.id && e.targetId === enemy.id,
  );
  assert.ok(clashEvt, 'boarding_clash WorldEvent must be emitted');
  assert.strictEqual(clashEvt.targetX, enemy.x);
  assert.strictEqual(clashEvt.targetZ, enemy.z);
  assert.ok((clashEvt.amount ?? 0) > 0, 'boarding_clash must include plundered silver amount');
  assert.ok(
    clashEvt.textI18n?.['zh-TW'] && clashEvt.textI18n?.['zh-CN'] && clashEvt.textI18n?.en,
    'boarding_clash must include trilingual textI18n',
  );
}

function testPortBombardmentHostileBatteryAndCapture(): void {
  const world = createWorld(0);
  world.ships.clear();
  world.seaEncounter = null;
  world.marketEvent = null;

  assert.strictEqual(world.portForts.size, 12, 'All 12 ports must have initialized PortFortState');
  assert.strictEqual(world.portForts.get('jinding')?.maxFortHp, 520);
  assert.strictEqual(world.portForts.get('jingbei')?.maxFortHp, 520);
  const qingzhou = PORT_BY_ID.qingzhou;
  assert.ok(qingzhou, 'qingzhou port must exist');
  const qzFort = world.portForts.get('qingzhou');
  assert.ok(qzFort && qzFort.maxFortHp === 360, 'qingzhou fort must start with 360 HP');

  // Position player within 350u (inside PORT_BATTERY_RANGE 420u & LONG_SHOT_RANGE 520u)
  const siegePos = findNearestWater(qingzhou.x + 320, qingzhou.z);
  const player = createShip({
    id: 'p-siege-admiral',
    name: 'SiegeAdmiral',
    color: '#c9962a',
    shipClass: 'dragon_dreadnought',
    x: siegePos.x,
    z: siegePos.z,
    treasuryGold: 500,
    notoriety: 10,
  });
  world.ships.set(player.id, player);

  // 1) Bombard via applyPortAction -> marks port hostile and damages fort
  const bombardRes = applyPortAction(world, player, {
    action: 'bombard_port',
    portId: 'qingzhou',
  });
  assert.strictEqual(bombardRes.ok, true, `bombard_port failed: ${bombardRes.error}`);
  assert.ok(
    (player.hostilePorts['qingzhou'] ?? 0) > 0,
    'Bombarding qingzhou must mark it hostile in ship.hostilePorts',
  );
  assert.ok(qzFort.fortHp < qzFort.maxFortHp, 'Bombardment must reduce fortHp');
  assert.ok(
    world.pendingEvents.some((e) => e.type === 'port_bombard' && e.portId === 'qingzhou'),
    'port_bombard event must be emitted',
  );

  // 2) Step simulation -> hostile shore battery fires back with fromPortId === 'qingzhou'
  const salvoEvents = stepSimulation(world, 0.05);
  assert.ok(
    salvoEvents.some((e) => e.type === 'fort_salvo' && e.portId === 'qingzhou'),
    'Hostile port shore battery must emit fort_salvo',
  );
  const batteryShell = world.projectiles.find(
    (p) => p.fromPortId === 'qingzhou' && p.isHighArc === true,
  );
  assert.ok(batteryShell, 'Hostile shore battery must spawn high-arc projectile with fromPortId');

  // 3) Reduce fortHp to 0 -> captures port for 300s, awards +250 silver & +50 renown
  const goldBeforeCapture = player.treasuryGold;
  const renownBeforeCapture = player.notoriety;
  let stateChanged = 0;
  damagePortFort(world, 'qingzhou', player, 1000, {
    onCaptainStateChanged: (s) => {
      if (s.id === player.id) stateChanged += 1;
    },
  });
  assert.strictEqual(qzFort.occupiedByShipId, player.id);
  assert.strictEqual(qzFort.occupiedByName, player.name);
  assert.strictEqual(qzFort.occupyRemainingSec, PORT_OCCUPY_DURATION_SEC);
  assert.strictEqual(player.hostilePorts['qingzhou'], undefined, 'Capturing port must clear hostility');
  assert.strictEqual(player.treasuryGold, goldBeforeCapture + PORT_CAPTURE_SILVER_REWARD);
  assert.strictEqual(player.notoriety, renownBeforeCapture + PORT_CAPTURE_NOTORIETY_REWARD);
  assert.ok(stateChanged >= 1, 'onCaptainStateChanged must fire on port capture');
  assert.ok(
    world.pendingEvents.some((e) => e.type === 'port_captured' && e.portId === 'qingzhou'),
    'port_captured event must be emitted',
  );

  // 4) Occupation perks: free hull repair, -15% buy discount, +20% sell bonus
  const qzDock = findNearestWater(qingzhou.x + 100, qingzhou.z);
  player.x = qzDock.x;
  player.z = qzDock.z;
  player.hp = player.maxHp - 80;
  const goldBeforeRepair = player.treasuryGold;
  const repairRes = applyPortAction(world, player, { action: 'repair_hull' });
  assert.strictEqual(repairRes.ok, true, `Occupied repair_hull failed: ${repairRes.error}`);
  assert.strictEqual(player.hp, player.maxHp);
  assert.strictEqual(
    player.treasuryGold,
    goldBeforeRepair,
    'Repairing at an occupied port must be FREE (0 taels)',
  );

  // Buy discount (-15%)
  const normalBuyUnit = getPortBuyPrice(qingzhou, 'silk_bolt', 0, 0);
  const goldBeforeBuy = player.treasuryGold;
  const buyRes = applyPortAction(world, player, { action: 'buy_good', goodId: 'silk_bolt', qty: 1 });
  assert.strictEqual(buyRes.ok, true, `Occupied buy_good failed: ${buyRes.error}`);
  assert.strictEqual(
    goldBeforeBuy - player.treasuryGold,
    Math.max(1, Math.round(normalBuyUnit * 0.85)),
    'Occupied port must grant -15% buy discount',
  );

  // Sell bonus (+20%)
  const normalSellUnit = getPortSellPrice(qingzhou, 'silk_bolt', false, null, 0, 0, 0);
  const goldBeforeSell = player.treasuryGold;
  const sellRes = applyPortAction(world, player, { action: 'sell_good', goodId: 'silk_bolt', qty: 1 });
  assert.strictEqual(sellRes.ok, true, `Occupied sell_good failed: ${sellRes.error}`);
  assert.strictEqual(
    player.treasuryGold - goldBeforeSell,
    Math.max(1, Math.round(normalSellUnit * 1.2)),
    'Occupied port must grant +20% sell bonus',
  );

  // Verify serialization of portForts
  const snap = serializeWorld(world, []);
  const sFort = snap.portForts.find((f) => f.portId === 'qingzhou');
  assert.ok(sFort && sFort.occupiedByShipId === player.id && sFort.occupyRemainingSec > 290);

  // 5) Advance 300s -> occupation releases cleanly and fortHp restores to maxFortHp
  for (let i = 0; i < 3005; i++) {
    stepSimulation(world, 0.1);
  }
  assert.strictEqual(qzFort.occupiedByShipId, null, 'Occupation must expire after 300s');
  assert.strictEqual(qzFort.occupiedByName, null);
  assert.strictEqual(qzFort.occupyRemainingSec, 0);
  assert.strictEqual(qzFort.fortHp, qzFort.maxFortHp, 'Fort HP must restore after occupation expires');
}

function testFriendlyPortShoreBatteryDefendsAgainstPirates(): void {
  const world = createWorld(0);
  world.ships.clear();
  world.seaEncounter = null;

  const jinding = PORT_BY_ID.jinding;
  assert.ok(jinding, 'jinding port must exist');

  // Place a pirate ship within PORT_BATTERY_RANGE (420u) of Jinding
  const piratePos = findNearestWater(jinding.x + 310, jinding.z);
  const distToPort = Math.hypot(piratePos.x - jinding.x, piratePos.z - jinding.z);
  assert.ok(
    distToPort <= PORT_BATTERY_RANGE,
    `Pirate must be within PORT_BATTERY_RANGE (${PORT_BATTERY_RANGE}u), got ${distToPort}`,
  );

  const pirate = createShip({
    id: 'pirate-harbor-raider',
    name: 'HarborRaider',
    kind: 'pirate',
    shipClass: 'sloop',
    color: '#2e343c',
    x: piratePos.x,
    z: piratePos.z,
  });
  world.ships.set(pirate.id, pirate);

  const events = stepSimulation(world, 0.05);
  const salvoEvt = events.find(
    (e) => e.type === 'fort_salvo' && e.portId === 'jinding' && e.targetId === pirate.id,
  );
  assert.ok(salvoEvt, 'Friendly port shore battery must emit fort_salvo against nearby pirate');

  const shell = world.projectiles.find(
    (p) => p.fromPortId === 'jinding' && p.isHighArc === true,
  );
  assert.ok(shell, 'Friendly shore battery must fire a high-arc shell with fromPortId');

  // Step until the defense shell hits the pirate
  const hpBefore = pirate.hp;
  for (let i = 0; i < 45; i++) {
    pirate.x = piratePos.x;
    pirate.z = piratePos.z;
    pirate.speed = 0;
    stepSimulation(world, 0.05);
  }
  assert.ok(
    pirate.hp < hpBefore,
    `Pirate HP (${pirate.hp}) must drop below ${hpBefore} from friendly shore battery fire`,
  );
}

function testPortAndKingdomAffinityDiplomacyAndPerks(): void {
  assert.strictEqual(PORT_DONATE_COST, 60, 'PORT_DONATE_COST must be 60');
  assert.strictEqual(getAffinityTier(-30).id, 'hostile');
  assert.strictEqual(getAffinityTier(0).id, 'neutral');
  assert.strictEqual(getAffinityTier(20).id, 'friendly');
  assert.strictEqual(getAffinityTier(50).id, 'allied');
  assert.strictEqual(getAffinityTier(50).label['zh-TW'], '忠誠支持');
  assert.strictEqual(getAffinityTier(50).priceMod, 0.08);

  const world = createWorld(0);
  world.ships.clear();
  world.marketEvent = null;
  world.seaEncounter = null;

  const qingzhou = PORT_BY_ID.qingzhou;
  assert.ok(qingzhou, 'qingzhou port must exist');

  const qzDock = findNearestWater(qingzhou.x + 100, qingzhou.z);
  const player = createShip({
    id: 'p-affinity-diplomat',
    name: 'DiplomatCaptain',
    color: '#c9962a',
    x: qzDock.x,
    z: qzDock.z,
    treasuryGold: 1000,
  });
  world.ships.set(player.id, player);

  // 1) Bombarding port fort drops portAffinity (-25) and kingdomAffinity (-12) and marks hostile
  assert.strictEqual(damagePortFort(world, 'qingzhou', player, 40), true);
  assert.strictEqual(player.portAffinity['qingzhou'], -25);
  assert.strictEqual(player.kingdomAffinity['shuntian'], -12);
  assert.ok((player.hostilePorts['qingzhou'] ?? 0) > 0, 'Bombarding must mark port hostile');

  // 2) donate_port costs 60, adds +18 portAffinity & +8 kingdomAffinity, clears hostility, and fires callback
  let stateChanged = 0;
  const goldBeforeDonate = player.treasuryGold;
  const donateRes = applyPortAction(
    world,
    player,
    { action: 'donate_port' },
    {
      onCaptainStateChanged: (s) => {
        if (s.id === player.id) stateChanged += 1;
      },
    },
  );
  assert.strictEqual(donateRes.ok, true, `donate_port failed: ${donateRes.error}`);
  assert.strictEqual(player.treasuryGold, goldBeforeDonate - PORT_DONATE_COST);
  assert.strictEqual(player.portAffinity['qingzhou'], -25 + 18);
  assert.strictEqual(player.kingdomAffinity['shuntian'], -12 + 8);
  assert.strictEqual(player.hostilePorts['qingzhou'], undefined, 'donate_port must clear hostility');
  assert.strictEqual(stateChanged, 1, 'onCaptainStateChanged must fire on donate_port');
  assert.ok(
    donateRes.messageI18n?.['zh-TW'] &&
      donateRes.messageI18n?.['zh-CN'] &&
      donateRes.messageI18n?.en,
    'donate_port must return trilingual messageI18n',
  );

  // 3) Raise portAffinity to >= 50 via repeated donations -> Devoted Ally (+8% sell price bonus)
  for (let i = 0; i < 4; i++) {
    const r = applyPortAction(world, player, { action: 'donate_port' });
    assert.strictEqual(r.ok, true);
  }
  assert.ok(
    (player.portAffinity['qingzhou'] ?? 0) >= 50,
    `Expected portAffinity >= 50, got ${player.portAffinity['qingzhou']}`,
  );
  assert.strictEqual(getAffinityTier(player.portAffinity['qingzhou'] ?? 0).id, 'allied');

  // Compare sell proceeds of allied player vs neutral baseline ship at Qingzhou
  const baseline = createShip({
    id: 'p-affinity-neutral',
    name: 'NeutralTrader',
    color: '#236ea8',
    x: qzDock.x,
    z: qzDock.z,
    treasuryGold: 200,
    cargoItems: { silk_bolt: 10 },
  });
  world.ships.set(baseline.id, baseline);

  player.cargoItems = { silk_bolt: 10 };
  const baseGoldBefore = baseline.treasuryGold;
  const alliedGoldBefore = player.treasuryGold;

  assert.strictEqual(
    applyPortAction(world, baseline, { action: 'sell_good', goodId: 'silk_bolt', qty: 10 }).ok,
    true,
  );
  assert.strictEqual(
    applyPortAction(world, player, { action: 'sell_good', goodId: 'silk_bolt', qty: 10 }).ok,
    true,
  );

  const baseProceeds = baseline.treasuryGold - baseGoldBefore;
  const alliedProceeds = player.treasuryGold - alliedGoldBefore;
  assert.ok(
    alliedProceeds > baseProceeds,
    `Allied sell proceeds (${alliedProceeds}) must measurably beat neutral (${baseProceeds})`,
  );
  const ratio = alliedProceeds / baseProceeds;
  assert.ok(
    ratio >= 1.07 && ratio <= 1.15,
    `Expected allied sell bonus ratio ~1.08-1.10, got ${ratio} (${alliedProceeds} vs ${baseProceeds})`,
  );

  // 4) Severe negative portAffinity (<= -35) triggers shore battery even without hostilePorts timer
  const enemy = createShip({
    id: 'p-affinity-pariah',
    name: 'PariahShip',
    color: '#2e343c',
    x: findNearestWater(qingzhou.x + 280, qingzhou.z).x,
    z: findNearestWater(qingzhou.x + 280, qingzhou.z).z,
    portAffinity: { qingzhou: -40 },
  });
  world.ships.set(enemy.id, enemy);
  const fort = world.portForts.get('qingzhou');
  if (fort) fort.batteryCd = 0;
  const batteryEvts = stepSimulation(world, 0.05);
  assert.ok(
    batteryEvts.some(
      (e) => e.type === 'fort_salvo' && e.portId === 'qingzhou' && e.targetId === enemy.id,
    ),
    'Port shore battery must open fire on ships with portAffinity <= -35',
  );
}

function testSectAffinityDonationAndSkillPowerScaling(): void {
  assert.strictEqual(SECT_DONATE_COST, 80, 'SECT_DONATE_COST must be 80');
  assert.strictEqual(getSectAffinityTier(0).id, 'stranger');
  assert.strictEqual(getSectAffinityTier(30).id, 'acquaintance');
  assert.strictEqual(getSectAffinityTier(60).id, 'trusted');
  const elderTier = getSectAffinityTier(85);
  assert.strictEqual(elderTier.id, 'elder');
  assert.strictEqual(elderTier.label['zh-TW'], '宗門客卿');
  assert.strictEqual(elderTier.cdReduction, 0.2);
  assert.strictEqual(elderTier.powerBonus, 0.25);

  const world = createWorld(0);
  world.ships.clear();
  world.seaEncounter = null;

  const qingzhou = PORT_BY_ID.qingzhou;
  assert.ok(qingzhou, 'qingzhou port must exist');
  const qzDock = findNearestWater(qingzhou.x + 100, qingzhou.z);

  const elderShip = createShip({
    id: 'p-sect-elder',
    name: 'ShushanElder',
    color: '#58d5ff',
    x: qzDock.x,
    z: qzDock.z,
    treasuryGold: 1000,
    sectSkill: 'shushan_thunder',
    learnedSkills: ['shushan_thunder'],
    portAffinity: { qingzhou: 42 },
    kingdomAffinity: { shuntian: 30 },
  });
  world.ships.set(elderShip.id, elderShip);

  // Donate 5 times to Shushan (5 * 20 = 100 >= 85 -> 宗門客卿)
  let stateChanged = 0;
  for (let i = 0; i < 5; i++) {
    const res = applyPortAction(
      world,
      elderShip,
      { action: 'donate_sect', skillId: 'shushan_thunder' },
      {
        onCaptainStateChanged: (s) => {
          if (s.id === elderShip.id) stateChanged += 1;
        },
      },
    );
    assert.strictEqual(res.ok, true, `donate_sect #${i + 1} failed: ${res.error}`);
    assert.ok(
      res.messageI18n?.['zh-TW'] && res.messageI18n?.['zh-CN'] && res.messageI18n?.en,
      'donate_sect must return trilingual messageI18n',
    );
  }
  assert.strictEqual(stateChanged, 5);
  assert.strictEqual(elderShip.treasuryGold, 1000 - SECT_DONATE_COST * 5);
  assert.strictEqual(elderShip.sectAffinity.shushan_thunder, 100);
  assert.strictEqual(getSectAffinityTier(elderShip.sectAffinity.shushan_thunder).id, 'elder');

  // Compare activateSectSkill cooldown (-20%) & damage (+25%) against Initiate (0 affinity) ship
  const openSea = findNearestWater(gridToWorldX(30), gridToWorldZ(15));
  elderShip.x = openSea.x;
  elderShip.z = openSea.z;
  elderShip.inSafeHarbor = false;

  const initiateShip = createShip({
    id: 'p-sect-initiate',
    name: 'ShushanInitiate',
    color: '#236ea8',
    x: openSea.x + 500,
    z: openSea.z,
    sectSkill: 'shushan_thunder',
    learnedSkills: ['shushan_thunder'],
  });
  initiateShip.inSafeHarbor = false;
  world.ships.set(initiateShip.id, initiateShip);

  const dummyA = createShip({
    id: 'dummy-elder-target',
    name: 'TargetA',
    kind: 'pirate',
    shipClass: 'ironclad',
    color: '#2e343c',
    x: elderShip.x + 80,
    z: elderShip.z,
  });
  dummyA.inSafeHarbor = false;
  world.ships.set(dummyA.id, dummyA);

  const dummyB = createShip({
    id: 'dummy-init-target',
    name: 'TargetB',
    kind: 'pirate',
    shipClass: 'ironclad',
    color: '#2e343c',
    x: initiateShip.x + 80,
    z: initiateShip.z,
  });
  dummyB.inSafeHarbor = false;
  world.ships.set(dummyB.id, dummyB);

  const hpABefore = dummyA.hp;
  const hpBBefore = dummyB.hp;

  assert.strictEqual(activateSectSkill(world, elderShip).ok, true);
  assert.strictEqual(activateSectSkill(world, initiateShip).ok, true);

  const baseCd = SECT_SKILLS.shushan_thunder.cooldown;
  assert.ok(
    Math.abs(elderShip.skillCooldown - baseCd * 0.8) < 0.01,
    `Elder cooldown (${elderShip.skillCooldown}) must be -20% of base (${baseCd * 0.8})`,
  );
  assert.ok(
    Math.abs(initiateShip.skillCooldown - baseCd) < 0.01,
    `Initiate cooldown (${initiateShip.skillCooldown}) must equal base (${baseCd})`,
  );
  assert.strictEqual(
    initiateShip.sectAffinity.shushan_thunder,
    2,
    'Casting a sect skill must grant +2 sectAffinity',
  );

  const elderDmg = hpABefore - dummyA.hp;
  const initDmg = hpBBefore - dummyB.hp;
  assert.ok(
    elderDmg > initDmg,
    `Elder sect skill damage (${elderDmg}) must exceed Initiate damage (${initDmg})`,
  );
  const dmgRatio = elderDmg / initDmg;
  assert.ok(
    dmgRatio >= 1.2 && dmgRatio <= 1.3,
    `Expected Elder sect skill power ratio ~1.25, got ${dmgRatio} (${elderDmg} vs ${initDmg})`,
  );

  // Verify serializeWorld preserves portAffinity, kingdomAffinity, and sectAffinity
  const snap = serializeWorld(world, []);
  const sElder = snap.ships.find((s) => s.id === elderShip.id);
  assert.ok(sElder, 'Serialized elderShip must exist');
  assert.strictEqual(sElder.portAffinity['qingzhou'], 42);
  assert.strictEqual(sElder.kingdomAffinity['shuntian'], 30);
  assert.strictEqual(sElder.sectAffinity.shushan_thunder, 100);
}

function testCabinOfficerAssignmentAndRoomSynergy(): void {
  const world = createWorld(0);
  world.ships.clear();
  world.seaEncounter = null;

  const jinding = PORT_BY_ID.jinding;
  assert.ok(jinding, 'jinding port must exist');
  const jdDock = findNearestWater(jinding.x + 100, jinding.z);

  const ship = createShip({
    id: 'p-cabin-officer',
    name: 'CabinSynergyCaptain',
    color: '#c9962a',
    shipClass: 'junk', // 2 cabin slots, base cargoCap 30
    x: jdDock.x,
    z: jdDock.z,
    treasuryGold: 1000,
    recruitedOfficers: ['lin_qingshan', 'shen_canglan'],
  });
  world.ships.set(ship.id, ship);

  // Must fail if slot has no installed cabin yet
  const noCabinRes = applyPortAction(world, ship, {
    action: 'assign_cabin_officer',
    cabinSlotIndex: 0,
    officerId: 'lin_qingshan',
  });
  assert.strictEqual(noCabinRes.ok, false, 'assign_cabin_officer must fail on empty cabin slot');

  // Install cargo_hold (+10 cargo) in slot 0 and gun_deck in slot 1
  const inst0 = applyPortAction(world, ship, {
    action: 'install_cabin',
    cabinSlotIndex: 0,
    cabinId: 'cargo_hold',
  });
  assert.strictEqual(inst0.ok, true, `install_cabin slot 0 failed: ${inst0.error}`);
  const inst1 = applyPortAction(world, ship, {
    action: 'install_cabin',
    cabinSlotIndex: 1,
    cabinId: 'gun_deck',
  });
  assert.strictEqual(inst1.ok, true, `install_cabin slot 1 failed: ${inst1.error}`);

  // Before assigning officer: cargo_hold gives +10 -> 30 + 10 = 40
  assert.strictEqual(getCombinedCabinBonuses(ship.shipCabins, ship.cabinOfficers, ship.officerStars).cargoBonus, 10);
  assert.strictEqual(ship.cargoCap, SHIP_CLASSES.junk.cargoCap + 10);

  // Assign lin_qingshan (★1) into slot 0 cargo_hold -> +50% synergy (+10 -> +15 cargo!)
  let stateChanged = 0;
  const assignRes = applyPortAction(
    world,
    ship,
    {
      action: 'assign_cabin_officer',
      cabinSlotIndex: 0,
      officerId: 'lin_qingshan',
    },
    {
      onCaptainStateChanged: (s) => {
        if (s.id === ship.id) stateChanged += 1;
      },
    },
  );
  assert.strictEqual(assignRes.ok, true, `assign_cabin_officer failed: ${assignRes.error}`);
  assert.strictEqual(stateChanged, 1, 'onCaptainStateChanged must fire on assign_cabin_officer');
  assert.ok(
    assignRes.messageI18n?.['zh-TW'] && assignRes.messageI18n?.['zh-CN'] && assignRes.messageI18n?.en,
    'assign_cabin_officer must return trilingual messageI18n',
  );
  assert.strictEqual(ship.cabinOfficers[0], 'lin_qingshan');
  assert.strictEqual(
    getCombinedCabinBonuses(ship.shipCabins, ship.cabinOfficers, ship.officerStars).cargoBonus,
    15,
    'Stationing ★1 officer in cargo_hold must boost +10 cargo to +15 (+50%)',
  );
  assert.strictEqual(
    ship.cargoCap,
    SHIP_CLASSES.junk.cargoCap + 15,
    'ship.cargoCap must reflect +15 boosted cargo_hold',
  );

  // Reassigning the same officer (lin_qingshan) to slot 1 must clear slot 0 (no duplicates!)
  const moveRes = applyPortAction(world, ship, {
    action: 'assign_cabin_officer',
    cabinSlotIndex: 1,
    officerId: 'lin_qingshan',
  });
  assert.strictEqual(moveRes.ok, true, `Reassigning officer to slot 1 failed: ${moveRes.error}`);
  assert.strictEqual(ship.cabinOfficers[0], null, 'Previous slot must be cleared on duplicate officer move');
  assert.strictEqual(ship.cabinOfficers[1], 'lin_qingshan');
  assert.strictEqual(
    ship.cargoCap,
    SHIP_CLASSES.junk.cargoCap + 10,
    'Moving officer off cargo_hold must restore base +10 cargo',
  );

  // Verify ★2 promotion raises room synergy from 1.50x to 1.65x
  const bonBeforeStar = getCombinedCabinBonuses(ship.shipCabins, ship.cabinOfficers, ship.officerStars);
  assert.ok(
    Math.abs(bonBeforeStar.cannonDmgBonus - 0.12 * 1.5) < 0.001,
    `Expected ★1 gun_deck cannonDmgBonus 0.18, got ${bonBeforeStar.cannonDmgBonus}`,
  );
  ship.officerStars['lin_qingshan'] = 2;
  const bonStar2 = getCombinedCabinBonuses(ship.shipCabins, ship.cabinOfficers, ship.officerStars);
  assert.ok(
    Math.abs(bonStar2.cannonDmgBonus - 0.12 * 1.65) < 0.001,
    `Expected ★2 gun_deck cannonDmgBonus 0.198, got ${bonStar2.cannonDmgBonus}`,
  );

  // Verify serializeWorld includes cabinOfficers
  const snap = serializeWorld(world, []);
  const serialized = snap.ships.find((s) => s.id === ship.id);
  assert.ok(serialized, 'Serialized ship must exist');
  assert.deepStrictEqual(serialized.cabinOfficers, [null, 'lin_qingshan']);

  // Verify unassigning with null clears slot
  const clearRes = applyPortAction(world, ship, {
    action: 'assign_cabin_officer',
    cabinSlotIndex: 1,
    officerId: null,
  });
  assert.strictEqual(clearRes.ok, true);
  assert.deepStrictEqual(ship.cabinOfficers, [null, null]);
}

function testThreeKingdomsBoardingDuelAndSectMartialArt(): void {
  // 1) Verify all 7 SECT_DUEL_ARTS and deterministic martial profiles for all 60 officers
  assert.strictEqual(Object.keys(SECT_DUEL_ARTS).length, 7, 'Must define all 7 sect duel arts');
  for (const officer of OFFICER_LIST) {
    const profile = getOfficerMartialProfile(officer);
    assert.ok(
      profile.martialPower >= 38 && profile.martialPower <= 98,
      `Officer ${officer.id} martialPower (${profile.martialPower}) must be within 38..98`,
    );
    assert.ok(
      profile.duelArtName['zh-TW'] && profile.duelArtName['zh-CN'] && profile.duelArtName.en,
      `Officer ${officer.id} duelArtName must be trilingual`,
    );
  }

  const world = createWorld(0);
  world.ships.clear();
  world.seaEncounter = null;

  const openSea = findNearestWater(gridToWorldX(30), gridToWorldZ(15));

  // Attacker A: Legendary high-martial officer Li Qinglian (shushan_thunder) stationed in crew_quarters
  const champShip = createShip({
    id: 'p-duel-champion',
    name: 'SwordChampion',
    color: '#58d5ff',
    shipClass: 'brigantine',
    x: openSea.x,
    z: openSea.z,
    treasuryGold: 100,
    crew: ['veteran'],
    shipCabins: ['crew_quarters'],
    recruitedOfficers: ['li_qinglian'],
    cabinOfficers: ['li_qinglian'],
  });
  champShip.inSafeHarbor = false;
  world.ships.set(champShip.id, champShip);

  const pirateA = createShip({
    id: 'pirate-duel-a',
    name: 'BlacktideCorsairA',
    kind: 'pirate',
    shipClass: 'ironclad',
    color: '#2e343c',
    x: openSea.x + 80,
    z: openSea.z,
  });
  pirateA.inSafeHarbor = false;
  world.ships.set(pirateA.id, pirateA);

  // Attacker B (control): identical ship/cabin/crew, but NO officer stationed in crew_quarters
  const baseShip = createShip({
    id: 'p-duel-baseline',
    name: 'NoOfficerCaptain',
    color: '#236ea8',
    shipClass: 'brigantine',
    x: openSea.x + 600,
    z: openSea.z,
    treasuryGold: 100,
    crew: ['veteran'],
    shipCabins: ['crew_quarters'],
  });
  baseShip.inSafeHarbor = false;
  world.ships.set(baseShip.id, baseShip);

  const pirateB = createShip({
    id: 'pirate-duel-b',
    name: 'BlacktideCorsairB',
    kind: 'pirate',
    shipClass: 'ironclad',
    color: '#2e343c',
    x: openSea.x + 680,
    z: openSea.z,
  });
  pirateB.inSafeHarbor = false;
  world.ships.set(pirateB.id, pirateB);

  const hpABefore = pirateA.hp;
  const hpBBefore = pirateB.hp;

  assert.strictEqual(attemptBoarding(world, champShip), true, 'Champion boarding must succeed');
  assert.strictEqual(attemptBoarding(world, baseShip), true, 'Baseline boarding must succeed');

  const champDmg = hpABefore - pirateA.hp;
  const baseDmg = hpBBefore - pirateB.hp;
  assert.ok(
    champDmg > baseDmg + 40,
    `Champion Duel win boarding dmg (${champDmg}) must significantly exceed baseline dmg (${baseDmg})`,
  );

  // Verify Stage 1 Champion Duel + Stage 2 All-Out Melee WorldEvent fields
  const duelEvt = world.pendingEvents.find(
    (e) => e.type === 'boarding_clash' && e.shipId === champShip.id,
  );
  assert.ok(duelEvt, 'boarding_clash event must be emitted for champion ship');
  assert.strictEqual(duelEvt.duelResult, 'win', 'Legendary champion vs pirate (62) must win duel');
  assert.strictEqual(duelEvt.sectStyle, 'shushan_thunder', 'Li Qinglian must trigger shushan_thunder');
  assert.ok(
    duelEvt.duelTextI18n?.['zh-TW'].includes('武將單挑') &&
      duelEvt.duelTextI18n?.['zh-CN'].includes('武将单挑') &&
      duelEvt.duelTextI18n?.en.includes('Champion Duel'),
    'duelTextI18n must contain trilingual Champion Duel narrative',
  );
  assert.ok(
    duelEvt.textI18n?.['zh-TW'].includes('一擁而上') &&
      duelEvt.textI18n?.['zh-CN'].includes('一拥而上') &&
      duelEvt.textI18n?.en.includes('All-Out Melee'),
    'textI18n must contain trilingual Stage 2 All-Out Melee narrative',
  );
  assert.strictEqual(
    champShip.sectAffinity.shushan_thunder,
    3,
    'Winning a Champion Duel must grant +3 sectAffinity for the champion sectStyle',
  );

  // Verify Tiangong sect close-quarters bonus ignites burnTimer >= 4.0 on duel win
  const tiangongShip = createShip({
    id: 'p-duel-tiangong',
    name: 'TiangongArtificer',
    color: '#ff8b3d',
    shipClass: 'brigantine',
    x: openSea.x + 1200,
    z: openSea.z,
    shipCabins: ['gun_deck'],
    recruitedOfficers: ['gongshu_mo'],
    cabinOfficers: ['gongshu_mo'],
  });
  tiangongShip.inSafeHarbor = false;
  world.ships.set(tiangongShip.id, tiangongShip);

  const pirateC = createShip({
    id: 'pirate-duel-c',
    name: 'BurnTargetCorsair',
    kind: 'pirate',
    shipClass: 'ironclad',
    color: '#2e343c',
    x: openSea.x + 1280,
    z: openSea.z,
  });
  pirateC.inSafeHarbor = false;
  world.ships.set(pirateC.id, pirateC);

  assert.strictEqual(attemptBoarding(world, tiangongShip), true);
  assert.ok(
    pirateC.burnTimer >= 4.0,
    `Tiangong Champion Duel win must ignite target burnTimer >= 4.0 (got ${pirateC.burnTimer})`,
  );
}

function testWantedPirateLordsSpawnAndBountyClaim(): void {
  // 1) Verify all 4 Wanted Pirate Lords have trilingual metadata and open-water patrol coordinates
  assert.strictEqual(WANTED_BOUNTY_POOL.length, 4, 'Expected 4 Wanted Pirate Lords in WANTED_BOUNTY_POOL');
  for (const def of WANTED_BOUNTY_POOL) {
    assert.strictEqual(WANTED_BOUNTY_BY_ID[def.id], def, `WANTED_BOUNTY_BY_ID missing ${def.id}`);
    assert.ok(def.name['zh-TW'] && def.name['zh-CN'] && def.name.en, `Bounty ${def.id} trilingual name`);
    assert.ok(def.title['zh-TW'] && def.title['zh-CN'] && def.title.en, `Bounty ${def.id} trilingual title`);
    assert.ok(def.lore['zh-TW'] && def.lore['zh-CN'] && def.lore.en, `Bounty ${def.id} trilingual lore`);
    assert.strictEqual(
      isLandWorld(def.patrolX, def.patrolZ),
      false,
      `Wanted lord ${def.id} patrol (${def.patrolX}, ${def.patrolZ}) must be open water`,
    );
    for (const port of PORTS) {
      const dist = Math.hypot(def.patrolX - port.x, def.patrolZ - port.z);
      assert.ok(
        dist >= port.radius + 45,
        `Wanted lord ${def.id} patrol (${def.patrolX}, ${def.patrolZ}) too close to port ${port.id} (${dist.toFixed(1)})`,
      );
    }
  }

  // 2) Verify createWorld spawns 2 live Wanted Pirate Lords serialized in snapshot.wantedBounties
  const world = createWorld(0);
  const initSnap = serializeWorld(world, []);
  assert.strictEqual(
    initSnap.wantedBounties.length,
    2,
    `createWorld must spawn 2 active Wanted Pirate Lords (got ${initSnap.wantedBounties.length})`,
  );
  const bountyIds = new Set(initSnap.wantedBounties.map((b) => b.bountyId));
  assert.strictEqual(bountyIds.size, 2, 'The 2 spawned Wanted Pirate Lords must be distinct');

  const targetBounty = initSnap.wantedBounties[0];
  const targetShip = world.ships.get(targetBounty.shipId);
  assert.ok(targetShip, 'Serialized wanted bounty shipId must exist in world.ships');
  assert.strictEqual(targetShip.kind, 'pirate');
  assert.strictEqual(targetShip.wantedBountyId, targetBounty.bountyId);
  assert.strictEqual(targetShip.color, '#8f1d22');
  const serShip = initSnap.ships.find((s) => s.id === targetShip.id);
  assert.strictEqual(serShip?.wantedBountyId, targetBounty.bountyId);

  // 3) Sink a Wanted Lord with a human captain (specifically test a lord with Demon Cores)
  const borealDef = WANTED_BOUNTY_BY_ID.bounty_boreal_hansha;
  assert.ok(borealDef, 'bounty_boreal_hansha must exist');
  let lordShip = Array.from(world.ships.values()).find(
    (s) => s.alive && s.wantedBountyId === borealDef.id,
  );
  if (!lordShip) {
    // Replace one active lord with boreal_hansha so we test Demon Core + silver + affinity + free map
    world.ships.delete(targetShip.id);
    lordShip = spawnWantedPirateLord(world, borealDef) ?? undefined;
  }
  assert.ok(lordShip, 'Must have boreal_hansha active in world');
  lordShip.hp = 10;
  lordShip.inSafeHarbor = false;

  const hunter = createShip({
    id: 'p-bounty-hunter',
    name: 'BountyHunter',
    color: '#ffd25a',
    shipClass: 'brigantine',
    x: lordShip.x + 60,
    z: lordShip.z,
    treasuryGold: 100,
    notoriety: 50,
    demonCores: 0,
  });
  hunter.inSafeHarbor = false;
  hunter.activeTreasureMap = null;
  world.ships.set(hunter.id, hunter);

  let stateChanges = 0;
  const silverBefore = hunter.treasuryGold;
  const renownBefore = hunter.notoriety;
  const coresBefore = hunter.demonCores;
  const affBefore = hunter.kingdomAffinity[borealDef.kingdom];
  const repBefore = hunter.kingdomRep[borealDef.kingdom];

  assert.strictEqual(
    attemptBoarding(world, hunter, {
      onCaptainStateChanged: () => {
        stateChanges += 1;
      },
    }),
    true,
    'Boarding lethal blow on Wanted Pirate Lord must succeed',
  );

  // Boarding steals some silver + bounty awards borealDef.rewardSilver (620)
  assert.ok(
    hunter.treasuryGold >= silverBefore + borealDef.rewardSilver,
    `Expected treasuryGold >= ${silverBefore + borealDef.rewardSilver}, got ${hunter.treasuryGold}`,
  );
  // Standard pirate sink (+200) + bounty rewardNotoriety (+75)
  assert.ok(
    hunter.notoriety >= renownBefore + borealDef.rewardNotoriety,
    `Expected notoriety >= ${renownBefore + borealDef.rewardNotoriety}, got ${hunter.notoriety}`,
  );
  assert.strictEqual(
    hunter.demonCores,
    coresBefore + borealDef.rewardDemonCores,
    `Must award ${borealDef.rewardDemonCores} Demon Cores`,
  );
  assert.strictEqual(
    hunter.kingdomAffinity[borealDef.kingdom],
    affBefore + 20,
    `Must award +20 kingdomAffinity for ${borealDef.kingdom}`,
  );
  assert.ok(
    hunter.kingdomRep[borealDef.kingdom] >= repBefore + 15,
    `Must award at least +15 kingdomRep for ${borealDef.kingdom}`,
  );
  assert.ok(
    hunter.activeTreasureMap !== null,
    'Defeating a Wanted Pirate Lord with no active map must grant a free rolled ActiveTreasureMap',
  );
  assert.ok(stateChanges >= 1, 'onCaptainStateChanged must be invoked on bounty claim');

  const claimedEvt = world.pendingEvents.find(
    (e) => e.type === 'bounty_claimed' && e.shipId === hunter.id,
  );
  assert.ok(claimedEvt, 'Must emit bounty_claimed WorldEvent');
  assert.strictEqual(claimedEvt.amount, borealDef.rewardSilver);
  assert.ok(
    claimedEvt.textI18n?.['zh-TW'] && claimedEvt.textI18n?.['zh-CN'] && claimedEvt.textI18n?.en,
    'bounty_claimed event must include trilingual textI18n',
  );
  assert.strictEqual(
    world.wantedRespawnTimers.length,
    1,
    'Sinking a Wanted Lord must schedule a replacement timer',
  );
  assert.strictEqual(world.wantedRespawnTimers[0], WANTED_RESPAWN_DELAY_SEC);

  // 4) Advance 90s and verify replacement Wanted Pirate Lord spawns (back to 2 active)
  for (let i = 0; i < 910; i++) {
    stepSimulation(world, 0.1);
  }
  const afterSnap = serializeWorld(world, []);
  assert.strictEqual(
    afterSnap.wantedBounties.length,
    2,
    `After ${WANTED_RESPAWN_DELAY_SEC}s replacement timer, 2 Wanted Pirate Lords must be active again (got ${afterSnap.wantedBounties.length})`,
  );
}

function testBoardingEventIncludesDuelBannerMetadata(): void {
  const world = createWorld(0);
  world.ships.clear();
  world.seaEncounter = null;

  const onimaruDef = WANTED_BOUNTY_BY_ID.bounty_moon_onimaru;
  assert.ok(onimaruDef, 'bounty_moon_onimaru must exist');
  const lord = spawnWantedPirateLord(world, onimaruDef);
  assert.ok(lord, 'Must spawn bounty_moon_onimaru');
  lord.inSafeHarbor = false;

  const champShip = createShip({
    id: 'p-duel-meta',
    name: 'BannerTester',
    color: '#58d5ff',
    shipClass: 'brigantine',
    x: lord.x + 70,
    z: lord.z,
    crew: ['veteran'],
    shipCabins: ['crew_quarters'],
    recruitedOfficers: ['li_qinglian'],
    cabinOfficers: ['li_qinglian'],
  });
  champShip.inSafeHarbor = false;
  world.ships.set(champShip.id, champShip);

  assert.strictEqual(attemptBoarding(world, champShip), true, 'Boarding against Wanted Lord must succeed');

  const clashEvt = world.pendingEvents.find(
    (e) => e.type === 'boarding_clash' && e.shipId === champShip.id,
  );
  assert.ok(clashEvt, 'boarding_clash event must be emitted');

  const liDef = OFFICER_DEFS.li_qinglian;
  const liProfile = getOfficerMartialProfile(liDef);
  assert.deepStrictEqual(clashEvt.duelChampName, liDef.name, 'duelChampName must match champion officer name');
  assert.strictEqual(clashEvt.duelChampIcon, liDef.icon, 'duelChampIcon must match champion officer icon');
  assert.strictEqual(
    clashEvt.duelChampMartial,
    liProfile.martialPower,
    'duelChampMartial must match effective champion martial power',
  );
  assert.strictEqual(clashEvt.duelEnemyName, lord.name, 'duelEnemyName must match target ship name');
  assert.strictEqual(
    clashEvt.duelEnemyMartial,
    onimaruDef.martialPower,
    `duelEnemyMartial must use Wanted Lord martialPower (${onimaruDef.martialPower})`,
  );
  assert.deepStrictEqual(
    clashEvt.duelArtName,
    liProfile.duelArtName,
    'duelArtName must match champion sect duel art name',
  );
  assert.ok(
    typeof clashEvt.meleeDamage === 'number' && clashEvt.meleeDamage > 0,
    `meleeDamage must be a positive number (got ${clashEvt.meleeDamage})`,
  );
}

function testThreeEscortArmadaAndNewEscortPerks(): void {
  assert.strictEqual(MAX_ESCORTS, 3, 'MAX_ESCORTS must be 3 for 4-Ship Armada');
  assert.strictEqual(ESCORT_LIST.length, 5, 'ESCORT_LIST must contain all 5 escort ship classes');

  const jinding = PORT_BY_ID.jinding;
  assert.ok(jinding, 'jinding port must exist');

  const world = createWorld(0);
  world.ships.clear();
  world.seaEncounter = null;

  const armada = createShip({
    id: 'p-armada-4ship',
    name: 'FourShipAdmiral',
    color: '#c9962a',
    shipClass: 'sloop',
    x: jinding.x + 100,
    z: jinding.z,
    treasuryGold: 5000,
  });
  world.ships.set(armada.id, armada);
  stepSimulation(world, 0.05);
  assert.strictEqual(armada.dockedPortId, 'jinding');

  const baseCap = armada.cargoCap;
  const baseMaxHp = armada.maxHp;

  // 1) Hire 3 distinct escorts: fast_clipper (+8% speed, +10 hold), iron_bastion (+60 HP, -8% dmg, +8 hold), trade_escort (+16 hold)
  const res1 = applyPortAction(world, armada, { action: 'buy_escort', escortKind: 'fast_clipper' });
  assert.strictEqual(res1.ok, true, `buy_escort fast_clipper failed: ${res1.error}`);
  const res2 = applyPortAction(world, armada, { action: 'buy_escort', escortKind: 'iron_bastion' });
  assert.strictEqual(res2.ok, true, `buy_escort iron_bastion failed: ${res2.error}`);
  const res3 = applyPortAction(world, armada, { action: 'buy_escort', escortKind: 'trade_escort' });
  assert.strictEqual(res3.ok, true, `buy_escort trade_escort failed: ${res3.error}`);

  assert.deepStrictEqual(armada.escorts, ['fast_clipper', 'iron_bastion', 'trade_escort']);

  // 2) 4th escort must be rejected (MAX_ESCORTS = 3)
  const res4 = applyPortAction(world, armada, { action: 'buy_escort', escortKind: 'war_escort' });
  assert.strictEqual(res4.ok, false, '4th escort hire must fail when MAX_ESCORTS is 3');
  assert.strictEqual(armada.escorts.length, 3);

  // 3) Verify stacked bonuses via helper & ship fields
  const bonuses = getCombinedEscortBonuses(armada.escorts);
  assert.ok(Math.abs(bonuses.speedBonus - 0.08) < 1e-6, `Expected +0.08 speedBonus, got ${bonuses.speedBonus}`);
  assert.strictEqual(bonuses.maxHpBonus, 60, `Expected +60 maxHpBonus, got ${bonuses.maxHpBonus}`);
  assert.ok(Math.abs(bonuses.dmgReduction - 0.08) < 1e-6, `Expected +0.08 dmgReduction, got ${bonuses.dmgReduction}`);
  assert.strictEqual(bonuses.cargoBonus, 34, `Expected +34 cargoBonus, got ${bonuses.cargoBonus}`);

  assert.strictEqual(armada.cargoCap, baseCap + 34, 'Armada cargoCap must increase by +34');
  assert.strictEqual(armada.maxHp, baseMaxHp + 60, 'Armada maxHp must increase by +60 from iron_bastion');
  assert.strictEqual(armada.hp, baseMaxHp + 60, 'Armada hp must heal the +60 maxHp delta on hire');

  // 4) Verify serializeWorld preserves all 3 escorts
  const snap = serializeWorld(world, []);
  const serializedArmada = snap.ships.find((s) => s.id === armada.id);
  assert.deepStrictEqual(
    serializedArmada?.escorts,
    ['fast_clipper', 'iron_bastion', 'trade_escort'],
    'serializeWorld must include all 3 escorts',
  );

  // 5) Verify +8% fleet speed at sea vs identical plain sloop
  const openSea = findNearestWater(gridToWorldX(30), gridToWorldZ(15));
  const plainSloop = createShip({
    id: 'p-armada-plain',
    name: 'PlainSloop',
    color: '#236ea8',
    shipClass: 'sloop',
    x: openSea.x,
    z: openSea.z,
    heading: 0,
  });
  armada.x = openSea.x + 120;
  armada.z = openSea.z;
  armada.heading = 0;
  armada.inSafeHarbor = false;
  armada.dockedPortId = null;
  plainSloop.sailLevel = 2;
  armada.sailLevel = 2;
  world.ships.set(plainSloop.id, plainSloop);

  for (let i = 0; i < 40; i++) {
    stepSimulation(world, 0.05);
  }
  const speedRatio = armada.speed / plainSloop.speed;
  assert.ok(
    Math.abs(speedRatio - 1.08) < 0.02,
    `fast_clipper armada speed ratio (${speedRatio.toFixed(3)}) must be ~1.08 (+8% speed)`,
  );

  // 6) Verify -8% incoming damage from iron_bastion vs plain sloop
  world.projectiles = [];
  plainSloop.hp = plainSloop.maxHp;
  armada.hp = armada.maxHp;
  const rawHit = 100;
  world.projectiles.push(
    {
      id: world.nextProjectileId++,
      ownerId: 'pirate-tester',
      x: plainSloop.x,
      y: 2,
      z: plainSloop.z,
      vx: 0,
      vy: 0,
      vz: 0,
      damage: rawHit,
      life: 1,
    },
    {
      id: world.nextProjectileId++,
      ownerId: 'pirate-tester',
      x: armada.x,
      y: 2,
      z: armada.z,
      vx: 0,
      vy: 0,
      vz: 0,
      damage: rawHit,
      life: 1,
    },
  );
  stepSimulation(world, 0.05);
  const plainDmgTaken = plainSloop.maxHp - plainSloop.hp;
  const armadaDmgTaken = armada.maxHp - armada.hp;
  assert.ok(
    armadaDmgTaken < plainDmgTaken,
    `iron_bastion must reduce incoming damage (armada=${armadaDmgTaken} vs plain=${plainDmgTaken})`,
  );
  assert.strictEqual(
    armadaDmgTaken,
    Math.round(rawHit * (1 - (0.04 + 0.08))), // sloop base 0.04 + iron_bastion 0.08 = 0.12 -> 88
    `Expected armada damage taken to be 88 (got ${armadaDmgTaken})`,
  );
}

function testFireFrigateEscortAutoFiresIncendiaryVolley(): void {
  const world = createWorld(0);
  world.ships.clear();
  world.projectiles = [];
  world.seaEncounter = null;

  const openSea = findNearestWater(gridToWorldX(30), gridToWorldZ(15));
  const player = createShip({
    id: 'p-fire-frigate',
    name: 'ChunyuCaptain',
    color: '#ff6b35',
    x: openSea.x,
    z: openSea.z,
    heading: 0,
    escorts: ['fire_frigate'],
  });
  player.escortCooldowns = [0];
  assert.strictEqual(player.inSafeHarbor, false, 'Player must be outside safe harbor');

  // Place enemy pirate at 200m (inside fire_frigate 280m range, beyond legacy 165m range)
  const piratePos = findNearestWater(openSea.x + 200, openSea.z);
  const pirate = createShip({
    id: 'pirate-fire-target',
    name: 'BurnTargetRaider',
    kind: 'pirate',
    color: '#2e343c',
    x: piratePos.x,
    z: piratePos.z,
    heading: Math.PI,
  });
  pirate.inSafeHarbor = false;
  pirate.sailLevel = 0;

  world.ships.set(player.id, player);
  world.ships.set(pirate.id, pirate);

  // First tick triggers fire_frigate auto-broadside
  stepSimulation(world, 0.1);
  const fireProj = world.projectiles.find(
    (p) =>
      p.ownerId === player.id &&
      p.ammoType === 'fire' &&
      p.damage === ESCORT_DEFS.fire_frigate.cannonDmg,
  );
  assert.ok(
    fireProj,
    'fire_frigate must auto-fire a projectile tagged with ammoType === "fire" at 200m range',
  );

  // Advance simulation until the incendiary projectile impacts the pirate
  let ignited = false;
  for (let i = 0; i < 40; i++) {
    pirate.sailLevel = 0;
    pirate.speed = 0;
    stepSimulation(world, 0.08);
    if (pirate.burnTimer > 0) {
      ignited = true;
      break;
    }
  }
  assert.strictEqual(ignited, true, 'fire_frigate incendiary volley must ignite burnTimer > 0 on hit');
  assert.ok(
    pirate.burnTimer >= (ESCORT_DEFS.fire_frigate.inflictsBurnSec ?? 3.5),
    `Expected pirate.burnTimer (${pirate.burnTimer.toFixed(2)}) >= ${ESCORT_DEFS.fire_frigate.inflictsBurnSec}`,
  );
}

function testTradeRouteDispatchOfficerBonusAndLimits(): void {
  assert.strictEqual(MAX_ACTIVE_TRADE_ROUTES, 2, 'MAX_ACTIVE_TRADE_ROUTES must be 2');
  assert.strictEqual(TRADE_ROUTES.length, 4, 'Expected 4 canonical Fantatopia trade routes');
  for (const r of TRADE_ROUTES) {
    assert.ok(TRADE_ROUTE_BY_ID[r.id], `TRADE_ROUTE_BY_ID must index ${r.id}`);
    assert.ok(r.name['zh-TW'] && r.name['zh-CN'] && r.name.en, `Route ${r.id} needs trilingual name`);
    assert.ok(r.desc['zh-TW'] && r.desc['zh-CN'] && r.desc.en, `Route ${r.id} needs trilingual desc`);
  }

  const jinding = PORT_BY_ID.jinding;
  assert.ok(jinding, 'jinding port must exist');

  const world = createWorld(0);
  world.ships.clear();

  // Pick a trade-oriented officer to verify tradeSellBonus + star scaling
  const tradeOfficer =
    OFFICER_LIST.find((o) => (o.tradeSellBonus ?? 0) > 0) ?? OFFICER_LIST[0];
  assert.ok(tradeOfficer, 'Expected at least one officer in OFFICER_LIST');

  // 1) Fails when not docked at a port
  const openSea = findNearestWater(gridToWorldX(30), gridToWorldZ(15));
  const seaShip = createShip({
    id: 'p-convoy-sea',
    name: 'OpenSeaTrader',
    color: '#c9962a',
    x: openSea.x,
    z: openSea.z,
    treasuryGold: 1000,
  });
  world.ships.set(seaShip.id, seaShip);
  const notDocked = applyPortAction(world, seaShip, {
    action: 'dispatch_trade_route',
    routeId: 'route_silk_jinding',
  });
  assert.strictEqual(notDocked.ok, false, 'dispatch_trade_route must fail when not docked');

  // 2) Docked at Jinding with recruited officer at ★2 and port investments at jinding (Lv.2) & qingzhou (Lv.1)
  const dockWater = findNearestWater(jinding.x + 100, jinding.z);
  const ship = createShip({
    id: 'p-convoy-dock',
    name: 'SilkGuildMaster',
    color: '#236ea8',
    x: dockWater.x,
    z: dockWater.z,
    treasuryGold: 1000,
    recruitedOfficers: [tradeOfficer.id],
    officerStars: { [tradeOfficer.id]: 2 },
    portInvestments: { jinding: 2, qingzhou: 1 },
  });
  world.ships.set(ship.id, ship);

  const silkRoute = TRADE_ROUTE_BY_ID['route_silk_jinding']!;
  const noOfficerExpected = computeTradeRouteExpectedSilver(silkRoute, ship, null);
  const withOfficerExpected = computeTradeRouteExpectedSilver(silkRoute, ship, tradeOfficer.id);
  // Base 165 * (1 + (2+1)*0.03 = 1.09) = Math.round(179.85) = 180
  assert.strictEqual(
    noOfficerExpected,
    Math.round(silkRoute.baseRewardSilver * (1 + 3 * 0.03)),
    'Expected port investments (+3% per level at from/to) to scale expectedSilver',
  );
  // With ★2 officer: +0.15 + tradeSellBonus + (2-1)*0.10 + 0.09
  const expectedMult = 1 + 0.15 + (tradeOfficer.tradeSellBonus ?? 0) + 0.1 + 3 * 0.03;
  assert.strictEqual(
    withOfficerExpected,
    Math.round(silkRoute.baseRewardSilver * expectedMult),
    'Expected Officer + star rank + port investment multiplier to scale expectedSilver',
  );
  assert.ok(
    withOfficerExpected > noOfficerExpected,
    'Assigning an officer must increase convoy expectedSilver',
  );

  // Dispatch first route with officer
  const res1 = applyPortAction(world, ship, {
    action: 'dispatch_trade_route',
    routeId: silkRoute.id,
    officerId: tradeOfficer.id,
  });
  assert.strictEqual(res1.ok, true, `First dispatch failed: ${res1.error}`);
  assert.ok(res1.messageI18n?.['zh-TW'] && res1.messageI18n?.['zh-CN'] && res1.messageI18n?.en);
  assert.strictEqual(ship.treasuryGold, 1000 - silkRoute.costSilver);
  assert.strictEqual(ship.activeTradeRoutes.length, 1);
  assert.strictEqual(ship.activeTradeRoutes[0].routeId, silkRoute.id);
  assert.strictEqual(ship.activeTradeRoutes[0].officerId, tradeOfficer.id);
  assert.strictEqual(ship.activeTradeRoutes[0].expectedSilver, withOfficerExpected);

  // Duplicate route guard
  const dupRes = applyPortAction(world, ship, {
    action: 'dispatch_trade_route',
    routeId: silkRoute.id,
  });
  assert.strictEqual(dupRes.ok, false, 'Duplicate active trade route must be rejected');

  // Same officer already dispatched guard
  const busyOffRes = applyPortAction(world, ship, {
    action: 'dispatch_trade_route',
    routeId: 'route_sakura_moon',
    officerId: tradeOfficer.id,
  });
  assert.strictEqual(busyOffRes.ok, false, 'Officer already on a convoy must be rejected');

  // Dispatch second route without officer
  const sakuraRoute = TRADE_ROUTE_BY_ID['route_sakura_moon']!;
  const res2 = applyPortAction(world, ship, {
    action: 'dispatch_trade_route',
    routeId: sakuraRoute.id,
  });
  assert.strictEqual(res2.ok, true, `Second dispatch failed: ${res2.error}`);
  assert.strictEqual(ship.activeTradeRoutes.length, 2);
  assert.strictEqual(ship.treasuryGold, 1000 - silkRoute.costSilver - sakuraRoute.costSilver);

  // Max 2 active routes limit
  const res3 = applyPortAction(world, ship, {
    action: 'dispatch_trade_route',
    routeId: 'route_jade_spring',
  });
  assert.strictEqual(res3.ok, false, 'Dispatching a 3rd convoy must fail (max 2 active)');

  // Serialization check
  ship.activeTradeRoutes[0].remainingSec = 42.36;
  const snap = serializeWorld(world, []);
  const sShip = snap.ships.find((s) => s.id === ship.id);
  assert.ok(sShip, 'Serialized ship must exist');
  assert.strictEqual(sShip.activeTradeRoutes.length, 2);
  assert.strictEqual(sShip.activeTradeRoutes[0].routeId, silkRoute.id);
  assert.strictEqual(sShip.activeTradeRoutes[0].remainingSec, 42.4);
  assert.strictEqual(sShip.activeTradeRoutes[0].expectedSilver, withOfficerExpected);
  assert.strictEqual(sShip.convoysCompleted, 0);
}

function testTradeRouteCompletionPayoutAndEvent(): void {
  const jinding = PORT_BY_ID.jinding;
  assert.ok(jinding, 'jinding port must exist');
  const borealRoute = TRADE_ROUTE_BY_ID['route_boreal_iron']!;
  assert.ok(borealRoute, 'route_boreal_iron must exist');
  assert.strictEqual(borealRoute.rewardDemonCores, 1);

  const world = createWorld(0);
  world.ships.clear();
  world.seaEncounter = null;

  const dockWater = findNearestWater(jinding.x + 100, jinding.z);
  const ship = createShip({
    id: 'p-convoy-boreal',
    name: 'BorealVoyager',
    color: '#248a6b',
    x: dockWater.x,
    z: dockWater.z,
    treasuryGold: 500,
    notoriety: 20,
    demonCores: 0,
  });
  world.ships.set(ship.id, ship);

  let stateChanges = 0;
  const dispatchRes = applyPortAction(
    world,
    ship,
    { action: 'dispatch_trade_route', routeId: borealRoute.id },
    { onCaptainStateChanged: () => { stateChanges += 1; } },
  );
  assert.strictEqual(dispatchRes.ok, true, `Boreal dispatch failed: ${dispatchRes.error}`);
  assert.strictEqual(ship.treasuryGold, 500 - borealRoute.costSilver);
  assert.strictEqual(ship.activeTradeRoutes.length, 1);
  const expectedSilver = ship.activeTradeRoutes[0].expectedSilver;
  assert.strictEqual(expectedSilver, borealRoute.baseRewardSilver);
  assert.strictEqual(stateChanges, 1);

  // Step simulation past durationSec (180s)
  let completedEvent: ReturnType<typeof stepSimulation>[number] | undefined;
  const dt = 0.05;
  const maxSteps = Math.ceil((borealRoute.durationSec + 2) / dt);
  for (let i = 0; i < maxSteps; i++) {
    const events = stepSimulation(world, dt, {
      onCaptainStateChanged: () => { stateChanges += 1; },
    });
    const found = events.find(
      (e) => e.type === 'trade_route_complete' && e.shipId === ship.id,
    );
    if (found) {
      completedEvent = found;
      break;
    }
  }

  assert.ok(completedEvent, 'Expected a trade_route_complete event upon convoy completion');
  assert.strictEqual(completedEvent.amount, expectedSilver);
  assert.ok(
    completedEvent.textI18n?.['zh-TW'] &&
      completedEvent.textI18n?.['zh-CN'] &&
      completedEvent.textI18n?.en,
    'trade_route_complete event must carry trilingual textI18n',
  );
  assert.strictEqual(ship.activeTradeRoutes.length, 0, 'Completed route slot must be cleared');
  assert.strictEqual(ship.convoysCompleted, 1, 'convoysCompleted must increment to 1');
  assert.strictEqual(
    ship.treasuryGold,
    500 - borealRoute.costSilver + expectedSilver,
    'Treasury must receive expectedSilver payout',
  );
  assert.strictEqual(
    ship.notoriety,
    20 + borealRoute.rewardNotoriety,
    'Notoriety must increase by route.rewardNotoriety',
  );
  assert.strictEqual(
    ship.portAffinity[borealRoute.fromPortId],
    borealRoute.rewardAffinity,
    'Origin port affinity must increase by route.rewardAffinity',
  );
  assert.strictEqual(
    ship.kingdomAffinity[borealRoute.kingdom],
    borealRoute.rewardAffinity,
    'Kingdom affinity must increase by route.rewardAffinity',
  );
  assert.strictEqual(
    ship.demonCores,
    1,
    'Boreal route completion must award +1 Demon Core',
  );
  assert.ok(stateChanges >= 2, 'onCaptainStateChanged must fire on completion');
}

function testCaptainTitleClaimAndRewardPayout(): void {
  assert.strictEqual(CAPTAIN_TITLES.length, 12, 'Expected exactly 12 Fantatopia Milestone Titles');
  assert.strictEqual(
    Object.keys(CAPTAIN_TITLE_BY_ID).length,
    12,
    'CAPTAIN_TITLE_BY_ID must map all 12 titles',
  );
  for (const t of CAPTAIN_TITLES) {
    assert.ok(t.icon && t.name['zh-TW'] && t.name['zh-CN'] && t.name.en, `Title ${t.id} missing name`);
    assert.ok(t.desc['zh-TW'] && t.desc['zh-CN'] && t.desc.en, `Title ${t.id} missing desc`);
  }

  const jinding = PORT_BY_ID.jinding;
  assert.ok(jinding, 'jinding port must exist');
  const world = createWorld(0);
  world.ships.clear();

  const dockWater = findNearestWater(jinding.x + 100, jinding.z);
  const ship = createShip({
    id: 'p-title-claim',
    name: 'LegendStarter',
    color: '#c9962a',
    x: dockWater.x,
    z: dockWater.z,
    treasuryGold: 200,
    notoriety: 5,
  });
  world.ships.set(ship.id, ship);

  // Starter title_first_sail is immediately unlocked (1/1)
  const firstDef = CAPTAIN_TITLE_BY_ID['title_first_sail']!;
  const firstStatus = checkTitleUnlocked(ship, firstDef);
  assert.strictEqual(firstStatus.unlocked, true, 'title_first_sail should be unlocked at start');
  assert.strictEqual(firstStatus.current, 1);
  assert.strictEqual(firstStatus.target, 1);

  let stateChanges = 0;
  const claimFirst = applyPortAction(
    world,
    ship,
    { action: 'claim_title', titleId: 'title_first_sail' },
    { onCaptainStateChanged: () => { stateChanges += 1; } },
  );
  assert.strictEqual(claimFirst.ok, true, `claim_title title_first_sail failed: ${claimFirst.error}`);
  assert.ok(claimFirst.messageI18n?.['zh-TW'] && claimFirst.messageI18n?.['zh-CN'] && claimFirst.messageI18n?.en);
  assert.strictEqual(ship.treasuryGold, 200 + 60, 'title_first_sail must award +60 silver');
  assert.strictEqual(ship.notoriety, 5 + 10, 'title_first_sail must award +10 renown');
  assert.deepStrictEqual(ship.claimedTitles, ['title_first_sail']);
  assert.strictEqual(ship.activeTitleId, 'title_first_sail', 'First claimed title must auto-equip');
  assert.strictEqual(stateChanges, 1);

  // Duplicate claim must fail
  const dupRes = applyPortAction(world, ship, { action: 'claim_title', titleId: 'title_first_sail' });
  assert.strictEqual(dupRes.ok, false, 'Duplicate claim of title_first_sail must be rejected');

  // Locked title_armada must fail until 3 escorts are commissioned
  const armadaDef = CAPTAIN_TITLE_BY_ID['title_armada']!;
  assert.strictEqual(checkTitleUnlocked(ship, armadaDef).unlocked, false);
  const lockedRes = applyPortAction(world, ship, { action: 'claim_title', titleId: 'title_armada' });
  assert.strictEqual(lockedRes.ok, false, 'Locked title_armada must fail before 3 escorts');

  // Commission 3 escorts -> title_armada unlocks & pays out +240 silver, +40 renown
  ship.treasuryGold = 2000;
  for (let i = 0; i < 3; i++) {
    const buyEscort = applyPortAction(world, ship, {
      action: 'buy_escort',
      escortKind: 'trade_escort',
    });
    assert.strictEqual(buyEscort.ok, true, `buy_escort #${i + 1} failed: ${buyEscort.error}`);
  }
  assert.strictEqual(ship.escorts.length, 3);
  const armadaStatus = checkTitleUnlocked(ship, armadaDef);
  assert.strictEqual(armadaStatus.unlocked, true);
  assert.strictEqual(armadaStatus.current, 3);

  const goldBeforeArmada = ship.treasuryGold;
  const renownBeforeArmada = ship.notoriety;
  const claimArmada = applyPortAction(world, ship, {
    action: 'claim_title',
    titleId: 'title_armada',
  });
  assert.strictEqual(claimArmada.ok, true, `claim_title title_armada failed: ${claimArmada.error}`);
  assert.strictEqual(ship.treasuryGold, goldBeforeArmada + 240);
  assert.strictEqual(ship.notoriety, renownBeforeArmada + 40);
  assert.deepStrictEqual(ship.claimedTitles, ['title_first_sail', 'title_armada']);
  assert.strictEqual(
    ship.activeTitleId,
    'title_first_sail',
    'Claiming a second title must not overwrite an already-equipped activeTitleId',
  );

  // Serialization check
  const snap = serializeWorld(world, []);
  const sShip = snap.ships.find((s) => s.id === ship.id);
  assert.ok(sShip, 'Serialized ship must exist');
  assert.deepStrictEqual(sShip.claimedTitles, ['title_first_sail', 'title_armada']);
  assert.strictEqual(sShip.activeTitleId, 'title_first_sail');
}

function testCaptainTitleEquipAndSovereignUnlock(): void {
  const jinding = PORT_BY_ID.jinding;
  assert.ok(jinding, 'jinding port must exist');
  const world = createWorld(0);
  world.ships.clear();

  const dockWater = findNearestWater(jinding.x + 100, jinding.z);
  const ship = createShip({
    id: 'p-title-sovereign',
    name: 'MyriadSovereign',
    color: '#7d4996',
    x: dockWater.x,
    z: dockWater.z,
    treasuryGold: 1500,
    notoriety: 200,
    shipsSunk: 6,
    treasuresFound: 2,
    demonCores: 3,
    portInvestments: { jinding: 5 },
    sectAffinity: { wealth_aura: 90 },
  });
  world.ships.set(ship.id, ship);

  // Cannot equip an unclaimed title
  const badEquip = applyPortAction(world, ship, {
    action: 'equip_title',
    titleId: 'title_tycoon',
  });
  assert.strictEqual(badEquip.ok, false, 'Equipping an unclaimed title must fail');

  // Sovereign is locked before 6 other titles are claimed
  const sovDef = CAPTAIN_TITLE_BY_ID['title_sovereign']!;
  assert.strictEqual(checkTitleUnlocked(ship, sovDef).unlocked, false);
  const lockedSov = applyPortAction(world, ship, {
    action: 'claim_title',
    titleId: 'title_sovereign',
  });
  assert.strictEqual(lockedSov.ok, false, 'title_sovereign must fail before 6 titles are claimed');

  // Claim 6 distinct titles
  const sixTitles = [
    'title_first_sail',
    'title_tycoon',
    'title_patron',
    'title_treasure_hunter',
    'title_warlord',
    'title_sect_elder',
  ];
  for (const tid of sixTitles) {
    const res = applyPortAction(world, ship, { action: 'claim_title', titleId: tid });
    assert.strictEqual(res.ok, true, `Failed to claim ${tid}: ${res.error}`);
  }
  assert.strictEqual(ship.claimedTitles.length, 6);
  assert.strictEqual(ship.activeTitleId, 'title_first_sail');

  // Equip a different claimed title -> updates activeTitleId
  let stateChanges = 0;
  const equipRes = applyPortAction(
    world,
    ship,
    { action: 'equip_title', titleId: 'title_warlord' },
    { onCaptainStateChanged: () => { stateChanges += 1; } },
  );
  assert.strictEqual(equipRes.ok, true, `equip_title title_warlord failed: ${equipRes.error}`);
  assert.ok(equipRes.messageI18n?.['zh-TW'] && equipRes.messageI18n?.['zh-CN'] && equipRes.messageI18n?.en);
  assert.strictEqual(ship.activeTitleId, 'title_warlord');
  assert.strictEqual(stateChanges, 1);

  // Unequip title (titleId: null)
  const unequipRes = applyPortAction(
    world,
    ship,
    { action: 'equip_title', titleId: null },
    { onCaptainStateChanged: () => { stateChanges += 1; } },
  );
  assert.strictEqual(unequipRes.ok, true, `equip_title null failed: ${unequipRes.error}`);
  assert.strictEqual(ship.activeTitleId, null);
  assert.strictEqual(stateChanges, 2);

  // Now title_sovereign is unlocked (6/6)! Claiming it awards +500 silver, +80 renown, +1 Demon Core and auto-equips since activeTitleId is null
  const sovStatus = checkTitleUnlocked(ship, sovDef);
  assert.strictEqual(sovStatus.unlocked, true);
  assert.strictEqual(sovStatus.current, 6);
  assert.strictEqual(sovStatus.target, 6);

  const goldBefore = ship.treasuryGold;
  const renownBefore = ship.notoriety;
  const coresBefore = ship.demonCores;
  const claimSov = applyPortAction(world, ship, {
    action: 'claim_title',
    titleId: 'title_sovereign',
  });
  assert.strictEqual(claimSov.ok, true, `claim_title title_sovereign failed: ${claimSov.error}`);
  assert.strictEqual(ship.treasuryGold, goldBefore + 500, 'title_sovereign must award +500 silver');
  assert.strictEqual(ship.notoriety, renownBefore + 80, 'title_sovereign must award +80 renown');
  assert.strictEqual(ship.demonCores, coresBefore + 1, 'title_sovereign must award +1 Demon Core');
  assert.strictEqual(ship.activeTitleId, 'title_sovereign', 'Auto-equips title_sovereign when unequipped');
  assert.ok(ship.claimedTitles.includes('title_sovereign'));
}

// Test #59: Phase 31 Fleet Supplies drain, depleted speed penalty, and port resupply (paid & Lv5 free)
function testFleetSuppliesDrainBuffsAndResupply(): void {
  const world = createWorld(0);
  world.ships.clear();
  world.weather = 'clear';
  world.weatherTimer = 999;

  // Open-sea water spot well outside any safe harbor
  const seaPos = findNearestWater(gridToWorldX(30), gridToWorldZ(25));
  const shipFull = createShip({
    id: 'p-sup-full',
    name: 'Supply Full',
    color: '#c83e32',
    x: seaPos.x,
    z: seaPos.z,
    heading: 0,
    treasuryGold: 500,
  });
  const shipEmpty = createShip({
    id: 'p-sup-empty',
    name: 'Supply Empty',
    color: '#236ea8',
    x: seaPos.x + 80,
    z: seaPos.z,
    heading: 0,
    supplies: 0,
  });

  const expectedSkiffMax = Math.round(100 + SHIP_CLASSES.skiff.cargoCap * 0.25);
  assert.strictEqual(getShipMaxSupplies(shipFull), expectedSkiffMax, 'Skiff maxSupplies matches formula');
  assert.strictEqual(shipFull.supplies, expectedSkiffMax);
  assert.strictEqual(shipEmpty.supplies, 0);

  world.ships.set(shipFull.id, shipFull);
  world.ships.set(shipEmpty.id, shipEmpty);

  shipFull.sailLevel = 2;
  shipEmpty.sailLevel = 2;
  shipFull.inSafeHarbor = false;
  shipEmpty.inSafeHarbor = false;

  for (let i = 0; i < 60; i++) {
    stepSimulation(world, 0.1);
  }

  assert.ok(
    shipFull.supplies < expectedSkiffMax && shipFull.supplies > expectedSkiffMax - 5,
    `Expected gentle open-sea supply drain (~1.68 over 6s), got ${shipFull.supplies}`,
  );
  assert.ok(
    shipFull.speed > shipEmpty.speed * 1.2,
    `Well-provisioned ship (${shipFull.speed}) must sail significantly faster than depleted ship (${shipEmpty.speed})`,
  );

  // Move shipFull to 金鼎港 harbor to test paid resupply_fleet
  const jinding = PORT_BY_ID['jinding'];
  shipFull.x = jinding.x + jinding.radius + 15;
  shipFull.z = jinding.z;
  shipFull.supplies = 50;
  const expectedCost = Math.max(5, Math.ceil((expectedSkiffMax - 50) / 3));
  const goldBefore = shipFull.treasuryGold;
  const resPaid = applyPortAction(world, shipFull, { action: 'resupply_fleet' });
  assert.strictEqual(resPaid.ok, true, `resupply_fleet failed: ${resPaid.error}`);
  assert.strictEqual(shipFull.supplies, shipFull.maxSupplies, 'Supplies must be restored to max');
  assert.strictEqual(
    shipFull.treasuryGold,
    goldBefore - expectedCost,
    `Paid resupply must deduct ${expectedCost} silver`,
  );

  // Already full should fail gracefully
  const resFull = applyPortAction(world, shipFull, { action: 'resupply_fleet' });
  assert.strictEqual(resFull.ok, false, 'resupply_fleet when already full should return ok=false');

  // Lv 5 port investment grants FREE resupply
  shipFull.portInvestments[jinding.id] = 5;
  shipFull.supplies = 40;
  const goldBeforeFree = shipFull.treasuryGold;
  const resFree = applyPortAction(world, shipFull, { action: 'resupply_fleet' });
  assert.strictEqual(resFree.ok, true, `Lv5 free resupply_fleet failed: ${resFree.error}`);
  assert.strictEqual(shipFull.supplies, shipFull.maxSupplies);
  assert.strictEqual(shipFull.treasuryGold, goldBeforeFree, 'Lv5 port investment must grant free resupply');
}

// Test #60: Phase 31 Open-Sea Foraging (triggerGatherSupplies) + Cooldown + Monsoon Weather Bonus
function testOpenSeaGatherSuppliesAndWeatherBonus(): void {
  const world = createWorld(0);
  world.ships.clear();
  world.weather = 'clear';

  const seaPos = findNearestWater(gridToWorldX(30), gridToWorldZ(25));
  const ship = createShip({
    id: 'p-forage',
    name: 'Forager',
    color: '#248a6b',
    x: seaPos.x,
    z: seaPos.z,
    supplies: 30,
  });
  world.ships.set(ship.id, ship);

  // Clear weather -> +25
  const r1 = triggerGatherSupplies(world, ship.id);
  assert.strictEqual(r1.ok, true);
  assert.strictEqual(r1.gained, 25);
  assert.strictEqual(ship.supplies, 55);
  assert.strictEqual(ship.supplyGatherCooldown, SUPPLY_GATHER_COOLDOWN);
  assert.ok(
    world.pendingEvents.some((e) => e.type === 'supplies_gathered' && e.amount === 25),
    'Expected supplies_gathered event with amount 25',
  );

  // Cooldown enforcement
  const rCd = triggerGatherSupplies(world, ship.id);
  assert.strictEqual(rCd.ok, false, 'Foraging must fail while on cooldown');

  // Monsoon weather after cooldown -> +40
  ship.supplyGatherCooldown = 0;
  world.pendingEvents = [];
  world.weather = 'monsoon';
  const r2 = triggerGatherSupplies(world, ship.id);
  assert.strictEqual(r2.ok, true);
  assert.strictEqual(r2.gained, 40);
  assert.strictEqual(ship.supplies, 95);
  assert.ok(
    world.pendingEvents.some((e) => e.type === 'supplies_gathered' && e.amount === 40),
    'Expected supplies_gathered event with amount 40 in monsoon weather',
  );
}

// Test #61: Phase 32 Four-Kingdom Maritime Bank deposit, withdraw, validation, and 60s interest
function testMaritimeBankDepositWithdrawAndInterest(): void {
  const world = createWorld(0);
  world.ships.clear();

  const jinding = PORT_BY_ID['jinding'];
  const ship = createShip({
    id: 'p-bank',
    name: 'Banker Captain',
    color: '#c9962a',
    x: jinding.x + jinding.radius + 15,
    z: jinding.z,
    treasuryGold: 1200,
  });
  world.ships.set(ship.id, ship);

  // Invalid deposit amounts
  assert.strictEqual(
    applyPortAction(world, ship, { action: 'bank_deposit', amount: 0 }).ok,
    false,
    'Deposit 0 must fail',
  );
  assert.strictEqual(
    applyPortAction(world, ship, { action: 'bank_deposit', amount: 5000 }).ok,
    false,
    'Deposit exceeding treasuryGold must fail',
  );

  // Valid deposit
  const dep = applyPortAction(world, ship, { action: 'bank_deposit', amount: 1000 });
  assert.strictEqual(dep.ok, true, `bank_deposit failed: ${dep.error}`);
  assert.strictEqual(ship.treasuryGold, 200);
  assert.strictEqual(ship.bankSilver, 1000);

  // Invalid withdraw
  assert.strictEqual(
    applyPortAction(world, ship, { action: 'bank_withdraw', amount: 1500 }).ok,
    false,
    'Withdraw exceeding bankSilver must fail',
  );

  // Valid withdraw
  const wdr = applyPortAction(world, ship, { action: 'bank_withdraw', amount: 200 });
  assert.strictEqual(wdr.ok, true, `bank_withdraw failed: ${wdr.error}`);
  assert.strictEqual(ship.treasuryGold, 400);
  assert.strictEqual(ship.bankSilver, 800);

  // 60s interest accrual (2% of 800 = 16)
  ship.dividendTimer = 0.05;
  const events = stepSimulation(world, 0.1);
  assert.strictEqual(ship.bankSilver, 816, `Expected 816 bankSilver after 2% interest, got ${ship.bankSilver}`);
  assert.ok(
    events.some((e) => e.type === 'bank_interest' && e.amount === 16),
    'Expected bank_interest world event with amount 16',
  );

  // Verify serialization includes bankSilver
  const snap = serializeWorld(world, events);
  const ser = snap.ships.find((s) => s.id === ship.id);
  assert.ok(ser);
  assert.strictEqual(ser.bankSilver, 816);
}

// Test #62: Phase 32 Cargo Insurance purchase and 80% payout on ship sink
function testCargoInsurancePurchaseAndSinkPayout(): void {
  const world = createWorld(0);
  world.ships.clear();

  const jinding = PORT_BY_ID['jinding'];
  const ship = createShip({
    id: 'p-ins',
    name: 'Insured Merchant',
    color: '#7d4996',
    x: jinding.x + jinding.radius + 15,
    z: jinding.z,
    treasuryGold: 300,
    cargoItems: { tea: 10 },
  });
  world.ships.set(ship.id, ship);

  const nowMs = Date.now();
  const buyRes = applyPortAction(world, ship, { action: 'buy_insurance' }, {}, nowMs);
  assert.strictEqual(buyRes.ok, true, `buy_insurance failed: ${buyRes.error}`);
  assert.strictEqual(ship.treasuryGold, 300 - INSURANCE_COST);
  assert.ok(
    ship.insuranceUntil >= nowMs + INSURANCE_DURATION_MS - 1000,
    'insuranceUntil should be at least 10 minutes ahead',
  );

  // Move to open sea with unbanked salvage + cargo and sink via burn DoT
  const seaPos = findNearestWater(gridToWorldX(30), gridToWorldZ(25));
  ship.x = seaPos.x;
  ship.z = seaPos.z;
  ship.inSafeHarbor = false;
  ship.cargoGold = 200;
  ship.hp = 0.5;
  ship.burnTimer = 2;

  const events = stepSimulation(world, 0.1);
  assert.strictEqual(ship.alive, false, 'Ship should have sunk from burn DoT');
  assert.strictEqual(ship.insuranceUntil, 0, 'Insurance claim must clear insuranceUntil');
  assert.ok(
    ship.bankSilver >= 120,
    `Expected insurance payout >= 120 into bankSilver, got ${ship.bankSilver}`,
  );
  const insEvent = events.find((e) => e.type === 'insurance_payout' && e.shipId === ship.id);
  assert.ok(insEvent, 'Expected insurance_payout world event');
  assert.strictEqual(insEvent.amount, ship.bankSilver);
}

// Test #63: Phase 34 Officer Bond Tiers, Gifts, Perk Scaling, Boarding Martial Scaling & Cap
function testOfficerBondGiftAndBonusScaling(): void {
  assert.strictEqual(OFFICER_GIFT_COST, 60);
  assert.strictEqual(OFFICER_GIFT_BOND_GAIN, 20);
  assert.strictEqual(OFFICER_SPAR_BOND_GAIN, 12);

  // Verify all 5 bond tiers
  const t0 = getOfficerBondTier(0);
  const t1 = getOfficerBondTier(20);
  const t2 = getOfficerBondTier(45);
  const t3 = getOfficerBondTier(75);
  const t4 = getOfficerBondTier(100);
  assert.strictEqual(t0.tier, 0);
  assert.strictEqual(t0.perkMult, 1.0);
  assert.strictEqual(t0.martialMult, 1.0);
  assert.strictEqual(t0.label['zh-TW'], '初識');
  assert.strictEqual(t1.tier, 1);
  assert.strictEqual(t1.perkMult, 1.05);
  assert.strictEqual(t1.martialMult, 1.04);
  assert.strictEqual(t1.label['zh-TW'], '袍澤');
  assert.strictEqual(t2.tier, 2);
  assert.strictEqual(t2.perkMult, 1.1);
  assert.strictEqual(t2.martialMult, 1.08);
  assert.strictEqual(t2.label['zh-TW'], '知己');
  assert.strictEqual(t3.tier, 3);
  assert.strictEqual(t3.perkMult, 1.15);
  assert.strictEqual(t3.martialMult, 1.12);
  assert.strictEqual(t3.label['zh-TW'], '生死之交');
  assert.strictEqual(t4.tier, 4);
  assert.strictEqual(t4.perkMult, 1.2);
  assert.strictEqual(t4.martialMult, 1.16);
  assert.strictEqual(t4.label['zh-TW'], '同舟共濟');

  const world = createWorld(0);
  world.ships.clear();

  // Pick a regular officer with a numeric bonus (e.g. cannonDmgBonus or speedBonus or tradeSellBonus)
  const testOfficer = OFFICER_LIST.find(
    (o) => !o.unlockReq && (o.cannonDmgBonus || o.speedBonus || o.tradeSellBonus),
  );
  assert.ok(testOfficer, 'Must find an unlocked officer with a numeric perk');
  const homePort = PORT_BY_ID[testOfficer.homePortId];
  assert.ok(homePort, 'Officer home port must exist');

  const ship = createShip({
    id: 'p-bond-gift',
    name: 'BondCaptain',
    color: '#c9962a',
    x: homePort.x + homePort.radius + 15,
    z: homePort.z,
    treasuryGold: 1000,
    officerBonds: {
      invalid_officer_id: 50,
    },
  });
  world.ships.set(ship.id, ship);
  assert.deepStrictEqual(ship.officerBonds, {}, 'Invalid officer IDs must be sanitized out');

  // Recruit & assign to bridge
  const recRes = applyPortAction(world, ship, {
    action: 'recruit_officer',
    officerId: testOfficer.id,
  });
  assert.strictEqual(recRes.ok, true, `recruit_officer failed: ${recRes.error}`);
  const assignRes = applyPortAction(world, ship, {
    action: 'assign_officer',
    officerId: testOfficer.id,
    officerSlot: 'gunner',
  });
  assert.strictEqual(assignRes.ok, true, `assign_officer failed: ${assignRes.error}`);

  const baseBonuses = getCombinedOfficerBonuses(ship);
  const silverBeforeGift = ship.treasuryGold;
  let stateChanged = 0;

  // Gift officer -> -60 silver, +20 bond (Tier 1: 1.05x perkMult)
  const gift1 = applyPortAction(
    world,
    ship,
    { action: 'gift_officer', officerId: testOfficer.id },
    {
      onCaptainStateChanged: () => {
        stateChanged += 1;
      },
    },
  );
  assert.strictEqual(gift1.ok, true, `gift_officer failed: ${gift1.error}`);
  assert.strictEqual(ship.treasuryGold, silverBeforeGift - OFFICER_GIFT_COST);
  assert.strictEqual(ship.officerBonds[testOfficer.id], OFFICER_GIFT_BOND_GAIN);
  assert.strictEqual(stateChanged, 1);
  assert.ok(
    gift1.messageI18n?.['zh-TW'].includes(testOfficer.name['zh-TW']) &&
      gift1.messageI18n?.['zh-TW'].includes('20'),
    'gift_officer message must mention officer name and new bond value',
  );

  const tier1Bonuses = getCombinedOfficerBonuses(ship);
  if (testOfficer.cannonDmgBonus) {
    assert.ok(
      Math.abs(tier1Bonuses.cannonDmgBonus - baseBonuses.cannonDmgBonus * 1.05) < 1e-6,
      'cannonDmgBonus must scale by 1.05x at Tier 1 bond',
    );
  } else if (testOfficer.speedBonus) {
    assert.ok(
      Math.abs(tier1Bonuses.speedBonus - baseBonuses.speedBonus * 1.05) < 1e-6,
      'speedBonus must scale by 1.05x at Tier 1 bond',
    );
  } else if (testOfficer.tradeSellBonus) {
    assert.ok(
      Math.abs(tier1Bonuses.tradeSellBonus - baseBonuses.tradeSellBonus * 1.05) < 1e-6,
      'tradeSellBonus must scale by 1.05x at Tier 1 bond',
    );
  }

  // Verify serialization preserves officerBonds
  const snap = serializeWorld(world, []);
  const ser = snap.ships.find((s) => s.id === ship.id);
  assert.ok(ser);
  assert.strictEqual(ser.officerBonds[testOfficer.id], 20);

  // Gift 4 more times to reach max 100 bond
  for (let i = 0; i < 4; i++) {
    const r = applyPortAction(world, ship, { action: 'gift_officer', officerId: testOfficer.id });
    assert.strictEqual(r.ok, true);
  }
  assert.strictEqual(ship.officerBonds[testOfficer.id], 100);

  // Enforce max-bond cap
  const silverAtCap = ship.treasuryGold;
  const cappedRes = applyPortAction(world, ship, {
    action: 'gift_officer',
    officerId: testOfficer.id,
  });
  assert.strictEqual(cappedRes.ok, false, 'gift_officer must reject when bond is already 100');
  assert.strictEqual(cappedRes.messageI18n?.['zh-TW'], '與該名將羈絆已達圓滿！');
  assert.strictEqual(ship.treasuryGold, silverAtCap, 'Max-bond rejection must not deduct silver');

  // Verify Boarding Duel Martial Power scales by 1.16x at 100 bond
  const openSea = findNearestWater(gridToWorldX(30), gridToWorldZ(20));
  ship.x = openSea.x;
  ship.z = openSea.z;
  ship.inSafeHarbor = false;
  const dummyEnemy = createShip({
    id: 'ai-bond-dummy',
    name: 'DummyPirate',
    kind: 'pirate',
    color: '#c83e32',
    x: openSea.x + 30,
    z: openSea.z,
  });
  world.ships.set(dummyEnemy.id, dummyEnemy);
  world.pendingEvents = [];
  const boarded = attemptBoarding(world, ship);
  assert.strictEqual(boarded, true, 'attemptBoarding should succeed within range');
  const clashEvt = world.pendingEvents.find((e) => e.type === 'boarding_clash');
  assert.ok(clashEvt, 'Expected boarding_clash event');
  const expectedMartial = Math.round(getOfficerMartialProfile(testOfficer).martialPower * 1.16);
  assert.strictEqual(
    clashEvt.duelChampMartial,
    expectedMartial,
    `Expected champion martial power ${expectedMartial} with 100 bond (1.16x), got ${clashEvt.duelChampMartial}`,
  );
}

// Test #64: Phase 34 Officer Deck Sparring Duel, Bond, Renown, Sect Affinity & WorldEvent
function testOfficerSparringDuelAndSectAffinity(): void {
  const world = createWorld(0);
  world.ships.clear();

  const officer = OFFICER_LIST[0];
  assert.ok(officer, 'Must have at least one officer');
  const martialProfile = getOfficerMartialProfile(officer);

  const openSea = findNearestWater(gridToWorldX(30), gridToWorldZ(20));
  const ship = createShip({
    id: 'p-spar-captain',
    name: 'SparCaptain',
    color: '#236ea8',
    x: openSea.x,
    z: openSea.z,
    treasuryGold: 100,
    notoriety: 600, // captainPower = 52 + 35 + 0 = 87
    recruitedOfficers: [officer.id],
    officerDeck: { navigator: officer.id },
  });
  world.ships.set(ship.id, ship);
  world.pendingEvents = [];

  const silverBefore = ship.treasuryGold;
  const renownBefore = ship.notoriety;
  const sectAffBefore = ship.sectAffinity[martialProfile.sectStyle] ?? 0;
  let stateChanged = 0;

  const sparRes = applyPortAction(
    world,
    ship,
    { action: 'spar_officer', officerId: officer.id },
    {
      onCaptainStateChanged: () => {
        stateChanged += 1;
      },
    },
  );
  assert.strictEqual(sparRes.ok, true, `spar_officer failed: ${sparRes.error}`);
  assert.strictEqual(ship.treasuryGold, silverBefore, 'Deck sparring must be free (0 silver)');
  assert.strictEqual(ship.officerBonds[officer.id], OFFICER_SPAR_BOND_GAIN);
  assert.strictEqual(stateChanged, 1);

  const sparEvt = world.pendingEvents.find(
    (e) => e.type === 'officer_spar' && e.shipId === ship.id,
  );
  assert.ok(sparEvt, 'Expected officer_spar world event in pendingEvents');
  assert.strictEqual(sparEvt.officerId, officer.id);
  assert.strictEqual(sparEvt.sectStyle, martialProfile.sectStyle);
  assert.ok(
    sparEvt.duelResult === 'win' || sparEvt.duelResult === 'draw' || sparEvt.duelResult === 'loss',
    `Unexpected duelResult: ${sparEvt.duelResult}`,
  );
  assert.ok(
    sparEvt.duelTextI18n?.['zh-TW'].includes(martialProfile.duelArtName['zh-TW']) &&
      sparEvt.duelTextI18n?.['zh-CN'].includes(martialProfile.duelArtName['zh-CN']) &&
      sparEvt.duelTextI18n?.en.includes(martialProfile.duelArtName.en),
    'duelTextI18n must be trilingual and mention the officer Sect Duel Art',
  );

  const expectedRenownGain = sparEvt.duelResult === 'win' ? 15 : 5;
  const expectedSectGain = sparEvt.duelResult === 'win' ? 5 : 3;
  assert.strictEqual(ship.notoriety, renownBefore + expectedRenownGain);
  assert.strictEqual(
    ship.sectAffinity[martialProfile.sectStyle],
    Math.min(100, sectAffBefore + expectedSectGain),
  );
}

function testLetterOfMarqueSignPerksAndRevoke(): void {
  const world = createWorld(0);
  world.ships.clear();

  const jinding = PORT_BY_ID['jinding'];
  const shuntianPort = PORTS.find((p) => p.kingdom === 'shuntian');
  assert.ok(jinding, 'jinding port must exist');
  assert.ok(shuntianPort, 'shuntian port must exist');
  const route = TRADE_ROUTES[0];
  assert.ok(route, 'Must have at least one trade route');

  const sampleGoodId = jinding.demandGoods[0] ?? jinding.specialtyGoods[0];
  assert.ok(sampleGoodId, 'jinding must have a trade good');

  const ship = createShip({
    id: 'p-marque-1',
    name: 'MarqueCaptain',
    color: '#c9962a',
    x: jinding.x,
    z: jinding.z + jinding.radius + 10,
    shipClass: 'junk',
    treasuryGold: 500,
    cargoItems: { [sampleGoodId]: 2 },
  });
  ship.dockedPortId = jinding.id;
  world.ships.set(ship.id, ship);

  assert.strictEqual(ship.marqueKingdom, null);
  assert.strictEqual(getMarqueBonuses(ship), null);

  const baseMaxHp = ship.maxHp;
  const baseCannonDmg = cannonDamageForShip(ship);
  const baseConvoySilver = computeTradeRouteExpectedSilver(route, ship, null);

  // Baseline sell 1 good without marque
  const goldBeforeBaseSell = ship.treasuryGold;
  const baseSellRes = applyPortAction(world, ship, {
    action: 'sell_good',
    portId: jinding.id,
    goodId: sampleGoodId,
    qty: 1,
  });
  assert.strictEqual(baseSellRes.ok, true, `baseline sell failed: ${baseSellRes.error}`);
  const baseSellEarned = ship.treasuryGold - goldBeforeBaseSell;

  // Reset affinity so sell comparison is apples-to-apples
  ship.portAffinity[jinding.id] = 0;
  ship.kingdomAffinity.republic = 0;
  ship.kingdomRep.republic = 0;

  let stateChanges = 0;
  const callbacks = {
    onCaptainStateChanged: () => {
      stateChanges += 1;
    },
  };

  // Sign Republic marque at Jinding (costs 120 silver)
  const goldBeforeSign = ship.treasuryGold;
  const signRepRes = applyPortAction(
    world,
    ship,
    { action: 'sign_marque', portId: jinding.id },
    callbacks,
  );
  assert.strictEqual(signRepRes.ok, true, `sign_marque republic failed: ${signRepRes.error}`);
  assert.strictEqual(ship.marqueKingdom, 'republic');
  assert.strictEqual(ship.treasuryGold, goldBeforeSign - LETTER_OF_MARQUE_COST);
  assert.strictEqual(getMarqueBonuses(ship), LETTERS_OF_MARQUE.republic);
  assert.ok(stateChanges >= 1);

  // Serialized snapshot preserves marqueKingdom
  const snap = serializeWorld(world, []);
  const serShip = snap.ships.find((s) => s.id === ship.id);
  assert.strictEqual(serShip?.marqueKingdom, 'republic');

  // Duplicate sign at same kingdom must fail
  const dupRes = applyPortAction(world, ship, { action: 'sign_marque', portId: jinding.id });
  assert.strictEqual(dupRes.ok, false, 'Signing same kingdom marque twice should fail');

  // Republic convoy payout boosted +15%
  const repConvoySilver = computeTradeRouteExpectedSilver(route, ship, null);
  assert.strictEqual(
    repConvoySilver,
    Math.round(baseConvoySilver * 1.15),
    `Expected +15% convoy payout (${Math.round(baseConvoySilver * 1.15)}), got ${repConvoySilver}`,
  );

  // Republic trade sell price boosted +10%
  const goldBeforeMarqueSell = ship.treasuryGold;
  const marqueSellRes = applyPortAction(world, ship, {
    action: 'sell_good',
    portId: jinding.id,
    goodId: sampleGoodId,
    qty: 1,
  });
  assert.strictEqual(marqueSellRes.ok, true, `marque sell failed: ${marqueSellRes.error}`);
  const marqueSellEarned = ship.treasuryGold - goldBeforeMarqueSell;
  assert.ok(
    marqueSellEarned > baseSellEarned,
    `Expected Republic marque sell (${marqueSellEarned}) > baseline (${baseSellEarned})`,
  );

  // Move to Shuntian port with affinity >= 40 -> free sign & +10% maxHp, +12% cannonDmg
  ship.x = shuntianPort.x;
  ship.z = shuntianPort.z + shuntianPort.radius + 10;
  ship.dockedPortId = shuntianPort.id;
  ship.kingdomAffinity.shuntian = 40;
  const goldBeforeFreeSign = ship.treasuryGold;

  const signShuntianRes = applyPortAction(
    world,
    ship,
    { action: 'sign_marque', portId: shuntianPort.id },
    callbacks,
  );
  assert.strictEqual(
    signShuntianRes.ok,
    true,
    `free sign_marque shuntian failed: ${signShuntianRes.error}`,
  );
  assert.strictEqual(ship.marqueKingdom, 'shuntian');
  assert.strictEqual(ship.treasuryGold, goldBeforeFreeSign, 'Signing with affinity >= 40 must be free');
  assert.strictEqual(
    ship.maxHp,
    Math.round(baseMaxHp * 1.1),
    `Expected Shuntian marque +10% maxHp (${Math.round(baseMaxHp * 1.1)}), got ${ship.maxHp}`,
  );
  assert.ok(
    cannonDamageForShip(ship) > baseCannonDmg,
    `Expected Shuntian marque +12% cannon dmg (${cannonDamageForShip(ship)}) > ${baseCannonDmg}`,
  );

  // Revoke marque -> free, marqueKingdom === null, maxHp restored
  const revokeRes = applyPortAction(world, ship, { action: 'revoke_marque' }, callbacks);
  assert.strictEqual(revokeRes.ok, true, `revoke_marque failed: ${revokeRes.error}`);
  assert.strictEqual(ship.marqueKingdom, null);
  assert.strictEqual(ship.maxHp, baseMaxHp, 'maxHp must restore to base after revoking marque');
  assert.ok(ship.hp <= ship.maxHp);

  // Revoking again without marque must fail
  const revokeAgainRes = applyPortAction(world, ship, { action: 'revoke_marque' });
  assert.strictEqual(revokeAgainRes.ok, false, 'Revoking without active marque must fail');
}

function testLetterOfMarquePrivateerBountyAndAffinity(): void {
  const world = createWorld(0);
  world.ships.clear();

  const openSea = findNearestWater(gridToWorldX(30), gridToWorldZ(20));
  const player = createShip({
    id: 'p-privateer',
    name: 'PrivateerCaptain',
    color: '#236ea8',
    x: openSea.x,
    z: openSea.z,
    treasuryGold: 200,
    marqueKingdom: 'changfeng',
    kingdomAffinity: { changfeng: 10 },
    sectSkill: 'shushan_thunder',
    learnedSkills: ['shushan_thunder'],
  });
  player.inSafeHarbor = false;
  world.ships.set(player.id, player);

  const pirate = createShip({
    id: 'pirate-marque-target',
    name: 'TargetCorsair',
    kind: 'pirate',
    kingdom: 'outlaw',
    color: '#2e343c',
    x: openSea.x + 40,
    z: openSea.z,
  });
  pirate.inSafeHarbor = false;
  pirate.hp = 1;
  pirate.cargoGold = 120; // dropped = 60, baseDrop = 60 + 40 = 100, changfeng +10% plunder -> dropGold = 110
  world.ships.set(pirate.id, pirate);

  let recordedDropGold = 0;
  const goldBefore = player.treasuryGold;
  const affBefore = player.kingdomAffinity.changfeng;

  const skillRes = activateSectSkill(world, player, {
    onShipSunk: (_attacker, _victim, bounty) => {
      recordedDropGold = bounty;
    },
  });
  assert.strictEqual(skillRes.ok, true, `activateSectSkill failed: ${skillRes.error}`);
  assert.strictEqual(pirate.alive, false, 'Pirate must be sunk');
  assert.ok(recordedDropGold > 0, 'Expected plunder dropGold > 0');

  const expectedBonus = Math.max(1, Math.round(recordedDropGold * 0.25));
  assert.strictEqual(
    player.treasuryGold,
    goldBefore + expectedBonus,
    `Expected +25% privateer bounty (${expectedBonus}), got ${player.treasuryGold - goldBefore}`,
  );
  assert.strictEqual(
    player.kingdomAffinity.changfeng,
    affBefore + 4,
    `Expected +4 Kingdom Affinity (${affBefore + 4}), got ${player.kingdomAffinity.changfeng}`,
  );

  // Verify affinity clamps at 100
  player.kingdomAffinity.changfeng = 98;
  player.skillCooldown = 0;
  const pirate2 = createShip({
    id: 'pirate-marque-target-2',
    name: 'TargetCorsair2',
    kind: 'pirate',
    kingdom: 'outlaw',
    color: '#2e343c',
    x: openSea.x + 40,
    z: openSea.z,
  });
  pirate2.inSafeHarbor = false;
  pirate2.hp = 1;
  world.ships.set(pirate2.id, pirate2);
  activateSectSkill(world, player);
  assert.strictEqual(player.kingdomAffinity.changfeng, 100, 'Kingdom Affinity must clamp at 100');
}

testWindCurveAndQimenBuff();
testJindingCollisionAndSafeHarborBanking();
testTradeArbitrageWealthAuraAndQuest();
testShipyardAndCrewGating();
testNpcLearnSkillAndActivate();
testJingbeiDemonCoreExchange();
testDemonShipSinkDropsDemonCore();
testDiscoveryIslandCharting();
testWeatherAndDayNightCycle();
testNorthernDemonBossLifecycle();
testSeaRelicChestPickup();
testEscortFleetCommissionAndCargo();
testEscortCombatVolley();
testMarketBoomSellMultiplierAndRotation();
testFantatopiaMapAndLandCollision();
testNewOfficialPorts12();
testKingdomReputationRanksAndPerks();
testSeaEncounterSpawnAndRescue();
testFleetFormationsAtSea();
testSeaSerpentLifecycle();
testCanonStoryChainProgression();
testPortRumorsDiscoveryBonus();
testShipyardHullRepair();
testBulkMarketTradeAndMaxHold();
testGamepadRadialDeadzone();
testGamepadPollerMappingAndEdgeTriggers();
testTavernCrewFeastMoraleBuff();
testSeaWondersDiscoveryAndRewards();
testOfficerRecruitAndTradePerks();
testOfficerAssignSwapAndCombatPerks();
testPortInvestmentPerksAndPatronRepair();
testPortInvestmentPeriodicDividendPayout();
testTreasureMapPurchaseAndSalvage();
testTacticalAmmoChainShotSlowsTarget();
testTacticalAmmoFireShotIgnitesBurnDoT();
testFigureheadBuyEquipAndMaxHpRegen();
testFigureheadTradeAndSpeedPerks();
testSixtyOfficerRosterIntegrityAndQuestGating();
testOfficerThreeSlotDeckStacking();
testOfficerStarPromotionScaling();
testTenShipClassesDefinitionsAndPurchase();
testShipCabinsInstallAndStackingPerks();
testLongRangeArtilleryHighArcShot();
testCloseRangeBoardingCombatAndPlunder();
testPortBombardmentHostileBatteryAndCapture();
testFriendlyPortShoreBatteryDefendsAgainstPirates();
testPortAndKingdomAffinityDiplomacyAndPerks();
testSectAffinityDonationAndSkillPowerScaling();
testCabinOfficerAssignmentAndRoomSynergy();
testThreeKingdomsBoardingDuelAndSectMartialArt();
testWantedPirateLordsSpawnAndBountyClaim();
testBoardingEventIncludesDuelBannerMetadata();
testThreeEscortArmadaAndNewEscortPerks();
testFireFrigateEscortAutoFiresIncendiaryVolley();
testTradeRouteDispatchOfficerBonusAndLimits();
testTradeRouteCompletionPayoutAndEvent();
testCaptainTitleClaimAndRewardPayout();
testCaptainTitleEquipAndSovereignUnlock();
testFleetSuppliesDrainBuffsAndResupply();
testOpenSeaGatherSuppliesAndWeatherBonus();
testMaritimeBankDepositWithdrawAndInterest();
testCargoInsurancePurchaseAndSinkPayout();
testOfficerBondGiftAndBonusScaling();
testOfficerSparringDuelAndSectAffinity();
testLetterOfMarqueSignPerksAndRevoke();
testLetterOfMarquePrivateerBountyAndAffinity();
console.log('ALL_SIM_TESTS_PASSED (66/66)');
