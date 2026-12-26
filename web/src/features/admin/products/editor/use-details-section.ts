import { useEffect, useEffectEvent, useId, useMemo } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import type { UseFormReturn } from 'react-hook-form';
import { adminProductUpdateSchema } from '@sbg/shared/schemas';
import { putProductAttributes, updateAdminProduct } from '@/lib/admin/products/api';
import { errorText, isStaleVersionError } from '@/lib/admin/products/errors';
import { toastSuccess } from '@/lib/toast';
import { savedMessage } from '../product-labels';
import { deepEqual } from './deep-equal';
import {
  buildDetailsFields,
  detailsFieldFor,
  detailsPatch,
  sameAttributes,
  toDetailsValues,
} from './details-values';
import type { DetailsValues } from './details-values';
import { applyApiErrors, payloadResolver } from './payload-resolver';
import { SECTION_LABELS } from './section';
import type { EditorContext, SectionState } from './section';

export const detailsResolver = payloadResolver<DetailsValues>({
  build: (values) => {
    const { fields, issues } = buildDetailsFields(values);
    return { payload: { version: 1, ...fields }, issues };
  },
  schema: adminProductUpdateSchema,
  fieldFor: detailsFieldFor,
});

/** Chosen attribute values are a set: the order they were ticked in is not a change. */
const normalise = (values: DetailsValues): DetailsValues => ({
  ...values,
  attributeValueIds: [...values.attributeValueIds].sort(),
});

export interface DetailsSection {
  form: UseFormReturn<DetailsValues>;
  section: SectionState;
  onSubmit: (event?: React.BaseSyntheticEvent) => Promise<void>;
}

/**
 * The Details tab: one form, saved with `PATCH` (only the fields that changed, with the version)
 * and — when the chosen attributes changed — `PUT …/attributes` with the version the PATCH returned.
 * If the second call fails after the first succeeded, what was saved stays saved and the failed part
 * stays in the form to fix; nothing is lost either way.
 */
export function useDetailsSection(ctx: EditorContext): DetailsSection {
  const { product } = ctx;
  const snapshot = useMemo(() => toDetailsValues(product), [product]);
  const form = useForm<DetailsValues>({
    resolver: detailsResolver,
    defaultValues: snapshot,
    mode: 'onTouched',
  });
  const formId = useId();
  const current = useWatch({ control: form.control }) as DetailsValues;
  const dirty = !ctx.readOnly && !deepEqual(normalise(current), normalise(snapshot));

  // A reload (or a save from another tab) brings a new snapshot: untouched fields follow it,
  // fields the person edited keep their edits.
  const follow = useEffectEvent(() => {
    form.reset(snapshot, { keepDirtyValues: true });
  });
  useEffect(() => {
    follow();
  }, [snapshot]);

  const save = async (values: DetailsValues): Promise<void> => {
    form.clearErrors('root');
    const saved = toDetailsValues(ctx.product);
    const patch = detailsPatch(values, saved);
    const attributesChanged = !sameAttributes(values.attributeValueIds, saved.attributeValueIds);
    if (Object.keys(patch).length === 0 && !attributesChanged) {
      form.reset(saved);
      toastSuccess('Nothing to save', 'Everything on this tab is already saved.');
      return;
    }

    let latest = ctx.product;
    const progress = { stage: 'fields' as 'fields' | 'attributes' };
    try {
      await ctx.write('details', async () => {
        if (Object.keys(patch).length > 0) {
          latest = await updateAdminProduct(latest.id, { version: latest.version, ...patch });
        }
        if (attributesChanged) {
          progress.stage = 'attributes';
          latest = await putProductAttributes(latest.id, {
            version: latest.version,
            attributeValueIds: values.attributeValueIds,
          });
        }
      });
    } catch (error) {
      // The fields may have been saved before the attributes failed: keep that (the form keeps the
      // unsaved attribute choice, and every field already equals what is saved).
      if (latest !== ctx.product) ctx.adopt(latest);
      if (isStaleVersionError(error)) return; // the conflict banner explains it
      const { form: message, hasFieldIssues } = applyApiErrors(
        error,
        form.setError,
        detailsFieldFor,
      );
      if (!hasFieldIssues || progress.stage === 'attributes') {
        form.setError('root.server', {
          type: 'server',
          message: hasFieldIssues
            ? 'The attribute choices could not be saved — see the messages below.'
            : (message ?? errorText(error)),
        });
      }
      return;
    }
    ctx.adopt(latest);
    form.reset(toDetailsValues(latest));
    toastSuccess('Saved', savedMessage(latest));
  };

  return {
    form,
    section: {
      id: 'details',
      label: SECTION_LABELS.details,
      dirty,
      saving: ctx.savingSection === 'details',
      formId,
      discard: () => {
        form.reset(snapshot);
      },
    },
    onSubmit: form.handleSubmit(save),
  };
}
