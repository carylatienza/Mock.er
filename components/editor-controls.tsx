"use client";

import { rgbToHex, type Rgb } from "@/lib/color-extractor";
import { SIDE_SWATCHES } from "./upload-zone";

interface EditorControlsProps {
  offsetX: number;
  offsetY: number;
  scale: number;
  onOffsetChange: (axis: "x" | "y", value: number) => void;
  onScaleChange: (value: number) => void;
  onReset: () => void;
  sideColor: Rgb | null;
  onSideColorChange: (color: Rgb | null) => void;
  hasArtwork: boolean;
}

function fmt(v: number) {
  return v === 0 ? "0" : v > 0 ? `+${v.toFixed(2)}` : v.toFixed(2);
}

export default function EditorControls({
  offsetX,
  offsetY,
  scale,
  onOffsetChange,
  onScaleChange,
  onReset,
  sideColor,
  onSideColorChange,
  hasArtwork,
}: EditorControlsProps) {
  if (!hasArtwork) return null;

  return (
    <>
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-medium uppercase tracking-[0.09em] text-[#737373]">
            Position
          </span>
          <button
            type="button"
            onClick={onReset}
            className="border-none bg-transparent p-0 text-[11px] text-[#a3a3a3] hover:text-[#171717]"
          >
            Reset
          </button>
        </div>

        <label className="flex flex-col gap-1.5">
          <span className="flex justify-between text-xs text-[#171717]">
            Horizontal
            <span className="font-mono text-[11px] text-[#a3a3a3]">{fmt(offsetX)}</span>
          </span>
          <input
            type="range"
            min={-1}
            max={1}
            step={0.01}
            value={offsetX}
            onChange={(e) => onOffsetChange("x", parseFloat(e.target.value))}
            aria-label="Artwork horizontal position"
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="flex justify-between text-xs text-[#171717]">
            Vertical
            <span className="font-mono text-[11px] text-[#a3a3a3]">{fmt(offsetY)}</span>
          </span>
          <input
            type="range"
            min={-1}
            max={1}
            step={0.01}
            value={offsetY}
            onChange={(e) => onOffsetChange("y", parseFloat(e.target.value))}
            aria-label="Artwork vertical position"
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="flex justify-between text-xs text-[#171717]">
            Scale
            <span className="font-mono text-[11px] text-[#a3a3a3]">{scale.toFixed(2)}×</span>
          </span>
          <input
            type="range"
            min={0.5}
            max={1.4}
            step={0.01}
            value={scale}
            onChange={(e) => onScaleChange(parseFloat(e.target.value))}
            aria-label="Artwork scale"
          />
        </label>

        <span className="text-[11px] leading-snug text-[#a3a3a3]">
          Auto-fitted to the front UV island. Nudge with the sliders.
        </span>
      </div>

      <div className="flex flex-col gap-2.5 border-t border-[#f0f0ee] pt-4">
        <span className="text-[10px] font-medium uppercase tracking-[0.09em] text-[#737373]">
          Garment
        </span>
        <span className="text-xs">Side panels</span>

        {sideColor && (
          <button
            type="button"
            onClick={() => onSideColorChange(null)}
            className="flex w-full items-center gap-2 rounded-lg border border-[#e8e8e5] bg-[#fafafa] px-2.5 py-2 text-left transition hover:border-[#171717]"
          >
            <span
              className="h-4 w-4 shrink-0 rounded-full border border-black/10"
              style={{ backgroundColor: rgbToHex(sideColor) }}
            />
            <span className="text-xs">Auto (extracted)</span>
            <span className="ml-auto font-mono text-[10px] text-[#a3a3a3]">
              {rgbToHex(sideColor)}
            </span>
          </button>
        )}

        {SIDE_SWATCHES.map(({ label, hex }) => (
          <button
            key={hex}
            type="button"
            onClick={() =>
              onSideColorChange({
                r: parseInt(hex.slice(1, 3), 16),
                g: parseInt(hex.slice(3, 5), 16),
                b: parseInt(hex.slice(5, 7), 16),
              })
            }
            className="flex w-full items-center gap-2 rounded-lg border border-[#e8e8e5] bg-[#fafafa] px-2.5 py-2 text-left transition hover:border-[#171717]"
          >
            <span
              className="h-4 w-4 shrink-0 rounded-full border border-black/10"
              style={{ backgroundColor: hex }}
            />
            <span className="text-xs">{label}</span>
            <span className="ml-auto font-mono text-[10px] text-[#a3a3a3]">{hex}</span>
          </button>
        ))}
      </div>
    </>
  );
}
