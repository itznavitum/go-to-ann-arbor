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
