import { NOTICES } from '@/lib/notices';
import type { Notice } from '@/lib/useEditor';
import { Icon, TextButton } from './ui';

type Props = { notices: Notice[]; onDismiss: (n: Notice) => void; onPlaceOnChest: () => void };

/** Always on the page, even when empty: screen readers only announce changes inside a region they already know. */
export default function Notices({ notices, onDismiss, onPlaceOnChest }: Props) {
  return (
    <div role="status" className="flex flex-col gap-2 empty:hidden">
      {notices.map((n) => (
        <div key={`${n.side} ${n.id}`} className="flex animate-appear gap-2.5 rounded-xl border border-warn/30 bg-warn/5 p-3">
          <span className="mt-px text-warn">
            <Icon name="warning" />
          </span>
          <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
            <p className="font-medium text-warn">
              {n.side === 'back' && 'Back: '}
              {NOTICES[n.id].title}
            </p>
            <p className="text-label text-ink">{NOTICES[n.id].next}</p>
            {n.id === 'small' && <TextButton onClick={onPlaceOnChest}>Place on chest</TextButton>}
          </div>
          <button
            type="button"
            aria-label="Dismiss"
            onClick={() => onDismiss(n)}
            className="-m-1.5 flex size-7 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:text-ink pointer-coarse:-m-3 pointer-coarse:size-11"
          >
            <Icon name="close" size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
