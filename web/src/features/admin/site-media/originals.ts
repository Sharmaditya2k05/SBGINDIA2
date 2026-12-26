import type { SiteMediaSlot } from '@sbg/shared/constants';
import { HERO_ART } from '@/assets/heroes';
import cta from '@/assets/cta.avif';
import homePoster from '@/assets/videos/process-poster-640.webp';
import { USE_PICTURES } from '@/features/applications/images';

/** The built-in picture of every place, for the preview. (This page's own chunk: never part of a public page.) */
export const ORIGINALS: Readonly<Record<SiteMediaSlot, string>> = {
  logo: '/logo/sbg-logo-320.webp',
  'logo.dark': '/logo/sbg-logo-320.webp',
  share: '/og-default.jpg',
  'hero.home': homePoster,
  'hero.uses': HERO_ART.uses.webp[640],
  'use.kitchen': USE_PICTURES.kitchen,
  'use.flooring': USE_PICTURES.flooring,
  'use.staircases': USE_PICTURES.staircases,
  'use.cladding': USE_PICTURES.cladding,
  'use.landscaping': USE_PICTURES.landscaping,
  'hero.visualizer': HERO_ART.visualizer.webp[640],
  'hero.gallery': HERO_ART.gallery.webp[640],
  'hero.contact': HERO_ART.contact.webp[640],
  cta,
};
