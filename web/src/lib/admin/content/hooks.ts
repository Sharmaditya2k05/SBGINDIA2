import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';
import type { AdminHomeContent } from '@sbg/shared/schemas';
import { deepEqual } from '@/lib/admin/taxonomy/forms';
import { queryKeys } from '@/lib/api/keys';
import {
  CANDIDATE_PAGE_SIZE,
  fetchFeaturedCandidates,
  fetchHomeContent,
  saveHomeContent,
} from './api';
import type { HomeContentPatch } from './api';

/** The parts of the home content, each saved on its own. */
export type HomePart = 'featuredProductIds' | 'homeVideoUrl';

/** What the API holds for one part — the shape the "did somebody else change it?" check compares. */
export function homePart(content: AdminHomeContent, part: HomePart): unknown {
  return content[part];
}

/**
 * Raised instead of saving when the part has changed on the server since it was loaded: the home
 * content has no `version`, so this is the guard against silently overwriting a colleague. It carries
 * what the server holds now, so the screen can offer it without asking again.
 */
export class HomeContentChangedError extends Error {
  readonly latest: AdminHomeContent;
  readonly part: HomePart;
  constructor(part: HomePart, latest: AdminHomeContent) {
    super('Somebody else changed this section while you were editing it.');
    this.name = 'HomeContentChangedError';
    this.part = part;
    this.latest = latest;
  }
}

export interface SaveHomePartInput {
  part: HomePart;
  body: HomeContentPatch;
  /** The part as it was when it was loaded (or last saved). */
  baseline: unknown;
}

/**
 * Saves one part of the home content — after checking nobody else saved it since `baseline`. (A
 * best-effort check: two saves in the same instant can still cross; the API has no version to lock on.)
 */
export async function saveHomePart({
  part,
  body,
  baseline,
}: SaveHomePartInput): Promise<AdminHomeContent> {
  const latest = await fetchHomeContent();
  if (!deepEqual(homePart(latest, part), baseline)) throw new HomeContentChangedError(part, latest);
  return saveHomeContent(body);
}

/** What shows the home content: the editor's own cache, the public catalogue and the product lists. */
export function invalidateHomeViews(queryClient: QueryClient): void {
  void queryClient.invalidateQueries({ queryKey: queryKeys.catalog.all });
  void queryClient.invalidateQueries({ queryKey: queryKeys.site.all });
  // featuring a product sets its flag, so product lists and editors follow too
  void queryClient.invalidateQueries({ queryKey: queryKeys.admin.products() });
  void queryClient.invalidateQueries({
    predicate: (query) => query.queryKey[0] === 'admin' && query.queryKey[1] === 'product',
  });
}

/**
 * The home content. It is not refetched behind the person's back (focus, reconnect): what they are
 * editing is their own draft, and a change made by somebody else shows up as the "changed meanwhile"
 * notice on save.
 */
export function useHomeContent() {
  return useQuery({
    queryKey: queryKeys.admin.content(),
    queryFn: ({ signal }) => fetchHomeContent(signal),
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

export function useSaveHomePart() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SaveHomePartInput) => saveHomePart(input),
    onSuccess: (saved) => {
      queryClient.setQueryData(queryKeys.admin.content(), saved);
      invalidateHomeViews(queryClient);
    },
    onError: (error) => {
      // what the check found is the freshest picture we have
      if (error instanceof HomeContentChangedError) {
        queryClient.setQueryData(queryKeys.admin.content(), error.latest);
      }
    },
  });
}

/** Published products for the featured-stones picker, a page at a time (cursor "Load more"). */
export function useFeaturedCandidates(q: string, enabled: boolean) {
  return useInfiniteQuery({
    queryKey: queryKeys.admin.products({
      picker: 'home-featured',
      q: q.trim(),
      limit: CANDIDATE_PAGE_SIZE,
    }),
    queryFn: ({ pageParam, signal }) => fetchFeaturedCandidates(q, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    placeholderData: keepPreviousData,
    enabled,
  });
}
