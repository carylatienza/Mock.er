import { PRESETS } from './presets.ts';

// Fixed so a client deliverable does not vary with window size.
export const EXPORT_SIZE = 1600;
export const CAPTION = 'Back derived from front artwork';

/** Named by view, so a folder of exports says what each one is. */
export function exportName(azimuthDeg: number, derived: boolean): string {
  const off = (deg: number) => Math.abs(((azimuthDeg - deg + 540) % 360) - 180);
  const view = Object.entries(PRESETS).find(([, deg]) => off(deg) < 1)?.[0].replace('/', '-') ?? 'custom';
  return `mocker-${view}${derived ? '-derived' : ''}.png`;
}

/** Copies the render and, when part of the back is a guess, says so in the picture. */
export function captioned(render: HTMLCanvasElement, derived: boolean): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = render.width;
  out.height = render.height;
  const ctx = out.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D is unavailable.');
  ctx.drawImage(render, 0, 0);
  if (!derived) return out;

  // Sized to stay readable when the image is shown at half size.
  const unit = out.width / EXPORT_SIZE, x = 48 * unit, h = 60 * unit, y = out.height - 48 * unit - h;
  ctx.font = `500 ${30 * unit}px ${getComputedStyle(document.body).fontFamily}`;
  const w = ctx.measureText(CAPTION).width + 48 * unit;
  // Its own background, because the export is transparent and may land on any colour.
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 2 * unit;
  ctx.strokeStyle = '#d4d4d0';
  ctx.stroke();
  ctx.fillStyle = '#171717';
  ctx.textBaseline = 'middle';
  ctx.fillText(CAPTION, x + 24 * unit, y + h / 2 + 2 * unit);
  return out;
}

export function savePNG(canvas: HTMLCanvasElement, name: string): Promise<void> {
  return new Promise((resolve, reject) => canvas.toBlob((blob) => {
    if (!blob) return reject(new Error('The browser could not encode the image.'));
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    resolve();
  }, 'image/png'));
}
