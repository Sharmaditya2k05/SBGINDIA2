import { LIMITS, ROLES, USER_STATUSES } from '@sbg/shared/constants';
import type { Role, UserStatus } from '@sbg/shared/constants';
import { ADMIN_USER_SORTS } from '@sbg/shared/schemas';
import type { AdminUserSort } from '@sbg/shared/schemas';
import type { QueryParams } from '@/lib/api/client';

/**
 * Everything the user directory can be narrowed or ordered by. It lives in the URL
 * (`/admin/super/users?role=ADMIN&status=ACTIVE&q=asha&sort=name`) so a view can be shared and
 * restored with the back button; these functions are the only place that spells the parameters.
 */
export interface UserListFilters {
  /** Name or e-mail. */
  q: string;
  /** `''` = any role. */
  role: Role | '';
  /** `''` = every status except erased accounts (the API hides those unless asked for). */
  status: UserStatus | '';
  /** `true` = e-mail verified, `false` = not yet. */
  verified: boolean | null;
  /** `true` = two-step verification on. */
  twoFactor: boolean | null;
  sort: AdminUserSort;
}

export const DEFAULT_USER_FILTERS: UserListFilters = {
  q: '',
  role: '',
  status: '',
  verified: null,
  twoFactor: null,
  sort: 'newest',
};

const isRole = (value: string | null): value is Role =>
  value !== null && (ROLES as readonly string[]).includes(value);
const isStatus = (value: string | null): value is UserStatus =>
  value !== null && (USER_STATUSES as readonly string[]).includes(value);
const isSort = (value: string | null): value is AdminUserSort =>
  value !== null && (ADMIN_USER_SORTS as readonly string[]).includes(value);

const readBoolean = (value: string | null): boolean | null =>
  value === 'true' ? true : value === 'false' ? false : null;

/** The filters in a URL. Unknown or malformed values are ignored, never an error. */
export function parseUserSearch(params: URLSearchParams): UserListFilters {
  const role = params.get('role')?.toUpperCase() ?? null;
  const status = params.get('status')?.toUpperCase() ?? null;
  const sort = params.get('sort');
  return {
    q: (params.get('q') ?? '').trim().slice(0, LIMITS.search.max),
    role: isRole(role) ? role : '',
    status: isStatus(status) ? status : '',
    verified: readBoolean(params.get('verified')),
    twoFactor: readBoolean(params.get('twoFactor')),
    sort: isSort(sort) ? sort : DEFAULT_USER_FILTERS.sort,
  };
}

/** The canonical query string for a set of filters: defaults are left out. */
export function toUserSearch(filters: UserListFilters): string {
  const params = new URLSearchParams();
  if (filters.q.trim() !== '') params.set('q', filters.q.trim());
  if (filters.role !== '') params.set('role', filters.role);
  if (filters.status !== '') params.set('status', filters.status);
  if (filters.verified !== null) params.set('verified', String(filters.verified));
  if (filters.twoFactor !== null) params.set('twoFactor', String(filters.twoFactor));
  if (filters.sort !== DEFAULT_USER_FILTERS.sort) params.set('sort', filters.sort);
  return params.toString();
}

/** What `GET /super/users` is called with (also the cache key, so equal filters share a result). */
export function toUserQuery(
  filters: UserListFilters,
  paging: { limit?: number; cursor?: string | undefined } = {},
): QueryParams {
  const query: QueryParams = {};
  if (filters.q.trim() !== '') query['q'] = filters.q.trim();
  if (filters.role !== '') query['role'] = filters.role;
  if (filters.status !== '') query['status'] = filters.status;
  if (filters.verified !== null) query['verified'] = filters.verified;
  if (filters.twoFactor !== null) query['twoFactor'] = filters.twoFactor;
  if (filters.sort !== DEFAULT_USER_FILTERS.sort) query['sort'] = filters.sort;
  if (paging.limit !== undefined) query['limit'] = paging.limit;
  if (paging.cursor) query['cursor'] = paging.cursor;
  return query;
}

/** How many narrowing filters are on (the badge on the phone's Filters button). Search and sort do not count. */
export function activeUserFilterCount(filters: UserListFilters): number {
  return (
    (filters.role !== '' ? 1 : 0) +
    (filters.status !== '' ? 1 : 0) +
    (filters.verified !== null ? 1 : 0) +
    (filters.twoFactor !== null ? 1 : 0)
  );
}

/** True when anything at all (search included) narrows the list. */
export const isUserFiltered = (filters: UserListFilters): boolean =>
  filters.q.trim() !== '' || activeUserFilterCount(filters) > 0;
