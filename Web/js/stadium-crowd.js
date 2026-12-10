import * as THREE from 'three/webgpu';
import { seatPoint, stadiumSpace, crowdRushPath, crowdRushPosition } from './stadium-space.js';

// Michigan seated instances become the rushing crowd; no duplicate fan population or per-person AI.
export function createStadiumCrowd({ scene, stadium, ground, lean = false }) {
  const group = new THREE.Group(); group.name = 'GameDayFans'; scene.add(group);
  const bodyGeo = new THREE.ConeGeometry(0.36, 1, 5), headGeo = new THREE.SphereGeometry(0.22, 5, 4);
  const material = new THREE.MeshStandardNodeMaterial({ roughness: 1 });
  const seats = [], matrix = new THREE.Object3D(), sectors = lean ? 144 : 216;
  const space = stadiumSpace(stadium.pitch, ground - 15 + 0.03);
  for (let row = 0; row < 72; row += lean ? 2 : 1) {
    for (let k = 0; k < sectors; k++) {
      if (k % 18 === 0) continue;
      seats.push({ ...seatPoint(stadium, row, k / sectors * Math.PI * 2, ground), row,
        away: k > sectors * 0.65 && k < sectors * 0.75, phase: k % 4 });
    }
  }
  const bodies = new THREE.InstancedMesh(bodyGeo, material, seats.length), heads = new THREE.InstancedMesh(headGeo, material, seats.length);
  bodies.instanceMatrix.setUsage(THREE.DynamicDrawUsage); heads.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  bodies.frustumCulled = heads.frustumCulled = false; group.add(bodies, heads);
  const maize = new THREE.Color(0xffcb05), blue = new THREE.Color(0x00274c), red = new THREE.Color(0xbb0000), white = new THREE.Color(0xd7d7d7), skin = new THREE.Color(0xbd8865);
  function placeFan(i, p, moving = false, time = 0) {
    matrix.position.set(p.x, p.y + 0.55, p.z);
    matrix.rotation.set(moving ? Math.sin(time * 10 + i) * 0.14 : 0, -Math.atan2(p.z - stadium.cz, p.x - stadium.cx), 0);
    matrix.scale.set(1, 1, 1); matrix.updateMatrix(); bodies.setMatrixAt(i, matrix.matrix);
    matrix.position.y += 0.65; matrix.updateMatrix(); heads.setMatrixAt(i, matrix.matrix);
  }
  for (let i = 0; i < seats.length; i++) {
    const p = seats[i]; placeFan(i, p);
    bodies.setColorAt(i, p.away ? i % 3 ? red : white : i % 3 ? maize : blue); heads.setColorAt(i, skin);
  }
  bodies.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true;
  // Bottle reactions remain a small local overlay; they are not used to fake a full rush.
  const cohort = new THREE.InstancedMesh(bodyGeo, material, 20); cohort.count = 0; cohort.frustumCulled = false; group.add(cohort);
  const reactions = []; let rush = false, rushTime = null, paths = null, lastCrowdUpdate = -Infinity, restoreSeats = false;
  const position = {};
  function react(at, time) { reactions.push({ ...at, until: time + 3 }); if (reactions.length > 4) reactions.shift(); }
  function update(time, pulse = 0, celebrate = false, reduced = false) {
    group.position.y = rush || reduced ? 0 : Math.sin(time * 3) * pulse * 0.08;
    if (rush) {
      if (rushTime === null) rushTime = time;
      // Batch matrix uploads at a bounded rate, independent of the faster football clock.
      if (time - lastCrowdUpdate >= (lean ? 1 / 12 : 1 / 20)) {
        for (let i = 0; i < seats.length; i++) {
          if (seats[i].away) continue;
          crowdRushPosition(paths[i], time - rushTime, position);
          if (!reduced) position.y += Math.sin(time * 8 + i) * 0.045;
          placeFan(i, position, !reduced, time);
        }
        bodies.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true; lastCrowdUpdate = time;
      }
    } else if (restoreSeats) {
      for (let i = 0; i < seats.length; i++) placeFan(i, seats[i]);
      bodies.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true; restoreSeats = false;
    }
    for (let i = reactions.length - 1; i >= 0; i--) if (reactions[i].until < time) reactions.splice(i, 1);
    cohort.count = rush ? 0 : reactions.length * 5;
    for (let i = 0; i < cohort.count; i++) {
      const p = reactions[Math.floor(i / 5)], a = i * 2.4;
      matrix.position.set(p.x + Math.cos(a) * 1.3, p.y + 0.5 + Math.sin(time * 8 + i) * 0.15, p.z + Math.sin(a) * 1.3);
      matrix.rotation.set(reduced ? 0 : Math.sin(time * 5 + i) * 0.1, i, 0); matrix.scale.set(1, 1, 1); matrix.updateMatrix();
      cohort.setMatrixAt(i, matrix.matrix); cohort.setColorAt(i, i % 2 ? maize : blue);
    }
    group.updateMatrixWorld(true);
    if (cohort.count) { cohort.instanceMatrix.needsUpdate = true; cohort.instanceColor.needsUpdate = true; }
  }
  return { group, react, update, get fanCount() { return seats.length; }, get rushingCount() { return rush ? seats.filter(seat => !seat.away).length : 0; },
    setRush(on) {
      if (rush === on) return;
      rush = on; rushTime = null; lastCrowdUpdate = -Infinity;
      if (on) paths ??= seats.map((seat, i) => crowdRushPath(seat, stadium, space, i));
      else restoreSeats = true;
    },
    setVisible(on) { group.visible = on; },
    dispose() { group.removeFromParent(); bodyGeo.dispose(); headGeo.dispose(); material.dispose(); bodies.dispose(); heads.dispose(); cohort.dispose(); paths = null; } };
}
