import type { ReactNode } from 'react';

const PATHS = {
  upload: 'M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M4 17v2a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2',
  download: 'M12 4v12m0 0 4.5-4.5M12 16l-4.5-4.5M4 17v2a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2',
  turn: 'M4 12h16M8 8l-4 4 4 4M16 8l4 4-4 4',
  warning: 'M12 9v4.5m0 3v.01M10.3 4.5 2.9 17.3A2 2 0 0 0 4.6 20.3h14.8a2 2 0 0 0 1.7-3L13.7 4.5a2 2 0 0 0-3.4 0Z',
  close: 'M6 6l12 12M18 6 6 18',
};

export function Icon({ name, size = 16 }: { name: keyof typeof PATHS; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0">
      <path d={PATHS[name]} />
    </svg>
  );
}

export function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-3 border-t border-line pt-4 first-of-type:border-t-0 first-of-type:pt-0">
      <div className="flex min-h-5 items-center justify-between">
        <h2 className="text-body font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** A quiet text action, such as Reset or Remove. The negative margin keeps its large touch area out of the layout. */
export function TextButton({ onClick, label, children }: { onClick: () => void; label?: string; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="-mx-2 -my-1 flex items-center justify-center rounded-md px-2 py-1 text-label text-muted underline underline-offset-3 transition-colors hover:text-ink pointer-coarse:-my-3 pointer-coarse:min-h-11 pointer-coarse:min-w-11"
    >
      {children}
    </button>
  );
}

export function Spinner() {
  return <span aria-hidden className="size-4 shrink-0 animate-spin rounded-full border-2 border-line border-t-ink" />;
}
