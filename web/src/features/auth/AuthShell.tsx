import { useId } from 'react';
import type { ReactNode, Ref } from 'react';
import { BrandLogo } from '@/components/layout/Wordmark';
import { Seo } from '@/lib/seo';
import './auth.css';

export interface AuthShellProps {
  /** The `<title>` (the site name is appended). */
  seoTitle: string;
  seoDescription?: string;
  /** This page's path (used for the document metadata). */
  path: string;
  /** The page's one `<h1>` — the card's title. */
  title: ReactNode;
  lead?: ReactNode;
  /** Focus target after a state change (the title is programmatically focusable). */
  titleRef?: Ref<HTMLHeadingElement>;
  /** A line under the card (links to the neighbouring screens). */
  footer?: ReactNode;
  busy?: boolean;
  children: ReactNode;
}

/**
 * The frame every sign-in, registration and e-mailed-link page shares: one narrow stone card under
 * the (transparent) header, the brand mark, the `<h1>` as the card's title, and an optional line of
 * links below. Not indexed — these are utility pages.
 */
export function AuthShell({
  seoTitle,
  seoDescription,
  path,
  title,
  lead,
  titleRef,
  footer,
  busy,
  children,
}: AuthShellProps) {
  const titleId = useId();
  return (
    <>
      <Seo
        noindex
        title={seoTitle}
        path={path}
        {...(seoDescription ? { description: seoDescription } : {})}
      />
      <div className="auth-page">
        <section className="auth-card" aria-labelledby={titleId} aria-busy={busy || undefined}>
          <BrandLogo className="auth-card__mark" sizes="168px" />
          <header className="auth-card__head">
            <h1 id={titleId} ref={titleRef} tabIndex={-1} className="auth-card__title">
              {title}
            </h1>
            {lead ? <p className="t-body text-fg-muted">{lead}</p> : null}
          </header>
          {children}
        </section>
        {footer ? <p className="auth-page__footer t-small">{footer}</p> : null}
      </div>
    </>
  );
}
