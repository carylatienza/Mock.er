import { useEffect, useRef } from 'react';

import { asCanvas } from '@/lib/texture';
import type { Side, Upload } from '@/lib/useEditor';
import { Icon, Spinner, TextButton } from './ui';

const TEXT = {
  front: { add: 'Upload your design', hint: 'PNG or JPG', replace: 'Replace design', alt: 'Your design, cut out from its background' },
  back: { add: 'Add the back', hint: 'Optional, or we’ll guess it', replace: 'Replace back', alt: 'Your back design, cut out from its background' },
};

type Props = {
  side: Side;
  upload: Upload | null;
  mode: 'wrap' | 'graphic';
  busy: boolean;
  onFile: (file: File) => void;
  onRemove: () => void;
};

/**
 * One slot for one image. The whole card is the upload button, empty or full, so
 * keyboard focus stays where it was when the artwork arrives.
 */
export default function ArtworkCard({ side, upload, mode, busy, onFile, onRemove }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const text = TEXT[side];

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <input
        ref={input}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        aria-label={text.add}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFile(file);
          e.target.value = ''; // so the same file can be picked again
        }}
      />
      <button
        ref={button}
        type="button"
        aria-busy={busy}
        onClick={() => input.current?.click()}
        className={`group relative flex w-full flex-col items-center justify-center gap-1 overflow-hidden rounded-xl transition-colors ${
          upload
            ? 'checker h-36 border border-line'
            : `border border-dashed border-edge bg-page px-3 hover:border-ink hover:bg-subtle ${side === 'front' ? 'h-36' : 'h-36 wide:h-20'}`
        }`}
      >
        {upload ? (
          <>
            <Cutout upload={upload} mode={mode} label={text.alt} />
            <span className="absolute inset-x-0 bottom-0 flex h-8 items-center justify-center bg-surface/95 text-label font-medium transition-opacity pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 pointer-fine:group-focus-visible:opacity-100">
              {text.replace}
            </span>
          </>
        ) : (
          <>
            {side === 'front' && <Icon name="upload" size={20} />}
            <span className="font-medium">{text.add}</span>
            <span className="text-label text-muted">
              {text.hint}
              {side === 'front' && <span className="pointer-coarse:hidden">, or drop it anywhere</span>}
            </span>
          </>
        )}
        {busy && (
          <span className="absolute inset-0 flex items-center justify-center bg-surface/85">
            <Spinner />
          </span>
        )}
      </button>
      {upload && (
        <div className="flex items-center justify-between gap-3">
          <p className="min-w-0 truncate text-label text-muted" title={upload.name}>
            {upload.name} <span className="hidden font-mono wide:inline">{upload.width} × {upload.height}</span>
          </p>
          <TextButton
            label={side === 'front' ? 'Remove design' : 'Remove back'}
            onClick={() => {
              onRemove();
              button.current?.focus(); // this link is about to disappear
            }}
          >
            Remove
          </TextButton>
        </div>
      )}
    </div>
  );
}

/** Shows what the app will really use, so a bad cut-out is obvious before it is on the jersey. */
function Cutout({ upload, mode, label }: { upload: Upload; mode: 'wrap' | 'graphic'; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const cut = asCanvas(mode === 'wrap' ? upload.art.jersey : upload.art.logo);
    const scale = Math.min(1, 320 / cut.height, 480 / cut.width);
    canvas.width = Math.max(1, Math.round(cut.width * scale));
    canvas.height = Math.max(1, Math.round(cut.height * scale));
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(cut, 0, 0, canvas.width, canvas.height);
  }, [upload, mode]);
  return <canvas ref={ref} role="img" aria-label={label} data-cutout className="max-h-32 max-w-[90%] animate-appear object-contain pointer-coarse:mb-8 pointer-coarse:max-h-24" />;
}
