import { useState } from 'react';
import type { AdminHomeContent, AdminProductListRow } from '@sbg/shared/schemas';
import { ADMIN_CATALOG_LIMITS } from '@sbg/shared/schemas';
import { HomeContentChangedError, useSaveHomePart } from '@/lib/admin/content/hooks';
import { fetchHomeContent } from '@/lib/admin/content/api';
import { errorText } from '@/lib/admin/taxonomy/errors';
import { toastSuccess } from '@/lib/toast';
import { isApiError } from '@/lib/api/client';

export const FEATURED_MAX = ADMIN_CATALOG_LIMITS.home.featuredMax;

/**
 * How many featured stones the home page's showcase sections ask for (`SHOWCASE_SIZE` in
 * `features/home/explore/Showcase.tsx`). The rest are featured too — they show under *Featured* in
 * the shop — but the home page itself stops here.
 */
export const HOME_SHOWCASE_SIZE = 8;

export interface FeaturedSection {
  /** The draft: the stones in the order the home page will show them. */
  rows: AdminProductListRow[];
  dirty: boolean;
  saving: boolean;
  /** Somebody else changed the featured stones while this one was being edited. */
  conflict: boolean;
  /** Why the last save failed, if it did. */
  error: string | undefined;
  move: (id: string, direction: 'up' | 'down') => void;
  remove: (id: string) => void;
  add: (products: readonly AdminProductListRow[]) => void;
  save: () => Promise<void>;
  discard: () => void;
  /** Take what the server holds now, dropping the draft. */
  reload: () => Promise<void>;
}

const ids = (rows: readonly AdminProductListRow[]): string[] => rows.map((row) => row.id);

const sameOrder = (a: readonly AdminProductListRow[], b: readonly AdminProductListRow[]): boolean =>
  a.length === b.length && a.every((row, index) => row.id === b[index]?.id);

/**
 * The featured-stones draft. Saving replaces the whole featured set (products not in the list stop
 * being featured), after checking nobody else changed it meanwhile.
 */
export function useFeaturedSection(home: AdminHomeContent): FeaturedSection {
  const save = useSaveHomePart();
  const [baseline, setBaseline] = useState(home.featuredProducts);
  const [rows, setRows] = useState(home.featuredProducts);
  const [conflict, setConflict] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);

  const adopt = (next: readonly AdminProductListRow[]): void => {
    setBaseline([...next]);
    setRows([...next]);
    setConflict(false);
    setError(undefined);
  };

  return {
    rows,
    dirty: !sameOrder(rows, baseline),
    saving: save.isPending,
    conflict,
    error,
    move: (id, direction) => {
      setRows((current) => {
        const from = current.findIndex((row) => row.id === id);
        const to = direction === 'up' ? from - 1 : from + 1;
        const mover = current[from];
        const other = current[to];
        if (from < 0 || !mover || !other) return current;
        const next = [...current];
        next[from] = other;
        next[to] = mover;
        return next;
      });
    },
    remove: (id) => {
      setRows((current) => current.filter((row) => row.id !== id));
    },
    add: (products) => {
      setRows((current) => {
        const have = new Set(ids(current));
        const fresh = products.filter((product) => !have.has(product.id));
        return [...current, ...fresh].slice(0, FEATURED_MAX);
      });
    },
    save: async () => {
      setError(undefined);
      try {
        const saved = await save.mutateAsync({
          part: 'featuredProductIds',
          body: { featuredProductIds: ids(rows) },
          baseline: ids(baseline),
        });
        adopt(saved.featuredProducts);
        toastSuccess(
          'Featured stones saved',
          saved.featuredProducts.length === 0
            ? 'None featured: the home page shows the shop’s first stones.'
            : `${String(saved.featuredProducts.length)} featured, in this order.`,
        );
      } catch (failure) {
        if (failure instanceof HomeContentChangedError) {
          setConflict(true);
          return;
        }
        setError(featuredFailure(failure, rows));
      }
    },
    discard: () => {
      setRows([...baseline]);
      setError(undefined);
    },
    reload: async () => {
      try {
        adopt((await fetchHomeContent()).featuredProducts);
      } catch (failure) {
        setError(errorText(failure));
      }
    },
  };
}

/** `featuredProductIds.2` + "…no longer exists" → "“Black Markino”: That product no longer exists." */
function featuredFailure(failure: unknown, rows: readonly AdminProductListRow[]): string {
  if (!isApiError(failure) || failure.issues.length === 0) return errorText(failure);
  return failure.issues
    .map((issue) => {
      const index = /^featuredProductIds\.(\d+)$/.exec(issue.path)?.[1];
      const row = index === undefined ? undefined : rows[Number(index)];
      return row ? `“${row.name}”: ${issue.message}` : issue.message;
    })
    .join(' ');
}
