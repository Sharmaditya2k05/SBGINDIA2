import { clsx } from 'clsx';
import type { CSSProperties, ElementType, ReactNode } from 'react';
import { useReveal } from '@/motion/useReveal';
import './fade.css';

export interface FadeInProps {
  /** `div` (default) or `li` for grid items. */
  as?: 'div' | 'li';
  /** Extra delay in ms (staggering). */
  delay?: number;
  className?: string;
  children: ReactNode;
}

/**
 * A plain fade-and-rise for large blocks — media frames, cards, tiles: opacity + transform only, **no
 * blur** (blur is for headings; on big images it costs real GPU time). The hidden starting state exists
 * only once the app has booted and scripting is on (see fade.css), so server HTML, crawlers and no-JS
 * visitors see everything; the `lite` tier keeps the rise, `minimal` keeps only a quick fade.
 */
export function FadeIn({ as = 'div', delay = 0, className, children }: FadeInProps) {
  const ref = useReveal<HTMLElement>();
  // widened on purpose: the ref is a generic HTMLElement ref, shared by both tags
  const Component = as as ElementType;
  return (
    <Component
      ref={ref}
      className={clsx('fade-in', className)}
      style={delay > 0 ? ({ '--fade-delay': `${String(delay)}ms` } as CSSProperties) : undefined}
    >
      {children}
    </Component>
  );
}
