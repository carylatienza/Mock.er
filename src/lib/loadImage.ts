// The cut-out and the wrap visit every pixel. A 6000 px phone photo would take
// seconds, with no visible gain on a panel 1024 px wide.
const WORK_MAX = 1400;

export type LoadedImage = { image: ImageData; width: number; height: number };

/** Decodes an image and shrinks it to a workable size. Rejects if it is not an image. */
export async function loadImage(file: Blob): Promise<LoadedImage> {
  const bmp = await createImageBitmap(file);
  const { width, height } = bmp;
  const scale = Math.min(1, WORK_MAX / Math.max(width, height));
  const w = Math.max(1, Math.round(width * scale));
  const h = Math.max(1, Math.round(height * scale));

  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas 2D is unavailable in this browser.');
  ctx.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  return { image: ctx.getImageData(0, 0, w, h), width, height };
}
