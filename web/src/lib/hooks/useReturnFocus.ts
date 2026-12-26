import { useRef } from 'react';

/** What Radix calls when it moves focus into a dialog (`onOpenAutoFocus`) or out of it (`onCloseAutoFocus`). */
type AutoFocusHandler = (event: Event) => void;

export interface ReturnFocus {
  /** For the dialog content's `onOpenAutoFocus`: notes which element has focus as the dialog opens. */
  onOpenAutoFocus: AutoFocusHandler;
  /** For the dialog content's `onCloseAutoFocus`: hands focus back. */
  onCloseAutoFocus: AutoFocusHandler;
}

/**
 * Gives keyboard focus back to the control that opened a dialog, for dialogs that have no Radix `Trigger`.
 *
 * Radix's modal dialogs put focus back on their `Trigger` — `context.triggerRef.current?.focus()`, and they
 * suppress the browser's own fallback to do it. Ours are controlled by a piece of state (a button sets it, so
 * there is nothing to wrap in a `Trigger`, and a lazily loaded dialog could not hold one anyway): without help
 * focus would fall to the top of the page and a keyboard or screen-reader user would lose their place.
 *
 * Put both handlers on the dialog's content (`Dialog.Content`, `AlertDialog.Content`): the first remembers the
 * element that has focus as the dialog opens (the button that was pressed — Radix has not moved focus yet), the
 * second returns to it once the dialog has left the page, as Radix does for a `Trigger` — unconditionally, which
 * is also what makes a dialog opened from inside another dialog (a confirmation in a drawer) land on its own
 * button and not on the drawer, whose focus trap has just pulled focus to the drawer's frame. `fallback` names
 * where to go when that element is gone or cannot take focus any more (a change of status removes the very
 * button that was pressed; a rate limit disables Send).
 *
 * Limit: Radix reports the opening only when nothing inside the dialog has taken focus yet. A dialog whose own
 * content focuses a field as it mounts (an `autoFocus` input; the kit has none) is not tracked and falls back
 * to `fallback`.
 */
export function useReturnFocus(fallback?: () => HTMLElement | null): ReturnFocus {
  const origin = useRef<HTMLElement | null>(null);

  return {
    onOpenAutoFocus: () => {
      const active = document.activeElement;
      origin.current = active instanceof HTMLElement && active !== document.body ? active : null;
    },
    onCloseAutoFocus: (event) => {
      // Radix's own answer (the Trigger, if there were one) is not wanted either way
      event.preventDefault();
      const remembered = origin.current;
      origin.current = null;
      for (const target of [remembered, fallback?.()]) {
        if (!target?.isConnected) continue;
        target.focus({ preventScroll: true });
        if (document.activeElement === target) return;
      }
    },
  };
}
