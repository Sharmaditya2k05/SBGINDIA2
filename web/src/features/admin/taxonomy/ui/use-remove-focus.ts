import { useLayoutEffect, useRef } from 'react';
import type { RefObject } from 'react';

/**
 * Where focus goes when a row is removed from a list. The button that was pressed disappears with
 * its row, and focus would fall to the top of the page; this hands it to the same position in the
 * list (the row that took its place, or the last one), or to `fallback` (usually the *Add* button)
 * when the list is now empty.
 *
 *   const removed = useRemoveFocus(list, addButton, '[data-remove]', rows.length);
 *   … onClick={() => { removed(index); remove(id); }}
 */
export function useRemoveFocus(
  list: RefObject<HTMLElement | null>,
  fallback: RefObject<HTMLElement | null>,
  selector: string,
  count: number,
): (index: number) => void {
  const pending = useRef<number | null>(null);

  useLayoutEffect(() => {
    const index = pending.current;
    if (index === null) return;
    pending.current = null;
    const targets = list.current?.querySelectorAll<HTMLElement>(selector);
    const target =
      targets && targets.length > 0
        ? targets[Math.min(index, targets.length - 1)]
        : fallback.current;
    target?.focus();
  }, [count, list, fallback, selector]);

  return (index) => {
    pending.current = index;
  };
}
