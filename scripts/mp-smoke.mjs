import assert from 'node:assert/strict';
import WebSocket from 'ws';

const URL = process.argv[2] || 'ws://127.0.0.1:8080/ws';

function openCaptain(name, color) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(URL);
    const state = { id: null, snapshots: [], events: [], portActionResult: null, ws };
    ws.on('open', () => {
      ws.send(JSON.stringify({ type: 'join', name, color }));
    });
    ws.on('message', (raw) => {
      const msg = JSON.parse(String(raw));
      if (msg.type === 'welcome') {
        state.id = msg.playerId;
        resolve(state);
      } else if (msg.type === 'snapshot') {
        state.snapshots.push(msg.snapshot);
        if (msg.snapshot.events?.length) state.events.push(...msg.snapshot.events);
      } else if (msg.type === 'port_action_result' || msg.type === 'port_result') {
        state.portActionResult = msg.result ?? msg;
      }
    });
    ws.on('error', reject);
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const a = await openCaptain('AlphaSmoke', '#c83e32');
const b = await openCaptain('BravoSmoke', '#236ea8');

try {
  // Let initial simulation tick run so Jinding harbor docking settles, then perform NPC lore action
  await sleep(120);
  a.ws.send(
    JSON.stringify({
      type: 'port_action',
      payload: {
        action: 'interact_npc',
        buildingId: 'jinding_wealth_tower',
        choiceId: 'jinding_lore_routes',
      },
    })
  );

  // Raise sails, steer, and fire broadsides on both captains
  a.ws.send(JSON.stringify({ type: 'input', sailLevelTarget: 2, rudder: 0.4, firePort: true }));
  b.ws.send(JSON.stringify({ type: 'input', sailLevelTarget: 2, rudder: -0.4, fireStarboard: true }));
  await sleep(900);

  const lastA = a.snapshots[a.snapshots.length - 1];
  const lastB = b.snapshots[b.snapshots.length - 1];
  assert.ok(lastA && lastB, 'Both clients must receive snapshots');
  assert.ok(lastA.onlineCaptains >= 2, `Expected >=2 human captains in snapshot A, got ${lastA.onlineCaptains}`);
  assert.ok(lastB.onlineCaptains >= 2, `Expected >=2 human captains in snapshot B, got ${lastB.onlineCaptains}`);

  const aSeesB = lastA.ships.some((s) => s.id === b.id);
  const bSeesA = lastB.ships.some((s) => s.id === a.id);
  assert.ok(aSeesB && bSeesA, 'Both captains must see each other in the shared world');

  const aiShips = lastA.ships.filter((s) => s.kind !== 'player').length;
  assert.ok(aiShips >= 8, `World must include >=8 AI vessels (CANON_AI_FLEET), got ${aiShips}`);

  const sawFire = a.events.some((e) => e.type === 'fire') || b.events.some((e) => e.type === 'fire');
  assert.ok(sawFire, 'Expected broadside fire event broadcast');

  assert.equal(
    a.portActionResult?.ok,
    true,
    `Expected portActionResult.ok === true, got ${JSON.stringify(a.portActionResult)}`,
  );

  console.log(
    JSON.stringify({
      ok: true,
      onlineCaptains: lastA.onlineCaptains,
      aiShips,
      totalShips: lastA.ships.length,
      chests: lastA.chests.length,
      snapshotsA: a.snapshots.length,
      snapshotsB: b.snapshots.length,
      sawFire,
      portActionOk: a.portActionResult?.ok === true,
    })
  );
} finally {
  a.ws.close();
  b.ws.close();
}
