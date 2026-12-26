import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';

export type UpdateMode = 'push' | 'replace';

/** How one list reads and writes its filters in the URL (module-level constants, so they are stable). */
export interface FilterCodec<F> {
  parse: (params: URLSearchParams) => F;
  toSearch: (filters: F) => string;
  /** Every filter and the search off. */
  cleared: (filters: F) => F;
}

/**
 * A list's filters live in the URL (`/admin/enquiries?status=NEW&unread=true`): shareable,
 * back-button friendly, the single source of truth. `update` merges a change into the *current* URL —
 * `push` adds a history entry (a deliberate choice: a chip, a select), `replace` does not (typing).
 * The page never scrolls to the top on its own.
 */
export function useUrlFilters<F>(codec: FilterCodec<F>): {
  filters: F;
  update: (patch: Partial<F>, mode?: UpdateMode) => void;
  clear: () => void;
} {
  const [params, setParams] = useSearchParams();
  const filters = useMemo(() => codec.parse(params), [codec, params]);

  const update = useCallback(
    (patch: Partial<F>, mode: UpdateMode = 'push') => {
      setParams(
        (previous) => new URLSearchParams(codec.toSearch({ ...codec.parse(previous), ...patch })),
        { replace: mode === 'replace', preventScrollReset: true },
      );
    },
    [codec, setParams],
  );

  const clear = useCallback(() => {
    setParams(
      (previous) => new URLSearchParams(codec.toSearch(codec.cleared(codec.parse(previous)))),
      { preventScrollReset: true },
    );
  }, [codec, setParams]);

  return { filters, update, clear };
}
