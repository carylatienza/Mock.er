import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three-stdlib';
import { BACK_VISIBLE_DEG, isBackVisible } from './backVisible.ts';
import { buildLoadedJersey } from './loadMesh.ts';
import { TEE } from './panels.ts';
import { PRESETS } from './presets.ts';

const file = readFileSync(new URL('../../public/jersey.glb', import.meta.url));
const { scene } = await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.length) as ArrayBuffer, '');
const tee = buildLoadedJersey(scene, TEE)!.geometry;

const SIZE = 260;
/** Draws the garment into a depth buffer and returns the share of it that is back panel. */
function backShare(azimuth: number, elevation: number): number {
  const cam = new THREE.PerspectiveCamera(35, 1, 0.1, 20);
  const a = THREE.MathUtils.degToRad(azimuth), e = THREE.MathUtils.degToRad(elevation);
  cam.position.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(3.1);
  cam.lookAt(0, 0, 0);
  cam.updateMatrixWorld();
  const pos = tee.getAttribute('position'), nrm = tee.getAttribute('normal'), uv = tee.getAttribute('uv');
  const depth = new Float32Array(SIZE * SIZE).fill(Infinity), kind = new Uint8Array(SIZE * SIZE);
  const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], n = new THREE.Vector3(), eye = new THREE.Vector3();
  for (let t = 0; t < pos.count; t += 3) {
    // Seen from outside, or through the neck and sleeves onto the inside.
    n.fromBufferAttribute(nrm, t);
    const outside = eye.copy(cam.position).sub(v[0].fromBufferAttribute(pos, t)).dot(n) > 0;
    const back = uv.getX(t) > 0.5 && uv.getY(t) > 0.5;
    v.forEach((p, k) => p.fromBufferAttribute(pos, t + k).project(cam));
    const [p, q, r] = v.map((w) => [(w.x + 1) * SIZE / 2, (1 - w.y) * SIZE / 2, w.z]);
    const area = (q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1]);
    if (Math.abs(area) < 1e-9) continue;
    for (let y = Math.max(0, Math.floor(Math.min(p[1], q[1], r[1]))); y <= Math.min(SIZE - 1, Math.max(p[1], q[1], r[1])); y++) {
      for (let x = Math.max(0, Math.floor(Math.min(p[0], q[0], r[0]))); x <= Math.min(SIZE - 1, Math.max(p[0], q[0], r[0])); x++) {
        const w1 = ((x + 0.5 - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (y + 0.5 - p[1])) / area;
        const w2 = ((q[0] - p[0]) * (y + 0.5 - p[1]) - (x + 0.5 - p[0]) * (q[1] - p[1])) / area;
        if (w1 < 0 || w2 < 0 || w1 + w2 > 1) continue;
        const z = p[2] + (q[2] - p[2]) * w1 + (r[2] - p[2]) * w2, i = y * SIZE + x;
        if (z < depth[i]) { depth[i] = z; kind[i] = back && outside ? 2 : 1; }
      }
    }
  }
  let all = 0, seen = 0;
  for (const k of kind) { if (k) all++; if (k === 2) seen++; }
  return seen / all;
}
test('unlabelled angles show almost none of the back', () => {
  // Front and back meet at the widest point of the body, so a sliver beside the seam
  // shows from almost anywhere. The label starts before it becomes more than that.
  for (const elevation of [-20, 6, 30, 50]) {
    const share = backShare(BACK_VISIBLE_DEG, elevation);
    assert.ok(share < 0.06, `${(share * 100).toFixed(1)}% of the garment is back, from ${elevation} degrees up`);
  }
});

test('the badge covers the views that show the back, and no others', () => {
  const labelled = Object.entries(PRESETS).filter(([, deg]) => isBackVisible(deg)).map(([name]) => name);
  assert.deepEqual(labelled, ['right', 'back', 'left']);
  assert.ok(!isBackVisible(BACK_VISIBLE_DEG) && isBackVisible(BACK_VISIBLE_DEG + 1) && isBackVisible(-BACK_VISIBLE_DEG - 1));
});
