// Pure geometry shared by the stadium renderer, event, and Node tests.
export const FIELD = Object.freeze({ width: 48.8, length: 91.4, endZone: 9.1, yard: 0.914 });
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export function stadiumSpace(pitch, y = 0) {
  const a = Math.PI / 2 - pitch.angle, c = Math.cos(a), s = Math.sin(a);
  return {
    y,
    world(x, z, h = 0) { return { x: pitch.cx + c * x + s * z, y: y + h, z: pitch.cz - s * x + c * z }; },
    local(p) { const x = p.x - pitch.cx, z = p.z - pitch.cz; return { x: c * x - s * z, y: p.y - y, z: s * x + c * z }; }
  };
}
// The stadium footprint plus a small exit apron, independent of camera orbit or other players.
export function stadiumAreaContains(at, stadium, apron = 20) {
  const dx = at.x - stadium.cx, dz = at.z - stadium.cz;
  const n = stadium.rOut.length, f = ((Math.atan2(dz, dx) / (2 * Math.PI) + 1) % 1) * n;
  const k = Math.floor(f), t = f - k;
  const edge = stadium.rOut[k] * (1 - t) + stadium.rOut[(k + 1) % n] * t;
  return Math.hypot(dx, dz) <= edge + apron;
}
export function arrivalCandidates(space) {
  return [0, -5, 5, -10, 10].map(z => space.world(-FIELD.width / 2 - 3.2, z));
}
export function onField(p, margin = 0) {
  return Math.abs(p.x) <= FIELD.width / 2 + margin && Math.abs(p.z) <= FIELD.length / 2 + FIELD.endZone + margin && p.y >= -0.25 && p.y < 2.5;
}
// Slab intersection returns earliest contact along a swept segment, including a start inside.
export function segmentBox(a, b, box) {
  let lo = 0, hi = 1;
  for (const axis of ['x', 'y', 'z']) {
    const d = b[axis] - a[axis], min = box['min' + axis.toUpperCase()], max = box['max' + axis.toUpperCase()];
    if (Math.abs(d) < 1e-9) { if (a[axis] < min || a[axis] > max) return null; continue; }
    const t0 = (min - a[axis]) / d, t1 = (max - a[axis]) / d;
    lo = Math.max(lo, Math.min(t0, t1)); hi = Math.min(hi, Math.max(t0, t1));
    if (lo > hi) return null;
  }
  return lo;
}
export function fieldCrossing(a, b, radius = 0.48) {
  return segmentBox(a, b, { minX: -FIELD.width / 2 - radius, maxX: FIELD.width / 2 + radius,
    minY: -0.25, maxY: 2.5, minZ: -FIELD.length / 2 - FIELD.endZone - radius, maxZ: FIELD.length / 2 + FIELD.endZone + radius });
}
export function witnessed(at, staff, occluders = []) {
  return staff.some(w => {
    const dx = at.x - w.x, dy = at.y - w.y, dz = at.z - w.z, d = Math.hypot(dx, dy, dz);
    if (d > 30 || d < 0.01 || (dx * Math.sin(w.heading) + dz * Math.cos(w.heading)) / Math.hypot(dx, dz) < 0.5) return false;
    return !occluders.some(box => { const hit = segmentBox(w, at, box); return hit !== null && hit > 0.001 && hit < 0.999; });
  });
}
export function seatPoint(stadium, row, angle, ground) {
  const n = stadium.rIn.length, f = ((angle / (2 * Math.PI)) % 1 + 1) % 1 * n, k = Math.floor(f), t = f - k;
  const ri = stadium.rIn[k] * (1 - t) + stadium.rIn[(k + 1) % n] * t;
  const ro = stadium.rOut[k] * (1 - t) + stadium.rOut[(k + 1) % n] * t;
  const u = (row + 0.5) / 72, r = ri + 1.6 + (ro - 6.5 - ri - 1.6) * u;
  return { x: stadium.cx + Math.cos(angle) * r, y: ground - 13.6 + 18.6 * (row + 1) / 72, z: stadium.cz + Math.sin(angle) * r };
}

// Precompute one path per existing seat; the renderer moves the actual crowd, not duplicates.
export function crowdRushPath(seat, stadium, space, index) {
  const angle = Math.atan2(seat.z - stadium.cz, seat.x - stadium.cx);
  const aisleAngle = Math.round(angle / (Math.PI / 6)) * Math.PI / 6;
  const k = ((Math.round(aisleAngle / (2 * Math.PI) * stadium.rIn.length) % stadium.rIn.length) + stadium.rIn.length) % stadium.rIn.length;
  const inner = stadium.rIn[k], radius = Math.hypot(seat.x - stadium.cx, seat.z - stadium.cz);
  const at = (r, y) => ({ x: stadium.cx + Math.cos(aisleAngle) * r, y, z: stadium.cz + Math.sin(aisleAngle) * r });
  const hash = n => { const v = Math.sin((index + 1) * n) * 43758.5453; return v - Math.floor(v); };
  const target = space.world((hash(12.9898) - 0.5) * FIELD.width * 0.93, (hash(78.233) - 0.5) * FIELD.length * 0.94);
  const landing = at(inner - 2.5, space.y);
  return { participates: seat.away !== true, seat, aisle: at(radius, seat.y), wall: at(inner + 0.4, space.y + 1.37), landing, target,
    delay: (seat.row || 0) * 0.012 + hash(39.42) * 0.4, runDuration: Math.max(2, Math.hypot(target.x - landing.x, target.z - landing.z) / 10) };
}
export function crowdRushPosition(path, elapsed, out = {}) {
  if (path.participates === false) { out.x = path.seat.x; out.y = path.seat.y; out.z = path.seat.z; return out; }
  const t = elapsed - path.delay;
  let a, b, u, vault = 0;
  if (t <= 0) { a = b = path.seat; u = 0; }
  else if (t < 0.8) { a = path.seat; b = path.aisle; u = t / 0.8; }
  else if (t < 2.8) { a = path.aisle; b = path.wall; u = (t - 0.8) / 2; }
  else if (t < 3.6) { a = path.wall; b = path.landing; u = (t - 2.8) / 0.8; vault = Math.sin(u * Math.PI) * 1.1; }
  else { a = path.landing; b = path.target; u = Math.min(1, (t - 3.6) / path.runDuration); }
  out.x = a.x + (b.x - a.x) * u; out.y = a.y + (b.y - a.y) * u + vault; out.z = a.z + (b.z - a.z) * u;
  return out;
}
