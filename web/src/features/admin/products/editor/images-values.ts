import type { ImageKind } from '@sbg/shared/constants';
import type { AdminAssetRef, AdminProductDetail, AdminProductImagesPut } from '@sbg/shared/schemas';

/** An image as `PUT …/images` takes it. */
export type ImagePayload = AdminProductImagesPut['images'][number];

/** One image of the gallery as the form holds it. `asset` is only for showing the picture. */
export interface ImageRow {
  assetId: string;
  kind: ImageKind;
  alt: string;
  isCover: boolean;
  asset: AdminAssetRef;
}

export interface ImagesValues {
  images: ImageRow[];
}

export function toImagesValues(product: AdminProductDetail): ImagesValues {
  return {
    images: [...product.images]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((image) => ({
        assetId: image.assetId,
        kind: image.kind,
        alt: image.alt,
        isCover: image.isCover,
        asset: image.asset,
      })),
  };
}

export const newImageRow = (asset: AdminAssetRef, alt: string, isCover: boolean): ImageRow => ({
  assetId: asset.id,
  kind: 'GALLERY',
  alt,
  isCover,
  asset,
});

/** The complete, ordered list the API wants (array order = display order). */
export function buildImages(rows: readonly ImageRow[]): ImagePayload[] {
  return rows.map((row) => ({
    assetId: row.assetId,
    kind: row.kind,
    alt: row.alt,
    isCover: row.isCover,
  }));
}

/** Exactly one cover: the chosen one. */
export const withCover = (rows: readonly ImageRow[], index: number): ImageRow[] =>
  rows.map((row, position) => ({ ...row, isCover: position === index }));

/**
 * After an image left the list, the gallery still needs a cover: if the cover was the one removed,
 * the first picture that may be a cover (a seamless texture cannot) takes over.
 */
export function ensureCover(rows: readonly ImageRow[]): ImageRow[] {
  if (rows.length === 0 || rows.some((row) => row.isCover)) return [...rows];
  const next = rows.findIndex((row) => row.kind !== 'TEXTURE');
  return next === -1 ? [...rows] : withCover(rows, next);
}

/** Where an API error path is shown on the Images form (`images` itself → the list's own message). */
export function imagesFieldFor(path: string): string {
  const parts = path.split('.');
  if (parts[0] !== 'images') return '';
  if (parts.length === 1 || parts[1] === 'cover') return 'images.root';
  return parts.length === 2 ? `images.${parts[1] ?? '0'}.alt` : path;
}
