"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import UploadZone from "./upload-zone";
import EditorControls from "./editor-controls";
import CameraPresets from "./camera-presets";
import ExportButton from "./export-button";
import JerseyViewer, {
  type JerseyViewerHandle,
  type CameraPreset,
} from "./jersey-viewer";
import { compositeJerseyTexture } from "@/lib/texture-compositor";
import {
  hasOpaqueBackground,
  mayHaveBakedShading,
  type Rgb,
} from "@/lib/color-extractor";
import { downloadDataUrl } from "@/lib/export";
import type { ArtworkTransform } from "@/lib/jersey-panels";
import { createDefaultJerseyCanvas } from "@/lib/default-texture";

const DEFAULT_TRANSFORM: ArtworkTransform = {
  offsetX: 0,
  offsetY: 0,
  scale: 1,
};

function UploadIconLarge() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#171717" strokeWidth="1.5" strokeLinecap="round">
      <path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M4 17v2a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2" />
    </svg>
  );
}

export default function MockupEditor() {
  const viewerRef = useRef<JerseyViewerHandle>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [textureCanvas, setTextureCanvas] = useState<HTMLCanvasElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [artwork, setArtwork] = useState<HTMLImageElement | null>(null);
  const [artworkName, setArtworkName] = useState("");
  const [artworkMeta, setArtworkMeta] = useState("");
  const [baseColor, setBaseColor] = useState<Rgb | null>(null);
  const [sideColorOverride, setSideColorOverride] = useState<Rgb | null>(null);
  const [transform, setTransform] = useState<ArtworkTransform>(DEFAULT_TRANSFORM);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<CameraPreset | "free" | null>("threeQuarter");
  const [showDerivedBack, setShowDerivedBack] = useState(false);
  const [showDragHint, setShowDragHint] = useState(false);

  useEffect(() => {
    setTextureCanvas(createDefaultJerseyCanvas());
  }, []);

  const recomposite = useCallback(
    (img: HTMLImageElement, t: ArtworkTransform, side: Rgb | null) => {
      const result = compositeJerseyTexture({
        artwork: img,
        transform: t,
        sideColor: side,
      });
      setTextureCanvas(result.canvas);
      setBaseColor(result.baseColor);
    },
    []
  );

  const processImage = useCallback(
    async (img: HTMLImageElement, name: string) => {
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });

      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(img, 0, 0);
      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/png"));
      const url = blob ? URL.createObjectURL(blob) : "";

      setPreviewUrl(url);
      setArtwork(img);
      setArtworkName(name);
      setArtworkMeta(`PNG · ${img.naturalWidth} × ${img.naturalHeight}`);
      setSideColorOverride(null);
      setTransform(DEFAULT_TRANSFORM);

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const warnings: string[] = [];
      if (hasOpaqueBackground(imageData)) {
        warnings.push(
          "This artwork appears to have a background. For best results, upload flat artwork with transparency."
        );
      }
      if (mayHaveBakedShading(imageData)) {
        warnings.push(
          "This image may contain baked-in mockup shading. Flat artwork works best."
        );
      }
      setWarning(warnings.join(" "));

      recomposite(img, DEFAULT_TRANSFORM, null);
      setShowDragHint(true);
      setTimeout(() => setShowDragHint(false), 3800);
    },
    [recomposite]
  );

  const handleFile = useCallback(
    async (file: File) => {
      setError(null);
      setWarning(null);

      if (file.type !== "image/png") {
        setError("Please upload a PNG file.");
        return;
      }

      setLoading(true);
      try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const image = new Image();
          image.onload = () => resolve(image);
          image.onerror = () => reject(new Error("Failed to load image"));
          image.src = URL.createObjectURL(file);
        });
        await processImage(img, file.name);
      } catch {
        setError("Could not process this PNG. Try another file.");
      } finally {
        setLoading(false);
      }
    },
    [processImage]
  );

  const handleSample = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const c = document.createElement("canvas");
      c.width = 1800;
      c.height = 2400;
      const x = c.getContext("2d")!;
      x.fillStyle = "#1E2A44";
      x.fillRect(140, 120, 1520, 2160);
      x.fillStyle = "#E8B23A";
      x.fillRect(140, 640, 1520, 46);
      x.fillRect(140, 730, 1520, 18);
      x.fillStyle = "#F3F1EC";
      x.textAlign = "center";
      x.font = "600 190px Geist, Helvetica, sans-serif";
      x.fillText("NORTHSIDE", 900, 560);
      x.font = "600 720px Geist, Helvetica, sans-serif";
      x.fillText("24", 900, 1660);
      x.fillStyle = "#E8B23A";
      x.font = '500 96px "Geist Mono", monospace';
      x.fillText("ELITE / 26", 900, 1900);

      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error("Failed to load sample"));
        image.src = c.toDataURL();
      });
      await processImage(img, "northside-24.png");
    } catch {
      setError("Sample artwork unavailable.");
    } finally {
      setLoading(false);
    }
  }, [processImage]);

  const handleClear = useCallback(() => {
    setArtwork(null);
    setPreviewUrl(null);
    setArtworkName("");
    setArtworkMeta("");
    setBaseColor(null);
    setSideColorOverride(null);
    setTransform(DEFAULT_TRANSFORM);
    setTextureCanvas(createDefaultJerseyCanvas());
    setActiveView("threeQuarter");
    setShowDerivedBack(false);
    setShowDragHint(false);
  }, []);

  const handleOffsetChange = useCallback(
    (axis: "x" | "y", value: number) => {
      if (!artwork) return;
      const next = {
        ...transform,
        [axis === "x" ? "offsetX" : "offsetY"]: value,
      };
      setTransform(next);
      recomposite(artwork, next, sideColorOverride);
    },
    [artwork, transform, sideColorOverride, recomposite]
  );

  const handleScaleChange = useCallback(
    (scale: number) => {
      if (!artwork) return;
      const next = { ...transform, scale };
      setTransform(next);
      recomposite(artwork, next, sideColorOverride);
    },
    [artwork, transform, sideColorOverride, recomposite]
  );

  const handleResetPosition = useCallback(() => {
    if (!artwork) return;
    setTransform(DEFAULT_TRANSFORM);
    recomposite(artwork, DEFAULT_TRANSFORM, sideColorOverride);
  }, [artwork, sideColorOverride, recomposite]);

  const handleSideColorChange = useCallback(
    (color: Rgb | null) => {
      if (!artwork) return;
      setSideColorOverride(color);
      recomposite(artwork, transform, color);
    },
    [artwork, transform, recomposite]
  );

  const handlePreset = useCallback((preset: CameraPreset) => {
    viewerRef.current?.setCameraPreset(preset);
    setActiveView(preset);
    setShowDerivedBack(preset === "back");
  }, []);

  const handleResetView = useCallback(() => {
    handlePreset("threeQuarter");
  }, [handlePreset]);

  const handleExport = useCallback(() => {
    const dataUrl = viewerRef.current?.exportPng();
    if (dataUrl) downloadDataUrl(dataUrl);
  }, []);

  const hasArtwork = !!artwork;
  const displaySideColor = sideColorOverride ?? baseColor;

  return (
    <div className="flex h-screen min-h-[640px] flex-col overflow-hidden bg-[#f7f7f5] text-[#171717]">
      <header className="flex h-[52px] shrink-0 items-center justify-between border-b border-[#e8e8e5] bg-white/72 px-[18px] backdrop-blur-sm">
        <div className="flex items-center gap-2.5">
          <div className="flex h-5 w-5 items-center justify-center rounded-md bg-[#171717]">
            <div className="h-[7px] w-[7px] rounded-[2px] bg-[#f7f7f5]" />
          </div>
          <span className="text-[15px] font-semibold tracking-[-0.01em]">
            Mock<span className="text-[#a3a3a3]">.</span>er
          </span>
          <span className="ml-0.5 rounded-[5px] border border-[#e8e8e5] px-[5px] py-0.5 font-mono text-[10px] text-[#a3a3a3]">
            V1
          </span>
        </div>
        <div className="flex items-center gap-2">
          {hasArtwork && (
            <span className="mr-1 hidden font-mono text-[11px] text-[#737373] sm:inline">
              {artworkName}
            </span>
          )}
          <ExportButton onExport={handleExport} disabled={!hasArtwork} />
        </div>
      </header>

      <div className="flex min-h-0 flex-1 gap-3 p-3">
        <aside className="flex w-[268px] shrink-0 flex-col gap-[18px] overflow-y-auto rounded-xl border border-[#e8e8e5] bg-white p-3.5">
          <UploadZone
            onFile={handleFile}
            onSample={handleSample}
            onClear={handleClear}
            hasArtwork={hasArtwork}
            loading={loading}
            previewUrl={previewUrl}
            artworkName={artworkName}
            artworkMeta={artworkMeta}
            error={error}
            warning={warning}
          />
          <EditorControls
            offsetX={transform.offsetX}
            offsetY={transform.offsetY}
            scale={transform.scale}
            onOffsetChange={handleOffsetChange}
            onScaleChange={handleScaleChange}
            onReset={handleResetPosition}
            sideColor={displaySideColor}
            onSideColorChange={handleSideColorChange}
            hasArtwork={hasArtwork}
          />
        </aside>

        <main className="stage-gradient relative min-w-0 flex-1 overflow-hidden rounded-xl border border-[#e8e8e5]">
          <JerseyViewer
            ref={viewerRef}
            textureCanvas={textureCanvas}
            onViewChange={(view) => {
              setActiveView(view);
              setShowDerivedBack(view === "back");
            }}
          />

          {!hasArtwork && !loading && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-[22px] p-6 text-center">
              <div className="flex flex-col items-center gap-2.5">
                <h1 className="m-0 text-[34px] font-semibold leading-tight tracking-[-0.028em]">
                  Turn flat artwork into 3D.
                </h1>
                <p className="m-0 max-w-[340px] text-sm leading-normal text-[#737373]">
                  Drop a jersey PNG and see it on a real garment — front, sides and back.
                </p>
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="pointer-events-auto flex h-[168px] w-[320px] max-w-full flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-[#d4d4d0] bg-white/70 font-inherit backdrop-blur-sm transition hover:-translate-y-px hover:border-[#171717] hover:bg-white"
              >
                <UploadIconLarge />
                <span className="text-sm font-medium">Drop a jersey PNG here</span>
                <span className="inline-flex h-7 items-center rounded-lg border border-[#e8e8e5] bg-white px-3.5 text-xs font-medium">
                  Choose file
                </span>
              </button>
              <div className="pointer-events-auto flex items-center gap-2.5">
                <span className="font-mono text-[10px] tracking-wide text-[#a3a3a3]">
                  TRANSPARENT PNG ONLY
                </span>
                <span className="h-2.5 w-px bg-[#e8e8e5]" />
                <button
                  type="button"
                  onClick={handleSample}
                  className="border-none bg-transparent p-0 font-mono text-[10px] tracking-wide text-[#737373] underline underline-offset-[3px] hover:text-[#171717]"
                >
                  TRY SAMPLE ARTWORK
                </button>
              </div>
            </div>
          )}

          {loading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-[18px] bg-[#fcfcfb]/86">
              <div className="h-[18px] w-[18px] animate-[mkspin_0.8s_linear_infinite] rounded-full border-[1.5px] border-[#e0e0dc] border-t-[#171717]" />
              <span className="text-xs text-[#737373]">Mapping artwork…</span>
            </div>
          )}

          {showDerivedBack && (
            <div className="absolute left-3.5 top-3.5 z-10 flex animate-[mkfade_0.2s_ease-out] items-center gap-2 rounded-lg border border-[#e8e8e5] bg-white/90 px-2.5 py-1 backdrop-blur-sm">
              <span className="h-[5px] w-[5px] rounded-full bg-[#b58900]" />
              <span className="font-mono text-[10px] tracking-[0.06em]">DERIVED BACK</span>
              <span className="text-[11px] text-[#737373]">generated from base colour</span>
            </div>
          )}

          {hasArtwork && (
            <>
              {showDragHint && (
                <div className="pointer-events-none absolute left-1/2 top-[22px] z-10 flex -translate-x-1/2 animate-[mkfade_0.3s_ease-out] items-center gap-1.5 rounded-lg bg-[#171717]/82 px-[11px] py-1">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#FAFAFA" strokeWidth="1.8" strokeLinecap="round">
                    <path d="M4 12h16M8 8l-4 4 4 4M16 8l4 4-4 4" />
                  </svg>
                  <span className="text-[11px] text-[#fafafa]">Drag to rotate</span>
                </div>
              )}
              <CameraPresets
                active={activeView}
                onSelect={handlePreset}
                onReset={handleResetView}
                floating
              />
            </>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/png"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
          />
        </main>
      </div>
    </div>
  );
}
