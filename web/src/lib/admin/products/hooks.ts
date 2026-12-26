import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';
import type {
  AdminBulkResult,
  AdminProductBulkAction,
  AdminProductDetail,
} from '@sbg/shared/schemas';
import { isApiError } from '@/lib/api/client';
import { queryKeys } from '@/lib/api/keys';
import {
  PRODUCT_PAGE_SIZE,
  bulkAdminProducts,
  deleteAdminProduct,
  duplicateAdminProduct,
  fetchAdminAttributes,
  fetchAdminCategories,
  fetchAdminProduct,
  fetchAdminProductPage,
  featureAdminProduct,
  runProductLifecycle,
  undoAdminProductDelete,
} from './api';
import type { ProductLifecycleAction } from './api';
import { toListQuery } from './list-state';
import type { ProductListFilters } from './list-state';

const TAXONOMY_STALE_MS = 60_000;

// ── Cache housekeeping ────────────────────────────────────────────────────────────────────────

/** Lists, the dashboard counts and the public catalogue all read what a product write changed. */
export function invalidateProductViews(queryClient: QueryClient): void {
  void queryClient.invalidateQueries({ queryKey: queryKeys.admin.products() });
  void queryClient.invalidateQueries({ queryKey: queryKeys.admin.dashboard() });
  void queryClient.invalidateQueries({ queryKey: queryKeys.catalog.all });
}

/** Every open or cached editing view (after a bulk change we do not know which ones moved). */
export function invalidateProductDetails(queryClient: QueryClient): void {
  void queryClient.invalidateQueries({
    predicate: (query) => query.queryKey[0] === 'admin' && query.queryKey[1] === 'product',
  });
}

/**
 * After a write that answers with the editing view: replace our copy (it carries the new `version`,
 * `publishIssues` and `allowedActions`) and refresh everything that shows the product.
 */
export function adoptProduct(queryClient: QueryClient, product: AdminProductDetail): void {
  queryClient.setQueryData(queryKeys.admin.product(product.id), product);
  invalidateProductViews(queryClient);
}

// ── Reads ─────────────────────────────────────────────────────────────────────────────────────

/** The product list as an infinite list: `fetchNextPage` follows the keyset cursor. */
export function useAdminProductPages(
  filters: ProductListFilters,
  limit: number = PRODUCT_PAGE_SIZE,
) {
  return useInfiniteQuery({
    queryKey: queryKeys.admin.products({ ...toListQuery(filters), limit }),
    queryFn: ({ pageParam, signal }) => fetchAdminProductPage(filters, pageParam, signal, limit),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    // while a new filter set loads, keep showing the previous rows (dimmed) instead of a blank page
    placeholderData: keepPreviousData,
  });
}

/**
 * One product's editing view. It is not refetched behind the person's back (focus, reconnect): a
 * change made by somebody else shows up as the `409` on save, with a Reload.
 */
export function useAdminProduct(id: string) {
  return useQuery({
    queryKey: queryKeys.admin.product(id),
    queryFn: ({ signal }) => fetchAdminProduct(id, signal),
    enabled: id !== '',
    staleTime: 30_000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    // a 404 or 403 will not get better by asking again; a dropped connection might
    retry: (count, error) =>
      !(isApiError(error) && error.status >= 400 && error.status < 500) && count < 2,
  });
}

export function useAdminCategories() {
  return useQuery({
    queryKey: queryKeys.admin.categories(),
    queryFn: ({ signal }) => fetchAdminCategories(signal),
    staleTime: TAXONOMY_STALE_MS,
  });
}

export function useAdminAttributes() {
  return useQuery({
    queryKey: queryKeys.admin.attributes(),
    queryFn: ({ signal }) => fetchAdminAttributes(signal),
    staleTime: TAXONOMY_STALE_MS,
  });
}

// ── Lifecycle and bulk writes ─────────────────────────────────────────────────────────────────

export function useProductLifecycle() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string; action: ProductLifecycleAction; version: number }) =>
      runProductLifecycle(vars.id, vars.action, vars.version),
    onSuccess: (product) => {
      adoptProduct(queryClient, product);
    },
  });
}

export function useFeatureProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string; version: number; featured: boolean }) =>
      featureAdminProduct(vars.id, { version: vars.version, featured: vars.featured }),
    onSuccess: (product) => {
      adoptProduct(queryClient, product);
    },
  });
}

export function useDuplicateProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => duplicateAdminProduct(id),
    onSuccess: (product) => {
      adoptProduct(queryClient, product);
    },
  });
}

export function useDeleteProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string; version?: number }) =>
      deleteAdminProduct(vars.id, vars.version),
    onSuccess: (_result, vars) => {
      invalidateProductViews(queryClient);
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.product(vars.id) });
    },
  });
}

export function useUndoProductDelete() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (token: string) => undoAdminProductDelete(token),
    onSuccess: () => {
      invalidateProductViews(queryClient);
      invalidateProductDetails(queryClient);
    },
  });
}

/** What the bulk bar knows about one product after the run (the API's result, or our own for Restore). */
export type BulkActionName = AdminProductBulkAction | 'restore';
export type BulkOutcome = Omit<AdminBulkResult, 'action'> & { action: BulkActionName };

/**
 * Restore is not in the API's bulk endpoint, so it is run product by product (a few at a time) and
 * folded into the same result shape — failures are listed per product like any other bulk action.
 */
export async function restoreProducts(
  items: readonly { id: string; version: number }[],
): Promise<BulkOutcome> {
  const results: BulkOutcome['results'] = new Array<BulkOutcome['results'][number]>(items.length);
  let next = 0;
  const worker = async (): Promise<void> => {
    for (;;) {
      const index = next;
      next += 1;
      const item = items[index];
      if (item === undefined) return;
      try {
        await runProductLifecycle(item.id, 'restore', item.version);
        results[index] = { id: item.id, ok: true };
      } catch (error) {
        results[index] = {
          id: item.id,
          ok: false,
          error: isApiError(error)
            ? { code: error.code, message: error.message, details: error.details }
            : { code: 'INTERNAL', message: 'Something went wrong. Please try again.' },
        };
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(4, items.length) }, worker));
  const succeeded = results.filter((result) => result.ok).length;
  return {
    action: 'restore',
    results,
    succeeded,
    failed: results.length - succeeded,
    undoToken: null,
    undoExpiresAt: null,
  };
}

export function useBulkProducts() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (vars: {
      action: BulkActionName;
      items: readonly { id: string; version: number }[];
    }): Promise<BulkOutcome> =>
      vars.action === 'restore'
        ? restoreProducts(vars.items)
        : bulkAdminProducts({ action: vars.action, ids: vars.items.map((item) => item.id) }),
    onSettled: () => {
      invalidateProductViews(queryClient);
      invalidateProductDetails(queryClient);
    },
  });
}
