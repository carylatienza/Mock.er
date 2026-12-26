import { PANEL_SIZE, type Artwork } from './artwork.ts';
import { fitRect, rgbToHex, type RGB } from './color.ts';
import { deriveBack } from './deriveBack.ts';
import { withoutFringe } from './segment.ts';

const P = PANEL_SIZE;
export const TEX_SIZE = P * 2;

// UV contract: v runs bottom-up, canvas y runs top-down, hence the v0.5-1.0 islands
// living in the TOP half of the canvas.
export const REGION: Record<'front' | 'back' | 'sideL' | 'sideR', { x: number; y: number; w: number; h: number }> = {
  front: { x: 0, y: 0, w: P, h: P },
  back: { x: P, y: 0, w: P, h: P },
  sideL: { x: 0, y: P, w: P, h: P },
  sideR: { x: P, y: P, w: P, h: P },
};

export type Nudge = { x: number; y: number; scale: number };

export type CompositeOpts = {
  front: Artwork | null;
  back: Artwork | null; // null means the back is derived from the front
  mode: 'wrap' | 'graphic';
  nudge: Nudge; // graphic mode only; x/y in -1..1, scale ~0.2..2
  baseColor: RGB;
  sideOverride: RGB | null;
};

/** The front panel's real size on the garment, in world units. */
export type PanelSize = { w: number; h: number };

/** Paints the whole texture. The slow work is already done in artwork.ts. */
export function drawComposite(canvas: HTMLCanvasElement, opts: CompositeOpts, panel: PanelSize): void {
  if (canvas.width !== TEX_SIZE) canvas.width = canvas.height = TEX_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const { front, back, baseColor, sideOverride } = opts;
  const { front: F, back: B, sideL, sideR } = REGION;

  ctx.fillStyle = rgbToHex(...(sideOverride ?? baseColor));
  for (const r of [sideL, sideR]) ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.fillStyle = rgbToHex(...baseColor);
  for (const r of [F, B]) ctx.fillRect(r.x, r.y, r.w, r.h);

  const wrapped = opts.mode === 'wrap' ? front?.warped ?? null : null;
  if (front) {
    if (wrapped) ctx.drawImage(asCanvas(wrapped), F.x, F.y);
    else drawGraphic(ctx, front, F, panel, opts.nudge);
  }
  if (back) {
    if (back.warped) ctx.drawImage(asCanvas(back.warped), B.x, B.y);
    else drawGraphic(ctx, back, B, panel, { x: 0, y: 0, scale: 1 });
  } else {
    ctx.putImageData(deriveBack(wrapped, baseColor, front ? sideOverride : null, P), B.x, B.y);
  }
}

/** Places a logo on the chest: centred, a little above the middle, and never stretched. */
function drawGraphic(ctx: CanvasRenderingContext2D, art: Artwork, r: { x: number; y: number; w: number; h: number }, panel: PanelSize, n: Nudge) {
  const cut = cutout(art);
  const box = { w: panel.w * 0.7, h: panel.h * 0.5 };
  // Fit in garment units, then convert: the island is square but the panel is not.
  const f = fitRect(cut.width, cut.height, box.w, box.h);
  const w = (f.w / panel.w) * r.w * n.scale, h = (f.h / panel.h) * r.h * n.scale;
  ctx.save();
  ctx.beginPath();
  ctx.rect(r.x, r.y, r.w, r.h);
  ctx.clip();
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(cut, r.x + r.w / 2 - w / 2 + (n.x * r.w) / 2, r.y + r.h * 0.42 - h / 2 + (n.y * r.h) / 2, w, h);
  ctx.restore();
}

const canvases = new WeakMap<ImageData, HTMLCanvasElement>();
function asCanvas(img: ImageData): HTMLCanvasElement {
  let c = canvases.get(img);
  if (!c) {
    c = document.createElement('canvas');
    c.width = img.width; c.height = img.height;
    c.getContext('2d')?.putImageData(img, 0, 0);
    canvases.set(img, c);
  }
  return c;
}

const cutouts = { all: new WeakMap<Artwork, HTMLCanvasElement>(), largest: new WeakMap<Artwork, HTMLCanvasElement>() };
/**
 * The artwork without its background, cropped to what is left. The original if that failed.
 * `all` keeps every piece, for a logo. `largest` is the one piece a full design is wrapped from.
 */
export function cutout(art: Artwork, keep: 'all' | 'largest' = 'all'): HTMLCanvasElement {
  let c = cutouts[keep].get(art);
  if (c) return c;
  const { image, mask, notices } = art;
  const { alpha, bbox } = keep === 'all' ? mask.pieces : mask;
  if (notices.includes('background') || bbox.maxX < 0) {
    c = asCanvas(image);
  } else {
    c = document.createElement('canvas');
    c.width = bbox.maxX - bbox.minX + 1;
    c.height = bbox.maxY - bbox.minY + 1;
    const clean = withoutFringe(image.data, alpha, image.width, image.height);
    const cut = new ImageData(c.width, c.height);
    for (let y = 0, o = 0; y < c.height; y++) for (let x = 0; x < c.width; x++, o += 4) {
      const i = (y + bbox.minY) * image.width + x + bbox.minX;
      cut.data.set(clean.subarray(i * 4, i * 4 + 3), o);
      cut.data[o + 3] = alpha[i];
    }
    c.getContext('2d')?.putImageData(cut, 0, 0);
  }
  cutouts[keep].set(art, c);
  return c;
}

/** Tiling over/under weave, finite-differenced into a tangent-space normal map. */
export function makeFabricNormal(size = 64): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  const img = ctx.createImageData(size, size);
  const T = 8;  // thread pitch in px
  const ridge = (p: number) => Math.cos(((p % T) / T - 0.5) * Math.PI);
  // over/under checker: warp thread on top in one cell, weft on top in the next
  const height = (x: number, y: number) =>
    ((Math.floor(x / T) + Math.floor(y / T)) & 1) === 0 ? ridge(x) : ridge(y);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = height((x + 1) % size, y) - height((x + size - 1) % size, y);
      const dy = height(x, (y + 1) % size) - height(x, (y + size - 1) % size);
      const nx = -dx * 0.5, ny = -dy * 0.5, len = Math.hypot(nx, ny, 1);
      const o = (y * size + x) * 4;
      img.data[o] = ((nx / len) * 0.5 + 0.5) * 255;
      img.data[o + 1] = ((ny / len) * 0.5 + 0.5) * 255;
      img.data[o + 2] = (1 / len) * 0.5 * 255 + 127.5;
      img.data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}
