import { FootballSim } from './football-sim.js';
import { FIELD, arrivalCandidates, fieldCrossing, onField, witnessed, segmentBox, clamp } from './stadium-space.js';
export const MATCH_SPEED = 3;
const CHANTS = ['You suck! You suck!', 'Go Blue!', "Let's go Blue!"];

// Pure orchestration: visual/audio/city adapters are injected, enabling isolated lifecycle tests.
export class StadiumEvent {
  constructor(deps) {
    this.d = deps; this.generation = 0; this.sim = new FootballSim(); this.active = false; this.ready = false; this.disposed = false;
    this.time = 0; this.counter = 0; this.epoch = 1; this.full = true; this.cooldown = 0; this.chantCooldown = 0;
    this.bottles = []; this.pending = []; this.previous = new Map(); this.accumulator = 0; this.clearTime = 0;
    this.rearm = 5; this.rushing = false; this.crowdRushing = false; this.aiming = false; this.charge = null; this.captionUntil = 0; this.pulseUntil = 0; this.finalTime = 0;
  }
  notice(text) { this.d.notice?.(text); }
  caption(text, seconds = 5) { this.captionText = text; this.captionUntil = this.time + seconds; this.d.caption?.(text); }
  speak(text, rank = 2) { this.caption(text, Math.min(12, Math.max(3, text.length / 13))); this.d.say?.(text, rank); }
  async enter() {
    if (this.disposed || this.preparing) return false;
    if (!this.d.arrive(arrivalCandidates(this.d.space))) { this.notice('No clear sideline arrival. Try again.'); return false; }
    this.previous.clear(); this.cancelAim(); this.rushing = false; this.crowdRushing = false; this.sim.interrupted = false; this.clearTime = 0;
    if (this.active && this.ready) { this.d.visuals?.crowd.setRush(false); this.notice('Back on the Michigan sideline'); return true; }
    if (this.sim.state.endReason === 'departure') this.sim = new FootballSim(5 + ++this.epoch);
    const generation = ++this.generation;
    this.preparing = true; this.notice('Preparing Big House game day…');
    try {
      const visuals = await this.d.createVisuals();
      if (this.disposed || generation !== this.generation) { this.disposeVisuals(visuals); return false; }
      this.d.visuals = visuals;
      if (!this.inArea()) { this.leaveStadium(); return false; }
      this.active = true; this.ready = true; this.speak(this.scoreCall('Welcome to the Big House!'));
      this.notice('Game day · Watch from the sideline or open the Block M actions'); return true;
    } catch (error) { if (generation !== this.generation) return false; this.disposeVisuals(); this.notice('Game day could not start. Press Block M to retry.'); this.d.log?.(error); return false; }
    finally { if (generation === this.generation) this.preparing = false; }
  }
  scoreCall(prefix = '') { const s = this.sim.state; return `${prefix} Michigan ${s.scores.michigan}. Ohio State ${s.scores.osu}.`; }
  available() { return this.ready && this.near && this.d.player().mode === 'person' && !this.d.player().blocked; }
  command(action) {
    if (action === 'enter' || action === 'return') return this.enter();
    if (action === 'newgame' && this.active) {
      this.sim = new FootballSim(5 + ++this.epoch); this.finalTime = 0;
      this.rushing = this.crowdRushing = false; this.d.visuals?.crowd.setRush(false);
      return this.enter();
    }
    if (!this.available()) return false;
    if (action === 'drink' && this.full && !this.drinking && !this.aiming && this.cooldown <= 0) { this.drinking = 1.2; this.notice('Fireball!'); return true; }
    if (action === 'aim' && !this.drinking && this.cooldown <= 0) { this.aiming = true; this.charge = null; return true; }
    if (action === 'chant' && this.chantCooldown <= 0) {
      this.chantCooldown = 6; const text = CHANTS[(this.chantIndex || 0) % CHANTS.length]; this.chantIndex = (this.chantIndex || 0) + 1;
      this.speak(text, 1); this.pulseUntil = this.time + 4; return true;
    }
    if (action === 'rush') {
      if (!this.d.rushTo(this.d.space.world(-FIELD.width / 2 + 1.5, 0))) return false;
      this.previous.clear(); this.sim.endForRush(); this.fieldEntry(this.d.player().position);
      this.crowdRushing = true; this.d.visuals?.crowd.setRush(true); this.pulseUntil = this.time + 12;
      this.caption('Game over! Michigan fans are rushing the field!'); return true;
    }
    return false;
  }
  cancelAim() { this.aiming = false; this.charge = null; }
  chargeStart() { if (this.aiming && this.charge === null) this.charge = this.time; }
  velocity() {
    const dir = this.d.aim(), y = clamp(dir.y + 0.35, 0.15, 0.85), flat = Math.hypot(dir.x, dir.z) || 1;
    const speed = 7 + 9 * clamp(this.time - (this.charge ?? this.time), 0, 1), horizontal = Math.sqrt(1 - y * y);
    return { x: dir.x / flat * horizontal * speed, y: y * speed, z: dir.z / flat * horizontal * speed };
  }
  throwBottle() {
    if (!this.available() || !this.aiming) return false;
    if (this.bottles.length >= 12) { this.notice('Too many bottles in the air'); return false; }
    const origin = { ...this.d.hand() }, velocity = this.velocity();
    const id = `${this.epoch}:throw:${++this.counter}`;
    this.bottles.push({ ...origin, velocity, age: 0, spin: 0 });
    this.observe(id, 'stadiumThrow', origin); this.cancelAim(); this.full = true; this.cooldown = 1;
    this.gesture = 0.4; return true;
  }
  observe(id, kind, position) {
    const seen = witnessed(position, this.d.visuals?.actors.staff || [], this.d.solids?.() || []);
    this.pending.push({ id, kind, seen, left: 0.4 }); if (this.pending.length > 12) this.pending.shift();
    if (seen) this.notice('Stadium staff saw you!');
  }
  fieldEntry(position, report = true) {
    if (this.rushing) return;
    this.rushing = true; this.cancelAim();
    if (this.sim.state.phase === 'final') { this.crowdRushing = true; this.d.visuals?.crowd.setRush(true); this.pulseUntil = this.time + 10; this.caption('Rush the field! Go Blue!'); }
    else { this.caption('You’re on the field — the game keeps going!');
      if (report && this.rearm >= 5) this.observe(`${this.epoch}:entry:${++this.counter}`, 'stadiumEntry', { ...position, y: position.y + 1.2 });
    }
    this.rearm = 0; this.clearTime = 0;
  }
  beforeController(dt) {
    if (!this.active) return;
    const p = this.d.player();
    if (p.moving || p.mode !== 'person' || p.blocked) { this.drinking = 0; this.gesture = 0; }
    this.d.pose?.(this.drinking ? 'drink' : this.gesture > 0 ? 'throw' : null);
  }
  inArea() {
    const at = this.d.player().position;
    return this.d.inArea ? this.d.inArea(at) : Math.hypot(at.x - this.d.center.x, at.z - this.d.center.z) <= 200;
  }
  leaveStadium() {
    // End silently: no queued final-score announcement may outlive the stadium visit.
    const ended = this.sim; ended.endForDeparture(); this.reset(); this.sim = ended;
    this.d.render?.(this);
  }
  update(dt, { hidden = false, map = false } = {}) {
    if (this.disposed || (!this.active && !this.preparing)) return;
    if (!this.inArea()) { this.leaveStadium(); return; }
    if (!this.active) return;
    const players = this.d.players(), p = players[0];
    this.near = true;
    const suspended = hidden || map;
    this.d.visuals?.actors.setVisible(this.near); this.d.visuals?.crowd.setVisible(this.near);
    if (suspended) { this.cancelAim(); this.drinking = 0; this.d.pose?.(null); this.d.ambience?.(0, 0); this.d.stopSpeech?.(); this.d.caption?.(''); this.accumulator = 0; this.d.render?.(this); return; }
    this.time += dt; this.cooldown = Math.max(0, this.cooldown - dt); this.chantCooldown = Math.max(0, this.chantCooldown - dt);
    if (this.drinking) { this.drinking -= dt; if (this.drinking <= 0) { this.drinking = 0; this.full = false; this.caption('Empty shooter · Aim and throw'); } }
    this.gesture = Math.max(0, (this.gesture || 0) - dt);
    if (p.mode !== 'person' || p.blocked) { this.cancelAim(); this.drinking = 0; }
    let occupied = false, clear = true;
    for (let i = 0; i < players.length; i++) {
      const player = players[i], local = this.d.space.local(player.position), previous = this.previous.get(i);
      const radius = player.mode === 'person' ? 0.48 : 2.4;
      const continuous = previous && previous.mode === player.mode && Math.hypot(local.x - previous.p.x, local.z - previous.p.z) < 8 && previous.epoch === player.epoch;
      const crossing = continuous ? fieldCrossing(previous.p, local, radius) : onField(local, radius) ? 0 : null;
      if (crossing !== null) {
        occupied = true;
        const at = continuous ? this.d.space.world(previous.p.x + (local.x - previous.p.x) * crossing, previous.p.z + (local.z - previous.p.z) * crossing, previous.p.y + (local.y - previous.p.y) * crossing) : player.position;
        this.fieldEntry(at, i === 0 && player.mode === 'person');
      }
      if (onField(local, radius + 2)) clear = false;
      this.previous.set(i, { p: local, mode: player.mode, epoch: player.epoch });
    }
    this.rearm = clear ? this.rearm + dt : 0;
    this.clearTime = clear && !occupied ? this.clearTime + dt : 0;
    if (this.rushing && this.clearTime >= 2) this.rushing = false;
    // Field occupancy never pauses play. Only match time is accelerated; props/input stay in real time.
    this.accumulator = Math.min(0.1, this.accumulator + dt * MATCH_SPEED);
    while (this.accumulator >= 1 / 30) { this.sim.step(); this.accumulator -= 1 / 30; }
    for (const event of this.sim.drain()) {
      if (event.kind === 'score' || event.kind === 'final') { this.pulseUntil = this.time + 9; this.speak(this.scoreCall(event.text)); }
      else if (event.kind === 'kickAttempt' || event.kind === 'kickResult') this.speak(event.text);
      else if (event.kind === 'quarter') this.speak(this.scoreCall(event.text));
      else this.caption(event.text, 3);
    }
    for (let i = this.pending.length - 1; i >= 0; i--) {
      const r = this.pending[i]; r.left -= dt;
      if (r.left <= 0) { if (r.seen) this.d.report?.(r.kind, r.id, this.epoch); this.pending.splice(i, 1); }
    }
    this.updateBottles(dt);
    const pulse = clamp((this.pulseUntil - this.time) / 8, 0, 1), view = this.sim.view();
    const obstacles = this.rushing ? players.map(p => this.d.space.local(p.position)) : [];
    this.d.visuals?.actors.update(view, this.time * MATCH_SPEED, pulse, obstacles);
    this.d.visuals?.crowd.update(this.time, pulse, this.sim.state.phase === 'final', this.d.reduced?.());
    this.d.ambience?.(1, pulse);
    this.d.board?.set(this.sim.state); this.d.render?.(this);
    if (this.captionText && this.time > this.captionUntil) { this.captionText = ''; this.d.caption?.(''); }
    if (this.sim.state.phase === 'final') {
      this.finalTime += dt;
      if (this.finalTime > 15 && this.sim.state.endReason !== 'fieldRush') { this.sim = new FootballSim(5 + ++this.epoch); this.finalTime = 0; this.speak('A new game at the Big House! Go Blue!'); }
    }
  }
  updateBottles(dt) {
    const solids = this.d.solids?.() || [];
    for (let i = this.bottles.length - 1; i >= 0; i--) {
      const b = this.bottles[i], prev = { x: b.x, y: b.y, z: b.z };
      b.age += dt; b.velocity.y -= 9.8 * dt;
      b.x += b.velocity.x * dt; b.y += b.velocity.y * dt; b.z += b.velocity.z * dt; b.spin += dt * 12;
      let earliest = 2;
      for (const box of solids) { const hit = segmentBox(prev, b, box); if (hit !== null) earliest = Math.min(earliest, hit); }
      const floor = this.d.floor(b.x, b.z), hitFloor = b.y <= floor + 0.1;
      if (earliest <= 1 || hitFloor || b.age > 6) {
        if (earliest <= 1) { b.x = prev.x + (b.x - prev.x) * earliest; b.y = prev.y + (b.y - prev.y) * earliest; b.z = prev.z + (b.z - prev.z) * earliest; }
        if (b.age <= 6 && (!this.d.crowdAt || this.d.crowdAt(b.x, b.z))) { this.d.visuals?.crowd.react(b, this.time); this.caption('Hey! Watch where you throw that!', 2.5); }
        this.bottles.splice(i, 1);
      }
    }
    let preview = [];
    if (this.aiming) {
      const at = this.d.hand(), v = this.velocity();
      preview = Array.from({ length: 32 }, (_, i) => { const t = i / 12; return { x: at.x + v.x * t, y: at.y + v.y * t - 4.9 * t * t, z: at.z + v.z * t }; });
    }
    this.d.visuals?.actors.setProps?.(this.bottles, this.available() ? this.d.hand() : null, preview);
  }
  snapshot() { return { version: 1, active: this.active, sim: this.sim.snapshot(), time: this.time, epoch: this.epoch, counter: this.counter,
    full: this.full, cooldown: this.cooldown, chantCooldown: this.chantCooldown, pending: this.pending.map(r => ({ ...r })), finalTime: this.finalTime, rushing: this.rushing, crowdRushing: this.crowdRushing }; }
  async restore(s) {
    if (s?.version !== 1 || !s.active || ![s.time, s.epoch, s.counter, s.cooldown, s.chantCooldown].every(Number.isFinite) || !this.sim.restore(s.sim)) return false;
    this.time = s.time; this.epoch = s.epoch; this.counter = s.counter; this.full = !!s.full; this.cooldown = Math.max(0, s.cooldown); this.chantCooldown = Math.max(0, s.chantCooldown);
    this.pending = (Array.isArray(s.pending) ? s.pending : []).slice(0, 12).filter(r => typeof r.id === 'string' && ['stadiumThrow', 'stadiumEntry'].includes(r.kind) && Number.isFinite(r.left));
    this.finalTime = s.finalTime || 0; this.rushing = !!s.rushing; this.crowdRushing = !!s.crowdRushing;
    // Old snapshots may contain an intrusion pause; restore the checkpoint but always play on.
    this.sim.interrupted = false;
    const generation = ++this.generation; this.preparing = true;
    let visuals;
    try { visuals = await this.d.createVisuals(); }
    finally { if (generation === this.generation) this.preparing = false; }
    if (this.disposed || generation !== this.generation) { this.disposeVisuals(visuals); return false; }
    this.disposeVisuals(); this.d.visuals = visuals;
    if (!this.inArea()) { this.leaveStadium(); return false; }
    this.active = this.ready = true; this.d.visuals.crowd.setRush(this.crowdRushing); this.previous.clear(); return true;
  }
  disposeVisuals(visuals = this.d.visuals) { visuals?.actors.dispose(); visuals?.crowd.dispose(); if (visuals === this.d.visuals) this.d.visuals = null; }
  reset() { this.generation++; this.preparing = false; this.near = false; this.accumulator = 0; this.finalTime = 0; this.full = true; this.cooldown = this.chantCooldown = 0; this.captionText = ''; this.cancelAim(); this.drinking = 0; this.d.pose?.(null); this.disposeVisuals(); this.d.board?.reset(); this.d.ambience?.(0, 0); this.d.stopSpeech?.(); this.d.caption?.(''); this.active = this.ready = false; this.sim = new FootballSim(); this.pending = []; this.bottles = []; this.previous.clear(); this.rushing = this.crowdRushing = false; }
  dispose() { if (this.disposed) return; this.disposed = true; this.reset(); }
}
