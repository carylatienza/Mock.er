import type { Mask } from './segment.ts';

/** Problems worth telling the user about. The text lives here so every one has a cause and a next step. */
export const NOTICES = {
  empty: { title: 'We couldn’t find any artwork.', next: 'Check that the image isn’t blank.' },
  background: { title: 'We couldn’t separate the jersey from its background.', next: 'Try a transparent PNG.' },
  small: { title: 'This looks like a logo, not a full jersey.', next: 'Switch to Graphic to place it on the chest.' },
  baked: { title: 'This image already has shadows, so it may look muddy.', next: 'Flat artwork works best.' },
  unreadable: { title: 'We couldn’t open that file.', next: 'Try a PNG or JPG.' },
  export: { title: 'We couldn’t save the image.', next: 'Try again, or try another browser.' },
} as const;

export type NoticeId = keyof typeof NOTICES;

/** Under this share of the frame there is nothing worth wrapping (see canWarp). */
const SMALL = 0.1;

/** What went wrong with a cut-out, worst first. Limits are set from tests/fixtures. */
export function checkCutout(mask: Mask, baked: boolean): NoticeId[] {
  if (mask.pieces.bbox.maxX < 0 || mask.coverage < 0.001) return ['empty'];
  // A clean cut-out touches 0% of the border. The busy fixture touches 74%.
  if (mask.border > 0.25 || mask.coverage > 0.95) return ['background'];
  if (mask.coverage < SMALL) return ['small'];
  return baked ? ['baked'] : [];
}
