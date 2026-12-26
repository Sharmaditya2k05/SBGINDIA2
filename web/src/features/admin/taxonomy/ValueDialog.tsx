import { CircleAlert } from 'lucide-react';
import { useId, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import type { AdminAttribute, AdminAttributeValue } from '@sbg/shared/schemas';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { SwitchField } from '@/components/ui/Switch';
import { errorText } from '@/lib/admin/taxonomy/errors';
import { applyApiErrors } from '@/lib/admin/taxonomy/forms';
import { useUpdateValue } from '@/lib/admin/taxonomy/hooks';
import { isColourAttribute } from '@/lib/admin/taxonomy/values';
import { toastSuccess } from '@/lib/toast';
import { ColourInput } from './ColourInput';
import {
  buildValuePatch,
  isEmptyValuePatch,
  valueDefaults,
  valueFieldFor,
  valueResolver,
} from './value-form';
import type { ValueFormValues } from './value-form';
import { FormModal } from './ui/FormModal';
import './taxonomy.css';

export interface ValueDialogProps {
  attribute: AdminAttribute;
  value: AdminAttributeValue;
  onClose: () => void;
}

/** Edit one value: its names, address, swatch (colours) and whether the shop shows it. */
export function ValueDialog({ attribute, value, onClose }: ValueDialogProps) {
  const formId = useId();
  const withSwatch = isColourAttribute(attribute);
  const update = useUpdateValue();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<ValueFormValues>({
    resolver: valueResolver(value, withSwatch),
    defaultValues: valueDefaults(value),
    mode: 'onTouched',
  });
  const { control, register, handleSubmit, setError, formState } = form;
  const { errors, isDirty } = formState;

  const onSubmit = async (values: ValueFormValues): Promise<void> => {
    setFormError(null);
    const { patch } = buildValuePatch(values, value, withSwatch);
    if (isEmptyValuePatch(patch)) {
      onClose();
      return;
    }
    try {
      const saved = await update.mutateAsync({
        attributeId: attribute.id,
        valueId: value.id,
        body: patch,
      });
      toastSuccess('Value saved', `“${saved.label}” in ${attribute.name}`);
      onClose();
    } catch (error) {
      const {
        form: message,
        hasFieldIssues,
        unplaced,
      } = applyApiErrors(error, setError, valueFieldFor);
      if (!hasFieldIssues) setFormError(unplaced[0] ?? message ?? errorText(error));
    }
  };

  return (
    <FormModal
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={`Edit “${value.label}”`}
      description={`A value of ${attribute.name}. Changes show in the shop straight away.`}
      formId={formId}
      dirty={isDirty}
      busy={update.isPending}
      submitLabel="Save changes"
    >
      <form
        id={formId}
        className="tax-form"
        noValidate
        onSubmit={(event) => {
          void handleSubmit(onSubmit)(event);
        }}
      >
        {formError ? (
          <p className="tax-form-error" role="alert">
            <CircleAlert size={18} aria-hidden="true" />
            <span>{formError}</span>
          </p>
        ) : null}
        <Field label="Name" required error={errors.label?.message}>
          {(c) => <Input {...c} autoComplete="off" aria-required="true" {...register('label')} />}
        </Field>
        <Field
          label="Web address"
          error={errors.slug?.message}
          hint="Used in filter links. Changing it changes links that were already shared."
        >
          {(c) => <Input {...c} spellCheck={false} autoComplete="off" {...register('slug')} />}
        </Field>
        {withSwatch ? (
          <Controller
            control={control}
            name="swatch"
            render={({ field }) => (
              <Field
                label="Swatch colour"
                optional="optional"
                error={errors.swatch?.message}
                hint="Shown next to the name in the shop’s colour filter. Use #RRGGBB, like #8A8D92."
              >
                {(c) => (
                  <ColourInput
                    {...c}
                    name={field.name}
                    inputRef={field.ref}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                  />
                )}
              </Field>
            )}
          />
        ) : null}
        <div>
          <Controller
            control={control}
            name="isActive"
            render={({ field }) => (
              <SwitchField
                label="Shown in the shop"
                checked={field.value}
                onCheckedChange={field.onChange}
                aria-describedby={`${formId}-shown`}
              />
            )}
          />
          <p id={`${formId}-shown`} className="tax-form__switch-hint">
            A hidden value cannot be chosen for new products and leaves the shop’s filters; products
            that already have it keep it.
          </p>
        </div>
      </form>
    </FormModal>
  );
}
