import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { readPng } from '../../tests/png.mjs';
import { PANEL_SIZE as P, processArtwork, type Artwork } from './artwork.ts';
import type { RGB } from './color.ts';
import { deriveBack } from './deriveBack.ts';
import { exportName } from './exportImage.ts';
import { NOTICES } from './notices.ts';
import { withoutFringe } from './segment.ts';
import { makeImageData } from './warp.ts';

const done = new Map<string, Artwork>();
/** Processes a fixture once and shares it between tests. */
function art(name: string): Artwork {
  if (!done.has(name)) {
    const f = readPng(fileURLToPath(new URL(`../../tests/fixtures/${name}.png`, import.meta.url)));
    done.set(name, processArtwork(Object.assign(makeImageData(1, 1), f)));
  }
  return done.get(name)!;
}

const NAVY: RGB = [20, 33, 61], GOLD: RGB = [224, 160, 32], CREAM: RGB = [244, 241, 234];
const isColor = (img: ImageData, x: number, y: number, c: RGB, near = 40) => {
  const i = (y * img.width + x) * 4;
  return Math.hypot(img.data[i] - c[0], img.data[i + 1] - c[1], img.data[i + 2] - c[2]) < near;
};
const count = (img: ImageData, c: RGB) => {
  let n = 0;
  for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) if (isColor(img, x, y, c)) n++;
  return n;
};

test('each kind of upload gets the right notice, or none', () => {
  const expected = { tank: [], tee: [], white: [], pattern: [], back: [], logo: [], busy: ['background'] };
  for (const [name, notices] of Object.entries(expected)) assert.deepEqual(art(name).notices, notices, name);

  const blank = makeImageData(300, 300);
  blank.data.fill(255);
  assert.deepEqual(processArtwork(blank).notices, ['empty']);

  const small = makeImageData(300, 300);
  small.data.fill(255);
  for (let y = 130; y < 170; y++) for (let x = 130; x < 170; x++) small.data.set([200, 0, 0], (y * 300 + x) * 4);
  assert.deepEqual(processArtwork(small).notices, ['small']);
  for (const n of Object.values(NOTICES)) assert.ok(n.title && n.next, 'every notice needs a cause and a next step');
});

test('a jersey keeps its largest piece, and a logo keeps every piece', () => {
  const img = makeImageData(300, 200);
  img.data.fill(255);
  const block = (x0: number, w: number) => { for (let y = 60; y < 140; y++) for (let x = x0; x < x0 + w; x++) img.data.set([0, 0, 120], (y * 300 + x) * 4); };
  block(40, 90);
  block(190, 60);
  const { mask } = processArtwork(img);
  assert.equal(mask.bbox.maxX, 129);
  assert.equal(mask.pieces.bbox.maxX, 249);
});

test('a logo keeps none of its old background around the edge', () => {
  const RED: RGB = [200, 16, 46];
  const { image, mask } = art('logo');
  const clean = { ...image, data: withoutFringe(image.data, mask.pieces.alpha, image.width, image.height) } as ImageData;
  const { width, height } = image;
  const pale = (img: ImageData) => {
    let n = 0;
    for (let y = 1; y < height - 1; y++) for (let x = 1; x < width - 1; x++) {
      const i = y * width + x, a = mask.pieces.alpha;
      const onEdge = a[i] && !(a[i - 1] && a[i + 1] && a[i - width] && a[i + width]);
      if (onEdge && !isColor(img, x, y, RED, 30)) n++;
    }
    return n;
  };
  assert.ok(pale(image) > 500, 'the fixture should have a pale edge to clean');
  assert.equal(pale(clean), 0);
});

test('the derived back keeps stripes and bands, and shows no letters', () => {
  for (const name of ['tank', 'tee']) {
    const back = deriveBack(art(name).warped, NAVY, null, P);
    assert.equal(count(back, CREAM), 0, `${name}: part of a letter or number reached the back`);
    for (const x of [8, 40, P - 41, P - 9]) assert.ok(isColor(back, x, Math.round(P * 0.8), GOLD), `${name}: side stripe missing at ${x}`);
    let band = 0;
    for (let y = 0; y < P; y++) if (isColor(back, P / 2, y, GOLD)) band++;
    assert.ok(band > P * 0.015 && band < P * 0.035, `${name}: chest band is ${band} rows`);
  }
  // The sleeveless stripe stops at the armhole. The sleeved one runs to the shoulder.
  assert.ok(isColor(deriveBack(art('tank').warped, NAVY, null, P), 20, 60, NAVY));
  assert.ok(isColor(deriveBack(art('tee').warped, NAVY, null, P), 20, 60, GOLD));
});

test('a busy pattern is left off the back instead of being cut in half', () => {
  const { warped, baseColor } = art('pattern');
  const back = deriveBack(warped, baseColor, null, P);
  assert.ok(count(back, baseColor) > P * P * 0.999);
});

test('stripes stay on their own side of the body', () => {
  const front = makeImageData(P, P);
  for (let i = 0; i < front.data.length; i += 4) front.data.set((i / 4) % P < 60 ? [...GOLD, 255] : [...NAVY, 255], i);
  const back = deriveBack(front, NAVY, null, P);
  // The left of the front is the right of the back, because the back is seen from behind.
  assert.ok(isColor(back, P - 10, 700, GOLD) && isColor(back, 10, 700, NAVY));
});

test('the side colour paints the side panels and nothing else on the back', () => {
  const { warped } = art('tank');
  const plain = deriveBack(warped, NAVY, null, P), red = deriveBack(warped, NAVY, [200, 0, 0], P);
  assert.ok(isColor(red, 10, 800, [200, 0, 0]) && isColor(red, P - 11, 800, [200, 0, 0]));
  for (let y = 0; y < P; y += 7) for (let x = Math.ceil(P * 0.19); x < P * 0.81; x += 5) {
    const i = (y * P + x) * 4;
    assert.equal(red.data[i] - plain.data[i], 0, `the middle of the back changed at ${x}, ${y}`);
  }
});

test('exports are named by view and marked when the back is a guess', () => {
  assert.equal(exportName(0, false), 'mocker-front.png');
  assert.equal(exportName(35, false), 'mocker-3-4.png');
  assert.equal(exportName(-180, true), 'mocker-back-derived.png');
  assert.equal(exportName(-90, true), 'mocker-left-derived.png');
  assert.equal(exportName(12, false), 'mocker-custom.png');
});
