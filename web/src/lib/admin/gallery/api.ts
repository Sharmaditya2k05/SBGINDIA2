import type {
  AdminGalleryItem,
  AdminGalleryUpdate,
  AdminGalleryUploadResult,
} from '@sbg/shared/schemas';
import { apiFetch } from '@/lib/api/client';
import { uploadImage } from '@/lib/admin/media/upload';
import type { UploadOptions, UploadTarget } from '@/lib/admin/media/upload';

const GALLERY_TARGET: UploadTarget = { path: '/admin/gallery', field: 'files' };

/** `GET /admin/gallery` — every photo, shown or hidden, in display order. */
export const fetchAdminGallery = (signal?: AbortSignal): Promise<AdminGalleryItem[]> =>
  apiFetch<AdminGalleryItem[]>('/admin/gallery', signal ? { signal } : {});

/** The caption or the show/hide switch of one photo. */
export const updateGalleryItem = (
  id: string,
  patch: AdminGalleryUpdate,
): Promise<AdminGalleryItem> =>
  apiFetch<AdminGalleryItem>(`/admin/gallery/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: patch,
  });

/** The new order, first to last. Answers with the whole list. */
export const reorderGallery = (ids: readonly string[]): Promise<AdminGalleryItem[]> =>
  apiFetch<AdminGalleryItem[]>('/admin/gallery/order', { method: 'PUT', body: { ids } });

export const deleteGalleryItem = (id: string): Promise<void> =>
  apiFetch<void>(`/admin/gallery/${encodeURIComponent(id)}`, { method: 'DELETE' });

/**
 * Adds one photo (with upload progress). The page sends the photos one at a time, so each has its own bar and its own
 * result; the server compresses the picture and answers with how much was saved.
 */
export async function uploadGalleryPhoto(
  file: File,
  options: UploadOptions = {},
): Promise<AdminGalleryItem> {
  const { results } = await uploadImage<AdminGalleryUploadResult>(GALLERY_TARGET, file, options);
  const first = results[0];
  if (first?.item) return first.item;
  throw new Error(first?.error ?? 'This photo could not be added.');
}
