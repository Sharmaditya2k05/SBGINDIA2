import { cladding } from './cladding';
import { flooring } from './flooring';
import { kitchen } from './kitchen';
import { landscaping } from './landscaping';
import { staircases } from './staircases';
import { type ApplicationSlug, USES } from '../uses';
import type { ApplicationCopy } from './types';

export { APPLICATION_SLUGS, type ApplicationSlug, isApplicationSlug } from '../uses';
export { GUIDE_SECTION_IDS } from './types';
export type { ApplicationCopy, FaqEntry, GlanceItem, GuideSection, GuideSectionId } from './types';

/** The five application guides (general expertise). */
export const APPLICATIONS: Readonly<Record<ApplicationSlug, ApplicationCopy>> = {
  kitchen: { ...USES.kitchen, ...kitchen },
  flooring: { ...USES.flooring, ...flooring },
  staircases: { ...USES.staircases, ...staircases },
  cladding: { ...USES.cladding, ...cladding },
  landscaping: { ...USES.landscaping, ...landscaping },
};
