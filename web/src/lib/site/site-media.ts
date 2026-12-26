import type { SiteMediaSlot } from '@sbg/shared/constants';
import type { PublicSiteMedia } from '@sbg/shared/schemas';
import { usePublicSettings } from './public-settings';

/**
 * What a Super Admin put in place of a built-in logo, hero film or picture (D-395), or `undefined` while the original is
 * shown. It comes with the public settings, so the pre-rendered page already has it and nothing extra is asked for.
 */
export const useSiteMedia = (slot: SiteMediaSlot): PublicSiteMedia | undefined =>
  usePublicSettings().media?.[slot];
