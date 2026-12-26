import type { AdminProductListRow } from '@sbg/shared/schemas';
import { AppLink } from '@/components/ui/AppLink';
import { Button } from '@/components/ui/Button';
import { List } from '@/components/ui/List';
import { Modal } from '@/components/ui/Modal';
import type { BulkOutcome } from '@/lib/admin/products/hooks';
import { BULK_LABELS, issuesOf } from './bulk';

export interface BulkResultModalProps {
  outcome: BulkOutcome | null;
  rowsById: ReadonlyMap<string, AdminProductListRow>;
  onClose: () => void;
  /** Present for a bulk delete that deleted something: take the deletions back. */
  onUndo?: (() => void) | undefined;
}

/**
 * What a bulk action did when it did not do everything: how many worked, and — product by product
 * — which did not and why (the API's own words, with the checklist for a publish that was refused).
 * Nothing is dropped silently; the products that failed stay ticked so the action can be retried
 * after fixing them.
 */
export function BulkResultModal({ outcome, rowsById, onClose, onUndo }: BulkResultModalProps) {
  const failures = outcome?.results.filter((result) => !result.ok) ?? [];
  const labels = outcome ? BULK_LABELS[outcome.action] : null;
  return (
    <Modal
      open={outcome !== null && failures.length > 0}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={labels ? `Some stones could not be ${labels.past}` : 'Result'}
      description={
        outcome
          ? `${String(outcome.succeeded)} ${labels?.past ?? 'done'}, ${String(outcome.failed)} did not change.`
          : undefined
      }
      size="lg"
      footer={
        <>
          {onUndo ? (
            <Button variant="glass" onClick={onUndo}>
              Undo the {outcome?.succeeded} that moved to the trash
            </Button>
          ) : null}
          <Button onClick={onClose}>Done</Button>
        </>
      }
    >
      <List className="adm-failures">
        {failures.map((failure) => {
          const row = rowsById.get(failure.id);
          const issues = issuesOf(failure.error?.details);
          return (
            <li key={failure.id} className="adm-failure">
              <p className="adm-failure__name">
                <strong>{row?.name ?? 'A stone'}</strong>
                {row ? <span className="adm-sku">{row.sku}</span> : null}
              </p>
              <p className="adm-failure__message">
                {failure.error?.message ?? 'It did not change.'}
              </p>
              {issues.length > 0 ? (
                <ul className="adm-failure__issues">
                  {issues.map((issue, index) => (
                    <li key={`${issue.path}-${String(index)}`}>{issue.message}</li>
                  ))}
                </ul>
              ) : null}
              {row ? (
                <AppLink
                  to={`/admin/products/${row.id}${issues.length > 0 ? '?tab=status' : ''}`}
                  className="adm-link"
                  onClick={onClose}
                >
                  Open {row.name}
                </AppLink>
              ) : null}
            </li>
          );
        })}
      </List>
    </Modal>
  );
}
