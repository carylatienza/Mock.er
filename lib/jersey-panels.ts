/** Domain model for garment panels and UV atlas regions (normalized 0–1). */

export type PanelId = "front" | "back" | "sideLeft" | "sideRight";

export interface UvRegion {
  u0: number;
  u1: number;
  v0: number;
  v1: number;
}

export const ATLAS_SIZE = 2048;

/** Must match scripts/generate-jersey-glb.mjs */
export const PANEL_UV: Record<PanelId, UvRegion> = {
  front: { u0: 0.25, u1: 0.5, v0: 0.1, v1: 0.9 },
  sideRight: { u0: 0.5, u1: 0.625, v0: 0.1, v1: 0.9 },
  back: { u0: 0.75, u1: 1.0, v0: 0.1, v1: 0.9 },
  sideLeft: { u0: 0.0, u1: 0.125, v0: 0.1, v1: 0.9 },
};

export function regionToPixels(region: UvRegion): {
  x: number;
  y: number;
  w: number;
  h: number;
} {
  return {
    x: Math.round(region.u0 * ATLAS_SIZE),
    y: Math.round(region.v0 * ATLAS_SIZE),
    w: Math.round((region.u1 - region.u0) * ATLAS_SIZE),
    h: Math.round((region.v1 - region.v0) * ATLAS_SIZE),
  };
}

export interface ArtworkTransform {
  offsetX: number;
  offsetY: number;
  scale: number;
}

export const DEFAULT_TRANSFORM: ArtworkTransform = {
  offsetX: 0,
  offsetY: 0,
  scale: 1,
};
