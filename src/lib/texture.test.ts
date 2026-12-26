import test from 'node:test';
import assert from 'node:assert/strict';
import type { Artwork } from './artwork.ts';
import { REGION, drawComposite, type CompositeOpts } from './texture.ts';
import { makeImageData } from './warp.ts';

type Drawn = { what: string | ImageData; x: number; y: number; w: number; h: number };

/** A stand-in for the browser's canvas that writes down what is drawn, and where. */
function fakeCanvas(drawn: Drawn[] = []) {
  const canvas = { width: 0, height: 0, image: null as ImageData | null, getContext: () => ctx };
  const ctx = {
    fillStyle: '',
    fillRect: (x: number, y: number, w: number, h: number) => drawn.push({ what: ctx.fillStyle, x, y, w, h }),
    drawImage: (c: typeof canvas, x: number, y: number, w = c.width, h = c.height) => drawn.push({ what: c.image!, x, y, w, h }),
    putImageData: (img: ImageData) => { canvas.image = img; },
    save() {}, restore() {}, beginPath() {}, rect() {}, clip() {},
  };
  return canvas as unknown as HTMLCanvasElement & { image: ImageData | null };
}
globalThis.document = { createElement: () => fakeCanvas() } as unknown as Document;

const front: Artwork = {
  baseColor: [20, 33, 61], notices: [], aspect: 0.6,
  warped: makeImageData(4, 4), derived: makeImageData(4, 4), jersey: makeImageData(4, 4), logo: makeImageData(300, 100),
};
const back: Artwork = { ...front, warped: makeImageData(4, 4) };
const PANEL = { w: 0.64, h: 1.24 };

function draw(change: Partial<CompositeOpts>) {
  const drawn: Drawn[] = [];
  drawComposite(fakeCanvas(drawn), { front, back: null, mode: 'wrap', nudge: { x: 0, y: 0, scale: 1 }, baseColor: [20, 33, 61], sideOverride: null, ...change }, PANEL);
  /** What ends up on top at a point, given as a share of a region. */
  const on = (region: keyof typeof REGION, u = 0.5, v = 0.5) => {
    const r = REGION[region], x = r.x + r.w * u, y = r.y + r.h * v;
    // The fake images are tiny, so anything placed at a region's corner is taken to fill it.
    return drawn.findLast((d) => typeof d.what === 'string'
      ? x >= d.x && x < d.x + d.w && y >= d.y && y < d.y + d.h
      : d.x === r.x && d.y === r.y)?.what;
  };
  return { drawn, on };
}

test('with no artwork, the whole jersey is the base colour', () => {
  const { on } = draw({ front: null });
  for (const r of ['front', 'back', 'sideL', 'sideR'] as const) assert.equal(on(r), '#14213d', r);
});

test('the side colour paints sleeves and side panels, never the middle of the back', () => {
  const { on } = draw({ sideOverride: [200, 0, 0] });
  assert.equal(on('sideL'), '#c80000');
  assert.equal(on('sideR'), '#c80000');
  assert.equal(on('back', 0.05, 0.8), '#c80000');
  assert.equal(on('back', 0.95, 0.8), '#c80000');
  assert.equal(on('back', 0.05, 0.1), front.derived, 'side panels stop at the armpit');
  assert.equal(on('back'), front.derived);
  assert.equal(on('front'), front.warped);
});

test('a real back is never painted over', () => {
  const { on } = draw({ back, sideOverride: [200, 0, 0] });
  assert.equal(on('back', 0.05, 0.8), back.warped);
  assert.equal(on('sideL'), '#c80000');
});

test('a logo keeps its shape on the jersey, and leaves the back plain', () => {
  const { drawn, on } = draw({ mode: 'graphic' });
  const logo = drawn.find((d) => d.what === front.logo)!;
  // The front is a square in the texture but a tall panel on the jersey.
  const width = (logo.w / REGION.front.w) * PANEL.w, height = (logo.h / REGION.front.h) * PANEL.h;
  assert.ok(Math.abs(width / height - 3) < 0.01, `3:1 became ${(width / height).toFixed(2)}:1`);
  assert.ok(Math.abs(logo.x + logo.w / 2 - REGION.front.w / 2) < 1, 'not centred');
  assert.equal(on('back'), '#14213d');
});
