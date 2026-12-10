import * as THREE from 'three/webgpu';

// A small batched puppet rig: each body part is one draw for the whole roster.
export function createStadiumActors({ scene, space, angle, lean = false }) {
  const group = new THREE.Group(); group.name = 'GameDayTeams';
  const origin = space.world(0, 0); group.position.set(origin.x, origin.y, origin.z); group.rotation.y = Math.PI / 2 - angle;
  scene.add(group);
  const resources = [], bodies = [];
  const geometry = new THREE.BoxGeometry(1, 1, 1), sphere = new THREE.SphereGeometry(1, 8, 6);
  resources.push(geometry, sphere);
  const material = new THREE.MeshStandardNodeMaterial({ roughness: 0.85 }); resources.push(material);
  const shapes = [
    ['torso', 0, 1.08, 0, 0.64, 0.65, 0.38], ['helmet', 0, 1.63, 0.02, 0.27, 0.28, 0.29],
    ['leftArm', -0.42, 1.02, 0, 0.18, 0.65, 0.2], ['rightArm', 0.42, 1.02, 0, 0.18, 0.65, 0.2],
    ['leftLeg', -0.17, 0.43, 0, 0.22, 0.72, 0.25], ['rightLeg', 0.17, 0.43, 0, 0.22, 0.72, 0.25]
  ];
  const count = 46, dummy = new THREE.Object3D(), parent = new THREE.Object3D(), matrix = new THREE.Matrix4();
  for (const shape of shapes) {
    const mesh = new THREE.InstancedMesh(shape[0] === 'helmet' ? sphere : geometry, material, count);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; mesh.castShadow = !lean;
    group.add(mesh); bodies.push({ shape, mesh });
  }
  // Jersey numerals are shared canvas materials, rather than individual high-poly uniforms.
  const numbers = [];
  for (let i = 0; i < 22; i++) {
    const canvas = document.createElement('canvas'); canvas.width = 64; canvas.height = 64;
    const ctx = canvas.getContext('2d'); ctx.fillStyle = i < 11 ? '#ffcb05' : '#fff'; ctx.font = 'bold 48px Arial'; ctx.textAlign = 'center'; ctx.fillText(String(i < 11 ? i + 1 : i + 10), 32, 49);
    const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicNodeMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    const geo = new THREE.PlaneGeometry(0.45, 0.45), mesh = new THREE.Mesh(geo, mat); group.add(mesh);
    resources.push(tex, mat, geo); numbers.push(mesh);
  }
  const ballMat = new THREE.MeshStandardNodeMaterial({ color: 0x8c4924, roughness: 0.8 });
  const ball = new THREE.Mesh(sphere, ballMat); ball.scale.set(0.17, 0.13, 0.31); group.add(ball); resources.push(ballMat);
  const lace = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.015, 0.2), new THREE.MeshBasicNodeMaterial({ color: 0xffffff }));
  ball.add(lace); lace.position.y = 0.95; resources.push(lace.geometry, lace.material);
  const staff = Array.from({ length: 12 }, (_, i) => {
    const x = i < 6 ? -28.2 : 28.2, z = ((i % 6) - 2.5) * 13;
    const at = space.world(x, z, 1.7);
    return { ...at, localX: x, localZ: z, heading: Math.atan2(origin.x - at.x, origin.z - at.z) };
  });
  const staticActors = Array.from({ length: 24 }, (_, i) => {
    if (i < 12) { const p = staff[i]; return { team: i < 6 ? 'michigan' : 'osu', x: p.localX, z: p.localZ,
      heading: i < 6 ? Math.PI / 2 : -Math.PI / 2, run: false, staff: true }; }
    return { team: i < 18 ? 'michigan' : 'osu', x: i < 18 ? -29.5 : 29.5, z: (i % 6 - 2.5) * 7, heading: i < 18 ? Math.PI / 2 : -Math.PI / 2, run: false };
  });
  const blue = new THREE.Color(0x00274c), maize = new THREE.Color(0xffcb05), red = new THREE.Color(0xbb0000), silver = new THREE.Color(0xc7c9c7), vest = new THREE.Color(0xff8c25);
  function update(view, elapsed, pulse = 0, obstacles = []) {
    const list = [...view.actors, ...staticActors];
    for (let i = 0; i < list.length; i++) {
      const a = list[i]; let x = a.x, z = a.z;
      // Yield visually during interruption; rules positions remain unchanged.
      for (const p of obstacles) { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d < 1.5) { x += (dx || 0.5) / (d || 0.5) * (1.5 - d); z += dz / (d || 0.5) * (1.5 - d); } }
      parent.position.set(x, a.y || 0, z); parent.rotation.y = a.heading; parent.updateMatrix();
      const phase = elapsed * 9 + i, swing = a.run ? Math.sin(phase) * 0.65 : pulse * Math.sin(phase * 0.4) * 0.3;
      for (const { shape: q, mesh } of bodies) {
        const [name, px, py, pz, sx, sy, sz] = q;
        dummy.position.set(px, py, pz); dummy.scale.set(sx, sy, sz); dummy.rotation.set(0, 0, 0);
        if (name.endsWith('Arm') || name.endsWith('Leg')) dummy.rotation.x = swing * (name.startsWith('left') ? 1 : -1) * (name.endsWith('Arm') ? -1 : 1);
        if (a.kick && name === 'rightLeg') dummy.rotation.x = -1.2;
        dummy.updateMatrix(); matrix.multiplyMatrices(parent.matrix, dummy.matrix); mesh.setMatrixAt(i, matrix);
        const mich = a.team === 'michigan';
        mesh.setColorAt(i, name === 'torso' ? a.staff ? vest : mich ? blue : red : name === 'helmet' ? mich ? maize : silver : mich ? maize : silver);
      }
      if (i < 22) {
        dummy.position.set(0, 1.12, 0.2); dummy.scale.set(1, 1, 1); dummy.rotation.set(0, 0, 0); dummy.updateMatrix();
        numbers[i].matrixAutoUpdate = false; numbers[i].matrix.multiplyMatrices(parent.matrix, dummy.matrix); numbers[i].matrixWorldNeedsUpdate = true;
      }
    }
    for (const { mesh } of bodies) { mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; }
    const ballScale = view.kicking ? 1.7 : 1; ball.scale.set(0.17 * ballScale, 0.13 * ballScale, 0.31 * ballScale);
    ball.position.set(view.ball.x, view.ball.y, view.ball.z); ball.rotation.x = elapsed * 3;
    // The city disables automatic scene-world updates after static setup.
    group.updateMatrixWorld(true);
  }
  const props = new THREE.Group(); props.name = 'GameDayBottles'; scene.add(props);
  const bottleGeo = new THREE.CylinderGeometry(0.045, 0.05, 0.18, 8);
  const label = document.createElement('canvas'); label.width = 256; label.height = 128;
  const lc = label.getContext('2d'); lc.fillStyle = '#e6b258'; lc.fillRect(0, 0, 256, 128); lc.fillStyle = '#a71912'; lc.font = 'bold 35px Arial'; lc.textAlign = 'center'; lc.fillText('FIREBALL', 128, 72);
  const labelTex = new THREE.CanvasTexture(label); labelTex.colorSpace = THREE.SRGBColorSpace;
  const bottleMat = new THREE.MeshStandardNodeMaterial({ color: 0xf1ac42, map: labelTex, roughness: 0.4 });
  const bottles = new THREE.InstancedMesh(bottleGeo, bottleMat, 13); bottles.count = 0; bottles.frustumCulled = false; props.add(bottles);
  const previewGeo = new THREE.BufferGeometry(); previewGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(96), 3));
  const preview = new THREE.Line(previewGeo, new THREE.LineBasicNodeMaterial({ color: 0xffcb05 })); preview.visible = false; preview.frustumCulled = false; props.add(preview);
  function setProps(live, held, points = []) {
    const positions = held ? [...live, held] : live;
    bottles.count = Math.min(13, positions.length);
    for (let i = 0; i < bottles.count; i++) { const p = positions[i]; dummy.position.set(p.x, p.y, p.z); dummy.rotation.set(p.spin || 0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); bottles.setMatrixAt(i, dummy.matrix); }
    props.updateMatrixWorld(true);
    bottles.instanceMatrix.needsUpdate = true; preview.visible = points.length > 0;
    if (points.length) { const a = previewGeo.attributes.position; points.slice(0, 32).forEach((p, i) => a.setXYZ(i, p.x, p.y, p.z)); a.needsUpdate = true; previewGeo.setDrawRange(0, Math.min(32, points.length)); }
  }
  return { group, staff, update, setProps, setVisible(value) { group.visible = value; props.visible = value; }, dispose() { props.removeFromParent(); bottles.dispose(); bottleGeo.dispose(); bottleMat.dispose(); labelTex.dispose(); previewGeo.dispose(); preview.material.dispose(); for (const { mesh } of bodies) mesh.dispose(); group.removeFromParent(); for (const item of new Set(resources)) item.dispose(); } };
}
