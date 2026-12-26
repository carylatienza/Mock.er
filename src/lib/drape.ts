/**
 * What a texture row means as a height. The artwork (warp.ts) and the garment
 * (jersey.ts, panels.ts) must agree on this, or level lines bend on the body.
 *
 * Below the yoke, rows are level. Above it, rows blend in a straight line from
 * each column's own top edge (neckline, shoulder, armhole) to the yoke line.
 * Works for images, where y grows downward, and for meshes, where it grows upward.
 */
export const YOKE = 0.28;

/** Row t (0 = top edge, 1 = hem) to height. Never folds back on itself. */
export function rowToHeight(top: number, shoulder: number, hem: number, t: number): number {
  const level = shoulder + (hem - shoulder) * t;
  const yokeLine = shoulder + (hem - shoulder) * YOKE;
  const down = hem > shoulder;
  // A column that starts below the yoke, such as a deep armhole, must be handled
  // first: hold its top edge until level passes it. Otherwise it folds.
  if (down ? top >= yokeLine : top <= yokeLine) return down ? Math.max(top, level) : Math.min(top, level);
  return t >= YOKE ? level : top + (yokeLine - top) * (t / YOKE);
}

/** Height to row, for a mesh that already has its shape. Undoes rowToHeight. */
export function heightToRow(top: number, shoulder: number, hem: number, y: number): number {
  const t = (y - shoulder) / (hem - shoulder);
  const yokeLine = shoulder + (hem - shoulder) * YOKE;
  if (t >= YOKE || (hem > shoulder ? top >= yokeLine : top <= yokeLine)) return Math.min(1, Math.max(0, t));
  return Math.min(YOKE, Math.max(0, (YOKE * (y - top)) / (yokeLine - top)));
}
