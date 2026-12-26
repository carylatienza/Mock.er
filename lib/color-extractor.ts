export interface Rgb {
  r: number;
  g: number;
  b: number;
}

export function rgbToHex({ r, g, b }: Rgb): string {
  const h = (n: number) => n.toString(16).padStart(2, "0");
  return `#${h(r)}${h(g)}${h(b)}`;
}

export function hexToRgb(hex: string): Rgb {
  const h = hex.replace("#", "");
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
  };
}

/** Extract representative base color from opaque pixels. */
export function extractBaseColor(imageData: ImageData): Rgb {
  const { data, width, height } = imageData;
  const samples: Rgb[] = [];

  for (let y = 0; y < height; y += 4) {
    for (let x = 0; x < width; x += 4) {
      const i = (y * width + x) * 4;
      const a = data[i + 3];
      if (a < 128) continue;

      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      if (lum < 20 || lum > 245) continue;

      samples.push({ r, g, b });
    }
  }

  if (samples.length === 0) {
    return { r: 30, g: 30, b: 35 };
  }

  const avg = samples.reduce(
    (acc, c) => ({ r: acc.r + c.r, g: acc.g + c.g, b: acc.b + c.b }),
    { r: 0, g: 0, b: 0 }
  );
  const n = samples.length;
  return {
    r: Math.round(avg.r / n),
    g: Math.round(avg.g / n),
    b: Math.round(avg.b / n),
  };
}

/** Warn if corners look opaque (likely non-transparent background). */
export function hasOpaqueBackground(imageData: ImageData): boolean {
  const { data, width, height } = imageData;
  const corners = [
    [0, 0],
    [width - 1, 0],
    [0, height - 1],
    [width - 1, height - 1],
  ];

  let opaque = 0;
  for (const [x, y] of corners) {
    const i = (y * width + x) * 4;
    if (data[i + 3] > 200) opaque++;
  }
  return opaque >= 3;
}

/** Simple baked-shading heuristic: high local luminance variance. */
export function mayHaveBakedShading(imageData: ImageData): boolean {
  const { data, width, height } = imageData;
  const lums: number[] = [];

  for (let y = 0; y < height; y += 6) {
    for (let x = 0; x < width; x += 6) {
      const i = (y * width + x) * 4;
      if (data[i + 3] < 128) continue;
      lums.push(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
    }
  }

  if (lums.length < 20) return false;
  const mean = lums.reduce((a, b) => a + b, 0) / lums.length;
  const variance =
    lums.reduce((a, b) => a + (b - mean) ** 2, 0) / lums.length;
  return variance > 2800;
}
