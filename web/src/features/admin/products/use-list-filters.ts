import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { parseListSearch, toListSearch } from '@/lib/admin/products/list-state';
import type { ProductListFilters } from '@/lib/admin/products/list-state';

export type UpdateMode = 'push' | 'replace';

/**
 * The product list's filters live in the URL (`/admin/products?status=DRAFT&q=black`): shareable,
 * back-button friendly, the single source of truth. `update` merges a change into the *current* URL
 * — `push` adds a history entry (a deliberate choice: a filter, a sort), `replace` does not (typing).
 * The page never scrolls to the top on its own.
 */
export function useListFilters(): {
  filters: ProductListFilters;
  update: (patch: Partial<ProductListFilters>, mode?: UpdateMode) => void;
  clear: () => void;
} {
  const [params, setParams] = useSearchParams();
  const filters = useMemo(() => parseListSearch(params), [params]);

  const update = useCallback(
    (patch: Partial<ProductListFilters>, mode: UpdateMode = 'push') => {
      setParams(
        (previous) => new URLSearchParams(toListSearch({ ...parseListSearch(previous), ...patch })),
        { replace: mode === 'replace', preventScrollReset: true },
      );
    },
    [setParams],
  );

  /** Drops every filter and the search, keeping the sort the person chose. */
  const clear = useCallback(() => {
    setParams(
      (previous) =>
        new URLSearchParams(
          toListSearch({
            q: '',
            statuses: [],
            trash: false,
            category: '',
            availability: [],
            featured: null,
            hasDiscount: null,
            sort: parseListSearch(previous).sort,
          }),
        ),
      { preventScrollReset: true },
    );
  }, [setParams]);

  return { filters, update, clear };
}
