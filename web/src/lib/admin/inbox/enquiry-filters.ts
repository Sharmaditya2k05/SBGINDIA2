import { ENQUIRY_STATUSES, LIMITS } from '@sbg/shared/constants';
import type { EnquiryStatus } from '@sbg/shared/constants';
import type { QueryParams } from '@/lib/api/client';
import { readEnumList, readText, readTri } from './list-params';

/**
 * What the enquiry list can be narrowed by (D-349: search, status chips and "unread only" — nothing else). It lives in
 * the URL (`/admin/enquiries?status=NEW&unread=true`) so a view can be shared, bookmarked and restored with the back
 * button; this file is the only place that spells the parameters. The list is always newest first.
 */
export interface EnquiryFilters {
  /** Name, e-mail, phone digits or a reference. */
  q: string;
  /** Empty = every status. */
  statuses: EnquiryStatus[];
  /** `true` = nobody opened it yet · `null` = both. */
  unread: boolean | null;
}

export const DEFAULT_ENQUIRY_FILTERS: EnquiryFilters = {
  q: '',
  statuses: [],
  unread: null,
};

/** The filters in a URL. Unknown or malformed values (an old assignee or date link too) are ignored, never an error. */
export function parseEnquirySearch(params: URLSearchParams): EnquiryFilters {
  return {
    q: readText(params.get('q'), LIMITS.search.max),
    statuses: readEnumList(params, 'status', ENQUIRY_STATUSES),
    unread: readTri(params.get('unread')),
  };
}

/** The canonical query string for a set of filters: defaults are left out, lists are repeated keys. */
export function toEnquirySearch(filters: EnquiryFilters): string {
  const params = new URLSearchParams();
  if (filters.q.trim() !== '') params.set('q', filters.q.trim());
  for (const status of filters.statuses) params.append('status', status);
  if (filters.unread !== null) params.set('unread', String(filters.unread));
  return params.toString();
}

/** The filters as `GET /admin/enquiries` (and, without paging, `…/export.csv`) wants them. */
export function toEnquiryQuery(
  filters: EnquiryFilters,
  paging: { limit?: number; cursor?: string | undefined } = {},
): QueryParams {
  const query: QueryParams = {};
  if (filters.q.trim() !== '') query['q'] = filters.q.trim();
  if (filters.statuses.length > 0) query['status'] = [...filters.statuses];
  if (filters.unread !== null) query['unread'] = filters.unread;
  if (paging.limit !== undefined) query['limit'] = paging.limit;
  if (paging.cursor) query['cursor'] = paging.cursor;
  return query;
}

/** The export takes the very same filters, but no paging. */
export const toEnquiryExportQuery = (filters: EnquiryFilters): QueryParams =>
  toEnquiryQuery(filters);

/** True when anything at all (search, status chips, unread only) narrows the list. */
export const isEnquiryFiltered = (filters: EnquiryFilters): boolean =>
  filters.q.trim() !== '' || filters.statuses.length > 0 || filters.unread !== null;

/** Everything off. */
export const clearedEnquiryFilters = (): EnquiryFilters => ({ ...DEFAULT_ENQUIRY_FILTERS });
