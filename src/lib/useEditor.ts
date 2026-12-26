import { useCallback, useMemo, useRef, useState } from 'react';

import { processArtwork, type Artwork } from './artwork';
import type { RGB } from './color';
import { loadImage, type LoadedImage } from './loadImage';
import type { NoticeId } from './notices';
import type { CompositeOpts, Nudge } from './texture';

export type Side = 'front' | 'back';
export type Upload = { art: Artwork; name: string; width: number; height: number };
export type Notice = { id: NoticeId; side: Side | null };

const NEUTRAL: RGB = [214, 214, 209]; // the blank jersey, before any artwork
export const CENTRED: Nudge = { x: 0, y: 0, scale: 1 };

/** Everything the editor knows and can do. The components only draw it. */
export function useEditor() {
  const [front, setFront] = useState<Upload | null>(null);
  const [back, setBack] = useState<Upload | null>(null);
  const [side, setSide] = useState<RGB | null>(null);
  const [mode, setMode] = useState<'wrap' | 'graphic'>('wrap');
  const [nudge, setNudge] = useState<Nudge>(CENTRED);
  const [raised, setRaised] = useState<Notice[]>([]);
  const [busy, setBusy] = useState<Side | null>(null);

  // Counts uploads, so a slow one cannot replace a newer one.
  const latest = useRef(0);

  const add = useCallback(async (which: Side, name: string, load: () => Promise<LoadedImage>) => {
    const job = ++latest.current;
    const report = (ids: NoticeId[]) =>
      setRaised((all) => [...all.filter((n) => n.side !== which && n.side), ...ids.map((id) => ({ id, side: which }))]);
    setBusy(which);
    try {
      const { image, width, height } = await load();
      if (job !== latest.current) return;
      const art = processArtwork(image);
      report(art.notices);
      const upload = { art, name, width, height };
      if (which === 'back') {
        setBack(upload);
      } else {
        setFront(upload);
        setSide(null);
        setNudge(CENTRED);
      }
    } catch {
      // The browser's own message ("The source image could not be decoded") helps nobody.
      if (job === latest.current) report(['unreadable']);
    } finally {
      if (job === latest.current) setBusy(null);
    }
  }, []);

  const upload = useCallback((which: Side, file: File) => add(which, file.name, () => loadImage(file)), [add]);
  const trySample = useCallback(
    () => add('front', 'Sample design', async () => (await import('./sample')).sampleArtwork()),
    [add],
  );

  const remove = useCallback((which: Side) => {
    latest.current++; // drop anything still loading
    setBusy(null);
    setBack(null);
    if (which === 'front') setFront(null);
    setRaised((all) => (which === 'front' ? [] : all.filter((n) => n.side !== 'back')));
  }, []);

  const raise = useCallback((id: NoticeId) => setRaised((all) => [...all.filter((n) => n.id !== id), { id, side: null }]), []);
  const dismiss = useCallback((notice: Notice) => setRaised((all) => all.filter((n) => n !== notice)), []);

  // A logo is only a problem while it is being wrapped, and never on the back.
  const notices = raised.filter((n) => n.id !== 'small' || (n.side === 'front' && mode === 'wrap'));

  const baseColor = front?.art.baseColor ?? NEUTRAL;
  const composite = useMemo<CompositeOpts>(
    () => ({ front: front?.art ?? null, back: back?.art ?? null, mode, nudge, baseColor, sideOverride: side }),
    [front, back, mode, nudge, baseColor, side],
  );

  return {
    front, back, mode, nudge, side, baseColor, busy, notices, composite,
    upload, trySample, remove, setMode, setNudge, setSide, raise, dismiss,
  };
}

export type Editor = ReturnType<typeof useEditor>;
