import { useId } from 'react';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/PageHeader';
import { StatusPill } from '@/components/ui/StatusPill';
import { useFormatters } from '@/lib/i18n';
import { PRODUCT_STATUS_LABELS, PRODUCT_STATUS_TONE } from '@/lib/status';
import { targetFromDetail } from '../use-product-commands';
import type { ProductCommand, ProductCommands } from '../use-product-commands';
import { buildChecklist } from './readiness';
import { ReadinessChecklist } from './ReadinessChecklist';
import type { EditorContext, SectionId } from './section';

export interface StatusTabProps {
  ctx: EditorContext;
  commands: ProductCommands;
  /** Some tab has edits that are not saved yet. */
  unsaved: boolean;
  onFix: (tab: SectionId) => void;
}

interface Action {
  command: ProductCommand;
  label: string;
  hint: string;
  danger?: boolean;
}

const ACTIONS: readonly Action[] = [
  {
    command: 'unpublish',
    label: 'Unpublish',
    hint: 'Takes it out of the shop. It stays as a draft you can publish again.',
  },
  {
    command: 'archive',
    label: 'Archive',
    hint: 'Hides it from the shop and the usual product list. You can restore it later, as a draft.',
  },
  {
    command: 'restore',
    label: 'Restore',
    hint: 'Brings it back as a draft — publishing is a separate step.',
  },
  {
    command: 'duplicate',
    label: 'Duplicate',
    hint: 'Makes a draft copy with the same content, price, sizes, photos and facts (not the discounts or stock).',
  },
  {
    command: 'delete',
    label: 'Move to trash',
    hint: 'Removes it from the shop at once. You can undo it for a few minutes, and restore it from the trash at any time.',
    danger: true,
  },
];

/**
 * Status: where the product stands, what it still needs before it can be published (the API's own
 * readiness checks as a checklist, shown *before* anything is clicked), and the lifecycle actions —
 * publish, unpublish, archive, restore, duplicate, trash — each with what it does.
 */
export function StatusTab({ ctx, commands, unsaved, onFix }: StatusTabProps) {
  const { product } = ctx;
  const { formatDate } = useFormatters();
  const helpId = useId();
  const allowed = new Set(product.allowedActions);
  const trashed = product.deletedAt !== null;
  const items = buildChecklist(product.publishIssues);
  const problems = items.filter((item) => !item.ok).length;
  const target = targetFromDetail(product);
  const canPublish = allowed.has('publish');

  return (
    <div className="adm-stack">
      <Panel title="Status">
        <div className="adm-status">
          {trashed ? (
            <StatusPill tone="danger">In trash</StatusPill>
          ) : (
            <StatusPill tone={PRODUCT_STATUS_TONE[product.status]}>
              {PRODUCT_STATUS_LABELS[product.status]}
            </StatusPill>
          )}
          <p>
            {trashed
              ? 'In the trash: not in the shop and not editable. Restore it to work on it again.'
              : product.status === 'PUBLISHED'
                ? `Live in the shop${product.publishedAt ? ` since ${formatDate(product.publishedAt, { dateStyle: 'medium' })}` : ''}.`
                : product.status === 'ARCHIVED'
                  ? 'Archived: hidden from the shop and from the usual product list.'
                  : 'A draft: not visible in the shop until it is published.'}
          </p>
        </div>
      </Panel>

      {trashed || product.status === 'ARCHIVED' ? null : (
        <Panel
          title={product.status === 'PUBLISHED' ? 'Publishing checks' : 'Ready to publish?'}
          description={
            problems === 0
              ? 'Everything the shop needs is there.'
              : `${String(problems)} ${problems === 1 ? 'thing needs' : 'things need'} attention before this can be published.`
          }
          actions={
            canPublish ? (
              <Button
                disabled={problems > 0 || unsaved || commands.busy}
                aria-describedby={helpId}
                onClick={() => {
                  commands.request('publish', target);
                }}
              >
                Publish
              </Button>
            ) : undefined
          }
        >
          <ReadinessChecklist items={items} onFix={onFix} />
          {canPublish ? (
            <p id={helpId} className="field-group__hint">
              {unsaved
                ? 'Save your changes first — publishing uses what is saved, not what is on screen.'
                : problems > 0
                  ? 'Publish becomes available when every item above is done.'
                  : 'Publishing makes the product visible to customers straight away.'}
            </p>
          ) : null}
        </Panel>
      )}

      <Panel title="More actions">
        <ul className="adm-actions-list">
          {ACTIONS.filter((action) => allowed.has(action.command)).map((action) => (
            <li key={action.command}>
              <div>
                <p className="adm-actions-list__label">{action.label}</p>
                <p className="adm-muted">{action.hint}</p>
              </div>
              <Button
                variant="glass"
                {...(action.danger ? { className: 'btn--danger' } : {})}
                disabled={commands.busy}
                onClick={() => {
                  commands.request(action.command, target);
                }}
              >
                {action.label}
              </Button>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
