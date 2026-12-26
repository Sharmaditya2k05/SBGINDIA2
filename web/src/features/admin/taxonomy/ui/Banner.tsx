import { Info, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import './ui.css';

export interface BannerProps {
  tone?: 'info' | 'warn' | 'danger';
  title: string;
  children?: ReactNode;
  /** A button or link on the right ("Reload"). */
  action?: ReactNode;
}

/** A notice above the content: announced when it appears (`role="alert"`, or `status` for plain information). */
export function Banner({ tone = 'warn', title, children, action }: BannerProps) {
  const Icon = tone === 'info' ? Info : TriangleAlert;
  return (
    <div role={tone === 'info' ? 'status' : 'alert'} className="tax-banner" data-tone={tone}>
      <Icon className="tax-banner__icon" size={20} aria-hidden="true" />
      <div className="tax-banner__body">
        <p className="tax-banner__title">{title}</p>
        {children ? <p>{children}</p> : null}
      </div>
      {action}
    </div>
  );
}
