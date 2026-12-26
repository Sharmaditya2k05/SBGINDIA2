import { clsx } from 'clsx';
import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';

export interface TableProps extends ComponentPropsWithoutRef<'table'> {
  /** Names the scrollable region for assistive technology ("Enquiries"). */
  label: string;
}

/**
 * A data table that scrolls sideways on small screens instead of squashing: the wrapper is a named,
 * keyboard-focusable region (WCAG: a scrollable area must be reachable without a mouse).
 */
export function Table({ label, className, children, ...props }: TableProps) {
  return (
    // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex -- a scrollable region must be keyboard-focusable (axe: scrollable-region-focusable)
    <div className="table-wrap" role="region" aria-label={label} tabIndex={0}>
      <table className={clsx('table', className)} {...props}>
        {children}
      </table>
    </div>
  );
}

export type SortDirection = 'asc' | 'desc';

export interface SortableHeaderProps {
  children: ReactNode;
  /** `undefined` = not the sorted column. */
  direction?: SortDirection | undefined;
  onSort: () => void;
  className?: string | undefined;
}

/** A column header that sorts: a real button inside the `<th>`, with `aria-sort` on the header. */
export function SortableHeader({ children, direction, onSort, className }: SortableHeaderProps) {
  const Icon = direction === 'asc' ? ArrowUp : direction === 'desc' ? ArrowDown : ChevronsUpDown;
  return (
    <th
      scope="col"
      className={className}
      aria-sort={direction === 'asc' ? 'ascending' : direction === 'desc' ? 'descending' : 'none'}
    >
      <button type="button" className="table__sort" onClick={onSort}>
        {children}
        <Icon size={14} aria-hidden="true" />
      </button>
    </th>
  );
}
