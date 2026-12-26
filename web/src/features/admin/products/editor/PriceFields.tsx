import { Controller, useFormContext } from 'react-hook-form';
import { UNIT_SUFFIX } from '@sbg/shared/pricing';
import { PRICE_UNITS } from '@sbg/shared/constants';
import type { PriceUnit } from '@sbg/shared/constants';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { PRICE_UNIT_LABELS } from '../product-labels';
import type { PriceValues } from './price-values';

const OPTIONS = PRICE_UNITS.map((unit) => ({ value: unit, label: PRICE_UNIT_LABELS[unit] }));

/**
 * The product's own price: a unit and an amount **in rupees** (paise are allowed: `185.50`). A product
 * "on request" shows no price; customers are invited to ask. Variants below can override both. Works
 * inside any form that has `priceUnit` and `basePrice` fields.
 */
export function PriceFields() {
  const {
    control,
    register,
    watch,
    formState: { errors },
  } = useFormContext<PriceValues>();
  const unit: PriceUnit = watch('priceUnit');
  const onRequest = unit === 'ON_REQUEST';
  return (
    <div className="adm-grid">
      <Field label="Price unit" required error={errors.priceUnit?.message}>
        {(control_) => (
          <Controller
            control={control}
            name="priceUnit"
            render={({ field }) => (
              <Select
                {...control_}
                value={field.value}
                options={OPTIONS}
                onValueChange={field.onChange}
              />
            )}
          />
        )}
      </Field>
      <Field
        label="Price in rupees"
        required={!onRequest}
        error={errors.basePrice?.message}
        hint={
          onRequest
            ? 'No price is shown; customers are invited to ask for a quote.'
            : `For example 185 or 185.50 — shown as ₹185 ${UNIT_SUFFIX[unit]}.`
        }
      >
        {(control_) => (
          <div className="adm-money">
            <span className="adm-money__sign" aria-hidden="true">
              ₹
            </span>
            <Input
              {...control_}
              className="adm-money__input"
              inputMode="decimal"
              autoComplete="off"
              disabled={onRequest}
              placeholder={onRequest ? '—' : '0'}
              {...register('basePrice')}
            />
          </div>
        )}
      </Field>
    </div>
  );
}
