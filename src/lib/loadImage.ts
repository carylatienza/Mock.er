import { processArtwork, type Artwork } from './artwork.ts';

// The cut-out and the wrap visit every pixel. A 6000 px phone photo would take
// seconds, with no visible gain on a panel 1024 px wide.
const WORK_MAX = 1400;

export type Loaded = { art: Artwork; width: number; height: number };

/** Decodes, shrinks, and processes an image. Rejects if it is not one. Runs on the page or in a worker. */
export async function loadArtwork(source: Blob | ImageData): Promise<Loaded> {
  if (!(source instanceof Blob)) return { art: processArtwork(source), width: source.width, height: source.height };

  const bmp = await createImageBitmap(source);
  const { width, height } = bmp;
  const scale = Math.min(1, WORK_MAX / Math.max(width, height));
  const w = Math.max(1, Math.round(width * scale));
  const h = Math.max(1, Math.round(height * scale));

  const canvas = typeof document === 'undefined'
    ? new OffscreenCanvas(w, h)
    : Object.assign(document.createElement('canvas'), { width: w, height: h });
  const ctx = canvas.getContext('2d', { willReadFrequently: true }) as
    CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
  if (!ctx) throw new Error('Canvas 2D is unavailable in this browser.');
  ctx.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  return { art: processArtwork(ctx.getImageData(0, 0, w, h)), width, height };
}
