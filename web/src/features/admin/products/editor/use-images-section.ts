import { useEffect, useEffectEvent, useId, useMemo } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import type { UseFormReturn } from 'react-hook-form';
import { adminProductImagesPutSchema } from '@sbg/shared/schemas';
import { putProductImages } from '@/lib/admin/products/api';
import { errorText, isStaleVersionError } from '@/lib/admin/products/errors';
import { toastSuccess } from '@/lib/toast';
import { savedMessage } from '../product-labels';
import { deepEqual } from './deep-equal';
import { buildImages, imagesFieldFor, toImagesValues } from './images-values';
import type { ImagesValues } from './images-values';
import { applyApiErrors, payloadResolver } from './payload-resolver';
import { SECTION_LABELS } from './section';
import type { EditorContext, SectionState } from './section';

const imagesResolver = payloadResolver<ImagesValues>({
  build: (values) => ({ payload: { version: 1, images: buildImages(values.images) }, issues: [] }),
  schema: adminProductImagesPutSchema,
  fieldFor: imagesFieldFor,
});

export interface ImagesSection {
  form: UseFormReturn<ImagesValues>;
  section: SectionState;
  onSubmit: (event?: React.BaseSyntheticEvent) => Promise<void>;
}

/**
 * The Images tab: the gallery as one complete, ordered list (`PUT …/images`): which pictures, in what
 * order, each one's type and alt text, and which one is the cover. Whether it has
 * unsaved changes is judged on what would be sent, so merely re-reading the picture data is no change.
 */
export function useImagesSection(ctx: EditorContext): ImagesSection {
  const { product } = ctx;
  const snapshot = useMemo(() => toImagesValues(product), [product]);
  const form = useForm<ImagesValues>({
    resolver: imagesResolver,
    defaultValues: snapshot,
    mode: 'onTouched',
  });
  const formId = useId();
  const current = useWatch({ control: form.control }) as ImagesValues;
  const dirty =
    !ctx.readOnly && !deepEqual(buildImages(current.images), buildImages(snapshot.images));

  const follow = useEffectEvent(() => {
    if (!dirty) form.reset(snapshot);
  });
  useEffect(() => {
    follow();
  }, [snapshot]);

  const save = async (values: ImagesValues): Promise<void> => {
    form.clearErrors('root');
    let latest = ctx.product;
    try {
      await ctx.write('images', async () => {
        latest = await putProductImages(latest.id, {
          version: latest.version,
          images: buildImages(values.images),
        });
      });
    } catch (error) {
      if (isStaleVersionError(error)) return;
      const { form: message, hasFieldIssues } = applyApiErrors(
        error,
        form.setError,
        imagesFieldFor,
      );
      if (!hasFieldIssues) {
        form.setError('root.server', { type: 'server', message: message ?? errorText(error) });
      }
      return;
    }
    ctx.adopt(latest);
    form.reset(toImagesValues(latest));
    toastSuccess('Saved', savedMessage(latest));
  };

  return {
    form,
    section: {
      id: 'images',
      label: SECTION_LABELS.images,
      dirty,
      saving: ctx.savingSection === 'images',
      formId,
      discard: () => {
        form.reset(snapshot);
      },
    },
    onSubmit: form.handleSubmit(save),
  };
}
