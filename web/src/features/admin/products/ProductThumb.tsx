import { clsx } from 'clsx';
import { ImageOff } from 'lucide-react';
import type { AdminCoverThumb } from '@sbg/shared/schemas';
import { Picture } from '@/components/media';

/**
 * The little square picture in a product row: the cover's smallest derivative through the shared
 * `Picture` (so it fades in over its colour like every other image). Decorative — the name is next
 * to it. A product without a cover shows a quiet placeholder.
 */
export function ProductThumb({
  thumb,
  className,
}: {
  thumb: AdminCoverThumb | null;
  className?: string;
}) {
  if (!thumb) {
    return (
      <span className={clsx('adm-thumb adm-thumb--empty', className)} aria-hidden="true">
        <ImageOff size={18} />
      </span>
    );
  }
  return (
    <Picture
      className={clsx('adm-thumb', className)}
      style={{ aspectRatio: '1 / 1' }}
      alt=""
      sizes="56px"
      image={{
        id: thumb.url,
        kind: 'GALLERY',
        alt: '',
        width: thumb.w,
        height: thumb.w,
        blurDataUrl: null,
        dominantColor: thumb.dominantColor,
        sources: [{ w: thumb.w, format: 'webp', url: thumb.url }],
      }}
    />
  );
}
