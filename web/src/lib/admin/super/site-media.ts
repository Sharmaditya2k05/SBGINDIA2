import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';
import type { SiteMediaSlot } from '@sbg/shared/constants';
import type { SiteMediaItem, SiteMediaUpdateInput, SiteMediaView } from '@sbg/shared/schemas';
import { uploadImage } from '@/lib/admin/media/upload';
import type { UploadOptions } from '@/lib/admin/media/upload';
import { apiFetch } from '@/lib/api/client';
import { queryKeys } from '@/lib/api/keys';

/** Logo and media (D-395, Super Admin only). */
const path = (slot: SiteMediaSlot, rest = ''): string =>
  `/super/site-media/${encodeURIComponent(slot)}${rest}`;

/** While a video is being prepared the page asks again every few seconds. */
const POLL_MS = 3000;

export function useSiteMediaAdmin() {
  return useQuery({
    queryKey: queryKeys.super.siteMedia(),
    queryFn: ({ signal }) => apiFetch<SiteMediaView>('/super/site-media', { signal }),
    staleTime: 0,
    refetchOnWindowFocus: false,
    refetchInterval: (query) =>
      query.state.data?.items.some((item) => item.job?.state === 'processing') ? POLL_MS : false,
  });
}

function keep(client: QueryClient, item: SiteMediaItem): void {
  client.setQueryData<SiteMediaView>(queryKeys.super.siteMedia(), (view) =>
    view
      ? { ...view, items: view.items.map((old) => (old.slot === item.slot ? item : old)) }
      : view,
  );
  // the logo in this very page, the photo library and the activity history
  void client.invalidateQueries({ queryKey: queryKeys.site.all });
  void client.invalidateQueries({ queryKey: ['admin', 'media'] });
  void client.invalidateQueries({ queryKey: queryKeys.super.auditLogs() });
}

export interface SiteMediaUpload extends UploadOptions {
  slot: SiteMediaSlot;
  kind: 'picture' | 'video';
  file: File;
}

export function useUploadSiteMedia() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ slot, kind, file, ...options }: SiteMediaUpload) =>
      uploadImage<SiteMediaItem>({ path: path(slot, `/${kind}`), field: 'file' }, file, options),
    onSuccess: (item) => {
      keep(client, item);
    },
  });
}

export function useUpdateSiteMedia() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ slot, body }: { slot: SiteMediaSlot; body: SiteMediaUpdateInput }) =>
      apiFetch<SiteMediaItem>(path(slot), { method: 'PATCH', body }),
    onSuccess: (item) => {
      keep(client, item);
    },
  });
}

export function useResetSiteMedia() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (slot: SiteMediaSlot) => apiFetch<SiteMediaItem>(path(slot), { method: 'DELETE' }),
    onSuccess: (item) => {
      keep(client, item);
    },
  });
}
