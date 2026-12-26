'use client';

import { useEffect } from 'react';

import Message, { actionClass } from '@/components/Message';

/** Shown when something unexpected breaks, such as the connection dropping while the 3D viewer loads. */
export default function ErrorPage({ error }: { error: unknown }) {
  useEffect(() => console.error(error), [error]);
  return (
    <Message title="Something went wrong." text="Reloading usually fixes it. Your artwork was never uploaded, so you will need to add it again.">
      <button type="button" onClick={() => location.reload()} className={actionClass}>
        Reload
      </button>
    </Message>
  );
}
