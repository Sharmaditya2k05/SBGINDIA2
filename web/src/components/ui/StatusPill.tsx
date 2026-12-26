import { clsx } from 'clsx';
import type { ReactNode } from 'react';

export type PillTone = 'neutral' | 'info' | 'success' | 'warn' | 'danger' | 'accent';

export interface StatusPillProps {
  tone?: PillTone;
  children: ReactNode;
  className?: string | undefined;
}

/**
 * A small status label (`New`, `Accepted`, `Draft` …). The tone is only a hint of colour: the label
 * always says the status in words, so colour is never the only cue.
 */
export function StatusPill({ tone = 'neutral', children, className }: StatusPillProps) {
  return (
    <span className={clsx('status-pill', className)} data-tone={tone}>
      {children}
    </span>
  );
}
