import type { ReactNode } from 'react';

export interface SectionMessageProps {
  title: ReactNode;
  body?: ReactNode;
  /** Buttons / links under the message (retry, browse). */
  children?: ReactNode;
}

/**
 * A calm status panel for the states that are not "here is the content": an error, or an empty
 * result. It is a polite live region, so assistive technology hears it when it replaces a loading
 * state, and it never uses alarm styling — these sections are marketing, not a console.
 */
export function SectionMessage({ title, body, children }: SectionMessageProps) {
  return (
    <div className="home-message" role="status">
      <p className="home-message__title">{title}</p>
      {body ? <p className="home-message__body">{body}</p> : null}
      {children ? <div className="home-message__actions">{children}</div> : null}
    </div>
  );
}
