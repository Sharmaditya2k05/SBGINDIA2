import { useCallback, useState } from 'react';
import type { AdminProductListRow } from '@sbg/shared/schemas';
import { errorText } from '@/lib/admin/products/errors';
import { useBulkProducts, useUndoProductDelete } from '@/lib/admin/products/hooks';
import type { BulkActionName, BulkOutcome } from '@/lib/admin/products/hooks';
import { toast, toastError, toastSuccess } from '@/lib/toast';
import { outcomeSentence } from './bulk';
import { UNDO_TOAST_MS } from './use-product-commands';

export interface BulkActions {
  /** The action waiting for a yes (the confirmation dialog is open). */
  pending: BulkActionName | null;
  request: (action: BulkActionName) => void;
  cancel: () => void;
  /** Runs the pending action on the selection. Rejects with the API's error so the dialog can show it. */
  confirm: () => Promise<void>;
  /** The last run, while it has failures to show. */
  result: BulkOutcome | null;
  closeResult: () => void;
  /** Takes back the deletions of the last run. */
  undoResult: (() => void) | undefined;
  busy: boolean;
}

/**
 * Bulk actions on the ticked products: confirm, run (the server handles each product on its own),
 * then report — a toast when everything worked, a per-product list when something did not. After a
 * run only the products that failed stay ticked, so the action can be retried once they are fixed.
 */
export function useBulkActions(args: {
  selectedRows: readonly AdminProductListRow[];
  rowsById: ReadonlyMap<string, AdminProductListRow>;
  /** The ids that must stay ticked after a run. */
  onSettled: (failedIds: string[]) => void;
}): BulkActions {
  const { selectedRows, rowsById, onSettled } = args;
  const bulk = useBulkProducts();
  const undo = useUndoProductDelete();
  const [pending, setPending] = useState<BulkActionName | null>(null);
  const [result, setResult] = useState<BulkOutcome | null>(null);

  const undoDeletes = useCallback(
    (token: string, count: number): void => {
      undo.mutate(token, {
        onSuccess: () => {
          toastSuccess(
            `${String(count)} ${count === 1 ? 'stone' : 'stones'} restored`,
            'Products that were published are drafts now — publish them again when ready.',
          );
        },
        onError: (error) => {
          toastError('Could not undo the delete', `${errorText(error)} They are in the trash.`);
        },
      });
    },
    [undo],
  );

  const confirm = useCallback(async (): Promise<void> => {
    if (pending === null) return;
    const items = selectedRows.map(({ id, version }) => ({ id, version }));
    const outcome = await bulk.mutateAsync({ action: pending, items });
    onSettled(outcome.results.filter((entry) => !entry.ok).map((entry) => entry.id));
    if (outcome.failed > 0) {
      setResult(outcome);
      return;
    }
    const sentence = outcomeSentence(outcome, rowsById);
    if (outcome.action === 'delete' && outcome.undoToken) {
      const token = outcome.undoToken;
      toast({
        title: sentence,
        description: 'They are gone from the shop. Undo to bring them back.',
        tone: 'success',
        durationMs: UNDO_TOAST_MS,
        action: {
          label: 'Undo',
          onClick: () => {
            undoDeletes(token, outcome.succeeded);
          },
        },
      });
    } else {
      toastSuccess(sentence);
    }
  }, [pending, selectedRows, bulk, onSettled, rowsById, undoDeletes]);

  const cancel = useCallback(() => {
    setPending(null);
  }, []);
  const closeResult = useCallback(() => {
    setResult(null);
  }, []);
  const undoToken = result?.action === 'delete' ? result.undoToken : null;

  return {
    pending,
    request: setPending,
    cancel,
    confirm,
    result,
    closeResult,
    undoResult:
      undoToken && result
        ? () => {
            undoDeletes(undoToken, result.succeeded);
            setResult(null);
          }
        : undefined,
    busy: bulk.isPending || undo.isPending,
  };
}
