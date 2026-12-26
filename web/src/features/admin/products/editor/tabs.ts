import type { SectionId } from './section';

/** The editor's tabs, in order. `variants` is the URL/tab name of the pricing section. */
export const TAB_IDS = ['details', 'variants', 'images', 'specs', 'discounts', 'status'] as const;
export type TabId = (typeof TAB_IDS)[number];

export const TAB_LABELS: Readonly<Record<TabId, string>> = {
  details: 'Basics',
  variants: 'Sizes and prices',
  images: 'Photos',
  specs: 'Facts',
  discounts: 'Discounts',
  status: 'Show or hide',
};

export const isTabId = (value: string | null): value is TabId =>
  value !== null && (TAB_IDS as readonly string[]).includes(value);

/** Which form a tab belongs to (`discounts` and `status` have none: they save per action). */
export const SECTION_OF_TAB: Readonly<Partial<Record<TabId, SectionId>>> = {
  details: 'details',
  variants: 'pricing',
  images: 'images',
  specs: 'specs',
};

export const TAB_OF_SECTION: Readonly<Record<SectionId, TabId>> = {
  details: 'details',
  pricing: 'variants',
  images: 'images',
  specs: 'specs',
};
