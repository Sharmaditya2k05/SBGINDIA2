import { CircleAlert } from 'lucide-react';
import { useId, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import type { AdminAttribute } from '@sbg/shared/schemas';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { SwitchField } from '@/components/ui/Switch';
import { errorText } from '@/lib/admin/taxonomy/errors';
import { applyApiErrors } from '@/lib/admin/taxonomy/forms';
import { useCreateAttribute, useUpdateAttribute } from '@/lib/admin/taxonomy/hooks';
import { newIdempotencyKey } from '@/lib/api/client';
import { toastSuccess } from '@/lib/toast';
import {
  attributeDefaults,
  attributeResolver,
  buildAttributeCreate,
  buildAttributePatch,
  isEmptyAttributePatch,
} from './attribute-form';
import type { AttributeFormValues } from './attribute-form';
import { FormModal } from './ui/FormModal';
import './taxonomy.css';

export interface AttributeDialogProps {
  /** `null` = a new (custom) attribute. */
  attribute: AdminAttribute | null;
  /** Called with the saved attribute (a new one is then the one to show). */
  onClose: (saved?: AdminAttribute) => void;
}

/**
 * Add a custom attribute, or edit one. The four built-in attributes (colour family, finish, origin,
 * application) can be renamed and switched in or out of the shop's filters, but their key and whether
 * a product takes one value or several are fixed.
 */
export function AttributeDialog({ attribute, onClose }: AttributeDialogProps) {
  const formId = useId();
  const [idempotencyKey] = useState(newIdempotencyKey);
  const create = useCreateAttribute();
  const update = useUpdateAttribute();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<AttributeFormValues>({
    resolver: attributeResolver(attribute),
    defaultValues: attributeDefaults(attribute),
    mode: 'onTouched',
  });
  const { control, register, handleSubmit, setError, formState } = form;
  const { errors, isDirty } = formState;
  const editing = attribute !== null;
  const builtIn = editing && attribute.isSystem;

  const onSubmit = async (values: AttributeFormValues): Promise<void> => {
    setFormError(null);
    try {
      if (attribute === null) {
        const created = await create.mutateAsync({
          body: buildAttributeCreate(values),
          idempotencyKey,
        });
        toastSuccess('Group added', `“${created.name}”`);
        onClose(created);
        return;
      }
      const patch = buildAttributePatch(values, attribute);
      if (isEmptyAttributePatch(patch)) {
        onClose();
        return;
      }
      const saved = await update.mutateAsync({ id: attribute.id, body: patch });
      toastSuccess('Group saved', `“${saved.name}”`);
      onClose(saved);
    } catch (error) {
      const { form: message, hasFieldIssues, unplaced } = applyApiErrors(error, setError);
      if (!hasFieldIssues) setFormError(unplaced[0] ?? message ?? errorText(error));
    }
  };

  return (
    <FormModal
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={editing ? `Edit “${attribute.name}”` : 'Add a group'}
      description={
        editing
          ? builtIn
            ? 'A built-in group: its short name and its one-or-many choice cannot be changed.'
            : 'Changes show in the shop straight away.'
          : 'An extra way to describe stones, such as “Grain pattern”. Add its values afterwards.'
      }
      formId={formId}
      dirty={isDirty}
      busy={create.isPending || update.isPending}
      submitLabel={editing ? 'Save changes' : 'Add group'}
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
        <Field label="Name" required error={errors.name?.message}>
          {(c) => <Input {...c} autoComplete="off" aria-required="true" {...register('name')} />}
        </Field>
        <Field
          label="Short name"
          error={errors.key?.message}
          hint={
            builtIn
              ? 'Built-in groups keep their short name.'
              : editing
                ? 'Small letters and hyphens, like “grain-pattern”. Changing it can break anything that uses the old short name.'
                : 'Small letters and hyphens, like “grain-pattern”. Made from the name if you leave it empty.'
          }
        >
          {(c) => (
            <Input
              {...c}
              spellCheck={false}
              autoComplete="off"
              disabled={builtIn}
              placeholder={editing ? undefined : 'made from the name'}
              {...register('key')}
            />
          )}
        </Field>
        <div>
          <Controller
            control={control}
            name="isFilterable"
            render={({ field }) => (
              <SwitchField
                label="Use as a filter in the shop"
                checked={field.value}
                onCheckedChange={field.onChange}
              />
            )}
          />
        </div>
        <div>
          <Controller
            control={control}
            name="isMulti"
            render={({ field }) => (
              <SwitchField
                label="A stone can have several values"
                checked={field.value}
                disabled={builtIn}
                onCheckedChange={field.onChange}
                aria-describedby={`${formId}-multi`}
              />
            )}
          />
          <p id={`${formId}-multi`} className="tax-form__switch-hint">
            {builtIn
              ? 'Cannot be changed for built-in groups.'
              : 'Off: one value per stone (like colour). On: any number (like finishes). You cannot switch to one value while a stone has several.'}
          </p>
        </div>
      </form>
    </FormModal>
  );
}
