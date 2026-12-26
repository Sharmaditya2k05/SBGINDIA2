import type { AdminCategory } from '@sbg/shared/schemas';
import { AppLink } from '@/components/ui/AppLink';
import { Button } from '@/components/ui/Button';
import { buttonClasses } from '@/components/ui/button-classes';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Modal } from '@/components/ui/Modal';
import { categoryUsageFromConflict, describeCategoryUsage } from '@/lib/admin/taxonomy/errors';
import { useDeleteCategory, useUpdateCategory } from '@/lib/admin/taxonomy/hooks';
import { ApiError } from '@/lib/api/client';
import { toastError, toastSuccess } from '@/lib/toast';
import { errorText } from '@/lib/admin/taxonomy/errors';
import './taxonomy.css';

export interface DeleteCategoryProps {
  /** The category to delete; `null` = nothing is being deleted. */
  category: AdminCategory | null;
  onClose: () => void;
}

const quoted = (name: string): string => `“${name}”`;

/**
 * Deleting a category. One that still holds products or sub-categories cannot go: instead of an
 * "are you sure" that is bound to fail, the person is told what is in the way and offered the way
 * out (see the products, or hide it). When the list is stale and the API refuses, its counts are
 * explained inside the same dialog.
 */
export function DeleteCategory({ category, onClose }: DeleteCategoryProps) {
  const remove = useDeleteCategory();
  const update = useUpdateCategory();
  if (category === null) return null;

  const blocking = describeCategoryUsage({
    products: category.productCount.total,
    deletedProducts: 0,
    children: category.childCount,
  });

  if (blocking.length > 0) {
    const hide = async (): Promise<void> => {
      try {
        await update.mutateAsync({ id: category.id, body: { isActive: false } });
        toastSuccess('Stone type hidden', quoted(category.name));
        onClose();
      } catch (error) {
        toastError('The category could not be hidden', errorText(error));
      }
    };
    return (
      <Modal
        open
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
        size="sm"
        title={`${quoted(category.name)} can’t be deleted yet`}
        footer={
          <>
            <Button variant="glass" onClick={onClose}>
              Done
            </Button>
            {category.productCount.total > 0 ? (
              <AppLink
                to={{ pathname: '/admin/products', search: `?category=${category.slug}` }}
                className={buttonClasses({ variant: 'glass' })}
              >
                View the products
              </AppLink>
            ) : null}
            {category.isActive ? (
              <Button loading={update.isPending} onClick={() => void hide()}>
                Hide it instead
              </Button>
            ) : null}
          </>
        }
      >
        <ul className="tax-reasons">
          {blocking.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <p className="tax-muted">
          {category.isActive
            ? 'You can hide the stone type instead: it then leaves the shop’s filters, and nothing else changes.'
            : 'It is already hidden from the shop.'}
        </p>
      </Modal>
    );
  }

  const confirm = async (): Promise<void> => {
    try {
      await remove.mutateAsync(category.id);
    } catch (error) {
      const usage = categoryUsageFromConflict(error);
      if (usage) {
        // the list was out of date: say what the API found, here, where the person is looking
        throw new ApiError({
          status: 409,
          code: 'CONFLICT',
          message: describeCategoryUsage(usage).join(' '),
          details: usage,
        });
      }
      throw error;
    }
    toastSuccess('Stone type deleted', quoted(category.name));
  };

  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      tone="danger"
      title={`Delete ${quoted(category.name)}?`}
      description={`This cannot be undone. Links to /shop?category=${category.slug} stop working.`}
      confirmLabel="Delete category"
      onConfirm={confirm}
    />
  );
}
