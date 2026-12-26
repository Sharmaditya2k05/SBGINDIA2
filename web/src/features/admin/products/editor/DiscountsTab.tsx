import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { UNIT_SUFFIX } from '@sbg/shared/pricing';
import type { AdminDiscount } from '@sbg/shared/schemas';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Panel } from '@/components/ui/PageHeader';
import { StatusPill } from '@/components/ui/StatusPill';
import type { PillTone } from '@/components/ui/StatusPill';
import { Switch } from '@/components/ui/Switch';
import { Table } from '@/components/ui/Table';
import { errorText } from '@/lib/admin/products/errors';
import { formatPercentInput } from '@/lib/admin/products/money';
import { useFormatters } from '@/lib/i18n';
import { toastError, toastSuccess } from '@/lib/toast';
import { quoted } from '../product-labels';
import { discountWindow } from './discount-values';
import type { DiscountWindow } from './discount-values';
import { DiscountDialog } from './DiscountDialog';
import type { EditorContext } from './section';
import { useDiscountMutations } from './use-discounts';

const WINDOW_LABEL: Record<DiscountWindow, { label: string; tone: PillTone }> = {
  live: { label: 'Live now', tone: 'success' },
  scheduled: { label: 'Scheduled', tone: 'info' },
  ended: { label: 'Ended', tone: 'neutral' },
  off: { label: 'Switched off', tone: 'warn' },
};

export interface DiscountsTabProps {
  ctx: EditorContext;
}

/**
 * Discounts: every discount of the product (also ended and switched-off ones), each with the price
 * it gives. Add or edit in a dialog that shows the resulting price as you type; the switch turns one
 * on or off at once; deleting asks first. Unlike the other tabs there is no Save: each change is its
 * own request, because discounts have a life of their own and never touch the product's version.
 */
export function DiscountsTab({ ctx }: DiscountsTabProps) {
  const { product, readOnly } = ctx;
  const { formatMoney, formatDate } = useFormatters();
  const { update, remove } = useDiscountMutations(product.id);
  const [editing, setEditing] = useState<AdminDiscount | 'new' | null>(null);
  const [deleting, setDeleting] = useState<AdminDiscount | null>(null);

  const describe = (discount: AdminDiscount): string =>
    discount.type === 'PERCENTAGE'
      ? `${formatPercentInput(discount.value)}% off`
      : `${formatMoney(discount.value)} off`;

  const toggle = (discount: AdminDiscount, isActive: boolean): void => {
    update.mutate(
      { id: discount.id, body: { isActive } },
      {
        onSuccess: () => {
          toastSuccess(
            isActive ? 'Discount switched on' : 'Discount switched off',
            quoted(product.name),
          );
        },
        onError: (error) => {
          toastError('Could not change the discount', errorText(error));
        },
      },
    );
  };

  return (
    <>
      <Panel
        title="Discounts"
        description="Take some money off a stone: a percentage or a fixed amount, for all dates or only some. If two discounts overlap, customers get the better one."
        actions={
          <Button
            variant="glass"
            size="sm"
            disabled={readOnly}
            onClick={() => {
              setEditing('new');
            }}
          >
            <Plus size={16} aria-hidden="true" />
            Add discount
          </Button>
        }
        flush={product.discounts.length > 0}
      >
        {product.discounts.length === 0 ? (
          <p className="adm-muted">
            No discounts.{' '}
            {product.priceUnit === 'ON_REQUEST'
              ? 'This product is priced on request, so a discount would have no effect yet.'
              : 'Add one to show a lower price with the original struck through.'}
          </p>
        ) : (
          <Table label="Discounts" className="adm-dtable">
            <thead>
              <tr>
                <th scope="col">Discount</th>
                <th scope="col">When</th>
                <th scope="col" className="table__num">
                  Price it gives
                </th>
                <th scope="col">Status</th>
                <th scope="col">On</th>
                <th scope="col">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {product.discounts.map((discount) => {
                const state = WINDOW_LABEL[discountWindow(discount)];
                const { preview } = discount;
                return (
                  <tr key={discount.id}>
                    <th scope="row">
                      {describe(discount)}
                      {discount.label ? <span className="adm-sku">{discount.label}</span> : null}
                    </th>
                    <td className="adm-nowrap">
                      {discount.startsAt || discount.endsAt ? (
                        <>
                          {discount.startsAt
                            ? `From ${formatDate(discount.startsAt, { dateStyle: 'medium', timeStyle: 'short' })}`
                            : 'From now'}
                          <span className="adm-sku">
                            {discount.endsAt
                              ? `Until ${formatDate(discount.endsAt, { dateStyle: 'medium', timeStyle: 'short' })}`
                              : 'No end'}
                          </span>
                        </>
                      ) : (
                        'Always'
                      )}
                    </td>
                    <td className="table__num adm-nowrap">
                      {preview.finalMinor === null || preview.baseMinor === null ? (
                        <span className="adm-muted">On request</span>
                      ) : (
                        <>
                          {formatMoney(preview.finalMinor)} {UNIT_SUFFIX[product.priceUnit]}
                          <span className="adm-sku">
                            was {formatMoney(preview.baseMinor)}
                            {discount.type === 'FLAT' && preview.percentOff > 0
                              ? ` · ${String(preview.percentOff)}% off`
                              : ''}
                          </span>
                        </>
                      )}
                    </td>
                    <td>
                      <StatusPill tone={state.tone}>{state.label}</StatusPill>
                    </td>
                    <td>
                      <Switch
                        checked={discount.isActive}
                        disabled={readOnly || update.isPending}
                        aria-label={`Discount ${describe(discount)}`}
                        onCheckedChange={(checked) => {
                          toggle(discount, checked);
                        }}
                      />
                    </td>
                    <td className="adm-dtable__actions">
                      <Button
                        variant="ghost"
                        size="sm"
                        round
                        disabled={readOnly}
                        aria-label={`Edit discount ${describe(discount)}`}
                        onClick={() => {
                          setEditing(discount);
                        }}
                      >
                        <Pencil size={16} aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        round
                        disabled={readOnly}
                        aria-label={`Delete discount ${describe(discount)}`}
                        onClick={() => {
                          setDeleting(discount);
                        }}
                      >
                        <Trash2 size={16} aria-hidden="true" />
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </Panel>

      <DiscountDialog
        open={editing !== null}
        discount={editing === 'new' || editing === null ? undefined : editing}
        product={product}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
      />

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        tone="danger"
        title={deleting ? `Delete the ${describe(deleting)} discount?` : ''}
        description="Customers see the normal price again straight away. This cannot be undone — to pause it instead, switch it off."
        confirmLabel="Delete discount"
        onConfirm={async () => {
          if (!deleting) return;
          await remove.mutateAsync(deleting.id);
          toastSuccess('Discount deleted', quoted(product.name));
        }}
      />
    </>
  );
}
