import { ADMIN_CATALOG_LIMITS } from '@sbg/shared/schemas';

/** What search engines show before they cut a title / description off (a guide, not a rule). */
export const SEO_TITLE_GOAL = 60;
export const SEO_DESCRIPTION_GOAL = 160;

export const SEO_TITLE_MAX = ADMIN_CATALOG_LIMITS.seoTitle;
export const SEO_DESCRIPTION_MAX = ADMIN_CATALOG_LIMITS.seoDescription;
export const SHORT_DESCRIPTION_MAX = ADMIN_CATALOG_LIMITS.shortDescription;
export const HIGHLIGHTS_MAX = ADMIN_CATALOG_LIMITS.highlights.maxItems;
export const HIGHLIGHT_LENGTH_MAX = ADMIN_CATALOG_LIMITS.highlights.maxLength;
