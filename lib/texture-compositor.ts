import {
  ATLAS_SIZE,
  DEFAULT_TRANSFORM,
  PANEL_UV,
  regionToPixels,
  type ArtworkTransform,
  type PanelId,
} from "./jersey-panels";
import { extractBaseColor, type Rgb } from "./color-extractor";

export interface CompositorInput {
  artwork: HTMLImageElement;
  transform?: ArtworkTransform;
  sideColor?: Rgb | null;
}

export interface CompositorResult {
  canvas: HTMLCanvasElement;
  baseColor: Rgb;
  sideColor: Rgb;
}

function fillPanel(
  ctx: CanvasRenderingContext2D,
  panel: PanelId,
  fill: string | CanvasGradient | CanvasPattern
) {
  const { x, y, w, h } = regionToPixels(PANEL_UV[panel]);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
}

function drawArtworkOnFront(
  ctx: CanvasRenderingContext2D,
  artwork: HTMLImageElement,
  transform: ArtworkTransform
) {
  const { x, y, w, h } = regionToPixels(PANEL_UV.front);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  const artW = artwork.naturalWidth;
  const artH = artwork.naturalHeight;
  const fitScale = Math.min(w / artW, h / artH) * 0.92 * transform.scale;
  const drawW = artW * fitScale;
  const drawH = artH * fitScale;
  const cx = x + w / 2 + transform.offsetX * w * 0.5;
  const cy = y + h / 2 + transform.offsetY * h * 0.5;

  ctx.drawImage(artwork, cx - drawW / 2, cy - drawH / 2, drawW, drawH);
  ctx.restore();
}

function drawDerivedBack(
  ctx: CanvasRenderingContext2D,
  artwork: HTMLImageElement,
  baseColor: Rgb
) {
  const { x, y, w, h } = regionToPixels(PANEL_UV.back);
  const hex = `rgb(${baseColor.r},${baseColor.g},${baseColor.b})`;
  ctx.fillStyle = hex;
  ctx.fillRect(x, y, w, h);

  // Carry side-edge stripe hints from front artwork
  const temp = document.createElement("canvas");
  temp.width = artwork.naturalWidth;
  temp.height = artwork.naturalHeight;
  const tctx = temp.getContext("2d")!;
  tctx.drawImage(artwork, 0, 0);
  const data = tctx.getImageData(0, 0, temp.width, temp.height).data;

  const sampleEdge = (edgeX: number) => {
    const stripes: { y: number; color: Rgb }[] = [];
    for (let sy = 0; sy < temp.height; sy += Math.max(4, Math.floor(temp.height / 40))) {
      const i = (sy * temp.width + edgeX) * 4;
      if (data[i + 3] < 128) continue;
      const c = { r: data[i], g: data[i + 1], b: data[i + 2] };
      const lum = 0.299 * c.r + 0.587 * c.g + 0.114 * c.b;
      if (Math.abs(lum - (0.299 * baseColor.r + 0.587 * baseColor.g + 0.114 * baseColor.b)) > 35) {
        stripes.push({ y: sy / temp.height, color: c });
      }
    }
    return stripes;
  };

  const leftStripes = sampleEdge(Math.floor(temp.width * 0.08));
  const rightStripes = sampleEdge(Math.floor(temp.width * 0.92));
  const stripes = [...leftStripes, ...rightStripes];

  for (const stripe of stripes) {
    const bandH = h * 0.04;
    const py = y + stripe.y * h - bandH / 2;
    ctx.fillStyle = `rgb(${stripe.color.r},${stripe.color.g},${stripe.color.b})`;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(x + w * 0.1, py, w * 0.8, bandH);
  }
  ctx.globalAlpha = 1;
}

export function compositeJerseyTexture(input: CompositorInput): CompositorResult {
  const canvas = document.createElement("canvas");
  canvas.width = ATLAS_SIZE;
  canvas.height = ATLAS_SIZE;
  const ctx = canvas.getContext("2d")!;

  const transform = input.transform ?? DEFAULT_TRANSFORM;

  const temp = document.createElement("canvas");
  temp.width = input.artwork.naturalWidth;
  temp.height = input.artwork.naturalHeight;
  const tctx = temp.getContext("2d")!;
  tctx.drawImage(input.artwork, 0, 0);
  const baseColor = extractBaseColor(tctx.getImageData(0, 0, temp.width, temp.height));
  const sideColor = input.sideColor ?? baseColor;
  const sideHex = `rgb(${sideColor.r},${sideColor.g},${sideColor.b})`;

  ctx.fillStyle = "#1a1a1e";
  ctx.fillRect(0, 0, ATLAS_SIZE, ATLAS_SIZE);

  fillPanel(ctx, "sideLeft", sideHex);
  fillPanel(ctx, "sideRight", sideHex);
  drawDerivedBack(ctx, input.artwork, baseColor);
  drawArtworkOnFront(ctx, input.artwork, transform);

  return { canvas, baseColor, sideColor };
}
