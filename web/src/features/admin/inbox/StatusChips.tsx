import { useFormatters } from '@/lib/i18n';
import './inbox.css';

export interface StatusChipsProps<S extends string> {
  /** Names the group for assistive technology ("Status"). */
  label: string;
  statuses: readonly S[];
  labels: Readonly<Record<S, string>>;
  /** Matches per status for every filter except the status itself (`meta.counts`); `undefined` while loading. */
  counts: Readonly<Record<S, number>> | undefined;
  /** The statuses that are on; none = "All". */
  selected: readonly S[];
  onChange: (next: S[]) => void;
}

/**
 * The status tabs above a list: "All" and one chip per status, each with its count. Several statuses
 * can be on at once (the dashboard links to "New + In progress + Quoted"); *All* clears them. The
 * counts keep their numbers while a chip is on, because the API counts everything except the status.
 */
export function StatusChips<S extends string>({
  label,
  statuses,
  labels,
  counts,
  selected,
  onChange,
}: StatusChipsProps<S>) {
  const { formatNumber } = useFormatters();
  const total = counts ? statuses.reduce((sum, status) => sum + counts[status], 0) : undefined;

  const toggle = (status: S): void => {
    onChange(
      selected.includes(status)
        ? selected.filter((current) => current !== status)
        : [...selected, status],
    );
  };

  return (
    <div className="ibx-chips" role="group" aria-label={label}>
      <button
        type="button"
        className="ibx-chip"
        aria-pressed={selected.length === 0}
        onClick={() => {
          onChange([]);
        }}
      >
        All{' '}
        {total !== undefined ? (
          <span className="ibx-chip__count">{formatNumber(total)}</span>
        ) : null}
      </button>
      {statuses.map((status) => (
        <button
          key={status}
          type="button"
          className="ibx-chip"
          aria-pressed={selected.includes(status)}
          onClick={() => {
            toggle(status);
          }}
        >
          {labels[status]}{' '}
          {counts ? <span className="ibx-chip__count">{formatNumber(counts[status])}</span> : null}
        </button>
      ))}
    </div>
  );
}
