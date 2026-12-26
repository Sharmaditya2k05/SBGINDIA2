import type { ImageKind } from '@sbg/shared/constants';
import type { AdminAssetRef, ImageDto } from '@sbg/shared/schemas';

/**
 * A library asset (or a product's attached image) in the shape the shared `Picture` renders. The
 * admin API sends the responsive `sources` but no blur placeholder, so the dominant colour stands in.
 */
export function assetToImage(
  asset: AdminAssetRef,
  alt: string = asset.filename,
  options: { kind?: ImageKind } = {},
): ImageDto {
  return {
    id: asset.id,
    kind: options.kind ?? 'GALLERY',
    alt,
    width: asset.width,
    height: asset.height,
    blurDataUrl: null,
    dominantColor: asset.dominantColor,
    sources: asset.sources,
  };
}

/** True when the derivatives are not there (yet): there is nothing to show but a placeholder. */
export const isProcessing = (asset: Pick<AdminAssetRef, 'sources' | 'thumbUrl'>): boolean =>
  asset.sources.length === 0 && asset.thumbUrl === null;
