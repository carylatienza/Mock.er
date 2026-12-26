import type { Metadata } from 'next';
import Link from 'next/link';

import Message, { actionClass } from '@/components/Message';

export const metadata: Metadata = { title: 'Page not found' };

export default function NotFound() {
  return (
    <Message title="This page doesn’t exist." text="The address may be mistyped, or the page may have moved.">
      <Link href="/" className={actionClass}>
        Open Mock.er
      </Link>
    </Message>
  );
}
