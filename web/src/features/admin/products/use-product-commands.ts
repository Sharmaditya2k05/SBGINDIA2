import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router';
import type { ProductStatus } from '@sbg/shared/constants';
import type { AdminProductDetail, AdminProductListRow, FieldIssue } from '@sbg/shared/schemas';
import { errorText } from '@/lib/admin/products/errors';
import {
  useDeleteProduct,
  useDuplicateProduct,
  useProductLifecycle,
  useUndoProductDelete,
} from '@/lib/admin/products/hooks';
import { isApiError } from '@/lib/api/client';
import { toast, toastError, toastSuccess } from '@/lib/toast';
import { quoted } from './product-labels';

/** How long the "Undo" toast stays (the API accepts an undo for 10 minutes; the trash filter for ever). */
export const UNDO_TOAST_MS = 15_000;

export type ProductCommand =
  'publish' | 'unpublish' | 'archive' | 'restore' | 'delete' | 'duplicate';
/** The commands that change what customers see and are therefore confirmed first. */
export type ConfirmedCommand = 'publish' | 'unpublish' | 'archive' | 'delete';

export interface CommandTarget {
  id: string;
  name: string;
  /** The version as loaded — a stale one comes back as a `409`, never as a silent overwrite. */
  version: number;
  status: ProductStatus;
}

export const targetFromRow = (row: AdminProductListRow): CommandTarget => ({
  id: row.id,
  name: row.name,
  version: row.version,
  status: row.status,
});

export const targetFromDetail = (product: AdminProductDetail): CommandTarget => ({
  id: product.id,
  name: product.name,
  version: product.version,
  status: product.status,
});

const CONFIRMED: ReadonlySet<ProductCommand> = new Set([
  'publish',
  'unpublish',
  'archive',
  'delete',
]);

/** The first few problems of a refused publish, as one sentence. */
export function summariseIssues(issues: readonly FieldIssue[], max = 3): string {
  const shown = issues.slice(0, max).map((issue) => issue.message);
  const more = issues.length - shown.length;
  return `${shown.join(' ')}${more > 0 ? ` (and ${String(more)} more)` : ''}`;
}

export interface ProductCommands {
  /** Ask for a command: confirmed ones open the dialog, the others run straight away. */
  request: (command: ProductCommand, target: CommandTarget) => void;
  /** The command waiting for a yes, for `<ProductCommandDialog>`. */
  pending: { command: ConfirmedCommand; target: CommandTarget } | null;
  cancel: () => void;
  /** Runs the pending command. Rejects with the API's error so the dialog can show it. */
  confirm: () => Promise<void>;
  /** A command is running (disable the controls that would start another). */
  busy: boolean;
}

/**
 * The one-product lifecycle commands, shared by the list's row menu and the editor: confirmation,
 * the request, and the toast that names the product ("“Black Markino” published"). Delete shows an
 * *Undo* toast that calls the undo endpoint with the token the delete returned.
 */
export function useProductCommands(
  options: {
    onDeleted?: (target: CommandTarget) => void;
    onDuplicated?: (product: AdminProductDetail) => void;
    /** Called with the error of any command that failed (the editor watches for a stale version). */
    onError?: (error: unknown) => void;
  } = {},
): ProductCommands {
  const navigate = useNavigate();
  const lifecycle = useProductLifecycle();
  const remove = useDeleteProduct();
  const undo = useUndoProductDelete();
  const duplicate = useDuplicateProduct();
  const [pending, setPending] = useState<ProductCommands['pending']>(null);
  const { onDeleted, onDuplicated, onError } = options;

  const undoDelete = useCallback(
    (token: string, target: CommandTarget): void => {
      undo.mutate(token, {
        onSuccess: () => {
          toastSuccess(
            `${quoted(target.name)} restored`,
            target.status === 'PUBLISHED'
              ? 'It is a draft now — publish it again to put it back in the shop.'
              : undefined,
          );
        },
        onError: (error) => {
          toastError(
            `Could not undo the delete of ${quoted(target.name)}`,
            `${errorText(error)} You can still restore it from the trash.`,
          );
        },
      });
    },
    [undo],
  );

  const execute = useCallback(
    async (command: ProductCommand, target: CommandTarget): Promise<void> => {
      const { id, name, version } = target;
      switch (command) {
        case 'publish': {
          try {
            await lifecycle.mutateAsync({ id, action: 'publish', version });
          } catch (error) {
            if (isApiError(error) && error.status === 422 && error.issues.length > 0) {
              toast({
                title: `${quoted(name)} is not ready to publish`,
                description: summariseIssues(error.issues),
                tone: 'error',
                action: {
                  label: 'Fix it',
                  onClick: () => void navigate(`/admin/products/${id}?tab=status`),
                },
              });
              return;
            }
            throw error;
          }
          toastSuccess(`${quoted(name)} published`, 'It is now visible in the shop.');
          return;
        }
        case 'unpublish':
          await lifecycle.mutateAsync({ id, action: 'unpublish', version });
          toastSuccess(
            `${quoted(name)} unpublished`,
            'It is a draft again and hidden from the shop.',
          );
          return;
        case 'archive':
          await lifecycle.mutateAsync({ id, action: 'archive', version });
          toastSuccess(`${quoted(name)} archived`, 'You can restore it from the Archived filter.');
          return;
        case 'restore':
          await lifecycle.mutateAsync({ id, action: 'restore', version });
          toastSuccess(`${quoted(name)} restored`, 'It is a draft — publish it when it is ready.');
          return;
        case 'delete': {
          const result = await remove.mutateAsync({ id, version });
          toast({
            title: `${quoted(name)} moved to the trash`,
            description: 'It is gone from the shop. Undo to bring it back.',
            tone: 'success',
            durationMs: UNDO_TOAST_MS,
            action: {
              label: 'Undo',
              onClick: () => {
                undoDelete(result.undoToken, target);
              },
            },
          });
          onDeleted?.(target);
          return;
        }
        case 'duplicate': {
          const copy = await duplicate.mutateAsync(id);
          toast({
            title: `${quoted(copy.name)} created`,
            description: 'A draft copy — nothing is visible in the shop yet.',
            tone: 'success',
            action: {
              label: 'Open',
              onClick: () => void navigate(`/admin/products/${copy.id}`),
            },
          });
          onDuplicated?.(copy);
          return;
        }
      }
    },
    [lifecycle, remove, duplicate, navigate, undoDelete, onDeleted, onDuplicated],
  );

  const request = useCallback(
    (command: ProductCommand, target: CommandTarget): void => {
      if (CONFIRMED.has(command)) {
        setPending({ command: command as ConfirmedCommand, target });
        return;
      }
      execute(command, target).catch((error: unknown) => {
        onError?.(error);
        toastError(`Could not ${command} ${quoted(target.name)}`, errorText(error));
      });
    },
    [execute, onError],
  );

  const confirm = useCallback(async (): Promise<void> => {
    if (!pending) return;
    try {
      await execute(pending.command, pending.target);
    } catch (error) {
      onError?.(error);
      throw error;
    }
  }, [execute, pending, onError]);

  const cancel = useCallback(() => {
    setPending(null);
  }, []);

  return {
    request,
    pending,
    cancel,
    confirm,
    busy: lifecycle.isPending || remove.isPending || duplicate.isPending,
  };
}
