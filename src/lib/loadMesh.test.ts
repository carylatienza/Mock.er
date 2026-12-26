import test, { type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { buildLoadedJersey, loadJerseyGLB } from './loadMesh.ts';
import { TEE } from './panels.ts';

// three.js reports download progress with a class that only browsers have. Without it, the
// first load fails and later ones wait for it forever.
globalThis.ProgressEvent ??= class extends Event {} as unknown as typeof ProgressEvent;

const file = readFileSync(new URL('../../public/jersey.glb', import.meta.url));
const garment = { ...TEE, url: 'http://localhost/jersey.glb' };
const answer = (t: TestContext, response: () => Response) => t.mock.method(globalThis, 'fetch', async () => response());

test('the real garment file loads', async (t) => {
  answer(t, () => new Response(file));
  const jersey = await loadJerseyGLB(garment);
  assert.ok(jersey && jersey.triangles > 20_000);
  for (const name of ['position', 'normal', 'uv', 'uv1']) assert.ok(jersey.geometry.getAttribute(name), name);
});

test('a missing or broken file gives null, so the app falls back to its own jersey', async (t) => {
  t.mock.method(console, 'error', () => {});
  answer(t, () => new Response('Not found', { status: 404 }));
  assert.equal(await loadJerseyGLB(garment), null);
  t.mock.restoreAll();
  answer(t, () => new Response(file.subarray(0, 5000)));
  assert.equal(await loadJerseyGLB(garment), null);
  assert.equal(buildLoadedJersey(new THREE.Group(), garment), null);
});

test('only the largest garment in a file is used', () => {
  const box = (size: number, x: number) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(size, size, size, 4, 4, 4));
    mesh.position.x = x;
    return mesh;
  };
  const rack = new THREE.Group().add(box(1, -3), box(2, 0), box(1, 3));
  const jersey = buildLoadedJersey(rack, garment)!;
  assert.equal(jersey.meshes, 3);
  jersey.geometry.computeBoundingBox();
  const size = jersey.geometry.boundingBox!.getSize(new THREE.Vector3());
  assert.ok(Math.abs(size.x - size.y) < 1e-4, 'the neighbours were merged in');
});
