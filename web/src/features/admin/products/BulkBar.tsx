import { X } from 'lucide-react';
import type { AdminProductListRow } from '@sbg/shared/schemas';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Menu, MenuItem } from '@/components/ui/Menu';
import type { BulkActionName } from '@/lib/admin/products/hooks';
import { BULK_LABELS, canApplyToSome } from './bulk';

export interface BulkBarProps {
  /** The selected products that are in the loaded list. */
  rows: readonly AdminProductListRow[];
  /** In the trash view the only sensible action is Restore. */
  trash: boolean;
  busy: boolean;
  onAction: (action: BulkActionName) => void;
  onClear: () => void;
}

const MAIN: readonly BulkActionName[] = ['publish', 'unpublish', 'archive'];
const MORE: readonly BulkActionName[] = ['restore', 'feature', 'unfeature'];

/**
 * Appears while products are ticked: how many, and what to do with all of them at once. It sticks
 * to the bottom of the screen so it stays in reach while the list is scrolled. Each action is
 * confirmed, runs product by product on the server and reports per product.
 */
export function BulkBar({ rows, trash, busy, onAction, onClear }: BulkBarProps) {
  if (rows.length === 0) return null;
  const run = (action: BulkActionName) => () => {
    onAction(action);
  };
  const button = (action: BulkActionName) => (
    <Button
      key={action}
      variant="glass"
      size="sm"
      disabled={busy || !canApplyToSome(action, rows)}
      onClick={run(action)}
    >
      {BULK_LABELS[action].button}
    </Button>
  );
  const more = MORE.filter((action) => canApplyToSome(action, rows));

  return (
    <div className="adm-bulkbar" role="region" aria-label="Bulk actions">
      <p className="adm-bulkbar__count" role="status">
        <strong>{rows.length}</strong> selected
      </p>
      <div className="adm-bulkbar__actions">
        {trash ? (
          button('restore')
        ) : (
          <>
            {MAIN.map(button)}
            <Button
              variant="glass"
              size="sm"
              className="btn--danger"
              disabled={busy}
              onClick={run('delete')}
            >
              {BULK_LABELS.delete.button}
            </Button>
            {more.length > 0 ? (
              <Menu
                trigger={
                  <Button variant="glass" size="sm" disabled={busy}>
                    More
                  </Button>
                }
              >
                {more.map((action) => (
                  <MenuItem key={action} onSelect={run(action)}>
                    {BULK_LABELS[action].button}
                  </MenuItem>
                ))}
              </Menu>
            ) : null}
          </>
        )}
      </div>
      <Button variant="ghost" size="sm" onClick={onClear}>
        <X size={16} aria-hidden="true" />
        Clear selection
      </Button>
    </div>
  );
}

const CONFIRM_COPY: Record<
  BulkActionName,
  (count: number) => { title: string; description: string }
> = {
  publish: (count) => ({
    title: `Publish ${noun(count)}?`,
    description:
      'They become visible to customers straight away. Any that are not ready are skipped and listed afterwards.',
  }),
  unpublish: (count) => ({
    title: `Unpublish ${noun(count)}?`,
    description: 'They disappear from the shop and go back to draft.',
  }),
  archive: (count) => ({
    title: `Archive ${noun(count)}?`,
    description: 'They leave the shop and the usual list. You can restore them later, as drafts.',
  }),
  delete: (count) => ({
    title: `Move ${noun(count)} to the trash?`,
    description:
      'They disappear from the shop straight away. You can undo this for the next few minutes, and restore them from the trash at any time.',
  }),
  restore: (count) => ({
    title: `Restore ${noun(count)}?`,
    description: 'They come back as drafts — publishing is a separate step.',
  }),
  feature: (count) => ({
    title: `Feature ${noun(count)} on the home page?`,
    description:
      'Only stones that are published can be featured; the others are skipped and listed.',
  }),
  unfeature: (count) => ({
    title: `Remove ${noun(count)} from the home page?`,
    description: 'They stay in the shop but are no longer featured.',
  }),
};

function noun(count: number): string {
  return `${String(count)} ${count === 1 ? 'stone' : 'stones'}`;
}

export interface BulkConfirmDialogProps {
  action: BulkActionName | null;
  count: number;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}

/** "Are you sure?" for a bulk action: names the action and the number of products. */
export function BulkConfirmDialog({ action, count, onCancel, onConfirm }: BulkConfirmDialogProps) {
  const copy = action ? CONFIRM_COPY[action](count) : null;
  return (
    <ConfirmDialog
      open={action !== null}
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
      title={copy?.title ?? ''}
      description={copy?.description}
      confirmLabel={action ? BULK_LABELS[action].button : ''}
      tone={action === 'delete' ? 'danger' : 'default'}
      onConfirm={onConfirm}
    />
  );
}
