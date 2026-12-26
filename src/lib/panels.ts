import { heightToRow } from './drape.ts';

/**
 * Divides a garment mesh into the panels of the UV contract. Plain arrays in and
 * out, so it can be tested without a browser.
 *
 *   | Panel  | Where on the garment        | UV island            |
 *   |--------|-----------------------------|----------------------|
 *   | Front  | Body, side seam to side seam | u 0.0-0.5, v 0.5-1.0 |
 *   | Back   | Body, side seam to side seam | u 0.5-1.0, v 0.5-1.0 |
 *   | Side L | Sleeve at -x                 | u 0.0-0.5, v 0.0-0.5 |
 *   | Side R | Sleeve at +x                 | u 0.5-1.0, v 0.0-0.5 |
 *
 * Triangles that cross a seam are cut along it, so panel edges are clean lines
 * and no triangle ever spans two islands.
 */
export const PANEL = { front: 0, back: 1, sideL: 2, sideR: 3 } as const;

/**
 * Where the seams are, measured on the model once it is centred and scaled to
 * `height`. A new garment needs new numbers here and no new code.
 */
export type Garment = {
  url: string;
  height: number;
  bodyHalfWidth: number; // armhole planes sit at x = +/- this
  armpitY: number;
  cuffY: number; // sleeves hang below the armpit, but never below this
  seamZ: number; // side seam
  shoulderY: number; // height at which the seam has reached the shoulder ridge
  shoulderZ: number; // the ridge itself
  flankDeg: number; // angle from front centre where the chest turns into the side
};

export const TEE: Garment = {
  url: '/jersey.glb',
  height: 1.24,
  bodyHalfWidth: 0.32,
  armpitY: 0.21,
  cuffY: 0,
  seamZ: -0.03,
  shoulderY: 0.55,
  shoulderZ: -0.07,
  flankDeg: 49,
};

/** Keeps samples off the island's border, where neighbouring islands bleed in. */
const INSET = 3 / 1024;
const COLUMNS = 64;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const smoothstep = (v: number, lo: number, hi: number) => {
  const t = clamp((v - lo) / (hi - lo), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Depth of the front/back seam: straight up the side, then along the shoulder ridge. */
function seamAt(g: Garment, y: number): number {
  return g.seamZ + (g.shoulderZ - g.seamZ) * Math.max(0, (y - g.armpitY) / (g.shoulderY - g.armpitY));
}

const angle = (x: number, forward: number) => (Math.atan2(Math.abs(x), Math.max(0, forward)) * 180) / Math.PI;

/**
 * Position across a panel, -1 to 1. True x over the chest, so nothing is squeezed.
 * On the flanks x barely changes, which would smear the artwork, so it switches to
 * the angle around the body there. `turn` is how far across the chest reaches at
 * this height, so the two agree where they meet. The switch stops at the armpit:
 * above it the chest ends at the armhole, and stripes would flare out.
 */
export function acrossPanel(g: Garment, x: number, y: number, forward: number, turn: number): number {
  const deg = angle(x, forward);
  const k = smoothstep(deg, g.flankDeg - 6, g.flankDeg + 6) * (1 - smoothstep(y, g.armpitY - 0.06, g.armpitY + 0.09));
  const straight = Math.min(1, Math.abs(x) / g.bodyHalfWidth);
  const around = turn + ((1 - turn) * (deg - g.flankDeg)) / (90 - g.flankDeg);
  return Math.sign(x) * (straight * (1 - k) + around * k);
}

const ROWS = 48;

/** How far across the panel the chest reaches at each height, measured per side. */
function flankTurn(g: Garment, tris: number[][][], back: boolean): (x: number, y: number) => number {
  const sum = [new Float64Array(ROWS), new Float64Array(ROWS)], count = [new Float64Array(ROWS), new Float64Array(ROWS)];
  const at = (y: number) => clamp((y / g.height + 0.5) * ROWS, 0, ROWS - 1e-6);
  for (const tri of tris) for (const [x, y, z] of tri) {
    const deg = angle(x, (z - seamAt(g, y)) * (back ? -1 : 1));
    // Weight by closeness to the turning angle, so the average is not biased.
    const w = Math.max(0, 1 - Math.abs(deg - g.flankDeg) / 5);
    const s = x < 0 ? 0 : 1, r = Math.floor(at(y));
    sum[s][r] += w * Math.min(1, Math.abs(x) / g.bodyHalfWidth);
    count[s][r] += w;
  }
  const smooth = sum.map((_, s) => Float64Array.from({ length: ROWS }, (_, r) => {
    let total = 0, n = 0;
    for (let k = -4; k <= 4; k++) {
      const i = r + k;
      if (i >= 0 && i < ROWS) { total += sum[s][i]; n += count[s][i]; }
    }
    return n ? total / n : 0.8;
  }));
  return (x, y) => {
    const f = clamp(at(y) - 0.5, 0, ROWS - 1), i = Math.floor(f), row = smooth[x < 0 ? 0 : 1];
    return row[i] + (row[Math.min(ROWS - 1, i + 1)] - row[i]) * (f - i);
  };
}

/**
 * UVs for the fabric weave, at one scale over the whole garment. The artwork's UVs
 * stretch over the shoulders and sides, which would tear the weave into scales.
 * Each triangle is projected along whichever axis it faces most.
 */
export function weaveUV(position: ArrayLike<number>, normal: ArrayLike<number>): Float32Array {
  const uv = new Float32Array((position.length / 3) * 2);
  for (let t = 0; t < position.length; t += 9) {
    const facing = [0, 1, 2].map((c) => Math.abs(normal[t + c] + normal[t + 3 + c] + normal[t + 6 + c]));
    const [a, b] = facing[2] >= facing[0] && facing[2] >= facing[1] ? [0, 1] : facing[0] >= facing[1] ? [2, 1] : [0, 2];
    for (let k = 0; k < 3; k++) {
      uv[(t / 3 + k) * 2] = position[t + k * 3 + a];
      uv[(t / 3 + k) * 2 + 1] = position[t + k * 3 + b];
    }
  }
  return uv;
}

type Plane = { side: (v: number[]) => number; when: (tri: number[][]) => boolean };

/** Cuts triangles along each plane in turn. A vertex is [x, y, z, nx, ny, nz]. */
function cut(tris: number[][][], planes: Plane[]): number[][][] {
  for (const { side, when } of planes) {
    const next: number[][][] = [];
    for (const tri of tris) {
      const d = tri.map(side);
      if (!when(tri) || d.every((v) => v >= -1e-7) || d.every((v) => v <= 1e-7)) {
        next.push(tri);
        continue;
      }
      for (const sign of [1, -1]) {
        const poly: number[][] = [];
        for (let i = 0; i < 3; i++) {
          const a = tri[i], b = tri[(i + 1) % 3];
          const da = d[i] * sign, db = d[(i + 1) % 3] * sign;
          if (da >= 0) poly.push(a);
          if (da * db < 0) poly.push(a.map((v, k) => v + (b[k] - v) * (da / (da - db))));
        }
        for (let i = 1; i + 1 < poly.length; i++) next.push([poly[0], poly[i], poly[i + 1]]);
      }
    }
    tris = next;
  }
  return tris;
}

const mean = (tri: number[][], axis: number) => (tri[0][axis] + tri[1][axis] + tri[2][axis]) / 3;

function panelOf(g: Garment, tri: number[][]): number {
  const x = mean(tri, 0), y = mean(tri, 1);
  if (Math.abs(x) > g.bodyHalfWidth && y > g.cuffY) return x < 0 ? PANEL.sideL : PANEL.sideR;
  return mean(tri, 2) >= seamAt(g, y) ? PANEL.front : PANEL.back;
}

/** The panel's top edge in each column of x: neckline in the middle, shoulder outside. */
function topEdge(g: Garment, tris: number[][][]): (x: number) => number {
  const top = new Float64Array(COLUMNS).fill(-Infinity);
  const at = (x: number) => clamp(((x / g.bodyHalfWidth + 1) / 2) * COLUMNS, 0, COLUMNS - 1e-6);
  for (const tri of tris) for (const v of tri) top[Math.floor(at(v[0]))] = Math.max(top[Math.floor(at(v[0]))], v[1]);
  for (let i = 1; i < COLUMNS; i++) if (!Number.isFinite(top[i])) top[i] = top[i - 1];
  for (let i = COLUMNS - 2; i >= 0; i--) if (!Number.isFinite(top[i])) top[i] = top[i + 1];
  const smooth = top.map((_, i) => {
    let sum = 0;
    for (let k = -2; k <= 2; k++) sum += top[clamp(i + k, 0, COLUMNS - 1)];
    return sum / 5;
  });
  return (x) => {
    const f = clamp(at(x) - 0.5, 0, COLUMNS - 1), i = Math.floor(f);
    return smooth[i] + (smooth[Math.min(COLUMNS - 1, i + 1)] - smooth[i]) * (f - i);
  };
}

export type Mapped = { position: Float32Array; normal: Float32Array; uv: Float32Array; panel: Uint8Array };

/** `pos` and `nrm` are unindexed triangles, already centred and scaled. */
export function mapToPanels(pos: ArrayLike<number>, nrm: ArrayLike<number>, g: Garment): Mapped {
  const source: number[][][] = [];
  for (let t = 0; t < pos.length; t += 9) {
    source.push([0, 3, 6].map((k) => [0, 1, 2].map((c) => pos[t + k + c]).concat([0, 1, 2].map((c) => nrm[t + k + c]))));
  }

  const above = (y: number) => (tri: number[][]) => mean(tri, 1) > y;
  const tris = cut(source, [
    { side: (v) => v[1] - g.cuffY, when: (t) => t.some((v) => Math.abs(v[0]) > g.bodyHalfWidth) },
    { side: (v) => v[0] - g.bodyHalfWidth, when: above(g.cuffY) },
    { side: (v) => v[0] + g.bodyHalfWidth, when: above(g.cuffY) },
    { side: (v) => v[1] - g.armpitY, when: () => true }, // the seam changes direction here
    { side: (v) => v[2] - seamAt(g, v[1]), when: () => true },
  ]);

  const panel = Uint8Array.from(tris, (tri) => panelOf(g, tri));
  const tops = [PANEL.front, PANEL.back].map((p) => topEdge(g, tris.filter((_, i) => panel[i] === p)));
  const turns = [PANEL.front, PANEL.back].map((p) => flankTurn(g, tris.filter((_, i) => panel[i] === p), p === PANEL.back));
  let hem = Infinity, shoulder = -Infinity;
  for (const tri of tris) for (const v of tri) hem = Math.min(hem, v[1]);
  for (let i = 0; i <= COLUMNS; i++) {
    const x = ((i / COLUMNS) * 2 - 1) * g.bodyHalfWidth;
    shoulder = Math.max(shoulder, tops[0](x), tops[1](x));
  }

  const position = new Float32Array(tris.length * 9);
  const normal = new Float32Array(tris.length * 9);
  const uv = new Float32Array(tris.length * 6);
  const inside = (v: number) => clamp(v, INSET, 1 - INSET);
  tris.forEach((tri, t) => tri.forEach((v, k) => {
    const [x, y, z] = v;
    position.set(v.slice(0, 3), t * 9 + k * 3);
    normal.set(v.slice(3), t * 9 + k * 3);
    let u: number, row: number;
    const p = panel[t];
    if (p === PANEL.front || p === PANEL.back) {
      const front = p === PANEL.front;
      const s = acrossPanel(g, x, y, (z - seamAt(g, y)) * (front ? 1 : -1), turns[p](x, y));
      u = ((front ? s : -s) + 1) / 2; // the back is seen from behind, so x runs the other way
      row = heightToRow(tops[p](x), shoulder, hem, y);
    } else {
      // Sleeves carry one flat colour, so only the weave depends on these.
      u = 0.5 + (z - g.seamZ) / g.height;
      row = 0.5 - y / g.height;
    }
    uv[(t * 3 + k) * 2] = (inside(u) + (p === PANEL.back || p === PANEL.sideR ? 1 : 0)) / 2;
    uv[(t * 3 + k) * 2 + 1] = (inside(1 - row) + (p === PANEL.front || p === PANEL.back ? 1 : 0)) / 2;
  }));
  return { position, normal, uv, panel };
}
