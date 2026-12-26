'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import type { ViewerHandle } from '@/components/Viewer';
import { useEditor } from '@/lib/useEditor';
import ArtworkCard from './ArtworkCard';
import Colours from './Colours';
import Notices from './Notices';
import Placement from './Placement';
import Stage from './Stage';
import { Icon, Section, TextButton } from './ui';

export default function Editor() {
  const ed = useEditor();
  const { front, back, upload, raise } = ed;
  const viewer = useRef<ViewerHandle | null>(null);
  const [supported, setSupported] = useState(true);
  const onUnsupported = useCallback(() => setSupported(false), []);
  const dragging = useFileDrop(useCallback((file: File) => upload('front', file), [upload]));

  return (
    <main className="grid h-dvh overflow-clip grid-cols-1 grid-rows-[auto_55%_minmax(0,1fr)] wide:grid-cols-[17.5rem_minmax(0,1fr)] wide:grid-rows-[auto_minmax(0,1fr)]">
      <header className="z-10 flex h-13 items-center justify-between gap-4 border-b border-line bg-surface pr-3 pl-4 pointer-coarse:h-15 wide:col-span-2">
        <h1 className="text-[0.9375rem] font-semibold tracking-tight">Mock.er</h1>
        <button
          type="button"
          disabled={!front || !supported}
          onClick={() => viewer.current?.exportPNG().catch(() => raise('export'))}
          className="flex h-8 items-center gap-1.5 rounded-lg bg-ink px-3.5 font-medium text-surface transition-colors hover:bg-ink/85 disabled:bg-subtle disabled:text-muted pointer-coarse:h-11"
        >
          <Icon name="download" size={14} />
          Export PNG
        </button>
      </header>

      {/* The page order suits a keyboard on a wide screen. On a narrow one the jersey moves to the top. */}
      <aside aria-label="Controls" className="relative order-2 flex min-h-0 flex-col gap-4 overflow-y-auto overscroll-contain border-t border-line bg-surface p-4 wide:order-none wide:m-3 wide:rounded-2xl wide:border">
        <Notices notices={ed.notices} onDismiss={ed.dismiss} onPlaceOnChest={() => ed.setMode('graphic')} />

        <Section title="Design">
          <div className={front ? 'grid grid-cols-2 gap-3 wide:grid-cols-1' : undefined}>
            <ArtworkCard side="front" upload={front} mode={ed.mode} busy={ed.busy === 'front'} onFile={(f) => upload('front', f)} onRemove={() => ed.remove('front')} />
            {front && (
              <ArtworkCard side="back" upload={back} mode={ed.mode} busy={ed.busy === 'back'} onFile={(f) => upload('back', f)} onRemove={() => ed.remove('back')} />
            )}
          </div>
          {!front && (
            <>
              <div className="flex items-center justify-between">
                <span className="text-label text-muted">No design handy?</span>
                <TextButton onClick={ed.trySample}>Try a sample</TextButton>
              </div>
              <p className="border-t border-line pt-4 text-label text-muted">
                Flat front artwork on a transparent or plain background works best. Your artwork never leaves this device.
              </p>
            </>
          )}
        </Section>

        {front && (
          <>
            <Placement mode={ed.mode} setMode={ed.setMode} nudge={ed.nudge} setNudge={ed.setNudge} />
            <Colours baseColor={ed.baseColor} side={ed.side} setSide={ed.setSide} hasBack={back !== null} />
          </>
        )}
      </aside>

      <div className="order-1 grid min-h-0 wide:order-none wide:p-3 wide:pl-0">
        <Stage composite={ed.composite} handleRef={viewer} busy={ed.busy !== null} dragging={dragging} supported={supported} onUnsupported={onUnsupported} />
      </div>
    </main>
  );
}

/** Accepts a file dropped anywhere. Without this, a near miss makes the browser leave the page to open it. */
function useFileDrop(onFile: (file: File) => void) {
  const [dragging, setDragging] = useState(false);
  useEffect(() => {
    let depth = 0; // enter and leave fire for every element the pointer crosses
    const hasFile = (e: DragEvent) => e.dataTransfer?.types.includes('Files') ?? false;
    const enter = (e: DragEvent) => {
      if (hasFile(e) && ++depth === 1) setDragging(true);
    };
    const leave = (e: DragEvent) => {
      if (hasFile(e) && --depth === 0) setDragging(false);
    };
    const over = (e: DragEvent) => {
      if (hasFile(e)) e.preventDefault();
    };
    const drop = (e: DragEvent) => {
      if (!hasFile(e)) return;
      e.preventDefault();
      depth = 0;
      setDragging(false);
      const file = e.dataTransfer?.files[0];
      if (file) onFile(file);
    };
    addEventListener('dragenter', enter);
    addEventListener('dragleave', leave);
    addEventListener('dragover', over);
    addEventListener('drop', drop);
    return () => {
      removeEventListener('dragenter', enter);
      removeEventListener('dragleave', leave);
      removeEventListener('dragover', over);
      removeEventListener('drop', drop);
    };
  }, [onFile]);
  return dragging;
}
