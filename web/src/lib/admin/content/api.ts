import type { AdminHomeContent, AdminProductListRow } from '@sbg/shared/schemas';
import { apiFetch, apiRequest } from '@/lib/api/client';

/** `PUT /admin/content/home` takes either part; the one left out stays as it is. */
export interface HomeContentPatch {
  /** The complete, ordered set (at most 12 published products). Products not in it are un-featured. */
  featuredProductIds?: string[];
  /** Any YouTube video address (the API keeps the video id and start time); `null` or blank removes the video. */
  homeVideoUrl?: string | null;
}

/** The featured stones (as list rows) and the home video. */
export const fetchHomeContent = (signal?: AbortSignal): Promise<AdminHomeContent> =>
  apiFetch<AdminHomeContent>('/admin/content/home', { signal });

/** Answers the whole content again (the same shape as `GET`). */
export const saveHomeContent = (body: HomeContentPatch): Promise<AdminHomeContent> =>
  apiFetch<AdminHomeContent>('/admin/content/home', { method: 'PUT', body });

/** Rows per request in the featured-stones picker. */
export const CANDIDATE_PAGE_SIZE = 20;

export interface FeaturedCandidatePage {
  items: AdminProductListRow[];
  nextCursor: string | null;
  total: number;
}

/** Published products by name (or search text), for the featured-stones picker. */
export async function fetchFeaturedCandidates(
  q: string,
  cursor: string | undefined,
  signal?: AbortSignal,
  limit: number = CANDIDATE_PAGE_SIZE,
): Promise<FeaturedCandidatePage> {
  const { data, meta } = await apiRequest<AdminProductListRow[]>('/admin/products', {
    query: {
      status: 'PUBLISHED',
      sort: 'name',
      q: q.trim() === '' ? undefined : q.trim(),
      limit,
      cursor,
    },
    signal,
  });
  return { items: data, nextCursor: meta?.nextCursor ?? null, total: meta?.total ?? data.length };
}
