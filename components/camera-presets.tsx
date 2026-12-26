"use client";

import type { CameraPreset } from "./jersey-viewer";

const PRESETS: { id: CameraPreset; label: string }[] = [
  { id: "front", label: "Front" },
  { id: "threeQuarter", label: "3/4" },
  { id: "side", label: "Side" },
  { id: "back", label: "Back" },
];

interface CameraPresetsProps {
  active: CameraPreset | "free" | null;
  onSelect: (preset: CameraPreset) => void;
  onReset?: () => void;
  floating?: boolean;
}

export default function CameraPresets({
  active,
  onSelect,
  onReset,
  floating = false,
}: CameraPresetsProps) {
  const buttons = PRESETS.map(({ id, label }) => (
    <button
      key={id}
      type="button"
      onClick={() => onSelect(id)}
      aria-label={`View ${label}`}
      className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
        active === id
          ? "bg-[#171717] text-[#fafafa]"
          : "text-[#737373] hover:bg-[#f5f5f3] hover:text-[#171717]"
      }`}
    >
      {label}
    </button>
  ));

  if (floating) {
    return (
      <div className="absolute bottom-[18px] left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-[14px] border border-[#e8e8e5] bg-white/92 p-1.5 shadow-[0_4px_18px_rgba(23,23,23,0.07)] backdrop-blur-[10px]">
        {buttons}
        {onReset && (
          <>
            <span className="mx-0.5 h-5 w-px bg-[#e8e8e5]" />
            <button
              type="button"
              onClick={onReset}
              aria-label="Reset view"
              className="flex h-[30px] w-[30px] items-center justify-center rounded-lg text-[#737373] transition hover:bg-[#f5f5f3] hover:text-[#171717]"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                <path d="M20 12a8 8 0 1 1-2.6-5.9M20 4v4h-4" />
              </svg>
            </button>
          </>
        )}
      </div>
    );
  }

  return <div className="flex items-center justify-center gap-1">{buttons}</div>;
}
