import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/api/keys';
import { fetchGallery } from './api';

/** The Gallery page's photos. */
export function useGallery() {
  return useQuery({
    queryKey: queryKeys.gallery.list(),
    queryFn: ({ signal }) => fetchGallery(signal),
    staleTime: 60_000,
  });
}
