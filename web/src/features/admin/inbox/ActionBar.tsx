import { Info } from 'lucide-react';
import type { Ref } from 'react';
import { Button } from '@/components/ui/Button';
import { isNegativeMove } from '@/lib/admin/inbox/transitions';
import type { TransitionChoice } from '@/lib/admin/inbox/transitions';
import { actionCopy } from './transition-copy';
import './inbox.css';
import './inbox-detail.css';

export interface ActionBarProps<S extends string> {
  /** The moves the state machine allows from here — nothing else is ever offered. */
  choices: readonly TransitionChoice<S>[];
  /** The usual next step: it gets the primary button. */
  next: S | undefined;
  onChoose: (choice: TransitionChoice<S>) => void;
  /** A write is in flight. */
  disabled: boolean;
  /** The group itself, so the page can put focus back here after a status change. */
  groupRef?: Ref<HTMLDivElement>;
}

/**
 * The status changes available from here, as buttons: the usual next step first and filled, other
 * moves outlined, and the ones that end the request on a bad note (reject, cancel) last and red.
 * A click changes the status at once; only the moves that are hard to take back ask one question
 * first (that is the page's job, not the bar's).
 */
export function ActionBar<S extends string>({
  choices,
  next,
  onChoose,
  disabled,
  groupRef,
}: ActionBarProps<S>) {
  const weight = (choice: TransitionChoice<S>): number =>
    choice.to === next ? 0 : isNegativeMove(choice.to) ? 2 : 1;
  const ordered = [...choices].sort((a, b) => weight(a) - weight(b));

  return (
    <div
      ref={groupRef}
      tabIndex={-1}
      className="ibx-actions"
      role="group"
      aria-label="Change status"
    >
      {ordered.map((choice) => {
        const copy = actionCopy(choice.to, choice.statusLabel);
        const negative = isNegativeMove(choice.to);
        return (
          <Button
            key={choice.to}
            variant={choice.to === next ? 'primary' : negative ? 'outline' : 'glass'}
            className={negative ? 'ibx-btn--danger' : undefined}
            disabled={disabled}
            onClick={() => {
              onChoose(choice);
            }}
          >
            {copy.button}
          </Button>
        );
      })}
    </div>
  );
}

/** Why there are no buttons: the record is in a final status. */
export function TerminalNotice({ children }: { children: string }) {
  return (
    <p className="ibx-terminal" role="note">
      <Info size={18} aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}
