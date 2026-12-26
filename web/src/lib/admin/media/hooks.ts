import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';
import { queryKeys } from '@/lib/api/keys';
import { MEDIA_PAGE_SIZE, deleteAdminMedia, fetchAdminMediaPage } from './api';
import type { MediaFilters } from './api';

/** The image library as an infinite list (newest first). */
export function useAdminMediaPages(filters: MediaFilters, limit: number = MEDIA_PAGE_SIZE) {
  return useInfiniteQuery({
    queryKey: queryKeys.admin.media({ q: filters.q.trim(), unused: filters.unused, limit }),
    queryFn: ({ pageParam, signal }) => fetchAdminMediaPage(filters, pageParam, signal, limit),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    placeholderData: keepPreviousData,
  });
}

/** Call after something changed the library (an upload, a delete) so every open list catches up. */
export function useRefreshMedia(): () => void {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.admin.media() });
  };
}

export function useDeleteMedia() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteAdminMedia(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.media() });
    },
  });
}
