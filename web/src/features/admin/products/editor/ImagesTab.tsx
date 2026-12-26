import { ImagePlus } from 'lucide-react';
import { useState } from 'react';
import { FormProvider, useFieldArray } from 'react-hook-form';
import type { AdminAssetRef, AdminMediaAsset } from '@sbg/shared/schemas';
import { Picture } from '@/components/media';
import { Button } from '@/components/ui/Button';
import { FieldError } from '@/components/ui/FieldError';
import { List } from '@/components/ui/List';
import { Modal } from '@/components/ui/Modal';
import { Panel } from '@/components/ui/PageHeader';
import { MediaPicker, assetToImage } from '@/features/admin/media';
import { FormAlert } from './FormAlert';
import { ImageCard } from './ImageCard';
import { ensureCover, newImageRow, withCover } from './images-values';
import type { ImageRow } from './images-values';
import { SectionFooter } from './SectionFooter';
import type { EditorContext } from './section';
import type { ImagesSection } from './use-images-section';

export interface ImagesTabProps {
  images: ImagesSection;
  ctx: EditorContext;
}

/** The part of a library asset the form needs to show a picture. */
const pickAsset = (asset: AdminMediaAsset): AdminAssetRef => ({
  id: asset.id,
  filename: asset.filename,
  width: asset.width,
  height: asset.height,
  dominantColor: asset.dominantColor,
  thumbUrl: asset.thumbUrl,
  sources: asset.sources,
});

/**
 * Images: the gallery of the product. Add pictures from the library (or upload new ones in the same
 * dialog), give each an alt text, set its type, choose the cover, put them in order with the arrow
 * buttons, and remove the ones that do not belong. Saved as one list, with the version.
 */
export function ImagesTab({ images, ctx }: ImagesTabProps) {
  const { form, section, onSubmit } = images;
  const { fields, append, remove, move } = useFieldArray({ control: form.control, name: 'images' });
  const [picking, setPicking] = useState(false);
  const [preview, setPreview] = useState<ImageRow | null>(null);
  const [said, setSaid] = useState('');

  const rows = (): ImageRow[] => form.getValues('images');

  const onPicked = (assets: AdminMediaAsset[]): void => {
    const have = new Set(rows().map((row) => row.assetId));
    const fresh = assets.filter((asset) => !have.has(asset.id));
    if (fresh.length === 0) return;
    const hasCover = rows().some((row) => row.isCover);
    append(
      fresh.map((asset, index) =>
        // the alt text starts as the product's name: better than none, and easy to improve
        newImageRow(pickAsset(asset), ctx.product.name, !hasCover && index === 0),
      ),
    );
    setSaid(
      `${String(fresh.length)} ${fresh.length === 1 ? 'photo' : 'photos'} added. Check the description of each, then save.`,
    );
  };

  const makeCover = (index: number): void => {
    withCover(rows(), index).forEach((row, position) => {
      form.setValue(
        `images.${String(position)}.isCover` as `images.${number}.isCover`,
        row.isCover,
        {
          shouldDirty: true,
        },
      );
    });
    setSaid(`Image ${String(index + 1)} is now the cover.`);
  };

  const removeAt = (index: number): void => {
    remove(index);
    const fixed = ensureCover(rows());
    fixed.forEach((row, position) => {
      form.setValue(
        `images.${String(position)}.isCover` as `images.${number}.isCover`,
        row.isCover,
        {
          shouldDirty: true,
        },
      );
    });
    setSaid(`Image ${String(index + 1)} removed from this product. It stays in the library.`);
  };

  return (
    <FormProvider {...form}>
      <form
        id={section.formId}
        className="adm-form"
        noValidate
        onSubmit={(event) => void onSubmit(event)}
      >
        <fieldset className="adm-fieldset" disabled={ctx.readOnly}>
          <legend className="sr-only">Product images</legend>
          <FormAlert message={form.formState.errors.root?.['server']?.message} />
          <Panel
            title="Gallery"
            description="Add photos of the stone. One photo is the cover. Describe each photo in a few words. A stone needs at least one photo before you publish it."
            actions={
              <Button
                variant="glass"
                size="sm"
                onClick={() => {
                  setPicking(true);
                }}
              >
                <ImagePlus size={16} aria-hidden="true" />
                Add images
              </Button>
            }
          >
            {fields.length === 0 ? (
              <p className="adm-muted">
                No images yet. Use <strong>Add images</strong> to choose from the library or upload
                new ones.
              </p>
            ) : (
              <List className="adm-images">
                {fields.map((field, index) => (
                  <ImageCard
                    key={field.id}
                    index={index}
                    count={fields.length}
                    onMove={(direction) => {
                      move(index, index + direction);
                      setSaid(
                        `Image moved to position ${String(index + direction + 1)} of ${String(fields.length)}.`,
                      );
                    }}
                    onRemove={() => {
                      removeAt(index);
                    }}
                    onMakeCover={() => {
                      makeCover(index);
                    }}
                    onPreview={() => {
                      const row = rows()[index];
                      if (row) setPreview(row);
                    }}
                  />
                ))}
              </List>
            )}
            <FieldError message={form.formState.errors.images?.root?.message} />
            <p className="sr-only" role="status">
              {said}
            </p>
          </Panel>
        </fieldset>
        <SectionFooter
          section={section}
          busy={ctx.busy}
          readOnly={ctx.readOnly}
          saveLabel="Save photos"
        />
      </form>

      <MediaPicker
        open={picking}
        onOpenChange={setPicking}
        excludeIds={fields.map((field) => field.assetId)}
        onSelect={onPicked}
      />

      <Modal
        open={preview !== null}
        onOpenChange={(open) => {
          if (!open) setPreview(null);
        }}
        size="lg"
        title="How visitors see it"
        description={preview?.alt}
      >
        {preview ? (
          <Picture
            className="adm-preview"
            sizes="(min-width: 800px) 44rem, 90vw"
            alt={preview.alt}
            image={assetToImage(preview.asset, preview.alt, { kind: preview.kind })}
          />
        ) : null}
      </Modal>
    </FormProvider>
  );
}
