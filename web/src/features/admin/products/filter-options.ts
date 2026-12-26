import type { Availability, ProductStatus } from '@sbg/shared/constants';
import type { AdminProductSort } from '@sbg/shared/schemas';
import type { SelectOption } from '@/components/ui/Select';
import { AVAILABILITY_LABELS } from '@/lib/status';

/** Radix Select items need a non-empty value: this stands for "no filter". */
export const ANY = '__any';

export const STATUS_CHIPS: readonly ProductStatus[] = ['PUBLISHED', 'DRAFT', 'ARCHIVED'];

export const SORT_OPTIONS: readonly { value: AdminProductSort; label: string }[] = [
  { value: 'updated', label: 'Recently updated' },
  { value: 'name', label: 'Name (A–Z)' },
  { value: 'price_asc', label: 'Price (low to high)' },
  { value: 'price_desc', label: 'Price (high to low)' },
  { value: 'stock', label: 'Stock (lowest first)' },
];

export const AVAILABILITY_CHOICES: readonly SelectOption[] = [
  { value: ANY, label: 'Any availability' },
  ...(Object.keys(AVAILABILITY_LABELS) as Availability[]).map((value) => ({
    value,
    label: AVAILABILITY_LABELS[value],
  })),
];

export const FEATURED_CHOICES: readonly SelectOption[] = [
  { value: ANY, label: 'Featured or not' },
  { value: 'true', label: 'Featured only' },
  { value: 'false', label: 'Not featured' },
];

export const DISCOUNT_CHOICES: readonly SelectOption[] = [
  { value: ANY, label: 'With or without discount' },
  { value: 'true', label: 'Discount running now' },
  { value: 'false', label: 'No discount now' },
];

export const triState = (value: boolean | null): string => (value === null ? ANY : String(value));
