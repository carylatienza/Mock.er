'use client';

import dynamic from 'next/dynamic';
import { useCallback, useMemo, useRef, useState } from 'react';

import Controls from '@/components/Controls';
import type { ViewerHandle } from '@/components/Viewer';
import { processArtwork, type Artwork } from '@/lib/artwork';
import type { RGB } from '@/lib/color';
import type { NoticeId } from '@/lib/notices';
import type { CompositeOpts, Nudge } from '@/lib/texture';
import type { Preset } from '@/lib/presets';

// three.js touches window at module scope, so the viewer is client-only.
const Viewer = dynamic(() => import('@/components/Viewer'), {
  ssr: false,
  loading: () => <div className="absolute inset-0 bg-[#101013]" />,
});

// Segmentation and the warp run over every pixel. A 6000px phone photo would
// stall the main thread for seconds with no visible benefit at 1024px of UV.
const WORK_MAX = 1400;

const NEUTRAL: RGB = [46, 50, 58];
const CENTRED: Nudge = { x: 0, y: 0, scale: 1 };

async function loadImageData(file: File): Promise<ImageData> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, WORK_MAX / Math.max(bmp.width, bmp.height));
  const w = Math.max(1, Math.round(bmp.width * scale));
  const h = Math.max(1, Math.round(bmp.height * scale));

  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas 2D is unavailable in this browser.');
  ctx.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  return ctx.getImageData(0, 0, w, h);
}

export default function Home() {
  const handleRef = useRef<ViewerHandle | null>(null);

  const [front, setFront] = useState<Artwork | null>(null);
  const [back, setBack] = useState<Artwork | null>(null);
  const [sideOverride, setSideOverride] = useState<RGB | null>(null);
  const [mode, setMode] = useState<'wrap' | 'graphic'>('wrap');
  const [nudge, setNudge] = useState<Nudge>(CENTRED);
  const [readout, setReadout] = useState<'rgb' | 'cmyk'>('rgb');
  const [notices, setNotices] = useState<NoticeId[]>([]);
  const [backVisible, setBackVisible] = useState(false);
  const [busy, setBusy] = useState(false);

  const onUpload = useCallback(async (file: File, side: 'front' | 'back') => {
    setBusy(true);
    try {
      const art = processArtwork(await loadImageData(file));
      setNotices(art.notices);
      if (side === 'back') {
        setBack(art);
        return;
      }
      setFront(art);
      setSideOverride(null);
      setNudge(CENTRED);
    } catch {
      // The browser's own message ("The source image could not be decoded") helps nobody.
      setNotices(['unreadable']);
    } finally {
      setBusy(false);
    }
  }, []);

  const baseColor = front?.baseColor ?? NEUTRAL;
  const composite = useMemo<CompositeOpts>(
    () => ({ front, back, mode, nudge, baseColor, sideOverride }),
    [front, back, mode, nudge, baseColor, sideOverride],
  );

  const onPreset = useCallback((p: Preset) => handleRef.current?.goTo(p), []);
  const onExport = useCallback(() => {
    handleRef.current?.exportPNG().catch(() => setNotices(['export']));
  }, []);

  return (
    <main className="relative h-screen w-screen overflow-hidden">
      <Viewer composite={composite} handleRef={handleRef} onBackVisible={setBackVisible} />
      <Controls
        hasImage={front !== null}
        hasBack={back !== null}
        onRemoveBack={() => setBack(null)}
        mode={mode}
        setMode={setMode}
        nudge={nudge}
        setNudge={setNudge}
        baseColor={baseColor}
        sideOverride={sideOverride}
        setSideOverride={setSideOverride}
        readout={readout}
        setReadout={setReadout}
        notices={notices}
        onDismiss={(id) => setNotices((n) => n.filter((x) => x !== id))}
        backVisible={backVisible}
        busy={busy}
        onUpload={onUpload}
        onPreset={onPreset}
        onExport={onExport}
      />
    </main>
  );
}
