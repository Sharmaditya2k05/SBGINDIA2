import type { AdminAttribute } from '@sbg/shared/schemas';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Modal } from '@/components/ui/Modal';
import { useDeleteAttribute } from '@/lib/admin/taxonomy/hooks';
import { attributeInUse, valueInUse } from '@/lib/admin/taxonomy/values';
import { toastSuccess } from '@/lib/toast';

export interface DeleteAttributeProps {
  /** The attribute to delete; `null` = nothing is being deleted. */
  attribute: AdminAttribute | null;
  onClose: () => void;
}

/**
 * Deleting a custom attribute removes its values too. While any of them is used by a product or a
 * variant it cannot go: the person is told which ones and how much. (Built-in attributes cannot be
 * deleted at all — the screen does not offer it, and the API refuses.)
 */
export function DeleteAttribute({ attribute, onClose }: DeleteAttributeProps) {
  const remove = useDeleteAttribute();
  if (attribute === null) return null;
  const quoted = `“${attribute.name}”`;

  if (attributeInUse(attribute)) {
    const used = attribute.values.filter(valueInUse);
    return (
      <Modal
        open
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
        size="sm"
        title={`${quoted} can’t be deleted yet`}
        footer={
          <Button
            variant="glass"
            onClick={() => {
              onClose();
            }}
          >
            Done
          </Button>
        }
      >
        <p>
          {used.length === 1 ? 'One of its values is' : `${String(used.length)} of its values are`}{' '}
          still used by products or variants:
        </p>
        <ul className="tax-reasons">
          {used.map((value) => (
            <li key={value.id}>
              {value.label}: {String(value.usage.products)}{' '}
              {value.usage.products === 1 ? 'product' : 'products'}
              {value.usage.variants > 0
                ? `, ${String(value.usage.variants)} ${value.usage.variants === 1 ? 'variant' : 'variants'}`
                : ''}
            </li>
          ))}
        </ul>
        <p className="tax-muted">
          Remove those values from the products first, or hide the values instead.
        </p>
      </Modal>
    );
  }

  const confirm = async (): Promise<void> => {
    // a refusal carries the API's own explanation, which the dialog shows as it is
    await remove.mutateAsync(attribute.id);
    toastSuccess('Group deleted', quoted);
  };

  const count = attribute.values.length;
  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      tone="danger"
      title={`Delete ${quoted}?`}
      description={
        count === 0
          ? 'It has no values and nothing uses it. This cannot be undone.'
          : `Its ${String(count)} ${count === 1 ? 'value goes' : 'values go'} with it. Nothing uses ${count === 1 ? 'it' : 'them'}. This cannot be undone.`
      }
      confirmLabel="Delete group"
      onConfirm={confirm}
    />
  );
}
