import { Controller, useFormContext, useWatch } from 'react-hook-form';
import { slugify } from '@sbg/shared/utils';
import type { AdminProductDetail } from '@sbg/shared/schemas';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Panel } from '@/components/ui/PageHeader';
import { Select } from '@/components/ui/Select';
import { SwitchField } from '@/components/ui/Switch';
import { Textarea } from '@/components/ui/Textarea';
import { useAdminAttributes, useAdminCategories } from '@/lib/admin/products/hooks';
import { Disclosure } from '../../shell/Disclosure';
import { categoryOptions } from '../category-options';
import { AVAILABILITY_OPTIONS } from '../product-labels';
import { AttributeFields } from './AttributeFields';
import { LengthHint } from './Counters';
import { highlightLines } from './details-values';
import type { CreateValues } from './details-values';
import { HIGHLIGHTS_MAX, HIGHLIGHT_LENGTH_MAX, SHORT_DESCRIPTION_MAX } from './limits';
import { PriceFields } from './PriceFields';
import { RichTextField } from './RichTextField';
import { SeoFields } from './SeoFields';

export interface DetailsFieldsProps {
  /** `create`: auto-fills the web address from the name and asks for the price. `edit`: the featured switch. */
  mode: 'create' | 'edit';
  /** Edit mode: the product the form belongs to. */
  product?: AdminProductDetail;
  featuring?: boolean;
  onFeature?: (featured: boolean) => void;
}

/**
 * Everything about what a stone *is*. The important fields come first — name, stone type, item code,
 * the words about it, colour / origin / use, sizes and stock, and the price on the new-stone form. The
 * rarer ones (web address, care notes, how it looks in Google) sit behind one collapsed
 * "More options" section (D-334). Used by the new-stone form and by the first tab; it only reads and
 * writes the surrounding form (`FormProvider`).
 */
export function DetailsFields({ mode, product, featuring = false, onFeature }: DetailsFieldsProps) {
  const {
    control,
    register,
    setValue,
    formState: { errors, dirtyFields },
  } = useFormContext<CreateValues>();
  const values = useWatch({ control }) as CreateValues;
  const categories = useAdminCategories();
  const attributes = useAdminAttributes();
  // the address follows the name until the person has typed their own
  const addressEdited = Boolean(dirtyFields.slug);
  const highlights = highlightLines(values.highlights).length;

  return (
    <div className="adm-stack">
      <Panel title="About the stone" description="The most important things first.">
        <div className="adm-grid">
          <Field
            label="Name"
            required
            error={errors.name?.message}
            hint="The name customers see, for example “Black Markino”."
          >
            {(control_) => (
              <Input
                {...control_}
                autoComplete="off"
                {...register('name', {
                  onChange: (event: { target: { value: string } }) => {
                    if (mode === 'create' && !addressEdited) {
                      setValue('slug', slugify(event.target.value));
                    }
                  },
                })}
              />
            )}
          </Field>
          <Field label="Stone type" required error={errors.categoryId?.message}>
            {(control_) => (
              <Controller
                control={control}
                name="categoryId"
                render={({ field }) => (
                  <Select
                    {...control_}
                    value={field.value === '' ? undefined : field.value}
                    placeholder={
                      categories.isPending ? 'Loading stone types…' : 'Choose a stone type'
                    }
                    disabled={categories.isPending}
                    options={categoryOptions(categories.data ?? [])}
                    onValueChange={field.onChange}
                  />
                )}
              />
            )}
          </Field>
          <Field
            label="Item code"
            required
            error={errors.sku?.message}
            hint="A short code of your own, with capital letters, numbers and hyphens, like EM-07. Small letters are turned into capitals for you."
          >
            {(control_) => (
              <Input
                {...control_}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                {...register('sku')}
              />
            )}
          </Field>
          {categories.isError ? (
            <div className="adm-inline-error" role="alert">
              The stone types could not be loaded.{' '}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  void categories.refetch();
                }}
              >
                Try again
              </Button>
            </div>
          ) : null}
        </div>
      </Panel>

      <Panel title="Words about the stone">
        <div className="adm-stack adm-stack--tight">
          <Field
            label="Short description"
            optional="optional"
            error={errors.shortDescription?.message}
            hint={
              <>
                One or two sentences, shown on the small cards in the shop.{' '}
                <LengthHint length={values.shortDescription.length} max={SHORT_DESCRIPTION_MAX} />
              </>
            }
          >
            {(control_) => <Textarea {...control_} rows={3} {...register('shortDescription')} />}
          </Field>
          <Controller
            control={control}
            name="descriptionHtml"
            render={({ field, fieldState }) => (
              <RichTextField
                label="Description"
                optional="optional"
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                error={fieldState.error?.message}
              />
            )}
          />
          <Field
            label="Highlights"
            optional="optional"
            error={errors.highlights?.message}
            hint={
              <>
                Short good points, one on each line. Up to {HIGHLIGHTS_MAX} lines of{' '}
                {HIGHLIGHT_LENGTH_MAX} letters.{' '}
                <span
                  className="adm-counter"
                  data-state={highlights > HIGHLIGHTS_MAX ? 'over' : 'ok'}
                >
                  {highlights} of {HIGHLIGHTS_MAX} used
                </span>
              </>
            }
          >
            {(control_) => (
              <Textarea
                {...control_}
                rows={4}
                placeholder={'Quarry direct\nNaturally anti-bacterial'}
                {...register('highlights')}
              />
            )}
          </Field>
        </div>
      </Panel>

      <Panel
        title="Colour, origin and use"
        description="Customers use these to find the stone with the filters in the shop."
      >
        {attributes.isPending ? (
          <p role="status" className="adm-muted">
            Loading the choices…
          </p>
        ) : attributes.isError ? (
          <div className="adm-inline-error" role="alert">
            The choices could not be loaded.{' '}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                void attributes.refetch();
              }}
            >
              Try again
            </Button>
          </div>
        ) : (
          <Controller
            control={control}
            name="attributeValueIds"
            render={({ field, fieldState }) => (
              <AttributeFields
                attributes={attributes.data}
                value={field.value}
                onChange={field.onChange}
                error={fieldState.error?.message}
              />
            )}
          />
        )}
      </Panel>

      <Panel title="Sizes and stock">
        <div className="adm-grid">
          <Field
            label="Thicknesses available (mm)"
            optional="optional"
            error={errors.thicknessOptions?.message}
            hint="Whole millimetres, with a comma between them: 18, 20, 30."
          >
            {(control_) => (
              <Input
                {...control_}
                inputMode="numeric"
                autoComplete="off"
                {...register('thicknessOptions')}
              />
            )}
          </Field>
          <Field
            label="Availability"
            required
            error={errors.availability?.message}
            hint="What customers are told: in stock, made to order, and so on."
          >
            {(control_) => (
              <Controller
                control={control}
                name="availability"
                render={({ field }) => (
                  <Select
                    {...control_}
                    value={field.value}
                    options={AVAILABILITY_OPTIONS}
                    onValueChange={field.onChange}
                  />
                )}
              />
            )}
          </Field>
          <Field
            label="Stock"
            optional="not counted if empty"
            error={errors.stockQty?.message}
            hint="How many you have, as a whole number. Published stones with 5 or fewer are shown as “Running low” on the Admin home page."
          >
            {(control_) => (
              <Input
                {...control_}
                inputMode="numeric"
                autoComplete="off"
                {...register('stockQty')}
              />
            )}
          </Field>
        </div>
      </Panel>

      {mode === 'create' ? (
        <Panel
          title="Price"
          description="You can change it later, and give single sizes their own price, under Sizes and prices."
        >
          <PriceFields />
        </Panel>
      ) : product ? (
        <Panel title="Show on the home page">
          <SwitchField
            label="Featured on the home page"
            checked={product.isFeatured}
            disabled={
              featuring ||
              !(
                product.allowedActions.includes('feature') ||
                product.allowedActions.includes('unfeature')
              )
            }
            onCheckedChange={(checked) => {
              onFeature?.(checked);
            }}
          />
          <p className="field-group__hint">
            {product.status === 'PUBLISHED'
              ? 'A featured stone is shown first on the home page. This changes straight away; you do not need to press Save.'
              : 'Only a stone that is published can be featured.'}
          </p>
          <p className="field-group__hint">
            The “New” label appears by itself for a few weeks after a stone is published.
          </p>
        </Panel>
      ) : null}

      <Disclosure
        summary="More options: web address, care notes, how it looks in Google"
        forceOpen={Boolean(
          errors.slug ?? errors.careNotesHtml ?? errors.seoTitle ?? errors.seoDescription,
        )}
      >
        <div className="adm-stack adm-stack--tight">
          <Field
            label="Web address"
            required={mode === 'edit'}
            error={errors.slug?.message}
            hint={
              <>
                The address of this stone’s page:{' '}
                <code className="adm-code">/shop/{values.slug === '' ? '…' : values.slug}</code>.{' '}
                {mode === 'edit'
                  ? 'If you change it, links that people already have to this stone stop working.'
                  : 'It is filled in from the name. You can change it, or leave it empty and one is made for you.'}
              </>
            }
          >
            {(control_) => (
              <Input {...control_} autoComplete="off" spellCheck={false} {...register('slug')} />
            )}
          </Field>
          <Controller
            control={control}
            name="careNotesHtml"
            render={({ field, fieldState }) => (
              <RichTextField
                label="Care notes"
                optional="optional"
                rows={5}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                error={fieldState.error?.message}
              />
            )}
          />
          <Panel
            title="How it looks in Google"
            description="The title and words people see when they find this stone in a search, or when its link is shared. Leave them empty and they are made from the name and the short description."
            headingLevel={3}
          >
            <SeoFields
              register={register}
              errors={errors}
              seoTitle={values.seoTitle}
              seoDescription={values.seoDescription}
              name={values.name}
              shortDescription={values.shortDescription}
              slug={values.slug}
            />
          </Panel>
        </div>
      </Disclosure>
    </div>
  );
}
