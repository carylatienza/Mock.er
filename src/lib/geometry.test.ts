import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type * as THREE from 'three';
import { GLTFLoader } from 'three-stdlib';
import { readPng } from '../../tests/png.mjs';
import { YOKE, heightToRow, rowToHeight } from './drape.ts';
import { JERSEY, buildJersey } from './jersey.ts';
import { buildLoadedJersey } from './loadMesh.ts';
import { TEE } from './panels.ts';
import { segment, type Mask } from './segment.ts';
import { bodyAspect, fitBody, makeImageData, warpToPanel } from './warp.ts';

// These follow the artwork through the texture and onto the garment, because each
// half can be correct on its own while the result is bent.

const fixture = (name: string) => readPng(fileURLToPath(new URL(`../../tests/fixtures/${name}.png`, import.meta.url)));
const maskOf = (name: string): Mask => {
  const f = fixture(name);
  return segment(f.data, f.width, f.height);
};

const file = readFileSync(new URL('../../public/jersey.glb', import.meta.url));
const { scene } = await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.length) as ArrayBuffer, '');
const tee = buildLoadedJersey(scene, TEE)!.geometry;
const fallback = buildJersey().front;

const SIZE = 512;
/** Warps a design that shares the target fixture's outline, painted by `ink`. */
function paint(mask: Mask, ink: (x: number, y: number) => boolean): ImageData {
  const src = makeImageData(mask.width, mask.height);
  for (let y = 0, i = 0; y < mask.height; y++) for (let x = 0; x < mask.width; x++, i++) {
    src.data.fill(ink(x, y) ? 255 : 0, i * 4, i * 4 + 3);
    src.data[i * 4 + 3] = mask.alpha[i];
  }
  return warpToPanel(src, mask, SIZE, SIZE);
}

/** Points on the garment's front where the painted design changes from off to on. */
function outline(geometry: THREE.BufferGeometry, art: ImageData): [number, number][] {
  const pos = geometry.getAttribute('position'), uv = geometry.getAttribute('uv');
  const value = (u: number, v: number) => {
    const x = Math.min(SIZE - 1.001, Math.max(0, u * 2 * SIZE - 0.5)), y = Math.min(SIZE - 1.001, Math.max(0, (1 - v) * 2 * SIZE - 0.5));
    const x0 = Math.floor(x), y0 = Math.floor(y), at = (i: number, j: number) => art.data[((y0 + j) * SIZE + x0 + i) * 4];
    const top = at(0, 0) + (at(1, 0) - at(0, 0)) * (x - x0), bottom = at(0, 1) + (at(1, 1) - at(0, 1)) * (x - x0);
    return top + (bottom - top) * (y - y0) - 127.5;
  };
  const points: [number, number][] = [];
  for (let t = 0; t < pos.count; t += 3) {
    if (uv.getX(t) > 0.5 || uv.getY(t) < 0.5) continue; // front only
    for (const [a, b] of [[t, t + 1], [t + 1, t + 2], [t + 2, t]]) {
      const at = (s: number) => value(uv.getX(a) + (uv.getX(b) - uv.getX(a)) * s, uv.getY(a) + (uv.getY(b) - uv.getY(a)) * s);
      let lo = 0, hi = 1;
      if (at(lo) > 0 === at(hi) > 0) continue;
      for (let i = 0; i < 12; i++) { const mid = (lo + hi) / 2; if (at(mid) > 0 === at(lo) > 0) lo = mid; else hi = mid; }
      points.push([pos.getX(a) + (pos.getX(b) - pos.getX(a)) * lo, pos.getY(a) + (pos.getY(b) - pos.getY(a)) * lo]);
    }
  }
  return points;
}

const spread = (v: number[]) => Math.max(...v) - Math.min(...v);

test('rows never fold back, at any neckline or armhole depth', () => {
  for (let top = 0; top <= 0.45; top += 0.01) {
    let last = -Infinity;
    for (let i = 0; i <= 400; i++) {
      const y = rowToHeight(top, 0, 1, i / 400);
      assert.ok(y >= last - 1e-9, `folds at row ${i / 400} for a top edge ${top} down`);
      last = y;
      if (y > top + 1e-9) assert.ok(Math.abs(rowToHeight(top, 0, 1, heightToRow(top, 0, 1, y)) - y) < 1e-6, 'must undo itself');
      // The same rule has to hold for a mesh, where y runs upward.
      assert.ok(Math.abs(rowToHeight(1 - top, 1, 0, i / 400) - (1 - y)) < 1e-9);
    }
  }
});

for (const [name, geometry, height] of [['garment file', tee, TEE.height], ['generated mesh', fallback, JERSEY.shoulderY - JERSEY.hemY]] as const) {
  test(`a level line in the artwork is level on the ${name}`, () => {
    const mask = maskOf('target');
    const b = fitBody(mask);
    for (const share of [YOKE + 0.03, 0.4, 0.5, 0.65, 0.8]) {
      const line = b.shoulder + (b.hem - b.shoulder) * share;
      const ys = outline(geometry, paint(mask, (_, y) => y > line)).map((p) => p[1]);
      assert.ok(ys.length > 40, 'the line must cross the front');
      assert.ok(spread(ys) < height * 0.005, `a line ${share * 100}% down varies by ${((spread(ys) / height) * 100).toFixed(2)}% of garment height`);
    }
  });
}

test('a circle on the chest stays round', () => {
  const mask = maskOf('target');
  const b = fitBody(mask);
  const cy = b.shoulder + (b.hem - b.shoulder) * 0.5, r = b.half * 0.35;
  const points = outline(tee, paint(mask, (x, y) => Math.hypot(x - b.centre, y - cy) < r));
  // The viewer widens the garment by `fit` and shortens it by the same amount.
  const fit = Math.sqrt(bodyAspect(mask) / ((TEE.bodyHalfWidth * 2) / TEE.height));
  const ratio = (spread(points.map((p) => p[0])) * fit) / (spread(points.map((p) => p[1])) / fit);
  assert.ok(Math.abs(ratio - 1) < 0.03, `width over height is ${ratio.toFixed(3)}`);
});

test('every triangle stays inside one panel, and sleeves never show artwork', () => {
  const pos = tee.getAttribute('position'), uv = tee.getAttribute('uv');
  let sleeves = 0;
  for (let t = 0; t < pos.count; t += 3) {
    const islands = new Set([0, 1, 2].map((k) => `${uv.getX(t + k) > 0.5}${uv.getY(t + k) > 0.5}`));
    assert.equal(islands.size, 1, `triangle ${t / 3} spans two panels`);
    const x = (pos.getX(t) + pos.getX(t + 1) + pos.getX(t + 2)) / 3, y = (pos.getY(t) + pos.getY(t + 1) + pos.getY(t + 2)) / 3;
    const onSleeve = Math.abs(x) > TEE.bodyHalfWidth && y > TEE.cuffY;
    if (onSleeve) sleeves++;
    assert.equal(uv.getY(t) < 0.5, onSleeve, `triangle ${t / 3} at x ${x.toFixed(2)} is in the wrong panel`);
  }
  assert.ok(sleeves > 1000);
});

test('cutting along the seams loses no surface', () => {
  const area = (p: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, index: (i: number) => number, count: number) => {
    let sum = 0;
    for (let t = 0; t < count; t += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => { const i = index(t + k); return [p.getX(i), p.getY(i), p.getZ(i)]; });
      const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]);
      sum += Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2;
    }
    return sum;
  };
  let source: THREE.Mesh | undefined;
  scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) source = o as THREE.Mesh; });
  const g = source!.geometry, index = g.getIndex()!;
  g.computeBoundingBox();
  const scale = TEE.height / (g.boundingBox!.max.y - g.boundingBox!.min.y);
  const before = area(g.getAttribute('position'), (i) => index.getX(i), index.count) * scale ** 2;
  const after = area(tee.getAttribute('position'), (i) => i, tee.getAttribute('position').count);
  assert.ok(Math.abs(after / before - 1) < 1e-4, `${before} became ${after}`);
});

test('sleeves in the artwork do not change where the body is', () => {
  const plain = maskOf('tank'), sleeved = maskOf('tee');
  const a = fitBody(plain), b = fitBody(sleeved);
  assert.ok(Math.abs(a.half / b.half - 1) < 0.01, `${a.half} against ${b.half}`);
  assert.ok(Math.abs(a.centre - b.centre) < a.half * 0.01);
  assert.deepEqual(b.capReach, [1, 1], 'a sleeved design has no armhole to pull in');
});

test('an armhole edge in the artwork lands on the garment armhole', () => {
  const mask = maskOf('tank');
  const trim = (x: number, y: number) => {
    // Within 24 px of the outline, sideways: the trim round an armhole.
    for (const dx of [-24, 24]) if (!mask.alpha[y * mask.width + x + dx]) return true;
    return false;
  };
  const art = paint(mask, trim);
  for (const share of [0.12, 0.2, 0.28]) {
    const row = Math.round(share * SIZE);
    const at = (x: number) => art.data[(row * SIZE + x) * 4];
    assert.ok(at(2) > 200 && at(SIZE - 3) > 200, `trim must reach the panel edge ${share * 100}% down`);
    assert.ok(at(SIZE >> 1) < 50, 'and stay out of the middle');
  }
});
