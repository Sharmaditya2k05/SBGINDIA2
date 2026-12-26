import { useEffect, useEffectEvent } from 'react';

/**
 * The text of a search box, committed (to the address) once the person has paused typing — unless the address
 * already holds exactly that text.
 *
 * The pause is measured from the last change of `text` itself, not of a debounced copy of it. A debounced copy that
 * ends up equal to what it was never *changes*, and a commit hung on its changes never comes: empty the box from
 * outside ("Clear filters"), type the same words again within the pause, and the box shows a search that the list
 * does not apply.
 */
export function useCommitAfterPause(
  text: string,
  committed: string,
  onCommit: (text: string) => void,
  delayMs = 350,
): void {
  const commit = useEffectEvent((next: string) => {
    if (next !== committed) onCommit(next);
  });
  useEffect(() => {
    const timer = window.setTimeout(() => {
      commit(text.trim());
    }, delayMs);
    return () => {
      window.clearTimeout(timer);
    };
  }, [text, delayMs]);
}
