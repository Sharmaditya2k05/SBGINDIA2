import type { ReactNode } from 'react';
import { RelativeTime } from '@/features/admin/dashboard/RelativeTime';
import { useFormatters } from '@/lib/i18n';
import './inbox.css';
import './inbox-detail.css';

/** A row of small facts under a page title (status, dates). Spans only: it sits inside a `<p>`. */
export function MetaLine({ items }: { items: readonly ReactNode[] }) {
  return (
    <span className="ibx-meta">
      {items
        .filter((item) => item !== null && item !== false)
        .map((item, index) => (
          <span key={index} className="ibx-meta__item">
            {item}
          </span>
        ))}
    </span>
  );
}

/** "Received 3 Oct 2026, 4:20 pm (2 h ago)" — the exact moment, and how long ago it is. */
export function Stamp({ label, value }: { label: string; value: string }) {
  const { formatDate } = useFormatters();
  return (
    <>
      {label}{' '}
      <time dateTime={value}>{formatDate(value, { dateStyle: 'medium', timeStyle: 'short' })}</time>{' '}
      <span className="ibx-muted">
        (<RelativeTime value={value} />)
      </span>
    </>
  );
}
