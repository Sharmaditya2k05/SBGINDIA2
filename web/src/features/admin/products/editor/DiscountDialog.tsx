import { useId } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { DISCOUNT_TYPES } from '@sbg/shared/constants';
import { UNIT_SUFFIX } from '@sbg/shared/pricing';
import { adminDiscountCreateSchema } from '@sbg/shared/schemas';
import type { AdminDiscount, AdminProductDetail } from '@sbg/shared/schemas';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { SwitchField } from '@/components/ui/Switch';
import { errorText } from '@/lib/admin/products/errors';
import { formatPercentInput } from '@/lib/admin/products/money';
import { useFormatters } from '@/lib/i18n';
import { toastSuccess } from '@/lib/toast';
import { quoted } from '../product-labels';
import {
  EMPTY_DISCOUNT,
  buildDiscount,
  discountPatch,
  discountWindow,
  previewDiscount,
  toCreateInput,
  toDiscountValues,
} from './discount-values';
import type { DiscountDraft, DiscountFormValues, DiscountPayload } from './discount-values';
import { FormAlert } from './FormAlert';
import { applyApiErrors, payloadResolver } from './payload-resolver';
import { useDiscountMutations } from './use-discounts';

const resolver = payloadResolver<DiscountFormValues>({
  build: (values) => buildDiscount(values),
  schema: adminDiscountCreateSchema,
});

const TYPE_OPTIONS = DISCOUNT_TYPES.map((type) => ({
  value: type,
  label: type === 'PERCENTAGE' ? 'A percentage off' : 'A fixed amount off (₹)',
}));

/**
 * "12.5%" for a percentage exactly as it was typed. The shared helper rounds to whole percent (it
 * feeds the shop's badges), which would read "13% off" under a typed 12.5 — so only a fixed amount,
 * which has no typed percentage, shows the rounded figure.
 */
const offText = (payload: Pick<DiscountDraft, 'type' | 'value'>, rounded: number): string =>
  payload.type === 'PERCENTAGE' && payload.value !== undefined
    ? `${formatPercentInput(payload.value)}%`
    : `${String(rounded)}%`;

export interface DiscountDialogProps {
  product: AdminProductDetail;
  /** Present: edit it. Absent: a new discount. */
  discount?: AdminDiscount | undefined;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** The form dialog body; mounted only while open so every opening starts from the discount (or empty). */
function DiscountForm({ product, discount, onOpenChange }: Omit<DiscountDialogProps, 'open'>) {
  const formId = useId();
  const { formatMoney, formatDate } = useFormatters();
  const { create, update } = useDiscountMutations(product.id);
  const saved = discount ? toDiscountValues(discount) : EMPTY_DISCOUNT;
  const form = useForm<DiscountFormValues>({ resolver, defaultValues: saved, mode: 'onTouched' });
  const {
    control,
    register,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = form;
  const values = useWatch({ control }) as DiscountFormValues;
  const { payload } = buildDiscount(values);
  const preview = previewDiscount(product, payload);
  const timing = discountWindow({
    isActive: payload.isActive,
    startsAt: payload.startsAt,
    endsAt: payload.endsAt,
  });

  const submit = form.handleSubmit(async (entered) => {
    clearErrors('root');
    const built = buildDiscount(entered).payload as DiscountPayload;
    try {
      if (discount) {
        const patch = discountPatch(entered, saved);
        if (Object.keys(patch).length > 0) {
          await update.mutateAsync({ id: discount.id, body: patch });
        }
        toastSuccess('Discount saved', quoted(product.name));
      } else {
        await create.mutateAsync(toCreateInput(built));
        toastSuccess('Discount added', quoted(product.name));
      }
      onOpenChange(false);
    } catch (error) {
      const { form: message, hasFieldIssues } = applyApiErrors(error, setError);
      if (!hasFieldIssues) {
        setError('root.server', { type: 'server', message: message ?? errorText(error) });
      }
    }
  });

  return (
    <Modal
      open
      onOpenChange={onOpenChange}
      size="lg"
      title={discount ? 'Edit discount' : 'Add a discount'}
      description={`For ${product.name}. The best valid discount wins on the shop, straight away.`}
      footer={
        <>
          <Button
            variant="glass"
            onClick={() => {
              onOpenChange(false);
            }}
          >
            Cancel
          </Button>
          <Button type="submit" form={formId} loading={isSubmitting}>
            {discount ? 'Save discount' : 'Add discount'}
          </Button>
        </>
      }
    >
      <form id={formId} noValidate className="adm-form" onSubmit={(event) => void submit(event)}>
        <FormAlert message={errors.root?.['server']?.message} />
        <div className="adm-grid">
          <Field label="Type" required error={errors.type?.message}>
            {(c) => (
              <Controller
                control={control}
                name="type"
                render={({ field }) => (
                  <Select
                    {...c}
                    value={field.value}
                    options={TYPE_OPTIONS}
                    onValueChange={field.onChange}
                  />
                )}
              />
            )}
          </Field>
          <Field
            label={values.type === 'PERCENTAGE' ? 'Percent off' : 'Amount off in rupees'}
            required
            error={errors.value?.message}
            hint={
              values.type === 'PERCENTAGE'
                ? 'Between 1 and 100, decimals allowed: 10 or 12.5.'
                : 'Off the unit price, and less than the lowest price it applies to.'
            }
          >
            {(c) => (
              <div className="adm-money">
                <span className="adm-money__sign" aria-hidden="true">
                  {values.type === 'PERCENTAGE' ? '%' : '₹'}
                </span>
                <Input
                  {...c}
                  className="adm-money__input"
                  inputMode="decimal"
                  autoComplete="off"
                  {...register('value')}
                />
              </div>
            )}
          </Field>
          <Field
            label="Label"
            optional="optional"
            error={errors.label?.message}
            hint="Shown with the price, like “Festive offer”. Up to 60 characters."
            className="adm-grid__wide"
          >
            {(c) => <Input {...c} autoComplete="off" {...register('label')} />}
          </Field>
          <Field label="Starts" optional="empty = straight away" error={errors.startsAt?.message}>
            {(c) => <Input {...c} type="datetime-local" {...register('startsAt')} />}
          </Field>
          <Field label="Ends" optional="empty = no end" error={errors.endsAt?.message}>
            {(c) => <Input {...c} type="datetime-local" {...register('endsAt')} />}
          </Field>
        </div>
        <Controller
          control={control}
          name="isActive"
          render={({ field }) => (
            <SwitchField
              label="Switched on"
              checked={field.value}
              onCheckedChange={field.onChange}
            />
          )}
        />

        <div className="adm-preview-box" role="status" aria-label="Price preview">
          {preview ? (
            <p>
              <strong>Preview:</strong> {formatMoney(preview.baseMinor)}{' '}
              <span aria-hidden="true">→</span>
              <span className="sr-only"> becomes </span>{' '}
              <strong>{formatMoney(preview.finalMinor)}</strong> {UNIT_SUFFIX[product.priceUnit]}
              {preview.percentOff > 0 ? ` (${offText(payload, preview.percentOff)} off)` : ''}
            </p>
          ) : (
            <p className="adm-muted">
              {product.priceUnit === 'ON_REQUEST'
                ? 'This product is priced on request, so there is no price to show a discount on.'
                : 'Enter the amount to see the price it gives.'}
            </p>
          )}
          <p className="adm-muted">
            {timing === 'live'
              ? 'It would be live right now.'
              : timing === 'off'
                ? 'It is switched off, so it will not apply.'
                : timing === 'scheduled' && payload.startsAt
                  ? `It starts on ${formatDate(payload.startsAt, { dateStyle: 'medium', timeStyle: 'short' })}.`
                  : payload.endsAt
                    ? `It ended on ${formatDate(payload.endsAt, { dateStyle: 'medium', timeStyle: 'short' })}.`
                    : 'It is not running at the moment.'}
          </p>
        </div>
      </form>
    </Modal>
  );
}

/** Add or edit a discount, with the resulting price shown as you type. Renders nothing while closed. */
export function DiscountDialog({ open, ...rest }: DiscountDialogProps) {
  return open ? <DiscountForm {...rest} /> : null;
}
