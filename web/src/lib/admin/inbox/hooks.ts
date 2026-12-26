import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';
import type { AdminEnquiryDetail, AdminEnquiryTransitionInput } from '@sbg/shared/schemas';
import { isApiError } from '@/lib/api/client';
import { queryKeys } from '@/lib/api/keys';
import { INBOX_PAGE_SIZE, fetchEnquiry, fetchEnquiryPage, postEnquiryTransition } from './api';
import { toEnquiryQuery } from './enquiry-filters';
import type { EnquiryFilters } from './enquiry-filters';

const LIST_STALE_MS = 30_000;
const DETAIL_STALE_MS = 30_000;

// ── Cache housekeeping ────────────────────────────────────────────────────────────────────────

/**
 * Every enquiry list, and the dashboard (its unread counts feed the badges in the navigation),
 * read what a status change or "opened it" altered.
 */
export function invalidateInbox(queryClient: QueryClient): void {
  void queryClient.invalidateQueries({ queryKey: queryKeys.admin.enquiries() });
  void queryClient.invalidateQueries({ queryKey: queryKeys.admin.dashboard() });
}

/** After a write that answers with the detail: keep our copy (it carries the new `version`). */
export function adoptEnquiry(queryClient: QueryClient, detail: AdminEnquiryDetail): void {
  queryClient.setQueryData(queryKeys.admin.enquiry(detail.id), detail);
  invalidateInbox(queryClient);
}

/** A 4xx will not get better by asking again; a dropped connection might. */
const retryUnlessClientError = (count: number, error: unknown): boolean =>
  !(isApiError(error) && error.status >= 400 && error.status < 500) && count < 2;

// ── Lists ─────────────────────────────────────────────────────────────────────────────────────

/** The enquiry inbox as an infinite list: `fetchNextPage` follows the keyset cursor. */
export function useEnquiryPages(filters: EnquiryFilters, limit: number = INBOX_PAGE_SIZE) {
  return useInfiniteQuery({
    queryKey: queryKeys.admin.enquiries({ ...toEnquiryQuery(filters), limit }),
    queryFn: ({ pageParam, signal }) => fetchEnquiryPage(filters, pageParam, signal, limit),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    // while a new filter set loads, keep showing the previous rows (dimmed) instead of a blank page
    placeholderData: keepPreviousData,
    // new enquiries arrive all day: coming back to the tab refreshes the list
    staleTime: LIST_STALE_MS,
    refetchOnWindowFocus: true,
  });
}

// ── Details ───────────────────────────────────────────────────────────────────────────────────

/**
 * One enquiry. The request itself marks it read on the server, so the lists and the unread badges are
 * refreshed from inside the fetch — once per request that did the marking (`wasUnread`), however many
 * times the page renders or mounts. The request is made once per visit and is never aborted: aborting
 * on unmount (which is what React StrictMode's rehearsal mount does to a query that uses the abort
 * signal) would repeat a GET that has a side effect. It is not refetched behind the person's back
 * either: a change made by somebody else shows up as the `409` on the next write, with a Reload.
 */
export function useEnquiry(id: string) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: queryKeys.admin.enquiry(id),
    // no abort signal: see above
    queryFn: async () => {
      const detail = await fetchEnquiry(id);
      if (detail.wasUnread) invalidateInbox(queryClient);
      return detail;
    },
    enabled: id !== '',
    staleTime: DETAIL_STALE_MS,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: retryUnlessClientError,
  });
}

// ── Enquiry writes ────────────────────────────────────────────────────────────────────────────

export function useEnquiryTransition(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: AdminEnquiryTransitionInput) => postEnquiryTransition(id, body),
    onSuccess: (detail) => {
      adoptEnquiry(queryClient, detail);
    },
  });
}
