import { AVAILABILITIES, LIMITS, PRODUCT_STATUSES } from '@sbg/shared/constants';
import type { Availability, ProductStatus } from '@sbg/shared/constants';
import { ADMIN_PRODUCT_SORTS } from '@sbg/shared/schemas';
import type { AdminProductSort } from '@sbg/shared/schemas';
import type { QueryParams } from '@/lib/api/client';

/**
 * Everything the product list can be narrowed or ordered by. It lives in the URL
 * (`/admin/products?status=DRAFT&q=black&sort=name`) so a view can be shared, bookmarked and
 * restored with the back button; these functions are the only place that spells the parameters.
 */
export interface ProductListFilters {
  /** Search text (name, SKU, words in the description…). */
  q: string;
  /** Empty = every status. */
  statuses: ProductStatus[];
  /** Show only the trash (`deleted=only`). */
  trash: boolean;
  /** Category slug or id; empty = any. */
  category: string;
  /** Empty = any. */
  availability: Availability[];
  featured: boolean | null;
  /** `true` = a discount is valid right now. */
  hasDiscount: boolean | null;
  sort: AdminProductSort;
}

export const DEFAULT_LIST_FILTERS: ProductListFilters = {
  q: '',
  statuses: [],
  trash: false,
  category: '',
  availability: [],
  featured: null,
  hasDiscount: null,
  sort: 'updated',
};

const splitList = (values: readonly string[]): string[] =>
  values.flatMap((value) =>
    value
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean),
  );

const unique = <T>(values: readonly T[]): T[] => [...new Set(values)];

const isStatus = (value: string): value is ProductStatus =>
  (PRODUCT_STATUSES as readonly string[]).includes(value);
const isAvailability = (value: string): value is Availability =>
  (AVAILABILITIES as readonly string[]).includes(value);
const isSort = (value: string | null): value is AdminProductSort =>
  value !== null && (ADMIN_PRODUCT_SORTS as readonly string[]).includes(value);

const readBoolean = (value: string | null): boolean | null =>
  value === 'true' ? true : value === 'false' ? false : null;

const readSort = (value: string | null): AdminProductSort =>
  isSort(value) ? value : DEFAULT_LIST_FILTERS.sort;

/** The filters in a URL. Unknown or malformed values are ignored, never an error. */
export function parseListSearch(params: URLSearchParams): ProductListFilters {
  const statusWords = splitList(params.getAll('status')).map((word) => word.toUpperCase());
  return {
    q: (params.get('q') ?? '').trim().slice(0, LIMITS.search.max),
    statuses: unique(statusWords.filter(isStatus)),
    trash: params.get('deleted') === 'only' || statusWords.includes('TRASH'),
    category: (params.get('category') ?? '').trim(),
    availability: unique(
      splitList(params.getAll('availability'))
        .map((word) => word.toUpperCase())
        .filter(isAvailability),
    ),
    featured: readBoolean(params.get('featured')),
    hasDiscount: readBoolean(params.get('hasDiscount')),
    sort: readSort(params.get('sort')),
  };
}

/** The canonical query string for a set of filters: defaults are left out, lists are repeated keys. */
export function toListSearch(filters: ProductListFilters): string {
  const params = new URLSearchParams();
  if (filters.q.trim() !== '') params.set('q', filters.q.trim());
  for (const status of filters.statuses) params.append('status', status);
  if (filters.trash) params.set('deleted', 'only');
  if (filters.category !== '') params.set('category', filters.category);
  for (const availability of filters.availability) params.append('availability', availability);
  if (filters.featured !== null) params.set('featured', String(filters.featured));
  if (filters.hasDiscount !== null) params.set('hasDiscount', String(filters.hasDiscount));
  if (filters.sort !== DEFAULT_LIST_FILTERS.sort) params.set('sort', filters.sort);
  return params.toString();
}

/** What `GET /admin/products` is called with (also the cache key, so equal filters share a result). */
export function toListQuery(
  filters: ProductListFilters,
  paging: { limit?: number; cursor?: string | undefined } = {},
): QueryParams {
  const query: QueryParams = {};
  if (filters.q.trim() !== '') query['q'] = filters.q.trim();
  if (filters.statuses.length > 0) query['status'] = [...filters.statuses];
  if (filters.trash) query['deleted'] = 'only';
  if (filters.category !== '') query['category'] = filters.category;
  if (filters.availability.length > 0) query['availability'] = [...filters.availability];
  if (filters.featured !== null) query['featured'] = filters.featured;
  if (filters.hasDiscount !== null) query['hasDiscount'] = filters.hasDiscount;
  if (filters.sort !== DEFAULT_LIST_FILTERS.sort) query['sort'] = filters.sort;
  if (paging.limit !== undefined) query['limit'] = paging.limit;
  if (paging.cursor) query['cursor'] = paging.cursor;
  return query;
}

/** How many narrowing filters are on (the badge on the phone's Filters button). Search and sort do not count. */
export function activeFilterCount(filters: ProductListFilters): number {
  return (
    (filters.statuses.length > 0 ? 1 : 0) +
    (filters.trash ? 1 : 0) +
    (filters.category !== '' ? 1 : 0) +
    (filters.availability.length > 0 ? 1 : 0) +
    (filters.featured !== null ? 1 : 0) +
    (filters.hasDiscount !== null ? 1 : 0)
  );
}

/** True when anything at all (search included) narrows the list. */
export const isFiltered = (filters: ProductListFilters): boolean =>
  filters.q.trim() !== '' || activeFilterCount(filters) > 0;
