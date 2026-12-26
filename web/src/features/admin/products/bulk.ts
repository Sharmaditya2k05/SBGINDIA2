import { checkProductAction } from '@sbg/shared/schemas';
import type { AdminProductAction, AdminProductListRow, FieldIssue } from '@sbg/shared/schemas';
import type { BulkActionName, BulkOutcome } from '@/lib/admin/products/hooks';

/** The verb on the button, and how the result reads afterwards. */
export const BULK_LABELS: Readonly<
  Record<BulkActionName, { verb: string; past: string; button: string }>
> = {
  publish: { verb: 'publish', past: 'published', button: 'Publish' },
  unpublish: { verb: 'unpublish', past: 'unpublished', button: 'Unpublish' },
  archive: { verb: 'archive', past: 'archived', button: 'Archive' },
  delete: { verb: 'move to the trash', past: 'moved to the trash', button: 'Move to trash' },
  restore: { verb: 'restore', past: 'restored', button: 'Restore' },
  feature: { verb: 'feature', past: 'featured on the home page', button: 'Feature' },
  unfeature: {
    verb: 'remove from the home page',
    past: 'removed from the home page',
    button: 'Unfeature',
  },
};

const rowState = (row: AdminProductListRow) => ({
  status: row.status,
  deleted: row.deletedAt !== null,
  isFeatured: row.isFeatured,
});

/**
 * Whether at least one selected product can take the action — the buttons for actions nobody in the
 * selection can take are disabled. (Products that cannot are still reported, per product, if the
 * action is run: the API judges each one on its own.)
 */
export function canApplyToSome(
  action: BulkActionName,
  rows: readonly AdminProductListRow[],
): boolean {
  const lifecycle: AdminProductAction = action;
  return rows.some((row) => checkProductAction(lifecycle, rowState(row)).ok);
}

/** Problems carried by a failed result (`details: [{ path, message }]`), if any. */
export function issuesOf(details: unknown): FieldIssue[] {
  if (!Array.isArray(details)) return [];
  return (details as unknown[]).flatMap((item) => {
    if (typeof item !== 'object' || item === null) return [];
    const { path, message } = item as { path?: unknown; message?: unknown };
    return typeof message === 'string'
      ? [{ path: typeof path === 'string' ? path : '', message }]
      : [];
  });
}

/** "“Black Markino” published" for one, "5 stones published" for several. */
export function outcomeSentence(
  outcome: BulkOutcome,
  rowsById: ReadonlyMap<string, AdminProductListRow>,
): string {
  const { past } = BULK_LABELS[outcome.action];
  if (outcome.succeeded === 1) {
    const id = outcome.results.find((result) => result.ok)?.id;
    const name = id ? rowsById.get(id)?.name : undefined;
    if (name) return `“${name}” ${past}`;
  }
  return `${String(outcome.succeeded)} ${outcome.succeeded === 1 ? 'stone' : 'stones'} ${past}`;
}
