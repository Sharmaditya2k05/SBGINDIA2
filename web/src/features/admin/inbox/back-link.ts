import { useLocation } from 'react-router';

/**
 * "Opening a row goes to the detail; going back restores the list state." The filters live in the
 * list's URL, so the row's link carries that query string as router state and the detail's
 * breadcrumb / back link rebuilds the same list from it. A detail opened directly (a bookmark, a
 * dashboard link, a reload) has no state and goes back to the plain list.
 */

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Router state for a row link: the list's own query string (`?status=NEW`). */
export function listLinkState(search: string): { inboxList: string } {
  return { inboxList: search };
}

/** Where "Back to the list" goes: `base` plus the list's query string, when the state carries a sane one. */
export function backToList(state: unknown, base: string): string {
  if (!isRecord(state)) return base;
  const search = state['inboxList'];
  if (typeof search !== 'string' || search.length > 2000 || !search.startsWith('?')) return base;
  // a query string only: the base path is fixed, so nothing here can send the person elsewhere
  return /^\?[^#\s]*$/.test(search) ? `${base}${search}` : base;
}

/** The hook form of `backToList`: reads the current location's state. */
export function useBackToList(base: string): string {
  const location = useLocation();
  const state: unknown = location.state;
  return backToList(state, base);
}
