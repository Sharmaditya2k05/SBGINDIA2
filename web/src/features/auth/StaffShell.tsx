import { ArrowLeft, Gem, Images, Mail, ShieldCheck } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useId } from 'react';
import type { ReactNode, Ref } from 'react';
import { BrandLogo } from '@/components/layout/Wordmark';
import { AppLink } from '@/components/ui/AppLink';
import { Seo } from '@/lib/seo';
import { loginContent } from './content/login';
import './auth.css';
import './login.css';

/** One small picture for each line of the panel (stones, enquiries, photos and content). */
const PANEL_ICONS: readonly LucideIcon[] = [Gem, Mail, Images];

export interface StaffShellProps {
  /** The `<title>` (the site name is appended). */
  seoTitle: string;
  seoDescription?: string;
  /** This page's path (used for the document metadata). */
  path: string;
  /** The small line over the title; the back-office's by default. */
  eyebrow?: string;
  /** The page's one `<h1>`. */
  title: ReactNode;
  /** Focus target after a state change (the title is programmatically focusable). */
  titleRef?: Ref<HTMLHeadingElement>;
  lead?: ReactNode;
  busy?: boolean;
  /** The ways to sign in are still being asked for: the card appears once, complete, instead of growing on the screen. */
  waiting?: boolean;
  /** The line of links under the form that lead to the neighbouring pages ("New here? Create an account"). */
  footer?: ReactNode;
  children: ReactNode;
}

/**
 * The frame of every back-office sign-in page (D-391, D-392): sign in, sign up, forgot and reset password, confirm e-mail. A
 * brand panel on the left from a tablet up and one calm card on the right (the whole page on a phone), light like the rest of
 * the website; the page is its own `<main>` because the back-office frame around it has none. Not indexed.
 */
export function StaffShell({
  seoTitle,
  seoDescription,
  path,
  eyebrow,
  title,
  titleRef,
  lead,
  busy,
  waiting = false,
  footer,
  children,
}: StaffShellProps) {
  const copy = loginContent;
  const titleId = useId();
  return (
    <>
      <Seo
        noindex
        title={seoTitle}
        path={path}
        {...(seoDescription ? { description: seoDescription } : {})}
      />
      <main id="main" tabIndex={-1} className="staff-login">
        <aside className="staff-login__panel" aria-hidden="true">
          <BrandLogo className="staff-login__panel-logo" sizes="200px" />
          <div className="staff-login__panel-copy">
            <p className="staff-login__panel-title">{copy.panel.title}</p>
            <ul className="staff-login__panel-list">
              {copy.panel.lines.map((line, index) => {
                const Icon = PANEL_ICONS[index] ?? Gem;
                return (
                  <li key={line}>
                    <span className="staff-login__panel-icon">
                      <Icon size={20} />
                    </span>
                    {line}
                  </li>
                );
              })}
            </ul>
          </div>
        </aside>

        <section
          className="staff-login__main"
          aria-labelledby={titleId}
          aria-busy={busy || undefined}
        >
          <div className="staff-login__card" data-waiting={waiting || undefined}>
            <BrandLogo className="staff-login__card-logo" sizes="140px" />
            <p className="staff-login__eyebrow">
              <ShieldCheck size={16} aria-hidden="true" />
              {eyebrow ?? copy.eyebrow}
            </p>
            <h1 id={titleId} ref={titleRef} tabIndex={-1} className="staff-login__title">
              {title}
            </h1>
            {lead ? <p className="staff-login__lead">{lead}</p> : null}

            {children}

            {footer ? <p className="staff-login__footer">{footer}</p> : null}
            <AppLink to="/" className="staff-login__link staff-login__back">
              <ArrowLeft size={16} aria-hidden="true" />
              {copy.back}
            </AppLink>
          </div>
        </section>
      </main>
    </>
  );
}
