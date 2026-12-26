import { useSyncExternalStore } from 'react';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/**
 * "just now" · "5 min ago" · "3 h ago" · "yesterday" · "4 days ago" · a date after a week. English
 * only (the back-office is pinned to English); `now` is a parameter so the result is testable and a
 * list can show one consistent moment.
 */
export function relativeTime(value: string | number | Date, now: number = Date.now()): string {
  const time = new Date(value).getTime();
  if (Number.isNaN(time)) return '';
  const diff = now - time;
  if (diff < 45_000) return 'just now'; // also covers a clock a few seconds ahead of the server
  if (diff < HOUR) return `${String(Math.max(1, Math.round(diff / MINUTE)))} min ago`;
  if (diff < DAY) return `${String(Math.round(diff / HOUR))} h ago`;
  const days = Math.floor(diff / DAY);
  if (days === 1) return 'yesterday';
  if (days < 7) return `${String(days)} days ago`;
  return new Date(time).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

// One shared clock for every "5 min ago" on the page (a long list would otherwise run a timer per
// row). It only matters when the minute changes, so that is the value components see.
const listeners = new Set<() => void>();
let timer: number | undefined;
const thisMinute = (): number => Math.floor(Date.now() / MINUTE) * MINUTE;

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  timer ??= window.setInterval(() => {
    for (const notify of listeners) notify();
  }, 15_000);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && timer !== undefined) {
      window.clearInterval(timer);
      timer = undefined;
    }
  };
}

/** The current minute, kept up to date, so "5 min ago" does not go stale on a page left open. */
export function useNow(): number {
  return useSyncExternalStore(subscribe, thisMinute, thisMinute);
}
