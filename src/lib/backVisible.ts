/**
 * Whether any of the back is in view, from the camera's angle around the jersey.
 * The badge on screen and the caption in the export both use this, so they can
 * never disagree. Up to this angle the back is under 6% of what you can see, all
 * of it a sliver beside the side seam. backVisible.test.ts measures that.
 */
export const BACK_VISIBLE_DEG = 45;

export const azimuthOf = (camera: { x: number; z: number }) => (Math.atan2(camera.x, camera.z) * 180) / Math.PI;

export const isBackVisible = (azimuthDeg: number) => Math.abs(azimuthDeg) > BACK_VISIBLE_DEG;
