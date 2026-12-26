import type { RGB } from './color.ts';
import { makeImageData } from './warp.ts';

/**
 * Guesses a back from the front: base colour, plus stripes and bands that clearly
 * run round the body. Anything else near the side, such as a letter or a number, is
 * left out, because half a letter on the back looks like a mistake.
 */

const EDGE = 0.12;        // how far in from each side seam to look for stripes
const SOLID = 0.6;        // a stripe has one colour down at least this much of its height
const FULL = 0.9;         // a band fills at least one row this completely, so slanted patterns do not count
const ARMPIT = 0.33;      // row of the armpit on the panel. Side panels stop there
const SIDE_PANEL = 0.18;  // width of a painted side panel, as a share of the back
const SAME = 40 ** 2;     // squared RGB distance that counts as one colour

const gap = (d: ArrayLike<number>, i: number, c: ArrayLike<number>) =>
  (d[i] - c[0]) ** 2 + (d[i + 1] - c[1]) ** 2 + (d[i + 2] - c[2]) ** 2;

/** Most common colour among some pixels, and the share of them that have it. */
function dominant(d: Uint8ClampedArray, from: number, step: number, count: number): { color: RGB; share: number } {
  const bins = new Map<number, [n: number, r: number, g: number, b: number]>();
  for (let k = 0, i = from; k < count; k++, i += step) {
    if (d[i + 3] < 128) continue;
    const key = ((d[i] >> 5) << 6) | ((d[i + 1] >> 5) << 3) | (d[i + 2] >> 5);
    const bin = bins.get(key) ?? [0, 0, 0, 0];
    bin[0]++; bin[1] += d[i]; bin[2] += d[i + 1]; bin[3] += d[i + 2];
    bins.set(key, bin);
  }
  let best: [number, number, number, number] = [0, 0, 0, 0];
  for (const bin of bins.values()) if (bin[0] > best[0]) best = bin;
  if (!best[0]) return { color: [0, 0, 0], share: 0 };
  const color = [best[1] / best[0], best[2] / best[0], best[3] / best[0]] as RGB;
  let near = 0;
  for (let k = 0, i = from; k < count; k++, i += step) if (d[i + 3] >= 128 && gap(d, i, color) < SAME) near++;
  return { color, share: near / count };
}

/** `front` is the warped front panel. `side` paints side panels when the user picked a colour. */
export function deriveBack(front: ImageData | null, base: RGB, side: RGB | null, size: number): ImageData {
  const out = makeImageData(size, size);
  const o = out.data;
  const put = (x: number, y: number, c: ArrayLike<number>) => {
    const i = (y * size + x) * 4;
    o[i] = c[0]; o[i + 1] = c[1]; o[i + 2] = c[2];
  };
  for (let i = 0; i < o.length; i += 4) { o[i] = base[0]; o[i + 1] = base[1]; o[i + 2] = base[2]; o[i + 3] = 255; }

  if (front) {
    const d = front.data;
    const reach = Math.round(size * EDGE);
    const at = (x: number, y: number) => (y * size + x) * 4;
    // The back is the front mirrored, so each seam has the same colours on both sides.
    const mirror = (x: number) => size - 1 - x;
    const edges = [Array.from({ length: reach }, (_, i) => i), Array.from({ length: reach }, (_, i) => size - 1 - i)];

    const top = Math.round(size * (ARMPIT + 0.03)), bottom = Math.round(size * 0.97);
    const plain: number[][] = [[], []]; // edge columns with no stripe, per side
    edges.forEach((columns, s) => columns.forEach((x) => {
      const { color, share } = dominant(d, at(x, top), size * 4, bottom - top);
      if (share < SOLID || gap(base, 0, color) < SAME) { plain[s].push(x); return; }
      // Follow it up from the armpit: it ends there on a sleeveless design.
      let start = top;
      for (let y = top, missed = 0; y >= 0 && missed < size * 0.03; y--) {
        if (d[at(x, y) + 3] >= 128 && gap(d, at(x, y), color) < SAME) { start = y; missed = 0; } else missed++;
      }
      for (let y = start; y < size; y++) put(mirror(x), y, color);
    }));

    // A band reaches both sides in one colour, and somewhere it crosses the whole chest.
    if (plain[0].length && plain[1].length) {
      let run: { y: number; color: RGB }[] = [], full = false;
      const flush = () => {
        if (full) for (const { y, color } of run) for (let x = 0; x < size; x++) {
          const edge = Math.min(x, mirror(x)) < reach;
          // Leave a stripe alone where it runs over the band.
          if (!edge || gap(d, at(mirror(x), y), color) < SAME) put(x, y, color);
        }
        run = []; full = false;
      };
      for (let y = 0; y < size; y++) {
        const inner = plain[0][plain[0].length >> 1];
        const color = [d[at(inner, y)], d[at(inner, y) + 1], d[at(inner, y) + 2]] as RGB;
        const fills = (columns: number[]) =>
          columns.filter((x) => d[at(x, y) + 3] >= 128 && gap(d, at(x, y), color) < SAME).length >= columns.length * 0.95;
        const band = gap(base, 0, color) >= SAME && fills(plain[0]) && fills(plain[1]);
        if (!band || (run.length && gap(run[run.length - 1].color, 0, color) >= SAME)) flush();
        if (!band) continue;
        run.push({ y, color });
        if (!full) {
          let near = 0;
          for (let x = 0; x < size; x++) if (gap(d, at(x, y), color) < SAME) near++;
          full = near >= size * FULL;
        }
      }
      flush();
    }
  }

  if (side) {
    const width = Math.round(size * SIDE_PANEL);
    for (let y = Math.round(size * ARMPIT); y < size; y++) for (let x = 0; x < width; x++) {
      put(x, y, side);
      put(size - 1 - x, y, side);
    }
  }
  return out;
}
