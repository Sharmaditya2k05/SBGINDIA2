import { useQueryClient } from '@tanstack/react-query';
import type { QueryKey } from '@tanstack/react-query';
import { useCallback, useState } from 'react';
import { currentStateOf, isInvalidTransition, isStaleVersionError } from '@/lib/admin/inbox/errors';
import { invalidateInbox } from '@/lib/admin/inbox/hooks';

export interface ConflictState {
  /** The raised conflict: what the record is now, when the API said (`null` = unknown). */
  current: { status: string | null } | null;
  /**
   * Feed any failed write through this; `true` means "that was a conflict, now shown". A stale
   * `version` (409) always is. A move the state machine now refuses (422 INVALID_TRANSITION) is one
   * only when `invalidMove` says so: for a status change it means somebody moved the record on
   * (the API checks the move before the version), for any other write it is a real refusal.
   */
  handle: (error: unknown, options?: { invalidMove?: boolean }) => boolean;
  /** Fetch the latest copy of the record and clear the warning. */
  reload: () => Promise<void>;
}

/**
 * "Someone else changed this." A write that met a stale `version` (`409`) — or a status move that is
 * no longer possible (`422 INVALID_TRANSITION`) — raises a warning that stays until the person
 * reloads the record. Nothing is ever overwritten silently.
 */
export function useConflict(detailKey: QueryKey): ConflictState {
  const queryClient = useQueryClient();
  const [current, setCurrent] = useState<{ status: string | null } | null>(null);

  const handle = useCallback((error: unknown, options?: { invalidMove?: boolean }): boolean => {
    const stale = isStaleVersionError(error);
    const moved = options?.invalidMove === true && isInvalidTransition(error);
    if (!stale && !moved) return false;
    setCurrent({ status: currentStateOf(error).status });
    return true;
  }, []);

  const reload = useCallback(async () => {
    await queryClient.refetchQueries({ queryKey: detailKey, exact: true });
    invalidateInbox(queryClient);
    setCurrent(null);
  }, [queryClient, detailKey]);

  return { current, handle, reload };
}
