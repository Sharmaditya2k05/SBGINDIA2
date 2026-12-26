import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { clsx } from 'clsx';

export interface DisclosureProps {
  /** The always-visible line, e.g. "More options". Plain words, no jargon. */
  summary: ReactNode;
  children: ReactNode;
  /** Open at first (e.g. when a hidden filter is already switched on). Collapsed by default. */
  defaultOpen?: boolean;
  /** Open it (and keep it open) because something inside needs the person, e.g. a field with an error. */
  forceOpen?: boolean;
  className?: string;
}

/**
 * A "More options" / "More filters" / "More details" section, collapsed by default (D-334). It is the
 * browser's own `<details>`, so it works with the keyboard and a screen reader without any script, and
 * the summary is a 44 px-tall button-like row with a chevron that turns.
 */
export function Disclosure({
  summary,
  children,
  defaultOpen = false,
  forceOpen = false,
  className,
}: DisclosureProps) {
  // Only the first value counts: what the person opens or closes afterwards stays as they left it.
  const [open, setOpen] = useState(defaultOpen);
  if (forceOpen && !open) setOpen(true);
  return (
    <details
      className={clsx('adm-more', className)}
      open={open}
      onToggle={(event) => {
        setOpen(event.currentTarget.open);
      }}
    >
      <summary className="adm-more__summary">
        <span>{summary}</span>
        <ChevronDown className="adm-more__chevron" size={18} aria-hidden="true" />
      </summary>
      <div className="adm-more__body">{children}</div>
    </details>
  );
}
