import { rowToHeight } from './drape.ts';
import type { Mask } from './segment';

export type Silhouette = {
  topY: Float32Array;     // per source column x, first garment row; NaN if column empty
  bottomY: Float32Array;  // per source column x, last garment row; NaN if column empty
  minX: number;
  maxX: number;
};

/** Below this there is nothing worth wrapping — callers should warn, not warp. */
export const MIN_COVERAGE = 0.10;
export const canWarp = (mask: Mask | null): boolean =>
  !!mask && mask.bbox.maxX >= mask.bbox.minX && mask.coverage >= MIN_COVERAGE;

/** ImageData is DOM-only; node:test needs the same shape to exercise warpToPanel. */
export function makeImageData(width: number, height: number): ImageData {
  const data = new Uint8ClampedArray(width * height * 4);
  if (typeof ImageData === 'function') return new ImageData(data, width, height);
  return { data, width, height, colorSpace: 'srgb' } as ImageData;
}

export function buildSilhouette(mask: Mask): Silhouette {
  const { width, height, alpha, bbox } = mask;
  const topY = new Float32Array(width).fill(NaN);
  const bottomY = new Float32Array(width).fill(NaN);
  for (let x = bbox.minX; x <= bbox.maxX; x++) {
    for (let y = 0; y < height; y++) if (alpha[y * width + x] >= 128) { topY[x] = y; break; }
    for (let y = height - 1; y >= 0; y--) if (alpha[y * width + x] >= 128) { bottomY[x] = y; break; }
  }
  // Raw per-column extrema are jagged (one stray pixel = one spike) and a jagged
  // contour reads as a wobbly neckline on the mesh. Bridge holes, then smooth.
  bridge(topY, bbox.minX, bbox.maxX);
  bridge(bottomY, bbox.minX, bbox.maxX);
  const r = Math.max(2, Math.round(width * 0.01));
  smooth(topY, bbox.minX, bbox.maxX, r);
  smooth(bottomY, bbox.minX, bbox.maxX, r);
  return { topY, bottomY, minX: bbox.minX, maxX: bbox.maxX };
}

/**
 * Where the torso sits in the artwork. Sleeves are ignored: the width comes from
 * the lower body, which sleeves never reach, because they would otherwise count as
 * body and shrink the design.
 */
export type Body = {
  centre: number;
  half: number;       // half the torso width, in pixels
  shoulder: number;   // highest point
  hem: number;
  topY: Float32Array; // smoothed top contour per column
  reach: [left: Float32Array, right: Float32Array]; // per row, how far the garment extends: 1 = full torso width
  capReach: [left: number, right: number];          // the same at the shoulder point, where the armhole starts
};

const median = (a: number[]) => a.sort((p, q) => p - q)[a.length >> 1];

/** The armhole remap below stays one-to-one only while reach is above 0.54. */
const MIN_REACH = 0.6;
const FIXED = 0.3; // the middle of the chest is never remapped
const outward = (a: number) => Math.max(0, (a - FIXED) / (1 - FIXED)) ** 1.5;

export function fitBody(mask: Mask): Body {
  const { width, height, bbox } = mask;
  const s = buildSilhouette(mask);
  const rows = rowEdges(mask);

  const lefts: number[] = [], rights: number[] = [];
  const tall = bbox.maxY - bbox.minY;
  for (let y = Math.round(bbox.minY + tall * 0.6); y < bbox.minY + tall * 0.92; y++) {
    if (rows.last[y] >= 0) { lefts.push(rows.first[y]); rights.push(rows.last[y]); }
  }
  const minX = lefts.length ? median(lefts) : bbox.minX;
  const maxX = rights.length ? median(rights) : bbox.maxX;
  const centre = (minX + maxX) / 2, half = Math.max(1, (maxX - minX) / 2);

  let shoulder = Infinity;
  const hems: number[] = [];
  for (let x = minX; x <= maxX; x++) {
    if (Number.isNaN(s.topY[x])) continue;
    shoulder = Math.min(shoulder, s.topY[x]);
    hems.push(s.bottomY[x]);
  }

  const reach: Body['reach'] = [new Float32Array(height), new Float32Array(height)];
  const capReach: Body['capReach'] = [1, 1];
  for (const side of [0, 1] as const) {
    const dir = side ? 1 : -1;
    // Walk out along the shoulder until the contour drops away: that is the shoulder point.
    let cap = -1;
    let x = Math.round(centre);
    for (let c = x; c >= minX && c <= maxX; c += dir) if (s.topY[c] < s.topY[x]) x = c;
    const step = Math.max(3, Math.round(width * 0.02));
    for (; x + dir * step >= minX && x + dir * step <= maxX; x += dir) {
      if ((s.topY[x + dir * step] - s.topY[x]) / step > 1.5) { cap = x; break; }
    }
    if (cap < 0) { reach[side].fill(1); continue; } // no armhole: sleeves, or a plain rectangle
    const at = (c: number) => Math.min(1, Math.max(MIN_REACH, ((c - centre) * dir) / half));
    capReach[side] = at(cap);
    const capY = s.topY[cap];
    for (let y = 0; y < height; y++) {
      reach[side][y] = y <= capY || rows.last[y] < 0 ? capReach[side] : at(side ? rows.last[y] : rows.first[y]);
    }
    // Below the hem there is no garment to measure.
    for (let y = bbox.maxY + 1; y < height; y++) reach[side][y] = reach[side][bbox.maxY];
    smooth(reach[side], 0, height - 1, Math.max(2, Math.round(height * 0.008)));
  }
  return { centre, half, shoulder, hem: median(hems), topY: s.topY, reach, capReach };
}

/** Torso width over height, for matching the garment's proportions to the artwork. */
export function bodyAspect(mask: Mask): number {
  const b = fitBody(mask);
  return (2 * b.half) / Math.max(1, b.hem - b.shoulder);
}

function rowEdges({ width, height, alpha }: Mask) {
  const first = new Int32Array(height).fill(-1), last = new Int32Array(height).fill(-1);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) if (alpha[y * width + x] >= 128) { first[y] = x; break; }
    if (first[y] < 0) continue;
    for (let x = width - 1; ; x--) if (alpha[y * width + x] >= 128) { last[y] = x; break; }
  }
  return { first, last };
}

/** Unsmoothed first and last garment row per column, -1 if the column is empty. */
function columnEdges({ width, height, alpha }: Mask) {
  const first = new Int32Array(width).fill(-1), last = new Int32Array(width).fill(-1);
  for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i++) {
    if (alpha[i] < 128) continue;
    if (first[x] < 0) first[x] = y;
    last[x] = y;
  }
  return { first, last };
}

/**
 * Inverse-maps the source onto a destW x destH panel so the garment's own neckline,
 * shoulders, armholes, sides, and hem land on the panel's edges. Rows follow
 * drape.ts, so a level line in the artwork is level on the body.
 */
export function warpToPanel(src: ImageData, mask: Mask, destW: number, destH: number): ImageData {
  const out = makeImageData(destW, destH);
  if (!canWarp(mask)) return out;
  const b = fitBody(mask);
  const cols = columnEdges(mask), rows = rowEdges(mask);
  const { width, height } = src;
  // Edge pixels are half background, and flat templates often have an outline
  // stroke there. Sample just inside both.
  const inset = Math.max(1, Math.round(Math.min(width, height) * 0.005));

  for (let dx = 0; dx < destW; dx++) {
    const p = ((dx + 0.5) / destW) * 2 - 1; // -1 to 1 across the torso
    const side = p < 0 ? 0 : 1, a = Math.abs(p), dir = side ? 1 : -1, bend = outward(a);
    // An armhole cuts the artwork short of the full torso width. Pull the outer part
    // of the panel in to meet it, so armhole trim lands on the garment's armhole.
    const column = (reach: number) => b.centre + dir * b.half * (a - (1 - reach) * bend);
    const capX = column(b.capReach[side]);
    const top = lerpCol(b.topY, Math.floor(capX), capX - Math.floor(capX));
    if (Number.isNaN(top)) continue;

    for (let dy = 0; dy < destH; dy++) {
      let y = rowToHeight(top, b.shoulder, b.hem, (dy + 0.5) / destH);
      const y0 = Math.min(height - 1, Math.max(0, Math.floor(y)));
      let x = column(lerpCol(b.reach[side], y0, y - y0));
      // Smoothed contours can miss the garment by a pixel or two. Stay inside it.
      const c = Math.min(width - 1, Math.max(0, Math.round(x)));
      if (cols.first[c] < 0) continue;
      y = Math.min(cols.last[c] - inset, Math.max(cols.first[c] + inset, y));
      const r = Math.min(height - 1, Math.max(0, Math.round(y)));
      if (rows.first[r] >= 0) x = Math.min(rows.last[r] - inset, Math.max(rows.first[r] + inset, x));
      sample(src.data, width, height, x, y, out.data, (dy * destW + dx) * 4);
    }
  }
  return out;
}

function lerpCol(a: Float32Array, x0: number, fx: number): number {
  const v0 = a[Math.max(0, Math.min(a.length - 1, x0))];
  const v1 = a[Math.max(0, Math.min(a.length - 1, x0 + 1))];
  if (Number.isNaN(v1)) return v0;
  if (Number.isNaN(v0)) return v1;
  return v0 + (v1 - v0) * fx;
}

/** Linear fill across interior gaps (a hole in the mask must not blank a column). */
function bridge(a: Float32Array, minX: number, maxX: number) {
  let prev = -1;
  for (let x = minX; x <= maxX; x++) {
    if (Number.isNaN(a[x])) continue;
    if (prev >= 0 && x - prev > 1) {
      const step = (a[x] - a[prev]) / (x - prev);
      for (let g = prev + 1; g < x; g++) a[g] = a[prev] + step * (g - prev);
    }
    prev = x;
  }
}

function smooth(a: Float32Array, minX: number, maxX: number, r: number) {
  const src = a.slice();
  for (let x = minX; x <= maxX; x++) {
    let sum = 0, n = 0;
    for (let k = -r; k <= r; k++) {
      const xx = x + k;
      if (xx < minX || xx > maxX || Number.isNaN(src[xx])) continue;
      sum += src[xx]; n++;
    }
    if (n) a[x] = sum / n;
  }
}

function sample(sd: Uint8ClampedArray, w: number, h: number, x: number, y: number, out: Uint8ClampedArray, o: number) {
  const x0 = Math.max(0, Math.min(w - 1, Math.floor(x))), y0 = Math.max(0, Math.min(h - 1, Math.floor(y)));
  const x1 = Math.min(w - 1, x0 + 1), y1 = Math.min(h - 1, y0 + 1);
  const fx = x - x0, fy = y - y0;
  const i00 = (y0 * w + x0) * 4, i10 = (y0 * w + x1) * 4, i01 = (y1 * w + x0) * 4, i11 = (y1 * w + x1) * 4;
  for (let c = 0; c < 4; c++) {
    const a = sd[i00 + c] + (sd[i10 + c] - sd[i00 + c]) * fx;
    const b = sd[i01 + c] + (sd[i11 + c] - sd[i01 + c]) * fx;
    out[o + c] = a + (b - a) * fy;
  }
}
