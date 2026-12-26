import { LIMITS } from '@sbg/shared/constants';
import type { QueryParams } from '@/lib/api/client';

/**
 * What the audit log can be narrowed by. It lives in the URL
 * (`/admin/super/audit?action=product.&from=2026-10-01`) so a view can be shared and restored with
 * the back button. Every value is the text the API takes; blank means "not given".
 */
export interface AuditFilters {
  /** Text contained in the summary. */
  q: string;
  /** Who did it (a user id). */
  actorId: string;
  /** A prefix: `product.` finds every product action. */
  action: string;
  entityType: string;
  entityId: string;
  /** `YYYY-MM-DD`, a whole UTC day. */
  from: string;
  to: string;
}

export const DEFAULT_AUDIT_FILTERS: AuditFilters = {
  q: '',
  actorId: '',
  action: '',
  entityType: '',
  entityId: '',
  from: '',
  to: '',
};

const FIELDS = Object.keys(DEFAULT_AUDIT_FILTERS) as (keyof AuditFilters)[];
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const clean = (key: keyof AuditFilters, raw: string | null): string => {
  const text = (raw ?? '').trim();
  if (key === 'from' || key === 'to') return DATE.test(text) ? text : '';
  return text.slice(0, key === 'q' ? LIMITS.search.max : 100);
};

/** The filters in a URL. Malformed dates are ignored, never an error. */
export function parseAuditSearch(params: URLSearchParams): AuditFilters {
  const filters = { ...DEFAULT_AUDIT_FILTERS };
  for (const key of FIELDS) filters[key] = clean(key, params.get(key));
  return filters;
}

/** The canonical query string for a set of filters: blanks are left out. */
export function toAuditSearch(filters: AuditFilters): string {
  const params = new URLSearchParams();
  for (const key of FIELDS) {
    const value = filters[key].trim();
    if (value !== '') params.set(key, value);
  }
  return params.toString();
}

/** What `GET /super/audit-logs` is called with (also the cache key). */
export function toAuditQuery(
  filters: AuditFilters,
  paging: { limit?: number; cursor?: string | undefined } = {},
): QueryParams {
  const query: QueryParams = {};
  for (const key of FIELDS) {
    const value = filters[key].trim();
    if (value !== '') query[key] = value;
  }
  if (paging.limit !== undefined) query['limit'] = paging.limit;
  if (paging.cursor) query['cursor'] = paging.cursor;
  return query;
}

/** How many filters are on (the badge on the phone's Filters button). The summary search does not count. */
export const activeAuditFilterCount = (filters: AuditFilters): number =>
  FIELDS.filter((key) => key !== 'q' && filters[key].trim() !== '').length;

/** True when anything at all narrows the log. */
export const isAuditFiltered = (filters: AuditFilters): boolean =>
  FIELDS.some((key) => filters[key].trim() !== '');

/**
 * The action names for the filter: the API matches by **prefix**, so besides each action there is
 * one entry per family ("All product actions" = `product.`).
 */
export function actionChoices(
  actions: readonly string[],
): { value: string; label: string; family: boolean }[] {
  // a family is worth its own entry once it has two or more actions
  const families = [...new Set(actions.flatMap((action) => action.split('.', 1)))].filter(
    (name) => actions.filter((action) => action.startsWith(`${name}.`)).length >= 2,
  );
  return [
    ...families.map((name) => ({ value: `${name}.`, label: `All ${name} actions`, family: true })),
    ...actions.map((action) => ({ value: action, label: action, family: false })),
  ];
}
