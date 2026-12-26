import { ArrowDown, ArrowUp } from 'lucide-react';
import { useLayoutEffect, useRef } from 'react';
import { Button } from '@/components/ui/Button';
import './ui.css';

export interface MoveButtonsProps {
  /** What is being moved — it names the buttons for screen readers ("Move Black up"). */
  label: string;
  canMoveUp: boolean;
  canMoveDown: boolean;
  /** A move is in flight: further clicks are ignored (the buttons keep focus, so nobody loses their place). */
  busy?: boolean;
  onMove: (direction: 'up' | 'down') => void;
}

/**
 * Move up / move down for an ordered list. Drag and drop is not the only way to re-order (it cannot be
 * done with a keyboard or a screen reader), so every ordered list in the back-office has these.
 *
 * Focus stays with the person: pressing *Move up* repeatedly keeps working even though the row travels
 * (a re-ordered row can lose focus when the browser re-inserts it), and when the row reaches the top
 * (where *Up* switches off) focus moves to *Down* instead of falling to the page.
 */
export function MoveButtons({
  label,
  canMoveUp,
  canMoveDown,
  busy = false,
  onMove,
}: MoveButtonsProps) {
  const up = useRef<HTMLButtonElement>(null);
  const down = useRef<HTMLButtonElement>(null);
  const pending = useRef<'up' | 'down' | null>(null);

  // after every render, while a move is settling: if focus fell to the page — or is stuck on a
  // button that has just switched off — give it back
  useLayoutEffect(() => {
    const direction = pending.current;
    if (direction === null) return;
    const active = document.activeElement;
    const lost =
      active === null ||
      active === document.body ||
      (active instanceof HTMLButtonElement && active.disabled);
    if (!lost) return;
    const same = direction === 'up' ? up.current : down.current;
    const other = direction === 'up' ? down.current : up.current;
    const target = same && !same.disabled ? same : other && !other.disabled ? other : null;
    target?.focus();
  });

  const move = (direction: 'up' | 'down'): void => {
    if (busy) return;
    pending.current = direction;
    // the move may take a moment (a request is on its way): stop watching for lost focus after a while
    window.setTimeout(() => {
      if (pending.current === direction) pending.current = null;
    }, 1500);
    onMove(direction);
  };

  return (
    <span className="tax-move" data-busy={busy || undefined}>
      <Button
        ref={up}
        variant="icon"
        size="sm"
        aria-label={`Move ${label} up`}
        disabled={!canMoveUp}
        onClick={() => {
          move('up');
        }}
      >
        <ArrowUp size={18} aria-hidden="true" />
      </Button>
      <Button
        ref={down}
        variant="icon"
        size="sm"
        aria-label={`Move ${label} down`}
        disabled={!canMoveDown}
        onClick={() => {
          move('down');
        }}
      >
        <ArrowDown size={18} aria-hidden="true" />
      </Button>
    </span>
  );
}
