"use client";

import { useCallback, useRef, useState } from "react";

const SIDE_SWATCHES = [
  { label: "Chalk", hex: "#EDEDE8" },
  { label: "Graphite", hex: "#3A3A38" },
  { label: "Navy", hex: "#1E2A44" },
  { label: "Clay", hex: "#9C3B2E" },
];

interface UploadZoneProps {
  onFile: (file: File) => void;
  onSample?: () => void;
  onClear?: () => void;
  hasArtwork: boolean;
  loading: boolean;
  previewUrl: string | null;
  artworkName?: string;
  artworkMeta?: string;
  error: string | null;
  warning: string | null;
}

function UploadIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#171717" strokeWidth="1.5" strokeLinecap="round">
      <path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M4 17v2a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2" />
    </svg>
  );
}

export default function UploadZone({
  onFile,
  onSample,
  onClear,
  hasArtwork,
  loading,
  previewUrl,
  artworkName,
  artworkMeta,
  error,
  warning,
}: UploadZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const handleFiles = useCallback(
    (files: FileList | null) => {
      if (!files?.[0]) return;
      onFile(files[0]);
    },
    [onFile]
  );

  const dropHandlers = {
    onDragOver: (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(true);
    },
    onDragLeave: () => setDragOver(false),
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      handleFiles(e.dataTransfer.files);
    },
  };

  return (
    <div className="flex flex-col gap-[18px]">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-medium uppercase tracking-[0.09em] text-[#737373]">
          Design
        </span>
        {hasArtwork && onClear && (
          <button
            type="button"
            onClick={onClear}
            className="border-none bg-transparent p-0 text-[11px] text-[#a3a3a3] hover:text-[#171717]"
          >
            Replace
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/png"
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />

      {!hasArtwork ? (
        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            {...dropHandlers}
            aria-label="Drop a transparent PNG here, or choose a file"
            className={`flex h-[148px] w-full flex-col items-center justify-center gap-2 rounded-[10px] border border-dashed font-inherit transition ${
              dragOver
                ? "border-[#171717] bg-[#f5f5f3]"
                : "border-[#d4d4d0] bg-[#fafafa] hover:border-[#171717] hover:bg-[#f5f5f3]"
            }`}
          >
            {loading ? (
              <>
                <div className="h-[18px] w-[18px] animate-[mkspin_0.8s_linear_infinite] rounded-full border-[1.5px] border-[#e0e0dc] border-t-[#171717]" />
                <span className="text-xs text-[#737373]">Processing artwork…</span>
              </>
            ) : (
              <>
                <UploadIcon />
                <span className="text-[13px] font-medium text-[#171717]">Drop PNG here</span>
                <span className="text-[11px] text-[#737373]">or choose a file</span>
              </>
            )}
          </button>
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] text-[#a3a3a3]">
              PNG · TRANSPARENT · FLAT ART
            </span>
            {onSample && (
              <button
                type="button"
                onClick={onSample}
                className="border-none bg-transparent p-0 text-[11px] text-[#737373] underline underline-offset-2 hover:text-[#171717]"
              >
                Use sample
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-[18px]">
          <div className="flex flex-col gap-2">
            <div className="checker flex h-32 items-center justify-center overflow-hidden rounded-[10px] border border-[#e8e8e5]">
              {previewUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewUrl}
                  alt="Uploaded jersey design"
                  className="max-h-full max-w-full object-contain p-2"
                />
              )}
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-xs font-medium">{artworkName ?? "Artwork"}</span>
              {artworkMeta && (
                <span className="font-mono text-[10px] text-[#a3a3a3]">{artworkMeta}</span>
              )}
            </div>
          </div>
        </div>
      )}

      {error && (
        <p className="text-xs text-red-600" role="alert">
          {error}
        </p>
      )}
      {warning && !error && (
        <p className="text-xs text-[#b58900]">{warning}</p>
      )}
    </div>
  );
}

export { SIDE_SWATCHES };
