import { Check, CircleAlert, MailCheck } from 'lucide-react';
import type { ReactNode, Ref } from 'react';
import { Spinner } from '@/components/ui/Spinner';

export type PanelTone = 'working' | 'success' | 'error' | 'mail';

export interface AuthPanelProps {
  tone: PanelTone;
  /** Omit when the card's `<h1>` already says it. */
  title?: string;
  children?: ReactNode;
  actions?: ReactNode;
  /** Programmatic focus target for the heading. */
  headingRef?: Ref<HTMLHeadingElement>;
}

/**
 * The centred "what happened" block of the card: a round mark, a heading, a few words and the next
 * steps. Used for the sign-up and forgot-password confirmations and for every e-mailed-link result.
 */
export function AuthPanel({ tone, title, children, actions, headingRef }: AuthPanelProps) {
  return (
    <div className="auth-panel" data-tone={tone}>
      <span className="auth-panel__mark" aria-hidden="true">
        {tone === 'working' ? (
          <Spinner size={26} />
        ) : tone === 'success' ? (
          <Check size={26} strokeWidth={2.5} />
        ) : tone === 'mail' ? (
          <MailCheck size={26} />
        ) : (
          <CircleAlert size={26} />
        )}
      </span>
      {title ? (
        <h2 ref={headingRef} tabIndex={-1} className="auth-panel__title">
          {title}
        </h2>
      ) : null}
      {children ? <div className="auth-panel__body">{children}</div> : null}
      {actions ? <div className="auth-panel__actions">{actions}</div> : null}
    </div>
  );
}
