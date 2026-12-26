import type { AdminAttribute, AdminAttributeValue } from '@sbg/shared/schemas';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Modal } from '@/components/ui/Modal';
import { describeValueUsage, errorText, valueUsageFromConflict } from '@/lib/admin/taxonomy/errors';
import { useDeleteValue, useUpdateValue } from '@/lib/admin/taxonomy/hooks';
import { valueInUse } from '@/lib/admin/taxonomy/values';
import { ApiError } from '@/lib/api/client';
import { toastError, toastSuccess } from '@/lib/toast';

export interface DeleteValueProps {
  attribute: AdminAttribute;
  /** The value to delete; `null` = nothing is being deleted. */
  value: AdminAttributeValue | null;
  onClose: () => void;
}

/**
 * Deleting an attribute value. A value that products or variants still use cannot go — the person is
 * told how many, and offered the safe alternative: hide it (it stays on the products that have it,
 * but cannot be picked again and leaves the shop's filters).
 */
export function DeleteValue({ attribute, value, onClose }: DeleteValueProps) {
  const remove = useDeleteValue();
  const update = useUpdateValue();
  if (value === null) return null;
  const quoted = `“${value.label}”`;

  if (valueInUse(value)) {
    const hide = async (): Promise<void> => {
      try {
        await update.mutateAsync({
          attributeId: attribute.id,
          valueId: value.id,
          body: { isActive: false },
        });
        toastSuccess('Value hidden', `${quoted} in ${attribute.name}`);
        onClose();
      } catch (error) {
        toastError('The value could not be hidden', errorText(error));
      }
    };
    return (
      <Modal
        open
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
        size="sm"
        title={`${quoted} can’t be deleted yet`}
        footer={
          <>
            <Button variant="glass" onClick={onClose}>
              Done
            </Button>
            {value.isActive ? (
              <Button loading={update.isPending} onClick={() => void hide()}>
                Hide it instead
              </Button>
            ) : null}
          </>
        }
      >
        <p>
          It is used by {describeValueUsage(value.usage)}. Remove it from{' '}
          {value.usage.products + value.usage.variants === 1 ? 'that one' : 'those'} first.
        </p>
        <p className="tax-muted">
          {value.isActive
            ? 'Or hide it: products that already have it keep it, but it can no longer be chosen and leaves the shop’s filters.'
            : 'It is already hidden: it cannot be chosen for new products.'}
        </p>
      </Modal>
    );
  }

  const confirm = async (): Promise<void> => {
    try {
      await remove.mutateAsync({ attributeId: attribute.id, valueId: value.id });
    } catch (error) {
      const usage = valueUsageFromConflict(error);
      if (usage) {
        throw new ApiError({
          status: 409,
          code: 'CONFLICT',
          message: `${quoted} is still used by ${describeValueUsage(usage)}. Remove it from them first, or hide it instead.`,
          details: usage,
        });
      }
      throw error;
    }
    toastSuccess('Value deleted', `${quoted} from ${attribute.name}`);
  };

  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      tone="danger"
      title={`Delete ${quoted}?`}
      description={`Nothing uses it, so it will be removed from ${attribute.name} for good.`}
      confirmLabel="Delete value"
      onConfirm={confirm}
    />
  );
}
