import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import {
  DEFAULT_USER_FILTERS,
  parseUserSearch,
  toUserSearch,
} from '@/lib/admin/super/user-list-state';
import type { UserListFilters } from '@/lib/admin/super/user-list-state';

export type UpdateMode = 'push' | 'replace';

/** The directory's filters with the open account (`?user=<id>`) carried along. */
function withFilters(previous: URLSearchParams, filters: UserListFilters): URLSearchParams {
  const next = new URLSearchParams(toUserSearch(filters));
  const user = previous.get('user');
  if (user) next.set('user', user);
  return next;
}

/**
 * The user directory's filters live in the URL (`/admin/super/users?role=ADMIN&q=asha`): shareable,
 * back-button friendly, the single source of truth — and so is the account whose details are open
 * (`?user=<id>`). `update` merges a change into the *current* URL: `push` adds a history entry (a
 * deliberate choice), `replace` does not (typing). The page never scrolls to the top on its own.
 */
export function useUserFilters(): {
  filters: UserListFilters;
  update: (patch: Partial<UserListFilters>, mode?: UpdateMode) => void;
  clear: () => void;
  selectedId: string | null;
  select: (id: string | null) => void;
} {
  const [params, setParams] = useSearchParams();
  const filters = useMemo(() => parseUserSearch(params), [params]);

  const update = useCallback(
    (patch: Partial<UserListFilters>, mode: UpdateMode = 'push') => {
      setParams((previous) => withFilters(previous, { ...parseUserSearch(previous), ...patch }), {
        replace: mode === 'replace',
        preventScrollReset: true,
      });
    },
    [setParams],
  );

  /** Drops every filter and the search, keeping the sort the person chose. */
  const clear = useCallback(() => {
    setParams(
      (previous) =>
        withFilters(previous, { ...DEFAULT_USER_FILTERS, sort: parseUserSearch(previous).sort }),
      { preventScrollReset: true },
    );
  }, [setParams]);

  const select = useCallback(
    (id: string | null) => {
      setParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          if (id) next.set('user', id);
          else next.delete('user');
          return next;
        },
        { preventScrollReset: true },
      );
    },
    [setParams],
  );

  return { filters, update, clear, selectedId: params.get('user'), select };
}
