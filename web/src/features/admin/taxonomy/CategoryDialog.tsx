import { CircleAlert, ImagePlus } from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { slugify } from '@sbg/shared/utils';
import type { AdminAssetRef, AdminCategory } from '@sbg/shared/schemas';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { SwitchField } from '@/components/ui/Switch';
import { Textarea } from '@/components/ui/Textarea';
import { MediaPicker } from '@/features/admin/media';
import { parentCandidates } from '@/lib/admin/taxonomy/category-tree';
import { errorText } from '@/lib/admin/taxonomy/errors';
import { applyApiErrors } from '@/lib/admin/taxonomy/forms';
import { useCreateCategory, useUpdateCategory } from '@/lib/admin/taxonomy/hooks';
import { newIdempotencyKey } from '@/lib/api/client';
import { toastSuccess } from '@/lib/toast';
import {
  DESCRIPTION_MAX,
  TOP_LEVEL,
  buildCreate,
  buildPatch,
  categoryDefaults,
  categoryResolver,
  isEmptyPatch,
} from './category-form';
import type { CategoryFormValues } from './category-form';
import { CharCounter } from './ui/CharCounter';
import { FormModal } from './ui/FormModal';
import { Thumb } from './ui/Thumb';
import './ui/ui.css';

export interface CategoryDialogProps {
  /** `null` = a new category. */
  category: AdminCategory | null;
  /** The parent a new category starts under ("Add sub-category"). */
  parentId?: string | null;
  categories: readonly AdminCategory[];
  onClose: () => void;
}

const quoted = (name: string): string => `“${name}”`;

/**
 * Add or edit one category. The web address follows the name until it is typed in (new categories
 * only — changing a live category's address breaks its links); a duplicate address is shown on the
 * field; everything the API refuses lands on the field it is about.
 */
export function CategoryDialog({
  category,
  parentId = null,
  categories,
  onClose,
}: CategoryDialogProps) {
  const formId = useId();
  const [idempotencyKey] = useState(newIdempotencyKey);
  const create = useCreateCategory();
  const update = useUpdateCategory();
  const [formError, setFormError] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [image, setImage] = useState<AdminAssetRef | null>(category?.image ?? null);

  const form = useForm<CategoryFormValues>({
    resolver: categoryResolver(category),
    defaultValues: categoryDefaults(category, parentId),
    mode: 'onTouched',
  });
  const { control, register, handleSubmit, setError, setValue, formState } = form;
  const { errors, isDirty } = formState;
  const values = useWatch({ control });
  const suggestion = slugify(values.name ?? '');
  const busy = create.isPending || update.isPending;
  const editing = category !== null;

  const parents = useMemo(
    () => parentCandidates(categories, category?.id ?? null),
    [categories, category],
  );
  const parentOptions = [
    { value: TOP_LEVEL, label: 'None — a main stone type' },
    ...parents.map((candidate) => ({ value: candidate.id, label: candidate.name })),
  ];
  const mustStayTop = editing && category.childCount > 0;

  const onSubmit = async (submitted: CategoryFormValues): Promise<void> => {
    setFormError(null);
    try {
      if (category === null) {
        const { body } = buildCreate(submitted);
        const created = await create.mutateAsync({ body, idempotencyKey });
        toastSuccess('Stone type added', quoted(created.name));
      } else {
        const { patch } = buildPatch(submitted, category);
        if (isEmptyPatch(patch)) {
          onClose();
          return;
        }
        const updated = await update.mutateAsync({ id: category.id, body: patch });
        toastSuccess('Stone type saved', quoted(updated.name));
      }
      onClose();
    } catch (error) {
      const { form: message, hasFieldIssues, unplaced } = applyApiErrors(error, setError);
      if (!hasFieldIssues) setFormError(unplaced[0] ?? message ?? errorText(error));
    }
  };

  const description = values.description ?? '';

  return (
    <>
      <FormModal
        open
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
        title={
          editing
            ? `Edit ${quoted(category.name)}`
            : parentId
              ? 'Add a stone type inside this one'
              : 'Add a stone type'
        }
        description={
          editing
            ? 'Changes show in the shop straight away.'
            : 'It appears in the shop once it is visible and has published products.'
        }
        formId={formId}
        dirty={isDirty}
        busy={busy}
        submitLabel={editing ? 'Save changes' : 'Add stone type'}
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

          <Controller
            control={control}
            name="slug"
            render={({ field }) => (
              <Field
                label="Web address"
                error={errors.slug?.message}
                hint={
                  editing
                    ? 'Changing this changes the links to this stone type, including links already shared.'
                    : 'Suggested from the name, and made unique automatically. Letters, numbers and hyphens only.'
                }
              >
                {(c) => (
                  <Input
                    {...c}
                    name={field.name}
                    ref={field.ref}
                    spellCheck={false}
                    autoComplete="off"
                    placeholder={suggestion === '' ? 'made from the name' : undefined}
                    value={values.slugTouched ? field.value : suggestion}
                    onBlur={field.onBlur}
                    onChange={(event) => {
                      setValue('slugTouched', true);
                      field.onChange(event);
                    }}
                  />
                )}
              </Field>
            )}
          />

          <Controller
            control={control}
            name="parentId"
            render={({ field }) => (
              <Field
                label="Sits under"
                error={errors.parentId?.message}
                hint={
                  mustStayTop
                    ? 'This stone type has others inside it, so it stays at the top.'
                    : 'A stone type can sit inside one other stone type, no deeper.'
                }
              >
                {(c) => (
                  <Select
                    {...c}
                    value={field.value}
                    options={parentOptions}
                    disabled={mustStayTop}
                    onValueChange={field.onChange}
                  />
                )}
              </Field>
            )}
          />

          <Field
            label="Description"
            optional="optional"
            error={errors.description?.message}
            hint={<CharCounter length={description.length} max={DESCRIPTION_MAX} />}
          >
            {(c) => <Textarea {...c} rows={3} {...register('description')} />}
          </Field>

          <div>
            <p className="label">
              Image <span className="field-group__optional">(optional)</span>
            </p>
            <div className="tax-image-field">
              <Thumb
                url={image?.thumbUrl}
                color={image?.dominantColor}
                size={72}
                alt={image ? `Chosen image: ${image.filename}` : ''}
              />
              <div className="tax-image-field__actions">
                {image ? <p className="tax-image-field__name">{image.filename}</p> : null}
                <div>
                  <Button
                    variant="glass"
                    size="sm"
                    onClick={() => {
                      setPicking(true);
                    }}
                  >
                    <ImagePlus size={16} aria-hidden="true" />
                    {image ? 'Change image' : 'Choose image'}
                  </Button>
                  {image ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setImage(null);
                        setValue('imageAssetId', null, { shouldDirty: true });
                      }}
                    >
                      Remove
                    </Button>
                  ) : null}
                </div>
              </div>
            </div>
            {errors.imageAssetId?.message ? (
              <p className="tax-inline-error" role="alert">
                {errors.imageAssetId.message}
              </p>
            ) : null}
          </div>

          <div className="tax-form__pair">
            <Field
              label="Position"
              optional="optional"
              error={errors.sortOrder?.message}
              hint="Lower numbers come first. The arrows in the list are easier."
            >
              {(c) => (
                <Input
                  {...c}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  placeholder={editing ? String(category.sortOrder) : 'at the end'}
                  {...register('sortOrder')}
                />
              )}
            </Field>
            <div>
              <Controller
                control={control}
                name="isActive"
                render={({ field }) => (
                  <SwitchField
                    label="Visible in the shop"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    aria-describedby={`${formId}-visible`}
                  />
                )}
              />
              <p id={`${formId}-visible`} className="tax-form__switch-hint">
                A hidden stone type is left out of the shop’s filters, and no new stone can be
                published in it.
              </p>
            </div>
          </div>
        </form>
      </FormModal>
      <MediaPicker
        open={picking}
        onOpenChange={setPicking}
        multiple={false}
        title="Choose the photo for this stone type"
        onSelect={(assets) => {
          const asset = assets[0];
          if (!asset) return;
          setImage(asset);
          setValue('imageAssetId', asset.id, { shouldDirty: true });
        }}
      />
    </>
  );
}
