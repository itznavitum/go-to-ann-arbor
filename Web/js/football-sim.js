import { FIELD, clamp } from './stadium-space.js';
import { planPlay } from './football-plays.js';
const copy = value => JSON.parse(JSON.stringify(value));
const other = team => team === 'michigan' ? 'osu' : 'michigan';
const INITIAL_SEED = 5;

// Pure, bounded match state. No renderer, DOM, audio, or city imports.
export class FootballSim {
  constructor(seed = INITIAL_SEED) {
    this.state = { version: 1, seed: seed >>> 0, scores: { michigan: 0, osu: 0 }, possession: 'michigan',
      spot: 25, down: 1, target: 35, quarter: 1, clock: 180, phase: 'huddle', time: 0, playId: 0,
      michiganDirection: 1, overtime: false, otFailures: 0, lastFamily: -1, message: 'Michigan ball · First and ten' };
    this.events = []; this.history = []; this.interrupted = false; this.checkpoint = copy(this.state);
  }
  random() { const s = this.state; s.seed = (Math.imul(1664525, s.seed) + 1013904223) >>> 0; return s.seed / 4294967296; }
  emit(kind, text, extra = {}) {
    this.events.push({ id: `${this.state.playId}:${kind}`, kind, text, scores: { ...this.state.scores }, ...extra });
    if (this.events.length > 32) this.events.shift();
  }
  drain() { return this.events.splice(0); }
  direction(team = this.state.possession) { return this.state.michiganDirection * (team === 'michigan' ? 1 : -1); }
  possession(team, spot = 25) {
    const s = this.state;
    s.possession = team; s.spot = clamp(spot, 1, 99); s.down = 1; s.target = Math.min(100, s.spot + 10);
  }
  step(dt = 1 / 30) {
    if (this.interrupted || this.state.phase === 'final' || this.state.phase === 'fault') return;
    const s = this.state; s.time += dt;
    if (['huddle', 'lineup', 'live'].includes(s.phase) && !s.overtime && !s.pendingTry) s.clock = Math.max(0, s.clock - dt * 2);
    if (!s.overtime && !s.pendingTry && s.clock <= 0 && ['huddle', 'lineup'].includes(s.phase)) { this.nextQuarter(); return; }
    if (s.phase === 'halftime') {
      if (s.time >= 10) { s.phase = 'huddle'; s.time = 0; this.possession('osu'); this.checkpoint = copy(s); }
      return;
    }
    if (s.phase === 'huddle' && s.time >= 3) { s.phase = 'lineup'; s.time = 0; return; }
    if (s.phase === 'lineup' && s.time >= 3) {
      this.checkpoint = copy({ ...s, phase: 'huddle', time: 0, plan: null });
      // The try is a separate visible kick, with its own outcome and no game-clock runoff.
      // Sample without advancing the drive RNG so adding the try preserves normal play variety.
      const plan = s.pendingTry ? { kind: 'kick', extraPoint: true, family: 'Extra-point kick',
        duration: 7, gain: 0, success: ((Math.imul(s.seed ^ s.playId, 1664525) + 1013904223) >>> 0) / 4294967296 < 0.95 }
        : planPlay(s, () => this.random());
      s.plan = { ...plan, team: s.possession, spot: s.spot, direction: this.direction(), seed: s.seed };
      s.lastFamily = plan.index ?? -1; s.playId++; s.phase = 'live'; s.time = 0; s.message = plan.family;
      if (plan.kind === 'kick') {
        const teamName = s.possession === 'michigan' ? 'Michigan' : 'Ohio State';
        s.message = plan.extraPoint ? `${teamName} · Extra-point attempt` : `${teamName} · ${Math.round(110 - s.spot)}-yard field-goal attempt`;
        this.emit('kickAttempt', plan.extraPoint ? `${teamName} extra-point attempt.` : `${teamName} field-goal attempt.`);
      }
      return;
    }
    if (s.phase === 'live' && s.time >= Math.min(18, s.plan.duration)) this.resolve();
    else if (s.phase === 'result' && s.time >= 3) {
      if (s.pendingTry?.stage === 'awaiting') {
        s.pendingTry.stage = 'kicking'; this.possession(s.pendingTry.team, 85);
        s.phase = 'lineup'; s.time = 0; s.plan = null; this.checkpoint = copy(s);
      } else if (!s.overtime && s.clock <= 0) this.nextQuarter(); else { s.phase = 'huddle'; s.time = 0; s.plan = null; this.checkpoint = copy(s); }
    }
  }
  resolve() {
    const s = this.state, p = s.plan, team = p.team, before = copy(s.scores);
    let score = 0, message;
    if (p.kind === 'kick') {
      if (p.extraPoint) {
        score = p.success ? 1 : 0; message = p.success ? 'Extra point is good!' : 'Extra point no good';
        s.pendingTry = null; this.possession(other(team));
      } else {
        score = p.success ? 3 : 0; message = p.success ? `Field goal is good! Three points for ${team === 'michigan' ? 'Michigan' : 'Ohio State'}!` : 'Field goal no good';
        this.possession(other(team), Math.min(80, 100 - p.spot));
      }
    } else if (p.kind === 'punt') {
      const end = p.spot + p.gain;
      this.possession(other(team), end >= 100 ? 20 : 100 - end); message = 'Punt · Change of possession';
    } else if (p.interception) {
      if (s.overtime) this.failedOvertime(); else this.possession(other(team), clamp(100 - (p.spot + Math.max(0, p.gain)), 1, 99));
      message = 'Intercepted!';
    } else {
      const spot = Math.round(clamp(p.spot + p.gain, 1, 100) * 100) / 100;
      if (spot >= 99.995 && p.success) {
        score = 6; message = `Touchdown ${team === 'michigan' ? 'Michigan' : 'Ohio State'}! Six points. Extra-point kick coming up.`;
        s.pendingTry = { team, stage: 'awaiting' };
      } else {
        s.spot = p.kind === 'pass' && !p.success ? p.spot : spot;
        message = p.kind === 'pass' && !p.success ? 'Incomplete pass' : `${p.family} · ${Math.round(s.spot - p.spot)} yards`;
        if (s.spot >= s.target - 0.005) { s.down = 1; s.target = Math.min(100, s.spot + 10); message += ' · First down!'; }
        else if (++s.down > 4) {
          if (s.overtime) this.failedOvertime(); else this.possession(other(team), 100 - s.spot);
          message += ' · Turnover on downs';
        }
      }
    }
    s.scores[team] += score;
    if (s.scores.osu > s.scores.michigan) {
      // Bounded fault recovery: never silently clamp a score or replay the bad random plan forever.
      const failed = this.recovered;
      this.state = copy(this.checkpoint); this.state.scores = before;
      if (failed) { this.state.phase = 'fault'; this.state.message = 'Game paused · Retry game day'; }
      else {
        this.recovered = true; this.state.phase = 'live'; this.state.time = 0;
        this.state.plan = { ...p, kind: 'pass', gain: 0, success: false, interception: false, duration: 2, family: 'Incomplete pass' };
      }
      return;
    }
    this.recovered = false; s.message = message; s.phase = 'result'; s.time = 0;
    this.history.push(p.family); if (this.history.length > 32) this.history.shift();
    this.emit(score ? 'score' : p.kind === 'kick' ? 'kickResult' : 'play', message, { team });
    if (s.overtime && p.extraPoint) this.finish();
    else this.checkpoint = copy(s);
  }
  failedOvertime() { this.state.otFailures++; this.possession('michigan', 75); }
  nextQuarter() {
    const s = this.state;
    if (s.quarter >= 4) {
      if (s.scores.michigan > s.scores.osu) this.finish();
      else { s.overtime = true; s.clock = 0; s.phase = 'huddle'; s.time = 0; this.possession('michigan', 75); s.message = 'Overtime · Next Michigan touchdown wins'; this.checkpoint = copy(s); }
      return;
    }
    s.quarter++; s.clock = 180; s.time = 0; s.plan = null;
    if (s.quarter === 2 || s.quarter === 4) s.michiganDirection *= -1;
    s.phase = s.quarter === 3 ? 'halftime' : 'huddle';
    s.message = s.phase === 'halftime' ? 'Halftime' : `Quarter ${s.quarter}`;
    this.checkpoint = copy(s); this.emit('quarter', s.message);
  }
  endForDeparture() {
    const s = this.state; s.phase = 'final'; s.time = 0; s.endReason = 'departure';
    s.pendingTry = null; s.plan = null; s.message = 'Game ended · Left the stadium';
    this.events.length = 0; this.interrupted = false; this.checkpoint = copy(s);
  }
  endForRush() {
    const s = this.state;
    s.phase = 'final'; s.time = 0; s.endReason = 'fieldRush'; this.interrupted = false;
    s.message = s.scores.michigan > s.scores.osu ? 'Field rushed! Final · Michigan wins!' : 'Field rushed! Game ended in a tie';
    this.checkpoint = copy(s); this.emit('final', s.message, { reason: 'fieldRush' });
  }
  finish() { const s = this.state; s.phase = 'final'; s.time = 0; s.message = 'Michigan wins! Go Blue!'; this.checkpoint = copy(s); this.emit('final', s.message, { team: 'michigan' }); }
  interrupt() { if (!this.interrupted) { this.interrupted = true; this.events.length = 0; } }
  resume() {
    if (!this.interrupted) return;
    if (this.state.phase === 'live') this.state = copy(this.checkpoint);
    this.interrupted = false;
  }
  snapshot() { return { version: 1, state: copy(this.state.phase === 'live' ? this.checkpoint : this.state), interrupted: this.interrupted }; }
  restore(snapshot) {
    const s = snapshot?.state;
    if (snapshot?.version !== 1 || s?.version !== 1 || !['michigan', 'osu'].includes(s.possession) ||
      !['huddle', 'lineup', 'result', 'halftime', 'final'].includes(s.phase) ||
      (s.pendingTry != null && (!['michigan', 'osu'].includes(s.pendingTry.team) || !['awaiting', 'kicking'].includes(s.pendingTry.stage) || s.pendingTry.team !== s.possession)) ||
      ![s.spot, s.clock, s.quarter, s.seed, s.playId, s.time, s.target, s.down, s.michiganDirection, s.otFailures].every(Number.isFinite) ||
      s.spot < 1 || s.spot > 100 || s.down < 1 || s.down > 4 || s.clock < 0 || s.clock > 180 ||
      s.quarter < 1 || s.quarter > 4 || Math.abs(s.michiganDirection) !== 1 ||
      ![s.scores?.michigan, s.scores?.osu].every(v => Number.isInteger(v) && v >= 0 && v <= 999) || s.scores.osu > s.scores.michigan) return false;
    this.state = copy(s); this.checkpoint = copy(s); this.interrupted = !!snapshot.interrupted; this.events = []; return true;
  }
  // Render-only poses in field-local metres. Rules never read back GPU state.
  view() {
    const s = this.state, p = s.plan, playing = p && ['live', 'result'].includes(s.phase);
    const team = playing ? p.team : s.possession, direction = playing ? p.direction : this.direction();
    const spot = playing ? p.spot : s.spot, line = (spot - 50) * FIELD.yard * direction;
    const time = playing ? Math.min(s.phase === 'result' ? p.duration : s.time, p.duration) : 0;
    const progress = playing ? clamp((time - 1) / 6, 0, 1) : 0;
    const gain = playing ? p.gain * FIELD.yard * progress : 0;
    const carrier = p?.index === 2 ? 0 : p?.kind === 'run' ? 5 : 7;
    const targetX = (p?.side || 1) * (p?.kind === 'run' ? 5 : 12);
    const offense = [], defense = [];
    const xs = [0, -2.4, -1.2, 1.2, 2.4, 1, -10, 10, -18, 18, 4];
    const zs = [-4, 0, 0, 0, 0, -7, 0, 0, 0, 0, -3];
    for (let i = 0; i < 11; i++) {
      const move = i >= 5 ? progress : progress * 0.18;
      let x = xs[i] + (i === carrier ? (targetX - xs[i]) * progress : Math.sin(i) * move * 2);
      let z = line + direction * (zs[i] * (1 - move) + gain * move / Math.max(progress, 0.001));
      if (i === 0 && carrier !== 0) { x = 0; z = line - direction * (4 + Math.min(2, time * 0.4)); }
      offense.push({ team, number: i + 1, x, z, y: 0, heading: direction > 0 ? 0 : Math.PI, run: playing && time > 0.8 });
      const pursue = clamp((time - 3) / 4, 0, 1);
      defense.push({ team: other(team), number: i + 21, x: xs[i] * (1 - pursue) + (targetX + (i - 5) * 1.5) * pursue,
        z: line + direction * ((i >= 6 ? 11 : 2) * (1 - pursue) + ((p?.gain || 0) * FIELD.yard + (i - 5) * 0.5) * pursue), y: 0,
        heading: direction > 0 ? Math.PI : 0, run: playing && time > 0.8 });
    }
    let ball = { ...offense[0], y: 1.25 };
    if (playing && p.kind === 'run' && time > 1) ball = { ...offense[carrier], y: 1.05 };
    if (playing && p.kind === 'pass' && time > 2) {
      const f = clamp((time - 2) / 1.4, 0, 1), targetZ = line + direction * p.gain * FIELD.yard * 0.4;
      const catchX = 10 + (targetX - 10) * 0.4;
      ball = { x: catchX * f, z: offense[0].z * (1 - f) + targetZ * f, y: 1.2 + Math.sin(f * Math.PI) * 4 };
      if (time > 3.4) ball = p.interception ? { ...defense[5], y: 1.05 } : p.success ? { ...offense[carrier], y: 1.05 } : { x: targetX, z: targetZ, y: 0.15 };
    }
    if (playing && p.kind === 'kick') {
      const holderZ = line - direction * 6;
      offense[0].x = 1 - clamp((time - 0.7) / 0.5, 0, 1);
      offense[0].z = holderZ - direction * (1 - clamp((time - 0.7) / 0.5, 0, 1));
      offense[0].kick = time >= 1.1 && time <= 1.8;
      offense[5].x = 0; offense[5].z = holderZ;
      if (time < 1.2) {
        const snap = clamp(time / 0.6, 0, 1);
        ball = { x: 0, z: line + (holderZ - line) * snap, y: 0.3 + Math.sin(snap * Math.PI) * 0.5 };
      } else {
        const flight = clamp((time - 1.2) / 3, 0, 1);
        const goalZ = direction * (FIELD.length / 2 + FIELD.endZone + 0.6);
        ball = { x: p.success ? 0 : 8 * flight, z: holderZ + (goalZ - holderZ) * flight,
          y: 0.3 + flight * 3.6 + Math.sin(flight * Math.PI) * 12 };
      }
    } else if (playing && p.kind === 'punt') {
      const flight = clamp((time - 1) / 3, 0, 1);
      ball = { x: 0, z: line + direction * p.gain * FIELD.yard * flight, y: 0.3 + Math.sin(flight * Math.PI) * 12 };
    }
    return { actors: [...offense, ...defense], ball, kicking: !!(playing && p.kind === 'kick'), phase: s.phase, time, message: s.message };
  }
}
