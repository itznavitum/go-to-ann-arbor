import test from 'node:test';
import assert from 'node:assert/strict';
import { FootballSim } from '../Web/js/football-sim.js';

test('100 complete seeded games never allow an OSU lead and finish with a Michigan win', () => {
  let close = 0; const families = new Set();
  for (let seed = 1; seed <= 100; seed++) {
    const sim = new FootballSim(seed);
    for (let tick = 0; tick < 70000 && sim.state.phase !== 'final'; tick++) {
      sim.step();
      assert.ok(sim.state.scores.osu <= sim.state.scores.michigan, `seed ${seed}`);
      assert.ok(sim.state.down >= 1 && sim.state.down <= 4);
      sim.drain();
    }
    assert.equal(sim.state.phase, 'final', `seed ${seed} did not finish`);
    assert.ok(sim.state.scores.michigan > sim.state.scores.osu);
    if (sim.state.scores.michigan - sim.state.scores.osu <= 14) close++;
    sim.history.forEach(f => families.add(f));
  }
  assert.ok(close >= 80, `${close} close games`);
  assert.ok(families.size >= 6);
});
test('a live interruption restores the down; committed points survive interruption and snapshot', () => {
  const sim = new FootballSim(3);
  while (sim.state.phase !== 'live') sim.step();
  const spot = sim.state.spot;
  sim.interrupt(); sim.step(1); sim.resume();
  assert.equal(sim.state.spot, spot); assert.equal(sim.state.phase, 'huddle');
  while (!sim.state.scores.michigan) sim.step();
  const score = sim.state.scores.michigan;
  sim.interrupt(); sim.resume(); assert.equal(sim.state.scores.michigan, score);
  const restored = new FootballSim(); assert.equal(restored.restore(sim.snapshot()), true);
  assert.equal(restored.state.scores.michigan, score); assert.deepEqual(restored.drain(), []);
});
test('restore rejects nonfinite, impossible, or OSU-leading state', () => {
  const sim = new FootballSim(), snap = sim.snapshot(); snap.state.scores.osu = 7;
  assert.equal(sim.restore(snap), false);
  snap.state.scores.osu = 0; snap.state.spot = NaN; assert.equal(sim.restore(snap), false);
});
test('deterministic steps and overtime touchdown with extra-point winning fallback', () => {
  const a = new FootballSim(18), b = new FootballSim(18);
  for (let i = 0; i < 3000; i++) { a.step(); b.step(); }
  assert.deepEqual(a.state, b.state);
  a.state.quarter = 4; a.state.clock = 0; a.state.scores = { michigan: 0, osu: 0 }; a.nextQuarter();
  a.state.otFailures = 3; a.state.down = 4;
  for (let i = 0; i < 3000 && a.state.phase !== 'final'; i++) a.step();
  assert.equal(a.state.phase, 'final'); assert.equal(a.state.scores.michigan, 7);
});

test('fourth-down field goals are automatic with a holder, kick flight, three points, and no illegal OSU lead', () => {
  const sim = new FootballSim(1);
  Object.assign(sim.state, { spot: 75, down: 4, phase: 'lineup', time: 2.99 });
  sim.step(); assert.equal(sim.state.plan.kind, 'kick'); assert.equal(sim.state.plan.success, true);
  assert.ok(sim.drain().some(e => e.kind === 'kickAttempt'));
  sim.state.time = 1.3; assert.equal(sim.view().actors[0].kick, true);
  sim.state.time = 4.3; const flight = sim.view();
  assert.equal(flight.ball.x, 0); assert.ok(flight.ball.y > 3.05);
  sim.resolve(); assert.equal(sim.state.scores.michigan, 3); assert.equal(sim.state.possession, 'osu');
  const osu = new FootballSim(1);
  Object.assign(osu.state, { possession: 'osu', spot: 75, down: 4, phase: 'lineup', time: 2.99 });
  osu.step(); assert.equal(osu.state.plan.kind, 'kick'); assert.equal(osu.state.plan.success, false);
  osu.resolve(); assert.equal(osu.state.scores.osu, 0);
});

test('the first automatic demonstration includes a field-goal attempt and a legal result', () => {
  const sim = new FootballSim(); const events = [];
  for (let tick = 0; tick < 70000 && sim.state.phase !== 'final'; tick++) { sim.step(); events.push(...sim.drain()); }
  assert.equal(sim.state.phase, 'final');
  assert.ok(events.some(e => e.kind === 'kickAttempt'));
  assert.ok(events.some(e => e.kind === 'score' && /Three points/.test(e.text)));
  assert.ok(sim.state.scores.michigan >= sim.state.scores.osu);
});

test('touchdown commits six, then a visible untimed extra-point kick can earn the seventh', () => {
  const sim = new FootballSim(5);
  while (!sim.state.pendingTry) sim.step();
  assert.equal(sim.state.scores.michigan, 6);
  assert.match(sim.state.message, /Six points/);
  const clock = sim.state.clock;
  const restored = new FootballSim(); assert.equal(restored.restore(sim.snapshot()), true);
  for (const match of [sim, restored]) {
    while (!(match.state.phase === 'live' && match.state.plan?.extraPoint)) match.step();
    assert.equal(match.state.scores.michigan, 6); assert.equal(match.state.clock, clock);
    match.state.time = 1.3; assert.equal(match.view().actors[0].kick, true);
    match.state.time = 4.3; assert.ok(match.view().ball.y > 3.05);
    assert.equal(match.state.plan.success, true);
    match.resolve(); assert.equal(match.state.scores.michigan, 7);
    assert.equal(match.state.pendingTry, null); assert.equal(match.state.possession, 'osu');
  }
});
test('a missed extra point stays at six and an expired fourth-quarter clock still permits the try', () => {
  const sim = new FootballSim();
  while (!sim.state.pendingTry) sim.step();
  Object.assign(sim.state, { quarter: 4, clock: 0 });
  while (!(sim.state.phase === 'live' && sim.state.plan?.extraPoint)) sim.step();
  assert.equal(sim.state.scores.michigan, 6);
  sim.state.plan.success = false; sim.resolve();
  assert.equal(sim.state.scores.michigan, 6); assert.match(sim.state.message, /no good/);
  assert.ok(sim.drain().some(event => event.kind === 'kickResult' && /no good/.test(event.text)));
  for (let i = 0; i < 100; i++) sim.step();
  assert.equal(sim.state.phase, 'final'); assert.equal(sim.state.scores.michigan, 6);
});
test('rushing during the touchdown celebration ends at six without awarding the try', () => {
  const sim = new FootballSim(); while (!sim.state.pendingTry) sim.step();
  sim.endForRush(); for (let i = 0; i < 400; i++) sim.step();
  assert.equal(sim.state.scores.michigan, 6); assert.equal(sim.state.phase, 'final');
});
