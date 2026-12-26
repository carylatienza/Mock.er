import { rgbToCmyk, rgbToHex, type RGB } from '@/lib/color';
import { Section } from './ui';

const PRESETS = [
  { name: 'Chalk', hex: '#edede8' },
  { name: 'Graphite', hex: '#3a3a38' },
  { name: 'Navy', hex: '#1e2a44' },
  { name: 'Clay', hex: '#9c3b2e' },
];

const toRgb = (hex: string): RGB => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as RGB;

type Props = { baseColor: RGB; side: RGB | null; setSide: (c: RGB | null) => void; hasBack: boolean };

export default function Colours({ baseColor, side, setSide, hasBack }: Props) {
  const base = rgbToHex(...baseColor);
  const { c, m, y, k } = rgbToCmyk(...baseColor);
  const picked = side && rgbToHex(...side);
  const custom = picked !== null && !PRESETS.some((p) => p.hex === picked);

  // Selected is shown by a ring with a gap, so it does not depend on the colour itself.
  const ring = 'relative rounded-full border border-ink/25 has-checked:ring-2 has-checked:ring-ink has-checked:ring-offset-2 has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-ink';
  const swatch = `${ring} block size-7 pointer-coarse:size-11`;

  return (
    <Section title="Colour">
      <div className="flex items-center gap-3">
        <span aria-hidden className="size-9 shrink-0 rounded-lg border border-ink/25" style={{ background: base }} />
        <div className="min-w-0">
          <p>
            Base <span className="font-mono uppercase">{base}</span>
          </p>
          <p className="font-mono text-label text-muted" title="A rough conversion, not a print proof">
            <span className="sr-only">Approximate CMYK: </span>≈ C{c} M{m} Y{y} K{k}
          </p>
        </div>
      </div>
      <fieldset className="flex flex-col gap-2.5">
        <legend className="mb-2.5">{hasBack ? 'Sleeves' : 'Sides and sleeves'}</legend>
        <label className={`${ring} flex h-8 items-center gap-2 self-start rounded-full bg-surface pr-3 pl-2 pointer-coarse:h-11`}>
          <input type="radio" name="side" checked={side === null} onChange={() => setSide(null)} className="sr-only" />
          <span aria-hidden className="size-4 rounded-full border border-ink/25" style={{ background: base }} />
          Match base
        </label>
        <div className="flex items-center gap-3">
          {PRESETS.map(({ name, hex }) => (
            <label key={hex} title={name} className={swatch} style={{ background: hex }}>
              <input type="radio" name="side" checked={picked === hex} onChange={() => setSide(toRgb(hex))} className="sr-only" aria-label={name} />
            </label>
          ))}
          <label
            title="Any colour"
            className={`relative block size-7 rounded-full border border-ink/25 pointer-coarse:size-11 has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-ink ${custom ? 'ring-2 ring-ink ring-offset-2' : ''}`}
            style={{ background: custom ? picked : 'conic-gradient(#e5484d, #f5d90a, #30a46c, #0091ff, #8e4ec6, #e5484d)' }}
          >
            <input
              type="color"
              value={picked ?? base}
              onChange={(e) => setSide(toRgb(e.target.value))}
              aria-label={custom ? `Any colour, now ${picked}` : 'Any colour'}
              className="absolute inset-0 size-full cursor-pointer opacity-0"
            />
          </label>
        </div>
      </fieldset>
    </Section>
  );
}
