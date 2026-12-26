import type { Availability, ImageKind, PriceUnit } from '@sbg/shared/constants';
import type { AdminProductAction } from '@sbg/shared/schemas';

export const PRICE_UNIT_LABELS: Readonly<Record<PriceUnit, string>> = {
  PER_SQ_FT: 'Per sq ft',
  PER_SLAB: 'Per slab',
  ON_REQUEST: 'Price on request',
};

export const IMAGE_KIND_LABELS: Readonly<Record<ImageKind, string>> = {
  GALLERY: 'Gallery',
  MACRO: 'Close-up (macro)',
  TEXTURE: 'Seamless texture',
  SCENE: 'In a room (scene)',
};

export const IMAGE_KIND_HINTS: Readonly<Record<ImageKind, string>> = {
  GALLERY: 'A photo of the slab or tile.',
  MACRO: 'A close-up of the grain, shown on hover.',
  TEXTURE: 'A seamless tile used by the room visualizer. It cannot be the cover.',
  SCENE: 'The stone installed in a room.',
};

export const AVAILABILITY_OPTIONS: readonly { value: Availability; label: string }[] = [
  { value: 'IN_STOCK', label: 'In stock' },
  { value: 'LOW_STOCK', label: 'Low stock' },
  { value: 'MADE_TO_ORDER', label: 'Made to order' },
  { value: 'OUT_OF_STOCK', label: 'Out of stock' },
];

/** What each lifecycle action is called on a button. */
export const ACTION_LABELS: Readonly<Partial<Record<AdminProductAction, string>>> = {
  publish: 'Publish',
  unpublish: 'Unpublish',
  archive: 'Archive',
  restore: 'Restore',
  duplicate: 'Duplicate',
  delete: 'Move to trash',
  feature: 'Feature on the home page',
  unfeature: 'Remove from the home page',
};

/** `"Black Markino"` in curly quotes, the way every toast and dialog names a product. */
export const quoted = (name: string): string => `“${name}”`;

/** The line under "Saved": what the save means for the person (D-334). */
export const savedMessage = (product: {
  name: string;
  status: string;
  deletedAt: string | null;
}): string =>
  product.status === 'PUBLISHED' && product.deletedAt === null
    ? `${quoted(product.name)}: your changes are live on the website.`
    : `${quoted(product.name)}: your changes are saved.`;
