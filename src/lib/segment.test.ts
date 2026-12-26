import test from 'node:test';
import assert from 'node:assert/strict';
import { segment } from './segment.ts';
import { makeImageData } from './warp.ts';

const W = 300, H = 360;
type Color = [r: number, g: number, b: number, a: number];
/** A 160 x 280 block, drawn by `inside`, on a background drawn by `outside`. */
function picture(outside: (x: number, y: number) => Color, inside: (x: number, y: number) => Color) {
  const img = makeImageData(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const garment = x >= 70 && x < 230 && y >= 40 && y < 320;
    img.data.set(garment ? inside(x, y) : outside(x, y), (y * W + x) * 4);
  }
  return segment(img.data, W, H);
}
const flat = (...c: Color) => () => c;
const BLOCK = { minX: 70, minY: 40, maxX: 229, maxY: 319 };
const NAVY = flat(20, 33, 61, 255), WHITE = flat(255, 255, 255, 255);

test('finds the garment on transparent and plain backgrounds', () => {
  for (const [name, background] of Object.entries({ transparent: flat(0, 0, 0, 0), white: WHITE, grey: flat(128, 128, 128, 255) })) {
    const mask = picture(background, NAVY);
    assert.deepEqual(mask.bbox, BLOCK, name);
    assert.equal(mask.border, 0, name);
  }
});

test('photo noise in a plain background is ignored', () => {
  const noise = (x: number, y: number): Color => { const n = 246 + ((x * 7 + y * 13) % 9); return [n, n, n, 255]; };
  assert.deepEqual(picture(noise, NAVY).bbox, BLOCK);
});

test('a white band on a white background does not cut the garment in two', () => {
  const mask = picture(WHITE, (x, y) => (y >= 150 && y < 180 ? [255, 255, 255, 255] : [20, 33, 61, 255]));
  assert.deepEqual(mask.bbox, BLOCK);
  assert.equal(mask.alpha[165 * W + 150], 255, 'the band became a hole');
});

test('a soft edge is kept from transparent artwork', () => {
  const mask = picture(flat(0, 0, 0, 0), (x) => [20, 33, 61, x === 70 ? 140 : 255]);
  assert.equal(mask.alpha[200 * W + 70], 140);
});

test('a background that cannot be removed reaches the border', () => {
  const colours: Color[] = [[200, 40, 40, 255], [40, 160, 60, 255], [40, 60, 200, 255]];
  const mask = picture((x, y) => colours[(Math.floor(x / 40) + Math.floor(y / 40)) % 3], NAVY);
  assert.ok(mask.border > 0.5, `only ${mask.border}`);
});

test('an empty picture gives an empty mask', () => {
  for (const nothing of [WHITE, flat(0, 0, 0, 0)]) {
    const mask = picture(nothing, nothing);
    assert.equal(mask.coverage, 0);
    assert.equal(mask.bbox.maxX, -1);
  }
});
