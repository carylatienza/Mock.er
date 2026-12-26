// Camera azimuth in degrees for each export/orbit preset.
// The front panel faces +Z, so 0 is dead front.
// Lives apart from Viewer.tsx so the UI can list presets without pulling
// three.js into the server-prerendered bundle.
export const PRESETS = { front: 0, '3/4': 35, right: 90, back: 180, left: -90 } as const;

export type Preset = keyof typeof PRESETS;

/** The preset the camera is at, or null when it is somewhere in between. */
export function viewAt(azimuthDeg: number): Preset | null {
  const off = (deg: number) => Math.abs(((((azimuthDeg - deg) % 360) + 540) % 360) - 180);
  return (Object.keys(PRESETS) as Preset[]).find((p) => off(PRESETS[p]) < 1) ?? null;
}
