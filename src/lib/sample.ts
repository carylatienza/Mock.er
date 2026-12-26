import type { LoadedImage } from './loadImage.ts';

const W = 1200, H = 1300, LEFT = 280, RIGHT = 920, TOP = 120, BOTTOM = 1180;

/** A made-up sleeveless design, drawn here so there is no file to license or download. */
export async function sampleArtwork(): Promise<LoadedImage> {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D is unavailable in this browser.');

  const font = `700 100px ${getComputedStyle(document.body).fontFamily}`;
  await document.fonts.load(font).catch(() => {}); // a fallback font still makes a good sample

  ctx.clip(new Path2D(
    `M${LEFT + 170} ${TOP} Q600 ${TOP + 250} ${RIGHT - 170} ${TOP} L${RIGHT - 100} ${TOP + 15}` +
    ` Q${RIGHT - 110} ${TOP + 330} ${RIGHT} ${TOP + 370} V${BOTTOM} H${LEFT} V${TOP + 370}` +
    ` Q${LEFT + 110} ${TOP + 330} ${LEFT + 100} ${TOP + 15} Z`,
  ));
  ctx.fillStyle = '#14213d';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#e0a020';
  ctx.fillRect(LEFT, 0, 46, H);
  ctx.fillRect(RIGHT - 46, 0, 46, H);
  ctx.fillRect(0, TOP + 505, W, 24);

  ctx.fillStyle = '#f4f1ea';
  ctx.textAlign = 'center';
  ctx.font = font.replace('100px', '78px');
  ctx.fillText('NORTHSIDE', 600, TOP + 462);
  ctx.font = font.replace('100px', '380px');
  ctx.fillText('24', 600, TOP + 875);
  return { image: ctx.getImageData(0, 0, W, H), width: W, height: H };
}
