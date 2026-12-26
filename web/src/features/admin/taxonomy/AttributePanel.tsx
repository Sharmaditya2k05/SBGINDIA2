import { Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { AdminAttribute, AdminAttributeValue } from '@sbg/shared/schemas';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Panel } from '@/components/ui/PageHeader';
import { StatusPill } from '@/components/ui/StatusPill';
import { errorText } from '@/lib/admin/taxonomy/errors';
import { useReorderValues, useUpdateValue } from '@/lib/admin/taxonomy/hooks';
import { moveValue } from '@/lib/admin/taxonomy/values';
import { useFormatters } from '@/lib/i18n';
import { toastError, toastSuccess } from '@/lib/toast';
import { AddValueForm } from './AddValueForm';
import { DeleteValue } from './DeleteValue';
import { ValueDialog } from './ValueDialog';
import { ValuesTable } from './ValuesTable';
import './taxonomy.css';

export interface AttributePanelProps {
  attribute: AdminAttribute;
  onEdit: () => void;
  onDelete: () => void;
}

/**
 * One attribute: what it is (built-in or custom, one value or several, a shop filter or not, how many
 * products use it) and its values — add one in a row, switch it in or out of the shop, re-order,
 * edit, delete.
 */
export function AttributePanel({ attribute, onEdit, onDelete }: AttributePanelProps) {
  const { formatNumber } = useFormatters();
  const reorder = useReorderValues(attribute.id);
  const update = useUpdateValue();
  const [editing, setEditing] = useState<AdminAttributeValue | null>(null);
  const [deleting, setDeleting] = useState<AdminAttributeValue | null>(null);

  const move = (value: AdminAttributeValue, direction: 'up' | 'down'): void => {
    const items = moveValue(attribute, value.id, direction);
    if (!items) return;
    reorder.mutate(items, {
      onError: (error) => {
        toastError(`${value.label} could not be moved`, errorText(error));
      },
    });
  };

  const toggle = (value: AdminAttributeValue, active: boolean): void => {
    update.mutate(
      { attributeId: attribute.id, valueId: value.id, body: { isActive: active } },
      {
        onSuccess: () => {
          toastSuccess(
            active ? 'Value shown in the shop' : 'Value hidden from the shop',
            `“${value.label}”`,
          );
        },
        onError: (error) => {
          toastError(`“${value.label}” could not be changed`, errorText(error));
        },
      },
    );
  };

  const togglingId = update.isPending ? update.variables.valueId : null;
  const products = attribute.productCount;

  return (
    <div className="tax-attr">
      <section className="tax-attr__head" aria-label={`About ${attribute.name}`}>
        <div className="tax-attr__facts">
          <div className="tax-attr__pills">
            <StatusPill tone={attribute.isSystem ? 'accent' : 'neutral'}>
              {attribute.isSystem ? 'Built-in' : 'Custom'}
            </StatusPill>
            <StatusPill tone="info">
              {attribute.isMulti ? 'Several values per product' : 'One value per product'}
            </StatusPill>
            <StatusPill tone={attribute.isFilterable ? 'success' : 'neutral'}>
              {attribute.isFilterable ? 'Shop filter' : 'Not a filter'}
            </StatusPill>
          </div>
          <p className="tax-muted">
            Key <span className="tax-mono">{attribute.key}</span>
            {' · '}
            {formatNumber(attribute.values.length)}{' '}
            {attribute.values.length === 1 ? 'value' : 'values'}
            {' · '}
            {products > 0
              ? `used by ${formatNumber(products)} ${products === 1 ? 'product' : 'products'}`
              : 'not used yet'}
          </p>
        </div>
        <div className="tax-attr__buttons">
          <Button variant="glass" onClick={onEdit}>
            <Pencil size={16} aria-hidden="true" />
            Edit group
          </Button>
          {attribute.isSystem ? null : (
            <Button variant="outline" className="tax-btn-danger" onClick={onDelete}>
              <Trash2 size={16} aria-hidden="true" />
              Delete group
            </Button>
          )}
        </div>
      </section>

      <Panel
        title="Values"
        headingLevel={2}
        description="In the order the shop lists them. Hide a value to stop it being chosen for new stones. Delete it only when no stone uses it."
      >
        <AddValueForm attribute={attribute} />
        <div className="tax-attr__values">
          {attribute.values.length === 0 ? (
            <EmptyState
              title="No values yet"
              description={`Add the first value of ${attribute.name} above.`}
            />
          ) : (
            <ValuesTable
              attribute={attribute}
              moving={reorder.isPending}
              togglingId={togglingId}
              onMove={move}
              onToggle={toggle}
              onEdit={setEditing}
              onDelete={setDeleting}
            />
          )}
        </div>
      </Panel>

      {editing ? (
        <ValueDialog
          key={editing.id}
          attribute={attribute}
          value={editing}
          onClose={() => {
            setEditing(null);
          }}
        />
      ) : null}
      <DeleteValue
        attribute={attribute}
        value={deleting}
        onClose={() => {
          setDeleting(null);
        }}
      />
    </div>
  );
}
