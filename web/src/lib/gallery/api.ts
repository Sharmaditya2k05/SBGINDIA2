import type { GalleryItem } from '@sbg/shared/schemas';
import { apiFetch } from '@/lib/api/client';

/** `GET /gallery` — the photos that are switched on, in the owner's order. */
export function fetchGallery(signal?: AbortSignal): Promise<GalleryItem[]> {
  return apiFetch<GalleryItem[]>('/gallery', signal ? { signal } : {});
}
