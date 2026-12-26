import { ChevronDown, ExternalLink } from 'lucide-react';
import { Fragment } from 'react';
import type { AdminProductDetail } from '@sbg/shared/schemas';
import { Button } from '@/components/ui/Button';
import { buttonClasses } from '@/components/ui/button-classes';
import { Menu, MenuItem, MenuSeparator } from '@/components/ui/Menu';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusPill } from '@/components/ui/StatusPill';
import { RelativeTime } from '@/features/admin/dashboard/RelativeTime';
import { PRODUCT_STATUS_LABELS, PRODUCT_STATUS_TONE } from '@/lib/status';
import { targetFromDetail } from '../use-product-commands';
import type { ProductCommand, ProductCommands } from '../use-product-commands';
import type { SectionState } from './section';

export interface EditorHeaderProps {
  product: AdminProductDetail;
  /** The tab's form, when the current tab has one: its Save is the header's Save. */
  section: SectionState | undefined;
  readOnly: boolean;
  busy: boolean;
  commands: ProductCommands;
  /** What stops the product from being published, in numbers. */
  publishProblems: number;
}

const MENU: readonly { command: ProductCommand; label: string; danger?: boolean }[] = [
  { command: 'publish', label: 'Publish' },
  { command: 'unpublish', label: 'Unpublish' },
  { command: 'archive', label: 'Archive' },
  { command: 'restore', label: 'Restore' },
  { command: 'duplicate', label: 'Duplicate' },
  { command: 'delete', label: 'Move to trash', danger: true },
];

/**
 * The top of the editor: where you are, the product's name, its status, a link to the live page,
 * Save (for the tab you are on — each tab saves by itself) and the lifecycle menu.
 */
export function EditorHeader({
  product,
  section,
  readOnly,
  busy,
  commands,
  publishProblems,
}: EditorHeaderProps) {
  const trashed = product.deletedAt !== null;
  const allowed = new Set(product.allowedActions);
  const target = targetFromDetail(product);
  const live = product.status === 'PUBLISHED' && !trashed;

  return (
    <PageHeader
      breadcrumbs={[{ label: 'Stones', to: '/admin/products' }, { label: product.name }]}
      title={product.name}
      description={
        <span className="adm-meta-line">
          {trashed ? (
            <StatusPill tone="danger">In trash</StatusPill>
          ) : (
            <StatusPill tone={PRODUCT_STATUS_TONE[product.status]}>
              {PRODUCT_STATUS_LABELS[product.status]}
            </StatusPill>
          )}
          <span className="adm-sku">{product.sku}</span>
          <span>
            Updated <RelativeTime value={product.updatedAt} />
            {product.updatedBy ? ` by ${product.updatedBy.name}` : ''}
          </span>
        </span>
      }
      actions={
        <>
          {live ? (
            <a
              className={buttonClasses({ variant: 'glass' })}
              href={`/shop/${product.slug}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink size={16} aria-hidden="true" />
              See it on the website
            </a>
          ) : null}
          {section ? (
            <Button
              type="submit"
              form={section.formId}
              loading={section.saving}
              disabled={!section.dirty || busy || readOnly}
            >
              Save
            </Button>
          ) : null}
          <Menu
            trigger={
              <Button variant="glass" aria-label="Stone actions">
                Actions
                <ChevronDown size={16} aria-hidden="true" />
              </Button>
            }
          >
            {MENU.filter((item) => allowed.has(item.command)).map((item) => (
              <Fragment key={item.command}>
                {item.danger ? <MenuSeparator /> : null}
                <MenuItem
                  {...(item.danger ? { tone: 'danger' as const } : {})}
                  disabled={item.command === 'publish' && publishProblems > 0}
                  onSelect={() => {
                    commands.request(item.command, target);
                  }}
                >
                  {item.label}
                  {item.command === 'publish' && publishProblems > 0 ? ' (not ready)' : ''}
                </MenuItem>
              </Fragment>
            ))}
          </Menu>
        </>
      }
    />
  );
}
