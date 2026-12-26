import { clsx } from 'clsx';
import type { ReactNode } from 'react';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import type { Crumb } from '@/components/layout/Breadcrumbs';

export interface PageHeaderProps {
  /** The page's `<h1>`. */
  title: ReactNode;
  description?: ReactNode;
  breadcrumbs?: readonly Crumb[];
  /** Buttons on the right (on a new line on phones). */
  actions?: ReactNode;
  className?: string | undefined;
}

/** The top of an account or back-office page: breadcrumbs, `<h1>`, a line of context, and actions. */
export function PageHeader({
  title,
  description,
  breadcrumbs,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <header className={clsx('page-header', className)}>
      {breadcrumbs && breadcrumbs.length > 0 ? <Breadcrumbs items={breadcrumbs} /> : null}
      <div className="page-header__row">
        <div className="page-header__copy">
          <h1 className="page-header__title">{title}</h1>
          {description ? <p className="page-header__description">{description}</p> : null}
        </div>
        {actions ? <div className="page-header__actions">{actions}</div> : null}
      </div>
    </header>
  );
}

export interface PanelProps {
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  /** Remove the inner padding (tables that touch the edges). */
  flush?: boolean;
  className?: string | undefined;
  /** Heading level of the panel title. Default 2. */
  headingLevel?: 2 | 3;
}

/** A raised card that groups related content on a page. */
export function Panel({
  title,
  description,
  actions,
  children,
  flush = false,
  className,
  headingLevel = 2,
}: PanelProps) {
  const Heading = `h${String(headingLevel)}` as 'h2' | 'h3';
  return (
    <section className={clsx('panel', className)} data-flush={flush || undefined}>
      {title || actions ? (
        <div className="panel__head">
          <div>
            {title ? <Heading className="panel__title">{title}</Heading> : null}
            {description ? <p className="panel__description">{description}</p> : null}
          </div>
          {actions ? <div className="panel__actions">{actions}</div> : null}
        </div>
      ) : null}
      <div className="panel__body">{children}</div>
    </section>
  );
}
