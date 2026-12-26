import type { ReactNode } from 'react';
import { AppLink } from '@/components/ui/AppLink';
import { useFormatters } from '@/lib/i18n';
import { listLinkState } from './back-link';
import './inbox.css';

/**
 * The first cell of a list row: an unread marker (a dot **and** a word for screen readers) and the
 * reference as a real link. The link's `::after` stretches over the whole row, so the row is one big
 * click target while the keyboard and assistive technology still meet an ordinary link.
 */
export function ReferenceCell({
  to,
  reference,
  unread,
  listSearch,
}: {
  to: string;
  reference: string;
  unread: boolean;
  /** The list's query string, handed to the detail so its back link restores the same view. */
  listSearch: string;
}) {
  return (
    <th scope="row" className="ibx-ref">
      {/* a read row keeps the (empty) dot's room, so the references line up down the list */}
      <span className="ibx-dot" data-read={!unread || undefined} aria-hidden="true" />
      {unread ? <span className="sr-only">Unread: </span> : null}
      <AppLink to={to} state={listLinkState(listSearch)} className="ibx-ref__link">
        {reference}
      </AppLink>
    </th>
  );
}

/** The person's name with quiet lines under it (city and "Guest", "E-mail not confirmed"…) — one per entry. */
export function PersonCell({ name, notes }: { name: string; notes: readonly ReactNode[] }) {
  const shown = notes.filter((note) => note !== null && note !== false && note !== '');
  return (
    <td className="ibx-person">
      <span className="ibx-person__name">{name}</span>
      {shown.length > 0 ? (
        <span className="ibx-person__notes">
          {shown.map((note, index) => (
            <span key={index}>{note}</span>
          ))}
        </span>
      ) : null}
    </td>
  );
}

/** "Showing 24 of 57 enquiries" — a live region, so a filter change is announced. */
export function ResultCount({
  loading,
  shown,
  total,
  noun,
}: {
  loading: boolean;
  shown: number;
  total: number | undefined;
  noun: { one: string; other: string };
}) {
  const { formatNumber } = useFormatters();
  let text = '';
  if (loading) text = `Loading ${noun.other}…`;
  else if (total !== undefined) {
    text = `${shown < total ? `Showing ${formatNumber(shown)} of ` : ''}${formatNumber(total)} ${
      total === 1 ? noun.one : noun.other
    }`;
  }
  return (
    <p className="ibx-count" role="status">
      {text}
    </p>
  );
}
