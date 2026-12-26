import { ArrowDown, ArrowUp, Maximize2, Trash2 } from 'lucide-react';
import { Controller, useFormContext, useWatch } from 'react-hook-form';
import { IMAGE_KINDS } from '@sbg/shared/constants';
import { Picture, StoneSkeleton } from '@/components/media';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { FieldError } from '@/components/ui/FieldError';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { assetToImage, isProcessing } from '@/features/admin/media';
import { IMAGE_KIND_HINTS, IMAGE_KIND_LABELS } from '../product-labels';
import type { ImageRow, ImagesValues } from './images-values';

const KIND_OPTIONS = IMAGE_KINDS.map((kind) => ({ value: kind, label: IMAGE_KIND_LABELS[kind] }));

export interface ImageCardProps {
  index: number;
  count: number;
  onMove: (direction: -1 | 1) => void;
  onRemove: () => void;
  onMakeCover: () => void;
  onPreview: () => void;
}

/**
 * One picture of the gallery: how it looks to visitors, its alt text (required),
 * its type, and whether it is the cover. Reordering is by the arrow buttons — keyboard and screen
 * reader friendly — and Remove only takes it off this product (it stays in the library).
 */
export function ImageCard({
  index,
  count,
  onMove,
  onRemove,
  onMakeCover,
  onPreview,
}: ImageCardProps) {
  const {
    control,
    register,
    formState: { errors },
  } = useFormContext<ImagesValues>();
  // live values (the field array's own copy would not follow typing)
  const row: ImageRow = useWatch({
    control,
    name: `images.${String(index)}` as `images.${number}`,
  });
  const error = errors.images?.[index];
  const at = <F extends keyof ImagesValues['images'][number]>(field: F) =>
    `images.${String(index)}.${field}` as `images.${number}.${F}`;
  const processing = isProcessing(row.asset);

  return (
    <li className="adm-image" data-cover={row.isCover || undefined}>
      <div className="adm-image__preview">
        {processing ? (
          <StoneSkeleton tone="still" className="adm-image__picture">
            Processing…
          </StoneSkeleton>
        ) : (
          <Picture
            className="adm-image__picture"
            style={{ aspectRatio: '4 / 3' }}
            alt=""
            sizes="(min-width: 720px) 14rem, 90vw"
            image={assetToImage(row.asset, row.alt, { kind: row.kind })}
          />
        )}
        {row.isCover ? <span className="adm-image__badge">Cover</span> : null}
        <Button
          variant="ghost"
          size="sm"
          className="adm-image__zoom"
          disabled={processing}
          aria-label={`View image ${String(index + 1)} larger`}
          onClick={onPreview}
        >
          <Maximize2 size={16} aria-hidden="true" />
          Larger
        </Button>
      </div>

      <div className="adm-image__fields">
        <p className="adm-image__file">
          <strong>Image {index + 1}</strong>
          <span className="adm-muted">
            {' '}
            {row.asset.filename} · {row.asset.width} × {row.asset.height}
          </span>
          {processing ? <span className="adm-muted"> · still processing</span> : null}
        </p>
        <Field
          label="Photo description"
          required
          error={error?.alt?.message}
          hint="Describe what the picture shows, for people who cannot see it — 3 to 200 characters."
        >
          {(c) => <Input {...c} autoComplete="off" {...register(at('alt'))} />}
        </Field>
        <Field label="Type" error={error?.kind?.message} hint={IMAGE_KIND_HINTS[row.kind]}>
          {(c) => (
            <Controller
              control={control}
              name={at('kind')}
              render={({ field }) => (
                <Select
                  {...c}
                  value={field.value}
                  options={KIND_OPTIONS}
                  onValueChange={field.onChange}
                />
              )}
            />
          )}
        </Field>
        <label className="adm-radio">
          <input
            type="radio"
            name="cover-image"
            checked={row.isCover}
            disabled={row.kind === 'TEXTURE'}
            onChange={onMakeCover}
            aria-label={`Make image ${String(index + 1)} the cover`}
          />
          <span>
            Cover image
            <span className="adm-muted">
              {' '}
              — the picture on the shop card and at the top of the page
            </span>
          </span>
        </label>
        <FieldError message={error?.isCover?.message ?? error?.assetId?.message} />
      </div>

      <div className="adm-image__tools">
        <Button
          variant="ghost"
          size="sm"
          round
          aria-label={`Move image ${String(index + 1)} up`}
          disabled={index === 0}
          onClick={() => {
            onMove(-1);
          }}
        >
          <ArrowUp size={16} aria-hidden="true" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          round
          aria-label={`Move image ${String(index + 1)} down`}
          disabled={index === count - 1}
          onClick={() => {
            onMove(1);
          }}
        >
          <ArrowDown size={16} aria-hidden="true" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          round
          aria-label={`Remove image ${String(index + 1)} from this product`}
          onClick={onRemove}
        >
          <Trash2 size={16} aria-hidden="true" />
        </Button>
      </div>
    </li>
  );
}
