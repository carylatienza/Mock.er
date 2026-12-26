import { extractBaseColor, looksBaked, type RGB } from './color.ts';
import { deriveBack } from './deriveBack.ts';
import { checkCutout, type NoticeId } from './notices.ts';
import { segment, withoutFringe, type Mask } from './segment.ts';
import { bodyAspect, canWarp, makeImageData, warpToPanel } from './warp.ts';

export const PANEL_SIZE = 1024; // pixels per side of one texture island

/** Everything the app needs from one upload. Plain data, so a worker can hand it over. */
export type Artwork = {
  baseColor: RGB;
  notices: NoticeId[];
  /** Wrapped onto the front panel, or null when there is no outline to follow. */
  warped: ImageData | null;
  /** The back guessed from this front, before any side colour. Null without a wrapped front. */
  derived: ImageData | null;
  /** Torso width over height, or null with no outline. */
  aspect: number | null;
  /** The jersey without its background: what gets wrapped. */
  jersey: ImageData;
  /** Every piece without its background: what gets placed as a logo. */
  logo: ImageData;
};

/** No page access here, so this runs in a worker, on the page, or in a test. */
export function processArtwork(image: ImageData): Artwork {
  const mask = segment(image.data, image.width, image.height);
  const wraps = canWarp(mask);
  const notices = checkCutout(mask, looksBaked(image.data, mask.alpha));
  const baseColor = extractBaseColor(image.data, mask.alpha);
  const warped = wraps ? warpToPanel(image, mask, PANEL_SIZE, PANEL_SIZE) : null;
  // When the background could not be found, the original is the honest preview.
  const cut = (from: Pick<Mask, 'alpha' | 'bbox'>) =>
    notices.includes('background') || from.bbox.maxX < 0 ? image : cutout(image, from);
  return {
    baseColor,
    notices,
    warped,
    derived: warped && deriveBack(warped, baseColor, PANEL_SIZE),
    aspect: wraps ? bodyAspect(mask) : null,
    jersey: cut(mask),
    logo: cut(mask.pieces),
  };
}

/** The artwork without its background, cropped to what is left. */
function cutout(image: ImageData, { alpha, bbox }: Pick<Mask, 'alpha' | 'bbox'>): ImageData {
  const clean = withoutFringe(image.data, alpha, image.width, image.height);
  const out = makeImageData(bbox.maxX - bbox.minX + 1, bbox.maxY - bbox.minY + 1);
  for (let y = 0, o = 0; y < out.height; y++) for (let x = 0; x < out.width; x++, o += 4) {
    const i = (y + bbox.minY) * image.width + x + bbox.minX;
    out.data[o] = clean[i * 4]; out.data[o + 1] = clean[i * 4 + 1]; out.data[o + 2] = clean[i * 4 + 2];
    out.data[o + 3] = alpha[i];
  }
  return out;
}
