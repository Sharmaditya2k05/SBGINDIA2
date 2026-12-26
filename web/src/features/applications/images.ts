import cladding from '@/assets/uses/cladding.avif';
import flooring from '@/assets/uses/flooring.avif';
import kitchen from '@/assets/uses/kitchen.avif';
import landscaping from '@/assets/uses/landscaping.avif';
import staircases from '@/assets/uses/staircases.avif';
import type { ApplicationSlug } from '@/content/uses';

/**
 * The built-in picture of each place (1200 × 900), made by `scripts/gen-use-pictures.ts` from the catalogue's stones. A
 * Super Admin puts a photograph in their place in Admin → Logo and media (slots `use.kitchen` …).
 */
export const USE_PICTURES: Readonly<Record<ApplicationSlug, string>> = {
  kitchen,
  flooring,
  staircases,
  cladding,
  landscaping,
};
