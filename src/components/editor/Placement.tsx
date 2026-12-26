import type { Nudge } from '@/lib/texture';
import { CENTRED } from '@/lib/useEditor';
import { Section, TextButton } from './ui';

const MODES = [
  { id: 'wrap', label: 'Full jersey' },
  { id: 'graphic', label: 'Logo on chest' },
] as const;

const percent = (v: number) => `${Math.round(v * 100)}%`;
const SLIDERS = [
  { key: 'x', label: 'Left to right', min: -1, max: 1, say: (v: number) => (v ? `${percent(Math.abs(v))} ${v < 0 ? 'left' : 'right'}` : 'Centred') },
  { key: 'y', label: 'Up and down', min: -1, max: 1, say: (v: number) => (v ? `${percent(Math.abs(v))} ${v < 0 ? 'up' : 'down'}` : 'Centred') },
  { key: 'scale', label: 'Size', min: 0.2, max: 2, say: percent },
] as const;

type Props = { mode: 'wrap' | 'graphic'; setMode: (m: 'wrap' | 'graphic') => void; nudge: Nudge; setNudge: (n: Nudge) => void };

export default function Placement({ mode, setMode, nudge, setNudge }: Props) {
  const moved = nudge.x !== 0 || nudge.y !== 0 || nudge.scale !== 1;
  return (
    <Section title="Placement" action={mode === 'graphic' && moved && <TextButton onClick={() => setNudge(CENTRED)}>Reset</TextButton>}>
      <fieldset className="grid grid-cols-2 gap-1 rounded-lg bg-subtle p-1">
        <legend className="sr-only">How the artwork is placed</legend>
        {MODES.map(({ id, label }) => (
          <label
            key={id}
            className="relative flex h-8 items-center justify-center rounded-md text-muted transition-colors hover:text-ink has-checked:bg-surface has-checked:font-medium has-checked:text-ink has-checked:shadow-sm has-focus-visible:outline-2 has-focus-visible:outline-ink pointer-coarse:h-11"
          >
            <input type="radio" name="mode" value={id} checked={mode === id} onChange={() => setMode(id)} className="sr-only" />
            {label}
          </label>
        ))}
      </fieldset>
      {mode === 'wrap' ? (
        <p className="text-label text-muted">Your design is fitted from the shoulders to the hem.</p>
      ) : (
        SLIDERS.map(({ key, label, min, max, say }) => (
          <label key={key} className="flex flex-col">
            <span className="flex justify-between">
              {label}
              <span className="text-label text-muted tabular-nums">{say(nudge[key])}</span>
            </span>
            <input
              type="range"
              className="slider"
              min={min}
              max={max}
              step={0.01}
              value={nudge[key]}
              aria-label={label}
              aria-valuetext={say(nudge[key])}
              onChange={(e) => setNudge({ ...nudge, [key]: Number(e.target.value) })}
            />
          </label>
        ))
      )}
    </Section>
  );
}
