import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { AdminGalleryItem, AdminGalleryUpdate } from '@sbg/shared/schemas';
import { queryKeys } from '@/lib/api/keys';
import { deleteGalleryItem, fetchAdminGallery, reorderGallery, updateGalleryItem } from './api';

/** Every gallery photo for the back-office screen. */
export function useAdminGallery() {
  return useQuery({
    queryKey: queryKeys.admin.gallery(),
    queryFn: ({ signal }) => fetchAdminGallery(signal),
  });
}

/** The public page's list is stale as soon as the owner changes anything. */
function useRefreshGallery(): () => void {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.admin.gallery() });
    void queryClient.invalidateQueries({ queryKey: queryKeys.gallery.all });
    void queryClient.invalidateQueries({ queryKey: queryKeys.admin.media() });
  };
}

export function useUpdateGalleryItem() {
  const queryClient = useQueryClient();
  const refresh = useRefreshGallery();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: AdminGalleryUpdate }) =>
      updateGalleryItem(id, patch),
    // the switch and the captions answer at once; the list catches up when the server has answered
    onSuccess: (item) => {
      queryClient.setQueryData<AdminGalleryItem[]>(queryKeys.admin.gallery(), (old) =>
        old?.map((entry) => (entry.id === item.id ? item : entry)),
      );
      void queryClient.invalidateQueries({ queryKey: queryKeys.gallery.all });
    },
    onError: refresh,
  });
}

export function useReorderGallery() {
  const queryClient = useQueryClient();
  const refresh = useRefreshGallery();
  return useMutation({
    mutationFn: (ids: readonly string[]) => reorderGallery(ids),
    // show the new order straight away; the server's answer replaces it (or the list reloads on failure)
    onMutate: async (ids) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.admin.gallery() });
      const before = queryClient.getQueryData<AdminGalleryItem[]>(queryKeys.admin.gallery());
      if (before) {
        const byId = new Map(before.map((item) => [item.id, item]));
        const moved = ids.flatMap((id) => byId.get(id) ?? []);
        const rest = before.filter((item) => !ids.includes(item.id));
        queryClient.setQueryData<AdminGalleryItem[]>(queryKeys.admin.gallery(), [
          ...moved,
          ...rest,
        ]);
      }
    },
    onSuccess: (items) => {
      queryClient.setQueryData<AdminGalleryItem[]>(queryKeys.admin.gallery(), items);
      void queryClient.invalidateQueries({ queryKey: queryKeys.gallery.all });
    },
    onError: refresh,
  });
}

export function useDeleteGalleryItem() {
  const refresh = useRefreshGallery();
  return useMutation({
    mutationFn: (id: string) => deleteGalleryItem(id),
    onSuccess: refresh,
  });
}

/** Call after something added photos, so the list and the library catch up. */
export function useRefreshGalleryList(): () => void {
  return useRefreshGallery();
}
