import { useEffect, useEffectEvent, useId, useMemo } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import type { UseFormReturn } from 'react-hook-form';
import { adminProductSpecsPutSchema } from '@sbg/shared/schemas';
import { putProductSpecs } from '@/lib/admin/products/api';
import { errorText, isStaleVersionError } from '@/lib/admin/products/errors';
import { toastSuccess } from '@/lib/toast';
import { savedMessage } from '../product-labels';
import { deepEqual } from './deep-equal';
import { applyApiErrors, payloadResolver } from './payload-resolver';
import { SECTION_LABELS } from './section';
import type { EditorContext, SectionState } from './section';
import { buildSpecs, specsFieldFor, toSpecsValues } from './specs-values';
import type { SpecsValues } from './specs-values';

const specsResolver = payloadResolver<SpecsValues>({
  build: (values) => ({ payload: { version: 1, specs: buildSpecs(values.specs) }, issues: [] }),
  schema: adminProductSpecsPutSchema,
  fieldFor: specsFieldFor,
});

export interface SpecsSection {
  form: UseFormReturn<SpecsValues>;
  section: SectionState;
  onSubmit: (event?: React.BaseSyntheticEvent) => Promise<void>;
}

/** The Specs tab: the key/value table (density, water absorption …) saved as one ordered list. */
export function useSpecsSection(ctx: EditorContext): SpecsSection {
  const { product } = ctx;
  const snapshot = useMemo(() => toSpecsValues(product), [product]);
  const form = useForm<SpecsValues>({
    resolver: specsResolver,
    defaultValues: snapshot,
    mode: 'onTouched',
  });
  const formId = useId();
  const current = useWatch({ control: form.control }) as SpecsValues;
  const dirty = !ctx.readOnly && !deepEqual(buildSpecs(current.specs), buildSpecs(snapshot.specs));

  const follow = useEffectEvent(() => {
    if (!dirty) form.reset(snapshot);
  });
  useEffect(() => {
    follow();
  }, [snapshot]);

  const save = async (values: SpecsValues): Promise<void> => {
    form.clearErrors('root');
    let latest = ctx.product;
    try {
      await ctx.write('specs', async () => {
        latest = await putProductSpecs(latest.id, {
          version: latest.version,
          specs: buildSpecs(values.specs),
        });
      });
    } catch (error) {
      if (isStaleVersionError(error)) return;
      const { form: message, hasFieldIssues } = applyApiErrors(error, form.setError, specsFieldFor);
      if (!hasFieldIssues) {
        form.setError('root.server', { type: 'server', message: message ?? errorText(error) });
      }
      return;
    }
    ctx.adopt(latest);
    form.reset(toSpecsValues(latest));
    toastSuccess('Saved', savedMessage(latest));
  };

  return {
    form,
    section: {
      id: 'specs',
      label: SECTION_LABELS.specs,
      dirty,
      saving: ctx.savingSection === 'specs',
      formId,
      discard: () => {
        form.reset(snapshot);
      },
    },
    onSubmit: form.handleSubmit(save),
  };
}
