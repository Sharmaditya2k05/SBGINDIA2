import { Plus } from 'lucide-react';
import { useState } from 'react';
import { FormProvider, useFieldArray } from 'react-hook-form';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { FieldError } from '@/components/ui/FieldError';
import { Panel } from '@/components/ui/PageHeader';
import { useAdminAttributes } from '@/lib/admin/products/hooks';
import { FormAlert } from './FormAlert';
import { PriceFields } from './PriceFields';
import { SectionFooter } from './SectionFooter';
import type { EditorContext } from './section';
import { VariantCard } from './VariantCard';
import type { PricingSection } from './use-pricing-section';
import { newVariantRow } from './variants-values';

export interface VariantsTabProps {
  pricing: PricingSection;
  ctx: EditorContext;
}

/**
 * Variants & prices: the product's own price on top, then every variant (finish + thickness sold on
 * its own). Add, remove (a saved variant asks first), reorder with the arrows, and pick the default.
 */
export function VariantsTab({ pricing, ctx }: VariantsTabProps) {
  const { form, section, onSubmit } = pricing;
  const { fields, append, remove, move } = useFieldArray({
    control: form.control,
    name: 'variants',
  });
  const attributes = useAdminAttributes();
  const finishes = attributes.data?.find((attribute) => attribute.key === 'finish')?.values ?? [];
  const [removing, setRemoving] = useState<number | null>(null);
  const [said, setSaid] = useState('');

  const makeDefault = (index: number): void => {
    fields.forEach((_, position) => {
      form.setValue(
        `variants.${String(position)}.isDefault` as `variants.${number}.isDefault`,
        position === index,
        {
          shouldDirty: true,
        },
      );
    });
  };

  const add = (): void => {
    append(
      newVariantRow({
        sku: `${ctx.product.sku}-`,
        isDefault: fields.length === 0,
      }),
    );
  };

  const doRemove = (index: number): void => {
    const wasDefault = form.getValues(
      `variants.${String(index)}.isDefault` as `variants.${number}.isDefault`,
    );
    remove(index);
    // keep exactly one default: the first of what is left
    if (wasDefault && form.getValues('variants').length > 0) {
      form.setValue('variants.0.isDefault', true, { shouldDirty: true });
    }
    setSaid(`Size ${String(index + 1)} removed.`);
  };

  const rowSku = (index: number): string =>
    form.getValues(`variants.${String(index)}.sku` as `variants.${number}.sku`) ||
    `size ${String(index + 1)}`;
  const removingSaved =
    removing !== null &&
    form.getValues(`variants.${String(removing)}.variantId` as `variants.${number}.variantId`) !==
      '';

  return (
    <FormProvider {...form}>
      <form
        id={section.formId}
        className="adm-form"
        noValidate
        onSubmit={(event) => void onSubmit(event)}
      >
        <fieldset className="adm-fieldset" disabled={ctx.readOnly}>
          <legend className="sr-only">Sizes and prices</legend>
          <FormAlert message={form.formState.errors.root?.['server']?.message} />
          <div className="adm-stack">
            <Panel
              title="Product price"
              description="The price on the shop card. Every size uses it, unless the size has its own price."
            >
              <PriceFields />
            </Panel>

            <Panel
              title="Sizes"
              description="Each size is a finish and thickness sold on its own. One is the main size: the shop shows it first."
              actions={
                <Button variant="glass" size="sm" onClick={add}>
                  <Plus size={16} aria-hidden="true" />
                  Add a size
                </Button>
              }
            >
              {fields.length === 0 ? (
                <p className="adm-muted">
                  No sizes yet. Customers see the stone's own price and thickness options. Add a
                  size to sell a particular finish or thickness on its own.
                </p>
              ) : (
                <div className="adm-stack adm-stack--tight">
                  {fields.map((field, index) => (
                    <VariantCard
                      key={field.id}
                      index={index}
                      count={fields.length}
                      finishes={finishes}
                      onMove={(direction) => {
                        move(index, index + direction);
                        setSaid(
                          `Size moved to position ${String(index + direction + 1)} of ${String(fields.length)}.`,
                        );
                      }}
                      onRemove={() => {
                        if (
                          form.getValues(
                            `variants.${String(index)}.variantId` as `variants.${number}.variantId`,
                          ) === ''
                        ) {
                          doRemove(index);
                        } else {
                          setRemoving(index);
                        }
                      }}
                      onMakeDefault={() => {
                        makeDefault(index);
                      }}
                    />
                  ))}
                </div>
              )}
              <FieldError message={form.formState.errors.variants?.root?.message} />
              <p className="sr-only" role="status">
                {said}
              </p>
            </Panel>
          </div>
        </fieldset>
        <SectionFooter
          section={section}
          busy={ctx.busy}
          readOnly={ctx.readOnly}
          saveLabel="Save sizes and prices"
        />
      </form>

      <ConfirmDialog
        open={removing !== null && removingSaved}
        onOpenChange={(open) => {
          if (!open) setRemoving(null);
        }}
        tone="danger"
        title={removing === null ? '' : `Remove ${rowSku(removing)}?`}
        description="This size is removed from the stone when you save. Enquiries keep their own copy of what was asked for."
        confirmLabel="Remove size"
        onConfirm={() => {
          if (removing !== null) doRemove(removing);
        }}
      />
    </FormProvider>
  );
}
