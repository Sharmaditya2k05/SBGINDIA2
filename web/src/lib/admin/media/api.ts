import type { AdminMediaAsset } from '@sbg/shared/schemas';
import { apiFetch, apiRequest } from '@/lib/api/client';

export const MEDIA_PAGE_SIZE = 36;

/** What the library can be narrowed by. */
export interface MediaFilters {
  /** Part of the file name. */
  q: string;
  /** Only images no product or category uses. */
  unused: boolean;
}

export const DEFAULT_MEDIA_FILTERS: MediaFilters = { q: '', unused: false };

export interface AdminMediaPage {
  items: AdminMediaAsset[];
  nextCursor: string | null;
  total: number;
}

export async function fetchAdminMediaPage(
  filters: MediaFilters,
  cursor: string | undefined,
  signal?: AbortSignal,
  limit: number = MEDIA_PAGE_SIZE,
): Promise<AdminMediaPage> {
  const { data, meta } = await apiRequest<AdminMediaAsset[]>('/admin/media', {
    query: {
      q: filters.q.trim() === '' ? undefined : filters.q.trim(),
      unused: filters.unused ? true : undefined,
      limit,
      cursor,
    },
    signal,
  });
  return { items: data, nextCursor: meta?.nextCursor ?? null, total: meta?.total ?? data.length };
}

/** Deletes an unused image. `409` (with usage counts) while a product or category still uses it. */
export const deleteAdminMedia = (id: string): Promise<void> =>
  apiFetch<void>(`/admin/media/${encodeURIComponent(id)}`, { method: 'DELETE' });
