import dynamic from 'next/dynamic';
import { useCallback, useState, type RefObject } from 'react';

import type { ViewerHandle } from '@/components/Viewer';
import { PRESETS, type Preset } from '@/lib/presets';
import type { CompositeOpts } from '@/lib/texture';
import { Icon, Spinner } from './ui';

// three.js reads window when it loads, so the viewer is left out of the server render.
const Viewer = dynamic(() => import('@/components/Viewer'), { ssr: false });

const NAMES: Record<Preset, string> = { front: 'Front', '3/4': '3/4', right: 'Right', back: 'Back', left: 'Left' };

type Props = {
  composite: CompositeOpts;
  handleRef: RefObject<ViewerHandle | null>;
  busy: boolean;
  dragging: boolean;
  supported: boolean;
  onUnsupported: () => void;
};

export default function Stage({ composite, handleRef, busy, dragging, supported, onUnsupported }: Props) {
  const [look, setLook] = useState<{ view: Preset | null; back: boolean }>({ view: '3/4', back: false });
  const [ready, setReady] = useState(false);
  const [touched, setTouched] = useState(false);

  const onLook = useCallback((view: Preset | null, back: boolean) => setLook({ view, back }), []);
  const onReady = useCallback(() => setReady(true), []);
  const onGrab = useCallback(() => setTouched(true), []);

  const loaded = composite.front !== null;
  const guessed = loaded && composite.back === null && look.back;
  const view = look.view ? `${NAMES[look.view]} view` : 'Custom angle';

  return (
    <section aria-label="Preview" className="stage relative min-h-0 min-w-0 overflow-hidden wide:rounded-2xl wide:border wide:border-line">
      <div role="img" aria-label={`3D jersey. ${view}.`} className="absolute inset-0 cursor-grab active:cursor-grabbing">
        <Viewer composite={composite} handleRef={handleRef} onLook={onLook} onReady={onReady} onGrab={onGrab} onUnsupported={onUnsupported} />
      </div>

      {!supported ? (
        <div role="alert" className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center">
          <p className="text-lg font-semibold">This browser can’t show 3D.</p>
          <p className="max-w-80 text-muted">Turn on hardware acceleration in its settings, or try the latest Chrome, Edge, Firefox, or Safari.</p>
        </div>
      ) : (
        !loaded && (
          <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col items-center gap-1.5 px-4 pt-5 text-center short:pt-3 wide:pt-[6vh]">
            <p className="text-2xl font-semibold tracking-tight text-balance wide:text-[2.125rem]/tight short:text-lg">Turn flat artwork into 3D.</p>
            <p className="text-muted wide:text-sm short:hidden">See your jersey design on a real garment.</p>
          </div>
        )
      )}

      {loaded && supported && !touched && look.view === '3/4' && (
        <p className="pointer-events-none absolute inset-x-0 top-0 flex animate-appear items-center justify-center gap-1.5 p-4 text-label text-muted">
          <Icon name="turn" size={14} />
          Drag to turn
        </p>
      )}

      <div role="status" className="pointer-events-none absolute inset-x-0 top-0 flex justify-center p-3 wide:justify-start">
        {guessed && (
          <p className="flex animate-appear items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-label shadow-sm">
            <span aria-hidden className="size-2 rounded-full bg-warn" />
            <span>
              <strong className="font-semibold">Derived back</strong> · guessed from the front
            </span>
          </p>
        )}
      </div>

      {(busy || (!ready && supported)) && (
        <div role="status" className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <p className={`flex items-center gap-2.5 rounded-full border border-line bg-surface px-4 py-2 shadow-sm ${busy ? 'animate-appear' : 'animate-late'}`}>
            <Spinner />
            {busy ? 'Mapping your artwork…' : 'Loading the jersey…'}
          </p>
        </div>
      )}

      {loaded && supported && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center p-3 wide:pb-5 short:pb-3">
          <div role="group" aria-label="View" className="pointer-events-auto flex gap-0.5 rounded-xl border border-line bg-surface p-1 shadow-sm">
            {(Object.keys(PRESETS) as Preset[]).map((p) => (
              <button
                key={p}
                type="button"
                aria-pressed={look.view === p}
                onClick={() => handleRef.current?.goTo(p)}
                className="h-8 min-w-12 rounded-lg px-3 text-muted transition-colors hover:text-ink aria-pressed:bg-ink aria-pressed:font-medium aria-pressed:text-surface pointer-coarse:h-11"
              >
                {NAMES[p]}
              </button>
            ))}
          </div>
        </div>
      )}

      {dragging && (
        <div className="pointer-events-none absolute inset-2 flex animate-appear items-center justify-center rounded-xl border-2 border-dashed border-ink bg-surface/80 text-lg font-semibold">
          Drop to put it on the jersey
        </div>
      )}
    </section>
  );
}
