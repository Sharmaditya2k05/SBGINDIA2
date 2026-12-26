import { z } from 'zod';
import { AVAILABILITIES, IMAGE_KINDS, PRICE_UNITS, DISCOUNT_TYPES } from '../constants/enums';
import { LIMITS } from '../constants/limits';
import { isoDateTimeSchema, slugSchema, uuidSchema } from './common';

// ─────────────────────────────── Query ───────────────────────────────

export const CATALOG_SORTS = [
  'featured',
  'newest',
  'price_asc',
  'price_desc',
  'relevance',
] as const;
export type CatalogSort = (typeof CATALOG_SORTS)[number];

/** `?finish=a&finish=b` and `?finish=a,b` both arrive as string | string[]. */
const listOf = <T extends z.ZodType>(item: T) =>
  z.preprocess(
    (value) =>
      typeof value === 'string'
        ? value
            .split(',')
            .map((part) => part.trim())
            .filter(Boolean)
        : Array.isArray(value)
          ? (value as unknown[]).flatMap((part) =>
              typeof part === 'string' ? part.split(',').map((p) => p.trim()) : [part],
            )
          : value,
    z.array(item).max(20),
  );

/** Filters shared by the listing and the facet counts. Prices are **rupees** in the URL. */
export const catalogFiltersSchema = z.object({
  q: z.string().trim().max(LIMITS.search.max).optional(),
  category: slugSchema.optional(),
  color: listOf(slugSchema).optional(),
  finish: listOf(slugSchema).optional(),
  origin: listOf(slugSchema).optional(),
  application: listOf(slugSchema).optional(),
  thickness: listOf(z.coerce.number().int().min(1).max(200)).optional(),
  availability: listOf(z.enum(AVAILABILITIES)).optional(),
  priceMin: z.coerce.number().int().min(0).max(100_000_000).optional(),
  priceMax: z.coerce.number().int().min(0).max(100_000_000).optional(),
  featured: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
});
export type CatalogFilters = z.infer<typeof catalogFiltersSchema>;

export const catalogQuerySchema = catalogFiltersSchema.extend({
  sort: z.enum(CATALOG_SORTS).default('featured'),
  limit: z.coerce.number().int().min(1).max(LIMITS.page.max).default(LIMITS.page.default),
  cursor: z.string().min(1).max(500).optional(),
});
export type CatalogQuery = z.infer<typeof catalogQuerySchema>;

export const suggestQuerySchema = z.object({ q: z.string().trim().min(1).max(LIMITS.search.max) });

// ─────────────────────────────── DTOs ───────────────────────────────

export const IMAGE_FORMATS_DTO = ['avif', 'webp', 'jpeg'] as const;

export const imageSourceSchema = z.object({
  w: z.number().int(),
  format: z.enum(IMAGE_FORMATS_DTO),
  url: z.string(),
});

export const imageDtoSchema = z.object({
  id: uuidSchema,
  kind: z.enum(IMAGE_KINDS),
  alt: z.string(),
  width: z.number().int(),
  height: z.number().int(),
  /** ~16 px blurred WebP data URI for blur-up. */
  blurDataUrl: z.string().nullable(),
  dominantColor: z.string().nullable(),
  sources: z.array(imageSourceSchema),
});
export type ImageDto = z.infer<typeof imageDtoSchema>;

export const priceDtoSchema = z.object({
  unit: z.enum(PRICE_UNITS),
  currency: z.string().length(3),
  /** null ⇒ price on request */
  baseMinor: z.number().int().nullable(),
  finalMinor: z.number().int().nullable(),
  discount: z
    .object({
      type: z.enum(DISCOUNT_TYPES),
      value: z.number().int(),
      label: z.string().nullable(),
      endsAt: isoDateTimeSchema.nullable(),
      percentOff: z.number().int(),
    })
    .nullable(),
});
export type PriceDto = z.infer<typeof priceDtoSchema>;

export const facetRefSchema = z.object({
  slug: z.string(),
  label: z.string(),
  swatchHex: z.string().nullable(),
});
export type FacetRef = z.infer<typeof facetRefSchema>;

export const productCardSchema = z.object({
  id: uuidSchema,
  slug: z.string(),
  sku: z.string(),
  name: z.string(),
  shortDescription: z.string().nullable(),
  cover: imageDtoSchema.nullable(),
  /** Close-up shown on hover/focus. */
  macro: imageDtoSchema.nullable(),
  category: z.object({ slug: z.string(), name: z.string() }),
  color: facetRefSchema.nullable(),
  origin: facetRefSchema.nullable(),
  finishes: z.array(facetRefSchema),
  applications: z.array(facetRefSchema),
  thicknessOptionsMm: z.array(z.number().int()),
  availability: z.enum(AVAILABILITIES),
  price: priceDtoSchema,
  isFeatured: z.boolean(),
  isNew: z.boolean(),
});
export type ProductCard = z.infer<typeof productCardSchema>;

export const productSpecSchema = z.object({
  key: z.string(),
  label: z.string(),
  value: z.string(),
  unit: z.string().nullable(),
});

export const productVariantSchema = z.object({
  id: uuidSchema,
  sku: z.string(),
  finish: facetRefSchema.nullable(),
  thicknessMm: z.number().int().nullable(),
  sizeLabel: z.string().nullable(),
  availability: z.enum(AVAILABILITIES),
  isDefault: z.boolean(),
  price: priceDtoSchema,
});

export const productDetailSchema = productCardSchema.extend({
  gallery: z.array(imageDtoSchema),
  /** Seamless tile for the visualizer. */
  texture: imageDtoSchema.nullable(),
  descriptionHtml: z.string().nullable(),
  careNotesHtml: z.string().nullable(),
  highlights: z.array(z.string()),
  specs: z.array(productSpecSchema),
  variants: z.array(productVariantSchema),
  seo: z.object({ title: z.string(), description: z.string().nullable() }),
  publishedAt: isoDateTimeSchema.nullable(),
  updatedAt: isoDateTimeSchema,
});
export type ProductDetail = z.infer<typeof productDetailSchema>;

// ─────────────────────────────── Facets ───────────────────────────────

const countedRef = facetRefSchema.extend({ count: z.number().int() });

export const catalogFacetsSchema = z.object({
  category: z.array(
    z.object({
      slug: z.string(),
      label: z.string(),
      count: z.number().int(),
    }),
  ),
  color: z.array(countedRef),
  finish: z.array(countedRef),
  origin: z.array(countedRef),
  application: z.array(countedRef),
  thickness: z.array(z.object({ value: z.number().int(), count: z.number().int() })),
  availability: z.array(z.object({ value: z.enum(AVAILABILITIES), count: z.number().int() })),
  /** Min/max **final** unit price (minor units) among priced products matching the other filters. */
  price: z.object({ minMinor: z.number().int().nullable(), maxMinor: z.number().int().nullable() }),
  total: z.number().int(),
});
export type CatalogFacets = z.infer<typeof catalogFacetsSchema>;

export const suggestionSchema = z.object({
  slug: z.string(),
  name: z.string(),
  sku: z.string(),
  color: z.string().nullable(),
});
export type Suggestion = z.infer<typeof suggestionSchema>;

// ─────────────────────────────── URL helpers ───────────────────────────────

/** Serialise filters to a stable query string (used by the web app to sync filters with the URL). */
export function catalogQueryToSearchParams(query: Partial<CatalogQuery>): URLSearchParams {
  const params = new URLSearchParams();
  type Scalar = string | number | boolean;
  const put = (key: string, value: Scalar | readonly Scalar[] | null | undefined): void => {
    if (value === undefined || value === null || value === '') return;
    if (typeof value === 'object') {
      if (value.length > 0) params.set(key, value.map(String).join(','));
      return;
    }
    params.set(key, String(value));
  };
  put('q', query.q);
  put('category', query.category);
  put('color', query.color);
  put('finish', query.finish);
  put('origin', query.origin);
  put('application', query.application);
  put('thickness', query.thickness);
  put('availability', query.availability);
  put('priceMin', query.priceMin);
  put('priceMax', query.priceMax);
  if (query.sort && query.sort !== 'featured') put('sort', query.sort);
  put('featured', query.featured);
  return params;
}

// ─────────────────────────────── Taxonomy ───────────────────────────────

export const categoryDtoSchema = z.object({
  slug: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  parentSlug: z.string().nullable(),
  productCount: z.number().int(),
});
export type CategoryDto = z.infer<typeof categoryDtoSchema>;

export const attributeDtoSchema = z.object({
  key: z.string(),
  name: z.string(),
  isMulti: z.boolean(),
  values: z.array(facetRefSchema),
});
export type AttributeDto = z.infer<typeof attributeDtoSchema>;

export const sitemapEntrySchema = z.object({ slug: z.string(), updatedAt: isoDateTimeSchema });
export type SitemapEntry = z.infer<typeof sitemapEntrySchema>;
