import type { ReactNode } from 'react';
import './inbox.css';
import './inbox-detail.css';

export interface Fact {
  label: string;
  /** `null`, `undefined` and empty rows are left out. */
  value: ReactNode;
}

/** A label / value list (`<dl>`) for contact blocks and addresses. */
export function Facts({ items }: { items: readonly Fact[] }) {
  const shown = items.filter(
    (item) => item.value !== null && item.value !== undefined && item.value !== '',
  );
  return (
    <dl className="ibx-facts">
      {shown.map((item) => (
        <div key={item.label} className="ibx-facts__row">
          <dt>{item.label}</dt>
          <dd>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
