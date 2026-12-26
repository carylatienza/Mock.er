import type { ReactNode } from 'react';

/** A whole page with one message and one way forward. */
export default function Message({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <main className="stage flex min-h-dvh flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="max-w-80 text-muted">{text}</p>
      <div className="mt-3 flex">{children}</div>
    </main>
  );
}

export const actionClass =
  'flex h-9 items-center rounded-lg bg-ink px-4 font-medium text-surface transition-colors hover:bg-ink/85 pointer-coarse:h-11';
