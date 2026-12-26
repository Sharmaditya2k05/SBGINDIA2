import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react';
import type { ReactNode, Ref } from 'react';

export type NoticeTone = 'error' | 'warn' | 'info' | 'success';

const ICONS = {
  error: CircleAlert,
  warn: TriangleAlert,
  info: Info,
  success: CircleCheck,
} as const;

export interface AuthNoticeProps {
  tone: NoticeTone;
  title?: string | undefined;
  children?: ReactNode;
  /** Links or buttons that help ("Create an account", "Contact us"). */
  actions?: ReactNode;
  /** The notice is a focus target: move focus to it after a failed submit so it is read out. */
  ref?: Ref<HTMLDivElement>;
}

/**
 * A banner inside a form or card. Errors are `role="alert"`; the rest are polite `status` messages.
 * Colour is never the only cue: every tone has its own icon and the text says what happened.
 */
export function AuthNotice({ tone, title, children, actions, ref }: AuthNoticeProps) {
  const Icon = ICONS[tone];
  return (
    <div
      ref={ref}
      tabIndex={-1}
      role={tone === 'error' ? 'alert' : 'status'}
      className="auth-notice"
      data-tone={tone}
    >
      <Icon className="auth-notice__icon" size={20} aria-hidden="true" />
      <div className="auth-notice__body">
        {title ? <p className="auth-notice__title">{title}</p> : null}
        {children ? <p className={title ? 'auth-notice__text' : undefined}>{children}</p> : null}
        {actions ? <div className="auth-notice__actions">{actions}</div> : null}
      </div>
    </div>
  );
}
