import test from 'node:test';
import assert from 'node:assert/strict';
import { stadiumSpace, stadiumAreaContains, arrivalCandidates, fieldCrossing, witnessed, segmentBox, onField } from '../Web/js/stadium-space.js';
test('pitch transforms round trip and arrivals clear the field', () => {
  for (const angle of [0, 0.3, 1.6, -2]) {
    const space = stadiumSpace({ cx: -29, cz: 1529, angle }, 200);
    const p = space.local(space.world(14, -32, 1));
    assert.ok(Math.abs(p.x - 14) < 1e-9 && Math.abs(p.z + 32) < 1e-9 && p.y === 1);
    for (const at of arrivalCandidates(space)) assert.equal(onField(space.local(at), 2.48), false);
  }
});
test('sweeps catch field crossings but not overhead flight', () => {
  assert.ok(fieldCrossing({ x: -40, y: 0, z: 0 }, { x: 40, y: 0, z: 0 }) !== null);
  assert.equal(fieldCrossing({ x: -40, y: 10, z: 0 }, { x: 40, y: 10, z: 0 }), null);
});
test('staff must face nearby throws and solids block sight', () => {
  const eye = { x: 0, y: 1.7, z: 0, heading: 0 }, at = { x: 0, y: 1.5, z: 10 };
  assert.equal(witnessed(at, [eye]), true);
  assert.equal(witnessed(at, [{ ...eye, heading: Math.PI }]), false);
  const wall = { minX: -2, maxX: 2, minY: 0, maxY: 3, minZ: 4, maxZ: 5 };
  assert.equal(witnessed(at, [eye], [wall]), false);
  assert.equal(witnessed({ ...at, z: 31 }, [eye]), false);
  assert.equal(segmentBox(eye, at, wall), 0.4);
});

test('all Michigan fans reach the field while all OSU fans stay in their seats', async () => {
  const { STADIUM } = await import('../Web/js/stadium-geodata.js');
  const { crowdRushPath, crowdRushPosition, seatPoint } = await import('../Web/js/stadium-space.js');
  const space = stadiumSpace(STADIUM.pitch, 200);
  let count = 0, home = 0, away = 0;
  for (let row = 0; row < 72; row++) for (let k = 0; k < 216; k++) {
    if (k % 18 === 0) continue;
    const seat = { ...seatPoint(STADIUM, row, k / 216 * Math.PI * 2, 214.97), row, away: k > 216 * 0.65 && k < 216 * 0.75 };
    const path = crowdRushPath(seat, STADIUM, space, count++);
    assert.deepEqual(crowdRushPosition(path, 0), { x: seat.x, y: seat.y, z: seat.z });
    if (seat.away) {
      assert.equal(path.participates, false); away++;
      assert.deepEqual(crowdRushPosition(path, 30), { x: seat.x, y: seat.y, z: seat.z }); continue;
    }
    home++;
    const end = space.local(crowdRushPosition(path, 30));
    assert.equal(onField(end), true);
    assert.ok(Math.abs(end.y) < 1e-8);
  }
  assert.equal(count, 14688); assert.equal(home, 13248); assert.equal(away, 1440);
});

test('crowd chant assets contain non-silent PCM audio rather than empty speech-service files', async () => {
  const { readFile } = await import('node:fs/promises');
  const { CHANT_ASSETS } = await import('../Web/js/stadium-audio.js');
  assert.equal(Object.keys(CHANT_ASSETS).length, 3);
  for (const url of Object.values(CHANT_ASSETS)) {
    const bytes = await readFile(new URL(url));
    assert.equal(bytes.toString('ascii', 0, 4), 'RIFF'); assert.equal(bytes.toString('ascii', 8, 12), 'WAVE');
    assert.ok(bytes.length > 50000);
    let peak = 0; for (let i = 44; i < bytes.length - 1; i += 2) peak = Math.max(peak, Math.abs(bytes.readInt16LE(i)));
    assert.ok(peak > 1000 && peak < 32767);
  }
});


test('stadium exit follows the outer bowl outline with a small apron', async () => {
  const { STADIUM } = await import('../Web/js/stadium-geodata.js');
  assert.equal(stadiumAreaContains({ x: STADIUM.cx, z: STADIUM.cz }, STADIUM), true);
  for (let k = 0; k < STADIUM.rOut.length; k++) {
    const angle = k / STADIUM.rOut.length * Math.PI * 2;
    const at = offset => ({ x: STADIUM.cx + Math.cos(angle) * (STADIUM.rOut[k] + offset), z: STADIUM.cz + Math.sin(angle) * (STADIUM.rOut[k] + offset) });
    assert.equal(stadiumAreaContains(at(19), STADIUM), true);
    assert.equal(stadiumAreaContains(at(21), STADIUM), false);
  }
});

test('stadium audio stop hard-mutes the shared output including reverb and cancels late chants', async t => {
  const { createStadiumAudio } = await import('../Web/js/stadium-audio.js');
  const gains = [], nodes = []; let release;
  const loaded = new Promise(resolve => { release = resolve; });
  t.mock.method(globalThis, 'fetch', async () => { await loaded; return { ok: true, arrayBuffer: async () => new ArrayBuffer(0) }; });
  const param = () => ({ value: 0, setValueAtTime(v) { this.value = v; }, setTargetAtTime(v) { this.value = v; },
    linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, cancelScheduledValues() {} });
  const node = () => {
    const value = { connections: [], gain: param(), frequency: param(), playbackRate: param(), pan: param(), started: false, stopped: false,
      connect(to) { this.connections.push(to); return to; }, disconnect() {}, start() { this.started = true; }, stop() { this.stopped = true; } };
    nodes.push(value); return value;
  };
  const destination = {}, context = { currentTime: 1, sampleRate: 64, state: 'running',
    createGain() { const gain = node(); gains.push(gain); return gain; }, createBiquadFilter: node,
    createBufferSource: node, createOscillator: node, createStereoPanner: node, createConvolver: node,
    createBuffer(channels, length) { return { getChannelData: () => new Float32Array(length) }; },
    decodeAudioData: async () => ({ duration: 2 }) };
  const audio = createStadiumAudio(context, destination);
  audio.update(1, 1); audio.say('You suck! You suck!', 1);
  assert.equal(gains[0].gain.value, 1);
  assert.deepEqual(nodes.filter(n => n.connections.includes(destination)), [gains[0]]);
  audio.stop(); assert.equal(gains[0].gain.value, 0);
  const started = nodes.filter(n => n.started).length;
  release(); await new Promise(resolve => setImmediate(resolve));
  assert.equal(nodes.filter(n => n.started).length, started);
  assert.ok(nodes.filter(n => n.started).slice(1).every(n => n.stopped));
  audio.update(1, 0); assert.equal(gains[0].gain.value, 1);
  audio.dispose();
});
