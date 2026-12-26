import { clsx } from 'clsx';
import { CircleAlert, Inbox } from 'lucide-react';
import type { ReactNode } from 'react';

export interface StateProps {
  title: string;
  description?: ReactNode;
  /** Buttons or links. */
  actions?: ReactNode;
  className?: string | undefined;
}

/** "Nothing here yet" — with what to do about it. */
export function EmptyState({ title, description, actions, className }: StateProps) {
  return (
    <div className={clsx('state', className)}>
      <Inbox className="state__icon" size={28} aria-hidden="true" />
      <h2 className="state__title">{title}</h2>
      {description ? <p className="state__description">{description}</p> : null}
      {actions ? <div className="state__actions">{actions}</div> : null}
    </div>
  );
}

/** "That did not work" — announced to assistive technology, with a retry. */
export function ErrorState({ title, description, actions, className }: StateProps) {
  return (
    <div className={clsx('state', 'state--error', className)} role="alert">
      <CircleAlert className="state__icon" size={28} aria-hidden="true" />
      <h2 className="state__title">{title}</h2>
      {description ? <p className="state__description">{description}</p> : null}
      {actions ? <div className="state__actions">{actions}</div> : null}
    </div>
  );
}
