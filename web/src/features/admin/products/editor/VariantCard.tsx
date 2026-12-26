import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react';
import { Controller, useFormContext } from 'react-hook-form';
import { PRICE_UNITS } from '@sbg/shared/constants';
import type { AdminAttribute } from '@sbg/shared/schemas';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import type { SelectOption } from '@/components/ui/Select';
import { AVAILABILITY_OPTIONS, PRICE_UNIT_LABELS } from '../product-labels';
import type { PricingValues } from './variants-values';

const NONE = '__none';

const UNIT_OPTIONS: readonly SelectOption[] = [
  { value: 'inherit', label: 'Same as the product' },
  ...PRICE_UNITS.map((unit) => ({ value: unit, label: PRICE_UNIT_LABELS[unit] })),
];

export interface VariantCardProps {
  index: number;
  count: number;
  /** The values of the "finish" attribute. */
  finishes: AdminAttribute['values'];
  onMove: (direction: -1 | 1) => void;
  onRemove: () => void;
  onMakeDefault: () => void;
}

/**
 * One variant — a finish and thickness that is sold on its own — with its SKU, size, stock and, if
 * it differs from the product, its own price. Leaving the price unit and amount alone makes the
 * variant use the product's price. Reorder with the arrows, mark the default with the radio.
 */
export function VariantCard({
  index,
  count,
  finishes,
  onMove,
  onRemove,
  onMakeDefault,
}: VariantCardProps) {
  const {
    control,
    register,
    watch,
    formState: { errors },
  } = useFormContext<PricingValues>();
  const row = errors.variants?.[index];
  const sku = watch(`variants.${String(index)}.sku` as `variants.${number}.sku`);
  const isDefault = watch(`variants.${String(index)}.isDefault` as `variants.${number}.isDefault`);
  const unit = watch(`variants.${String(index)}.priceUnit` as `variants.${number}.priceUnit`);
  const at = <F extends keyof PricingValues['variants'][number]>(field: F) =>
    `variants.${String(index)}.${field}` as `variants.${number}.${F}`;
  const finishOptions: SelectOption[] = [
    { value: NONE, label: 'No finish' },
    ...finishes.map((entry) => ({
      value: entry.id,
      label: entry.isActive ? entry.label : `${entry.label} (hidden)`,
    })),
  ];

  return (
    <fieldset className="adm-variant" data-default={isDefault || undefined}>
      <legend className="adm-variant__legend">
        Size {index + 1}
        {sku ? <span className="adm-sku"> {sku}</span> : null}
      </legend>
      <div className="adm-variant__bar">
        <label className="adm-radio">
          <input
            type="radio"
            name="default-variant"
            checked={Boolean(isDefault)}
            onChange={onMakeDefault}
            aria-label={`Make size ${String(index + 1)} the main size`}
          />
          <span>Main size</span>
        </label>
        <div className="adm-variant__tools">
          <Button
            variant="ghost"
            size="sm"
            round
            aria-label={`Move size ${String(index + 1)} up`}
            disabled={index === 0}
            onClick={() => {
              onMove(-1);
            }}
          >
            <ArrowUp size={16} aria-hidden="true" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            round
            aria-label={`Move size ${String(index + 1)} down`}
            disabled={index === count - 1}
            onClick={() => {
              onMove(1);
            }}
          >
            <ArrowDown size={16} aria-hidden="true" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            round
            aria-label={`Remove size ${String(index + 1)}`}
            onClick={onRemove}
          >
            <Trash2 size={16} aria-hidden="true" />
          </Button>
        </div>
      </div>

      <div className="adm-grid adm-grid--4">
        <Field label="Item code" required error={row?.sku?.message}>
          {(c) => (
            <Input
              {...c}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              {...register(at('sku'))}
            />
          )}
        </Field>
        <Field label="Finish" error={row?.finishId?.message}>
          {(c) => (
            <Controller
              control={control}
              name={at('finishId')}
              render={({ field }) => (
                <Select
                  {...c}
                  value={field.value === '' ? NONE : field.value}
                  options={finishOptions}
                  onValueChange={(value) => {
                    field.onChange(value === NONE ? '' : value);
                  }}
                />
              )}
            />
          )}
        </Field>
        <Field label="Thickness (mm)" error={row?.thicknessMm?.message}>
          {(c) => (
            <Input {...c} inputMode="numeric" autoComplete="off" {...register(at('thicknessMm'))} />
          )}
        </Field>
        <Field label="Size label" optional="optional" error={row?.sizeLabel?.message}>
          {(c) => (
            <Input
              {...c}
              autoComplete="off"
              placeholder="2400 × 1200 mm"
              {...register(at('sizeLabel'))}
            />
          )}
        </Field>
        <Field label="Length (mm)" optional="optional" error={row?.lengthMm?.message}>
          {(c) => (
            <Input {...c} inputMode="numeric" autoComplete="off" {...register(at('lengthMm'))} />
          )}
        </Field>
        <Field label="Width (mm)" optional="optional" error={row?.widthMm?.message}>
          {(c) => (
            <Input {...c} inputMode="numeric" autoComplete="off" {...register(at('widthMm'))} />
          )}
        </Field>
        <Field label="Availability" error={row?.availability?.message}>
          {(c) => (
            <Controller
              control={control}
              name={at('availability')}
              render={({ field }) => (
                <Select
                  {...c}
                  value={field.value}
                  options={AVAILABILITY_OPTIONS}
                  onValueChange={field.onChange}
                />
              )}
            />
          )}
        </Field>
        <Field label="Stock" optional="not tracked if empty" error={row?.stockQty?.message}>
          {(c) => (
            <Input {...c} inputMode="numeric" autoComplete="off" {...register(at('stockQty'))} />
          )}
        </Field>
        <Field label="Price unit" error={row?.priceUnit?.message}>
          {(c) => (
            <Controller
              control={control}
              name={at('priceUnit')}
              render={({ field }) => (
                <Select
                  {...c}
                  value={field.value}
                  options={UNIT_OPTIONS}
                  onValueChange={field.onChange}
                />
              )}
            />
          )}
        </Field>
        <Field
          label="Price in rupees"
          optional="empty = product price"
          error={row?.price?.message}
          hint={unit === 'ON_REQUEST' ? 'Price on request: no amount is shown.' : undefined}
        >
          {(c) => (
            <div className="adm-money">
              <span className="adm-money__sign" aria-hidden="true">
                ₹
              </span>
              <Input
                {...c}
                className="adm-money__input"
                inputMode="decimal"
                autoComplete="off"
                disabled={unit === 'ON_REQUEST'}
                {...register(at('price'))}
              />
            </div>
          )}
        </Field>
      </div>
    </fieldset>
  );
}
