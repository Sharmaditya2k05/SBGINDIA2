import { useEffect, useEffectEvent, useId, useMemo } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import type { UseFormReturn } from 'react-hook-form';
import { z } from 'zod';
import { adminProductUpdateSchema, adminProductVariantsPutSchema } from '@sbg/shared/schemas';
import type { AdminProductUpdateInput } from '@sbg/shared/schemas';
import { putProductVariants, updateAdminProduct } from '@/lib/admin/products/api';
import { errorText, isStaleVersionError } from '@/lib/admin/products/errors';
import { toastSuccess } from '@/lib/toast';
import { savedMessage } from '../product-labels';
import { deepEqual } from './deep-equal';
import { applyApiErrors, payloadResolver } from './payload-resolver';
import { SECTION_LABELS } from './section';
import type { EditorContext, SectionState } from './section';
import { buildPricing, pricingFieldFor, toPricingValues } from './variants-values';
import type { PricingValues } from './variants-values';

/** Both requests the tab can send, validated by the schemas the API uses (their paths get a prefix). */
const pricingSchema = z.object({
  product: adminProductUpdateSchema,
  variants: adminProductVariantsPutSchema,
});

const pricingResolver = payloadResolver<PricingValues>({
  build: (values) => {
    const { price, variants, issues } = buildPricing(values);
    return {
      payload: { product: { version: 1, ...price }, variants: { version: 1, variants } },
      issues,
    };
  },
  schema: pricingSchema,
  fieldFor: pricingFieldFor,
});

export interface PricingSection {
  form: UseFormReturn<PricingValues>;
  section: SectionState;
  onSubmit: (event?: React.BaseSyntheticEvent) => Promise<void>;
}

/**
 * The Variants & prices tab: the product's own price (`PATCH`) and the variants (`PUT …/variants`,
 * the complete set). Rupees are typed, paise are sent; only the parts that changed are sent, each
 * with the version the previous call returned.
 */
export function usePricingSection(ctx: EditorContext): PricingSection {
  const { product } = ctx;
  const snapshot = useMemo(() => toPricingValues(product), [product]);
  const form = useForm<PricingValues>({
    resolver: pricingResolver,
    defaultValues: snapshot,
    mode: 'onTouched',
  });
  const formId = useId();
  const current = useWatch({ control: form.control }) as PricingValues;
  const dirty = !ctx.readOnly && !deepEqual(current, snapshot);

  // New server data replaces the form only while the person has not touched it (the lists are
  // replaced as a whole, so a half-merged set would be worse than none).
  const follow = useEffectEvent(() => {
    if (!dirty) form.reset(snapshot);
  });
  useEffect(() => {
    follow();
  }, [snapshot]);

  const save = async (values: PricingValues): Promise<void> => {
    form.clearErrors('root');
    const saved = buildPricing(toPricingValues(ctx.product));
    const next = buildPricing(values);
    const priceChanged = !deepEqual(next.price, saved.price);
    const variantsChanged = !deepEqual(next.variants, saved.variants);
    if (!priceChanged && !variantsChanged) {
      form.reset(toPricingValues(ctx.product));
      toastSuccess('Nothing to save', 'Everything on this tab is already saved.');
      return;
    }

    let latest = ctx.product;
    try {
      await ctx.write('pricing', async () => {
        if (priceChanged) {
          latest = await updateAdminProduct(latest.id, {
            version: latest.version,
            ...next.price,
          } satisfies AdminProductUpdateInput);
        }
        if (variantsChanged) {
          latest = await putProductVariants(latest.id, {
            version: latest.version,
            variants: next.variants,
          });
        }
      });
    } catch (error) {
      if (latest !== ctx.product) ctx.adopt(latest); // the price was saved before the variants failed
      if (isStaleVersionError(error)) return;
      const { form: message, hasFieldIssues } = applyApiErrors(
        error,
        form.setError,
        pricingFieldFor,
      );
      if (!hasFieldIssues) {
        form.setError('root.server', { type: 'server', message: message ?? errorText(error) });
      }
      return;
    }
    ctx.adopt(latest);
    form.reset(toPricingValues(latest));
    toastSuccess('Saved', savedMessage(latest));
  };

  return {
    form,
    section: {
      id: 'pricing',
      label: SECTION_LABELS.pricing,
      dirty,
      saving: ctx.savingSection === 'pricing',
      formId,
      discard: () => {
        form.reset(snapshot);
      },
    },
    onSubmit: form.handleSubmit(save),
  };
}
