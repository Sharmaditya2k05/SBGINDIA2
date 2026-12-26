import { Pencil, Trash2 } from 'lucide-react';
import type { AdminAttribute, AdminAttributeValue } from '@sbg/shared/schemas';
import { Button } from '@/components/ui/Button';
import { Switch } from '@/components/ui/Switch';
import { Table } from '@/components/ui/Table';
import { isColourAttribute, sortedValues, valueInUse } from '@/lib/admin/taxonomy/values';
import { useFormatters } from '@/lib/i18n';
import { MoveButtons } from './ui/MoveButtons';
import './taxonomy.css';

export interface ValuesTableProps {
  attribute: AdminAttribute;
  /** A move is on its way to the server: the move buttons wait. */
  moving: boolean;
  /** The value whose visibility switch is being saved. */
  togglingId: string | null;
  onMove: (value: AdminAttributeValue, direction: 'up' | 'down') => void;
  onToggle: (value: AdminAttributeValue, active: boolean) => void;
  onEdit: (value: AdminAttributeValue) => void;
  onDelete: (value: AdminAttributeValue) => void;
}

function Usage({ value }: { value: AdminAttributeValue }) {
  const { formatNumber } = useFormatters();
  if (!valueInUse(value)) return <span className="tax-muted">Not used yet</span>;
  const { products, variants } = value.usage;
  return (
    <>
      {products > 0 ? (
        <span className="tax-usage">
          {formatNumber(products)} {products === 1 ? 'product' : 'products'}
        </span>
      ) : null}
      {variants > 0 ? (
        <span className="tax-usage tax-muted">
          {formatNumber(variants)} {variants === 1 ? 'variant' : 'variants'}
        </span>
      ) : null}
    </>
  );
}

/**
 * One attribute's values in shop order: swatch (colours), names and address, where each is used,
 * a switch for whether the shop shows it, and edit / delete. The arrows re-order.
 */
export function ValuesTable({
  attribute,
  moving,
  togglingId,
  onMove,
  onToggle,
  onEdit,
  onDelete,
}: ValuesTableProps) {
  const values = sortedValues(attribute);
  const colours = isColourAttribute(attribute);
  return (
    <Table label={`Values of ${attribute.name}`} className="tax-vtable">
      <thead>
        <tr>
          <th scope="col" className="tax-vtable__move">
            Order
          </th>
          {colours ? (
            <th scope="col" className="tax-vtable__swatch">
              Colour
            </th>
          ) : null}
          <th scope="col">Value</th>
          <th scope="col">Used by</th>
          <th scope="col">In the shop</th>
          <th scope="col" className="tax-vtable__actions">
            <span className="sr-only">Actions</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {values.map((value, index) => (
          <tr key={value.id} data-hidden={!value.isActive || undefined}>
            <td className="tax-vtable__move">
              <MoveButtons
                label={value.label}
                canMoveUp={index > 0}
                canMoveDown={index < values.length - 1}
                busy={moving}
                onMove={(direction) => {
                  onMove(value, direction);
                }}
              />
            </td>
            {colours ? (
              <td className="tax-vtable__swatch">
                {value.swatchHex ? (
                  <>
                    <span
                      className="tax-swatch"
                      style={{ backgroundColor: value.swatchHex }}
                      aria-hidden="true"
                    />
                    <span className="tax-mono tax-muted">{value.swatchHex}</span>
                  </>
                ) : (
                  <span className="tax-muted">No swatch</span>
                )}
              </td>
            ) : null}
            <th scope="row" className="tax-vtable__name">
              <span className="tax-cname__title">{value.label}</span>
              <span className="tax-sub tax-mono">{value.slug}</span>
            </th>
            <td>
              <Usage value={value} />
            </td>
            <td>
              <span className="tax-visible">
                <Switch
                  aria-label={`Show ${value.label} in the shop`}
                  checked={value.isActive}
                  disabled={togglingId === value.id}
                  onCheckedChange={(next) => {
                    onToggle(value, next);
                  }}
                />
                <span className="tax-muted">{value.isActive ? 'Shown' : 'Hidden'}</span>
              </span>
            </td>
            <td className="tax-vtable__actions">
              <div className="tax-row-actions">
                <Button
                  variant="glass"
                  size="sm"
                  aria-label={`Edit ${value.label}`}
                  onClick={() => {
                    onEdit(value);
                  }}
                >
                  <Pencil size={16} aria-hidden="true" />
                  Edit
                </Button>
                <Button
                  variant="icon"
                  size="sm"
                  aria-label={`Delete ${value.label}`}
                  onClick={() => {
                    onDelete(value);
                  }}
                >
                  <Trash2 size={18} aria-hidden="true" />
                </Button>
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
