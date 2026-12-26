import { CircleAlert, Plus } from 'lucide-react';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import type { AdminAttribute } from '@sbg/shared/schemas';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { errorText } from '@/lib/admin/taxonomy/errors';
import { applyApiErrors } from '@/lib/admin/taxonomy/forms';
import { useCreateValue } from '@/lib/admin/taxonomy/hooks';
import { isColourAttribute } from '@/lib/admin/taxonomy/values';
import { newIdempotencyKey } from '@/lib/api/client';
import { toastSuccess } from '@/lib/toast';
import { ColourInput } from './ColourInput';
import { buildValueCreate, valueDefaults, valueFieldFor, valueResolver } from './value-form';

/** The row has no address field: a clash on the address is told to the person as a message. */
const rowFieldFor = (path: string): string => (path === 'slug' ? '' : valueFieldFor(path));
import type { ValueFormValues } from './value-form';
import './taxonomy.css';

/**
 * The quick way to add a value to an attribute: a label (and, for colours, a swatch) in one row. The
 * address (slug) is made for you; open a value with *Edit* to change anything else.
 */
export function AddValueForm({ attribute }: { attribute: AdminAttribute }) {
  const withSwatch = isColourAttribute(attribute);
  const create = useCreateValue();
  const [idempotencyKey, setIdempotencyKey] = useState(newIdempotencyKey);
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<ValueFormValues>({
    resolver: valueResolver(null, withSwatch),
    defaultValues: valueDefaults(),
    mode: 'onSubmit',
  });
  const { control, register, handleSubmit, setError, setFocus, reset, formState } = form;
  const { errors } = formState;

  const onSubmit = async (values: ValueFormValues): Promise<void> => {
    setFormError(null);
    const { body } = buildValueCreate(values, withSwatch);
    try {
      const created = await create.mutateAsync({
        attributeId: attribute.id,
        body,
        idempotencyKey,
      });
      toastSuccess('Value added', `“${created.label}” in ${attribute.name}`);
      reset(valueDefaults());
      setIdempotencyKey(newIdempotencyKey());
      setFocus('label');
    } catch (error) {
      const {
        form: message,
        hasFieldIssues,
        unplaced,
      } = applyApiErrors(error, setError, rowFieldFor);
      if (!hasFieldIssues) setFormError(unplaced[0] ?? message ?? errorText(error));
    }
  };

  return (
    <form
      className="tax-addvalue"
      noValidate
      aria-label={`Add a value to ${attribute.name}`}
      onSubmit={(event) => {
        void handleSubmit(onSubmit)(event);
      }}
    >
      <div className="tax-addvalue__fields">
        <Field label="New value" required error={errors.label?.message}>
          {(c) => (
            <Input
              {...c}
              autoComplete="off"
              aria-required="true"
              placeholder={withSwatch ? 'e.g. Pink' : 'e.g. Leathered'}
              {...register('label')}
            />
          )}
        </Field>
        {withSwatch ? (
          <Controller
            control={control}
            name="swatch"
            render={({ field }) => (
              <Field label="Swatch colour" optional="optional" error={errors.swatch?.message}>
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
        <div className="tax-addvalue__submit">
          <Button type="submit" variant="outline" loading={create.isPending}>
            <Plus size={18} aria-hidden="true" />
            Add value
          </Button>
        </div>
      </div>
      {formError ? (
        <p className="tax-form-error" role="alert">
          <CircleAlert size={18} aria-hidden="true" />
          <span>{formError}</span>
        </p>
      ) : null}
    </form>
  );
}
