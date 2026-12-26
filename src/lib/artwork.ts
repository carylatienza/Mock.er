import { extractBaseColor, looksBaked, type RGB } from './color.ts';
import { checkCutout, type NoticeId } from './notices.ts';
import { segment, type Mask } from './segment.ts';
import { bodyAspect, canWarp, warpToPanel } from './warp.ts';

export const PANEL_SIZE = 1024; // pixels per side of one texture island

/** One upload, with everything that depends only on its pixels. Worked out once. */
export type Artwork = {
  image: ImageData;
  mask: Mask;
  baseColor: RGB;
  notices: NoticeId[];
  /** Wrapped onto the panel, or null when there is no outline to follow. */
  warped: ImageData | null;
  /** Torso width over height, or null with no outline. */
  aspect: number | null;
};

/** No DOM here, so this can run in a worker or in a test. */
export function processArtwork(image: ImageData): Artwork {
  const mask = segment(image.data, image.width, image.height);
  const wraps = canWarp(mask);
  return {
    image,
    mask,
    baseColor: extractBaseColor(image.data, mask.alpha),
    notices: checkCutout(mask, looksBaked(image.data, mask.alpha)),
    warped: wraps ? warpToPanel(image, mask, PANEL_SIZE, PANEL_SIZE) : null,
    aspect: wraps ? bodyAspect(mask) : null,
  };
}
