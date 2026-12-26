import { Plus } from 'lucide-react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import type { AdminCategory } from '@sbg/shared/schemas';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { moveCategory } from '@/lib/admin/taxonomy/category-tree';
import { errorText } from '@/lib/admin/taxonomy/errors';
import { useCategories, useReorderCategories } from '@/lib/admin/taxonomy/hooks';
import { useFormatters } from '@/lib/i18n';
import { toastError } from '@/lib/toast';
import { CategoryDialog } from './CategoryDialog';
import { CategoryTable, CategoryTableSkeleton } from './CategoryTable';
import { DeleteCategory } from './DeleteCategory';
import { LoadErrorState } from './ui/LoadErrorState';
import './taxonomy.css';

type DialogState =
  { mode: 'create'; parentId: string | null } | { mode: 'edit'; category: AdminCategory };

/**
 * `/admin/categories` — the shop's categories as a tree: add, edit, hide, re-order with the arrows
 * and delete. A category that still holds products cannot be deleted; the dialog says what is in the
 * way. Every change is live in the shop at once.
 */
export function CategoriesPage() {
  const query = useCategories();
  const reorder = useReorderCategories();
  const { formatNumber } = useFormatters();
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [deleting, setDeleting] = useState<AdminCategory | null>(null);

  const categories = query.data;

  const move = (category: AdminCategory, direction: 'up' | 'down'): void => {
    if (!categories) return;
    const items = moveCategory(categories, category.id, direction);
    if (!items) return;
    reorder.mutate(items, {
      onError: (error) => {
        toastError(`${category.name} could not be moved`, errorText(error));
      },
    });
  };

  let body: ReactNode;
  if (query.isPending) {
    body = <CategoryTableSkeleton />;
  } else if (query.isError && !categories) {
    body = (
      <LoadErrorState
        error={query.error}
        subject="stone types"
        retrying={query.isFetching}
        onRetry={() => {
          void query.refetch();
        }}
      />
    );
  } else if (!categories || categories.length === 0) {
    body = (
      <EmptyState
        title="No stone types yet"
        description="Stone types are the groups your stones are sorted into. Add the first one, then choose it when you add a stone."
        actions={
          <Button
            onClick={() => {
              setDialog({ mode: 'create', parentId: null });
            }}
          >
            <Plus size={18} aria-hidden="true" />
            Add a stone type
          </Button>
        }
      />
    );
  } else {
    body = (
      <CategoryTable
        categories={categories}
        moving={reorder.isPending}
        onMove={move}
        onEdit={(category) => {
          setDialog({ mode: 'edit', category });
        }}
        onAddChild={(parent) => {
          setDialog({ mode: 'create', parentId: parent.id });
        }}
        onDelete={setDeleting}
      />
    );
  }

  return (
    <>
      <PageHeader
        title="Stone types"
        description="The groups your stones are sorted into, like “Granite slabs” or “Countertops”. Customers use them to browse the shop. A change shows on the website as soon as you save it."
        actions={
          <Button
            onClick={() => {
              setDialog({ mode: 'create', parentId: null });
            }}
          >
            <Plus size={18} aria-hidden="true" />
            Add stone type
          </Button>
        }
      />
      <p className="tax-count" role="status">
        {query.isPending
          ? 'Loading stone types…'
          : categories
            ? `${formatNumber(categories.length)} ${categories.length === 1 ? 'stone type' : 'stone types'}`
            : ''}
      </p>
      {body}
      {dialog && categories ? (
        <CategoryDialog
          key={dialog.mode === 'edit' ? dialog.category.id : `new-${dialog.parentId ?? 'top'}`}
          category={dialog.mode === 'edit' ? dialog.category : null}
          parentId={dialog.mode === 'create' ? dialog.parentId : null}
          categories={categories}
          onClose={() => {
            setDialog(null);
          }}
        />
      ) : null}
      <DeleteCategory
        category={deleting}
        onClose={() => {
          setDeleting(null);
        }}
      />
    </>
  );
}
