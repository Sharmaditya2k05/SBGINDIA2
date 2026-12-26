import { LIMITS } from '@sbg/shared/constants';
import type { MediaFilters } from '@/lib/admin/media/api';

/** The library's search and "unused only" switch, in the URL (`/admin/media?q=star&unused=true`). */
export function parseMediaSearch(params: URLSearchParams): MediaFilters {
  return {
    q: (params.get('q') ?? '').trim().slice(0, LIMITS.search.max),
    unused: params.get('unused') === 'true',
  };
}

export function toMediaSearch(filters: MediaFilters): string {
  const params = new URLSearchParams();
  if (filters.q.trim() !== '') params.set('q', filters.q.trim());
  if (filters.unused) params.set('unused', 'true');
  return params.toString();
}

const plural = (count: number, one: string, many: string): string =>
  `${String(count)} ${count === 1 ? one : many}`;

/** "2 products and 1 category" — what still uses an image. */
export function usageSentence(usage: { products: number; categories: number }): string {
  const parts = [
    usage.products > 0 ? plural(usage.products, 'product', 'products') : null,
    usage.categories > 0 ? plural(usage.categories, 'category', 'categories') : null,
  ].filter((part): part is string => part !== null);
  return parts.join(' and ');
}

export const isInUse = (usage: { products: number; categories: number }): boolean =>
  usage.products + usage.categories > 0;
