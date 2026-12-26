import { ATLAS_SIZE, PANEL_UV, regionToPixels } from "./jersey-panels";

/** Neutral fabric placeholder shown before artwork upload. */
export function createDefaultJerseyCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = ATLAS_SIZE;
  canvas.height = ATLAS_SIZE;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#18181b";
  ctx.fillRect(0, 0, ATLAS_SIZE, ATLAS_SIZE);

  const panels = [
    { panel: "front" as const, fill: "#e8e8ea" },
    { panel: "back" as const, fill: "#d4d4d8" },
    { panel: "sideLeft" as const, fill: "#a1a1aa" },
    { panel: "sideRight" as const, fill: "#a1a1aa" },
  ];

  for (const { panel, fill } of panels) {
    const { x, y, w, h } = regionToPixels(PANEL_UV[panel]);
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
  }

  return canvas;
}
