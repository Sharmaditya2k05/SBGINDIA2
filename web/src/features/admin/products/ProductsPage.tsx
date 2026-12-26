import { Plus } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { AppLink } from '@/components/ui/AppLink';
import { Button } from '@/components/ui/Button';
import { buttonClasses } from '@/components/ui/button-classes';
import { EmptyState, ErrorState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { errorText, isForbiddenError } from '@/lib/admin/products/errors';
import { useAdminProductPages } from '@/lib/admin/products/hooks';
import { isFiltered, toListSearch } from '@/lib/admin/products/list-state';
import { BulkBar, BulkConfirmDialog } from './BulkBar';
import { BulkResultModal } from './BulkResultModal';
import { ProductCommandDialog } from './ProductCommandDialog';
import { ProductsTable, ProductsTableSkeleton } from './ProductsTable';
import { ProductsToolbar } from './ProductsToolbar';
import { useBulkActions } from './use-bulk-actions';
import { useListFilters } from './use-list-filters';
import { targetFromRow, useProductCommands } from './use-product-commands';
import './admin-common.css';
import './products.css';

/** The ticked products of a list nobody has ticked anything in (one shared instance keeps memoised rows stable). */
const NONE: ReadonlySet<string> = new Set();

/**
 * `/admin/products` — every product with search, filters and sort (all in the URL), a cursor
 * "Load more", row actions and bulk actions. Delete is soft: an Undo toast, and the Trash filter
 * lists what was deleted with a Restore button.
 */
export function ProductsPage() {
  const { filters, update, clear } = useListFilters();
  const query = useAdminProductPages(filters);
  const commands = useProductCommands();

  const rows = useMemo(() => query.data?.pages.flatMap((page) => page.items) ?? [], [query.data]);
  const rowsById = useMemo(() => new Map(rows.map((row) => [row.id, row])), [rows]);
  const total = query.data?.pages.at(-1)?.total;

  // The ticked products belong to the list they were ticked in: another search or filter starts clean.
  const listKey = toListSearch({ ...filters, sort: 'updated' });
  const [selection, setSelection] = useState<{ key: string; ids: ReadonlySet<string> }>({
    key: listKey,
    ids: NONE,
  });
  // "Adjust state when a value changes": forget the old list's ticks for good (not just hide them,
  // or they would come back when the person returns to that filter).
  if (selection.key !== listKey) setSelection({ key: listKey, ids: NONE });
  const selected = selection.key === listKey ? selection.ids : NONE;
  const selectedRows = useMemo(() => rows.filter((row) => selected.has(row.id)), [rows, selected]);
  const select = useCallback(
    (ids: ReadonlySet<string>) => {
      setSelection({ key: listKey, ids });
    },
    [listKey],
  );

  const bulk = useBulkActions({
    selectedRows,
    rowsById,
    onSettled: (failedIds) => {
      select(new Set(failedIds));
    },
  });

  const toggle = (id: string): void => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    select(next);
  };
  const toggleAll = (): void => {
    select(selectedRows.length === rows.length ? new Set() : new Set(rows.map((row) => row.id)));
  };

  const filtered = isFiltered(filters);
  const refreshing = query.isFetching && !query.isFetchingNextPage && !query.isPending;

  let body: ReactNode;
  if (query.isPending) {
    body = <ProductsTableSkeleton />;
  } else if (query.isError && rows.length === 0) {
    const forbidden = isForbiddenError(query.error);
    body = (
      <ErrorState
        title={
          forbidden
            ? 'You don’t have permission to see the stones'
            : 'The stones could not be loaded'
        }
        description={
          forbidden
            ? 'Your account cannot open the catalogue. If your role has just changed, sign out and in again.'
            : errorText(query.error)
        }
        actions={
          forbidden ? undefined : (
            <Button
              variant="glass"
              loading={query.isFetching}
              onClick={() => {
                void query.refetch();
              }}
            >
              Try again
            </Button>
          )
        }
      />
    );
  } else if (rows.length === 0) {
    body = filters.trash ? (
      <EmptyState
        title="The trash is empty"
        description="Stones you move to the trash wait here. You can bring them back."
        actions={
          <Button variant="glass" onClick={clear}>
            Back to all stones
          </Button>
        }
      />
    ) : filtered ? (
      <EmptyState
        title="No stones match"
        description="Try other words in the search box, or clear the filters."
        actions={
          <Button variant="glass" onClick={clear}>
            Clear filters
          </Button>
        }
      />
    ) : (
      <EmptyState
        title="No stones yet"
        description="Add your first stone. Customers will see it on the website once you publish it."
        actions={
          <AppLink to="/admin/products/new" className={buttonClasses({ variant: 'primary' })}>
            Add a stone
          </AppLink>
        }
      />
    );
  } else {
    body = (
      <>
        <div
          className="adm-table-area"
          data-refreshing={refreshing || undefined}
          aria-busy={refreshing}
        >
          <ProductsTable
            rows={rows}
            selected={selected}
            onToggle={toggle}
            onToggleAll={toggleAll}
            sort={filters.sort}
            onSort={(sort) => {
              update({ sort });
            }}
            busy={commands.busy}
            onCommand={(command, row) => {
              commands.request(command, targetFromRow(row));
            }}
          />
        </div>
        {query.isFetchNextPageError ? (
          <p className="adm-inline-error" role="alert">
            More stones could not be loaded. {errorText(query.error, '')}
          </p>
        ) : null}
        {query.hasNextPage ? (
          <div className="adm-load-more">
            <Button
              variant="glass"
              loading={query.isFetchingNextPage}
              onClick={() => {
                void query.fetchNextPage();
              }}
            >
              Load more
            </Button>
          </div>
        ) : null}
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Stones"
        description="All the stones on your website. Click a stone to change it, or add a new one."
        actions={
          <AppLink to="/admin/products/new" className={buttonClasses({ variant: 'primary' })}>
            <Plus size={18} aria-hidden="true" />
            Add a stone
          </AppLink>
        }
      />
      <ProductsToolbar filters={filters} onChange={update} onClear={clear} total={total} />
      <p className="adm-count" role="status">
        {query.isPending
          ? 'Loading stones…'
          : total === undefined
            ? ''
            : `${filters.trash ? 'In the trash: ' : ''}${
                rows.length < total ? `Showing ${String(rows.length)} of ` : ''
              }${String(total)} ${total === 1 ? 'stone' : 'stones'}`}
      </p>
      {body}
      <BulkBar
        rows={selectedRows}
        trash={filters.trash}
        busy={bulk.busy}
        onAction={bulk.request}
        onClear={() => {
          select(new Set());
        }}
      />
      <BulkConfirmDialog
        action={bulk.pending}
        count={selectedRows.length}
        onCancel={bulk.cancel}
        onConfirm={bulk.confirm}
      />
      <BulkResultModal
        outcome={bulk.result}
        rowsById={rowsById}
        onClose={bulk.closeResult}
        onUndo={bulk.undoResult}
      />
      <ProductCommandDialog commands={commands} />
    </>
  );
}
