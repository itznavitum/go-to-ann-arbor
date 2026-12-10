import test from 'node:test';
import assert from 'node:assert/strict';
import { StadiumEvent, MATCH_SPEED } from '../Web/js/stadium-event.js';
import { stadiumSpace } from '../Web/js/stadium-space.js';
function fixture() {
  const position = { x: -28, y: 0, z: 0 }, reports = [], captions = [], ambience = []; let created = 0, disposed = 0, stopped = 0, fail = false;
  const player = { mode: 'person', position, epoch: 0, moving: false };
  const actor = { staff: [{ x: -28, y: 1.7, z: -8, heading: 0 }], update() {}, setProps() {}, setVisible() {}, dispose() { disposed++; } };
  const crowd = { rushing: false, update() {}, react() {}, setRush(on) { this.rushing = on; }, setVisible() {}, dispose() { disposed++; } };
  const event = new StadiumEvent({ space: stadiumSpace({ cx: 0, cz: 0, angle: Math.PI / 2 }), center: { x: 0, z: 0 },
    player: () => player, players: () => [player], arrive: () => { if (fail) return false; Object.assign(position, { x: -28, y: 0, z: 0 }); player.epoch++; return true; },
    rushTo: at => { Object.assign(position, at); player.epoch++; return true; },
    createVisuals: async () => { created++; return { actors: actor, crowd }; }, hand: () => ({ ...position, y: 1.4 }),
    aim: () => ({ x: -1, y: 0.2, z: 0 }), floor: () => 0, solids: () => [],
    stopSpeech: () => { stopped++; },
    ambience: (...args) => ambience.push(args), report: (...args) => reports.push(args), caption: text => captions.push(text), notice() {}, pose() {} });
  return { event, player, reports, captions, ambience, crowd, created: () => created, disposed: () => disposed, stopped: () => stopped, fail: () => { fail = true; } };
}
test('repeated admission reuses the match and failed admission is recoverable', async () => {
  const f = fixture(); await f.event.enter(); f.event.update(0.05); f.event.sim.state.scores.michigan = 7;
  await f.event.enter(); assert.equal(f.created(), 1); assert.equal(f.event.sim.state.scores.michigan, 7);
  f.fail(); assert.equal(await f.event.enter(), false); assert.equal(f.event.active, true);
  f.event.dispose(); f.event.dispose(); assert.equal(f.disposed(), 2);
});
test('witnessed throw reports once while snapshots do not replay consumed events', async () => {
  const f = fixture(); await f.event.enter(); f.event.update(0.05);
  f.event.command('aim'); assert.equal(f.event.throwBottle(), true);
  for (let i = 0; i < 12; i++) f.event.update(0.05);
  assert.equal(f.reports.length, 1); assert.equal(f.reports[0][0], 'stadiumThrow');
  const snap = f.event.snapshot(), g = fixture(); await g.event.restore(snap); g.event.update(0.05); assert.equal(g.reports.length, 0);
  f.event.dispose(); g.event.dispose();
});
test('walking onto the field keeps the game running and Return does not rewind play', async () => {
  const f = fixture(); await f.event.enter(); f.event.update(0.05);
  const clock = f.event.sim.state.clock;
  Object.assign(f.player.position, { x: 0, y: 0, z: 0 }); f.player.epoch++; f.event.update(0.05);
  assert.equal(f.event.sim.interrupted, false); assert.equal(f.crowd.rushing, false);
  for (let i = 0; i < 30; i++) f.event.update(0.05);
  assert.ok(f.event.sim.state.clock < clock - 4);
  Object.assign(f.player.position, { x: -30, y: 0, z: 0 }); f.player.epoch++;
  for (let i = 0; i < 50; i++) f.event.update(0.05);
  assert.equal(f.event.rushing, false); assert.equal(f.event.sim.interrupted, false);
  assert.equal(f.crowd.rushing, false);
  const beforeReturn = f.event.sim.state.clock;
  await f.event.command('return');
  assert.equal(f.crowd.rushing, false); assert.equal(f.event.sim.state.clock, beforeReturn);
  f.event.dispose();
});
test('match runs at three times the old pace while spectator time stays real time', async () => {
  const f = fixture(); await f.event.enter();
  const clock = f.event.sim.state.clock;
  for (let i = 0; i < 60; i++) f.event.update(1 / 60);
  assert.equal(MATCH_SPEED, 3);
  assert.ok(Math.abs(clock - f.event.sim.state.clock - 6) < 0.1);
  assert.ok(Math.abs(f.event.time - 1) < 0.001);
  f.event.dispose();
});
test('restoring a previous field-pause snapshot resumes football without another clearance gate', async () => {
  const f = fixture(); await f.event.enter(); f.event.sim.interrupt();
  const snap = f.event.snapshot(), g = fixture(); await g.event.restore(snap);
  const before = g.event.sim.state.clock; g.event.update(0.05);
  assert.equal(g.event.sim.interrupted, false); assert.ok(g.event.sim.state.clock < before);
  f.event.dispose(); g.event.dispose();
});
test('hidden time neither advances football nor throws a charged bottle', async () => {
  const f = fixture(); await f.event.enter(); f.event.update(0.05); f.event.command('aim'); f.event.chargeStart();
  const clock = f.event.sim.state.clock;
  f.event.update(20, { hidden: true }); assert.equal(f.event.sim.state.clock, clock); assert.equal(f.event.aiming, false); assert.equal(f.event.bottles.length, 0);
  f.event.dispose();
});
test('postgame field rushing starts celebration without adding entry stars', async () => {
  const f = fixture(); await f.event.enter(); f.event.update(0.05);
  f.event.sim.state.phase = 'final'; f.event.sim.state.scores.michigan = 14;
  f.event.command('rush'); for (let i = 0; i < 15; i++) f.event.update(0.05);
  assert.equal(f.event.rushing, true); assert.equal(f.reports.length, 0); assert.equal(f.event.sim.state.scores.michigan, 14);
  f.event.dispose();
});
test('a large coordinator stall drops backlog instead of simulating hidden minutes', async () => {
  const f = fixture(); await f.event.enter(); const clock = f.event.sim.state.clock;
  f.event.update(20); assert.ok(clock - f.event.sim.state.clock <= 0.201);
  f.event.dispose();
});

test('explicit field rush ends the game at the existing score until Start new game', async () => {
  const f = fixture(); await f.event.enter(); f.event.update(0.05);
  f.event.sim.state.scores = { michigan: 7, osu: 3 };
  f.event.command('rush');
  assert.equal(f.event.sim.state.phase, 'final'); assert.equal(f.event.sim.state.endReason, 'fieldRush');
  assert.equal(f.crowd.rushing, true); assert.equal(f.event.sim.interrupted, false);
  const clock = f.event.sim.state.clock;
  for (let i = 0; i < 500; i++) f.event.update(0.05);
  assert.equal(f.event.sim.state.phase, 'final'); assert.equal(f.event.sim.state.clock, clock);
  assert.deepEqual(f.event.sim.state.scores, { michigan: 7, osu: 3 });
  await f.event.command('return'); assert.equal(f.event.sim.state.phase, 'final');
  await f.event.command('newgame'); f.event.update(0.05);
  assert.equal(f.event.sim.state.phase, 'huddle'); assert.equal(f.crowd.rushing, false);
  assert.deepEqual(f.event.sim.state.scores, { michigan: 0, osu: 0 }); f.event.dispose();
});
test('rushing a tied game never fabricates a Michigan winning score', async () => {
  const f = fixture(); await f.event.enter(); f.event.update(0.05); f.event.command('rush');
  assert.deepEqual(f.event.sim.state.scores, { michigan: 0, osu: 0 });
  assert.match(f.event.sim.state.message, /tie/); f.event.dispose();
});
test('leaving ends the game, stops audio and clears props despite a stadium camera or hidden map', async () => {
  for (const visibility of [{}, { hidden: true }, { map: true }]) {
    const f = fixture(); await f.event.enter(); f.event.update(0.05);
    f.event.sim.state.scores.michigan = 6;
    f.event.command('aim'); f.event.throwBottle();
    f.player.camera = { x: 0, z: 0 }; f.player.position.x = 500;
    f.event.update(0.05, visibility);
    assert.equal(f.event.active, false); assert.equal(f.event.near, false);
    assert.equal(f.event.sim.state.phase, 'final'); assert.equal(f.event.sim.state.endReason, 'departure');
    assert.equal(f.event.sim.state.scores.michigan, 6); assert.equal(f.stopped(), 1);
    assert.deepEqual(f.ambience.at(-1), [0, 0]); assert.equal(f.captions.at(-1), '');
    assert.equal(f.event.pending.length, 0); assert.equal(f.event.bottles.length, 0); assert.equal(f.disposed(), 2);
    f.player.position.x = -28; f.event.update(0.05);
    assert.equal(f.event.active, false); assert.equal(f.stopped(), 1);
    await f.event.enter(); assert.equal(f.event.active, true);
    assert.deepEqual(f.event.sim.state.scores, { michigan: 0, osu: 0 }); f.event.dispose();
  }
});
test('leaving during preparation cannot activate a late visual build or audio', async () => {
  const f = fixture(); let release; let disposed = 0;
  f.event.d.createVisuals = () => new Promise(resolve => { release = resolve; });
  const entry = f.event.enter(); f.player.position.x = 500; f.event.update(0.05);
  release({ actors: { dispose() { disposed++; } }, crowd: { dispose() { disposed++; } } });
  assert.equal(await entry, false); assert.equal(f.event.active, false); assert.equal(disposed, 2);
  assert.equal(f.event.d.visuals, null); assert.equal(f.captions.at(-1), '');
  assert.equal(f.event.sim.state.endReason, 'departure'); f.event.dispose();
});
