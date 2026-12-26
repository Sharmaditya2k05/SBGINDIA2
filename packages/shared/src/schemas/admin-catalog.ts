/**
 * Request/response schemas for the catalog administration API (`/admin/*`): dashboard, products
 * (with images, variants, specs, attributes and discounts), the media library, categories,
 * attributes & values, and the home-page content.
 *
 * Conventions
 *  - dates are ISO-8601 strings · money is integer minor units (paise) · percentage discounts are
 *    basis points (1000 = 10 %)
 *  - `version` is the product's optimistic-lock counter: send the one you loaded; a stale value is a
 *    `409 CONFLICT` whose `details` carry the current `{ status, version }`
 *  - "nullable" = the value exists and is empty, "optional" = you may leave the key out. Blank text
 *    sent for a nullable text field is stored as `null`
 *  - every message is written for the person editing the catalog (these are deliberately *not* part of
 *    the customer-facing `MSG` dictionary, which the web app has to translate)
 */
import { z } from 'zod';
import {
  AVAILABILITIES,
  DISCOUNT_TYPES,
  ENQUIRY_STATUSES,
  IMAGE_KINDS,
  PRICE_UNITS,
  PRODUCT_STATUSES,
  type PriceUnit,
  type ProductStatus,
} from '../constants/enums';
import { LIMITS } from '../constants/limits';
import { normaliseYouTubeUrl } from '../utils/youtube';
import { imageSourceSchema } from './catalog';
import { isoDateTimeSchema, paginationQuerySchema, slugSchema, uuidSchema } from './common';
import { publicSiteMediaSchema, type PublicSiteMedia } from './site-media-public';
import type { SiteMediaSlot } from '../constants/site-media';
import type { FieldIssue } from './envelope';
import { publicSettingsSchema } from './settings';

// ─────────────────────────────── Limits ───────────────────────────────

export const ADMIN_CATALOG_LIMITS = {
  name: { min: 2, max: 160 },
  sku: { min: 2, max: 64 },
  shortDescription: LIMITS.shortDescription.max,
  /** Characters of rich text (HTML) per field, before sanitising. */
  richText: 20_000,
  highlights: { maxItems: 8, maxLength: 120 },
  seoTitle: 120,
  seoDescription: 320,
  thicknessOptions: { maxItems: 12, min: 1, max: 500 },
  images: { maxItems: 40, alt: { min: 3, max: 200 } },
  variants: { maxItems: 60 },
  specs: { maxItems: 40 },
  attributeValues: { maxItems: 40 },
  discountLabel: 60,
  /** Largest amount storable in an INTEGER column (paise). */
  priceMaxMinor: 2_147_483_647,
  stockMax: 10_000_000,
  bulkMaxIds: 100,
  home: { featuredMax: 12 },
  /** Published products with tracked stock at or below this count as "low stock". */
  lowStockThreshold: 5,
  /** How long the "undo delete" token stays valid. */
  undoTtlSeconds: 600,
  category: { maxDepth: 2 },
} as const;

// ─────────────────────────────── Building blocks ───────────────────────────────

const VERSION_MESSAGE =
  'Send the version you loaded, so we can tell if someone else changed this meanwhile.';

/** The product's optimistic-lock counter. */
export const adminVersionSchema = z
  .number({ error: VERSION_MESSAGE })
  .int({ error: VERSION_MESSAGE })
  .min(1, { error: VERSION_MESSAGE })
  .meta({
    description:
      'The product version you loaded (optimistic lock). A stale value is 409 CONFLICT with the current { status, version } in error.details.',
  });

/** Optional single-line text: trimmed; blank becomes `null`. */
const optionalText = (max: number, label: string) =>
  z
    .string({ error: `${label} must be text.` })
    .trim()
    .max(max, { error: `Keep ${label.toLowerCase()} under ${String(max)} characters.` })
    .nullable()
    .transform((value) => (value === '' ? null : value));

/** Optional rich text (HTML): sanitised by the API before it is stored; blank becomes `null`. */
const richTextField = (label: string) =>
  z
    .string({ error: `${label} must be text.` })
    .max(ADMIN_CATALOG_LIMITS.richText, {
      error: `${label} is too long (at most 20,000 characters).`,
    })
    .nullable()
    .transform((value) => (value === null || value.trim() === '' ? null : value));

const nameField = (noun: string) =>
  z
    .string({ error: `Enter the ${noun}.` })
    .trim()
    .min(ADMIN_CATALOG_LIMITS.name.min, {
      error: `The ${noun} needs at least ${String(ADMIN_CATALOG_LIMITS.name.min)} characters.`,
    })
    .max(ADMIN_CATALOG_LIMITS.name.max, {
      error: `Keep the ${noun} under ${String(ADMIN_CATALOG_LIMITS.name.max)} characters.`,
    });

/** Upper-case letters, digits and single hyphens, e.g. `EM-07`. Lower case is upper-cased for you. */
export const adminSkuSchema = z
  .string({ error: 'Enter a SKU, like EM-07.' })
  .trim()
  .toUpperCase()
  .min(ADMIN_CATALOG_LIMITS.sku.min, { error: 'Enter a SKU of at least 2 characters.' })
  .max(ADMIN_CATALOG_LIMITS.sku.max, {
    error: `Keep the SKU under ${String(ADMIN_CATALOG_LIMITS.sku.max)} characters.`,
  })
  .regex(/^[A-Z0-9]+(?:-[A-Z0-9]+)*$/, {
    error: 'Use capital letters, numbers and single hyphens only, like EM-07.',
  })
  .meta({
    description:
      'Unique across all products (also products in the trash). Upper-case letters, digits and single hyphens; lower case is upper-cased for you.',
  });

const priceMinorField = z
  .number({ error: 'Enter the price in paise (whole number), for example 18500 for ₹185.' })
  .int({ error: 'The price must be a whole number of paise.' })
  .min(0, { error: 'Enter a price of zero or more.' })
  .max(ADMIN_CATALOG_LIMITS.priceMaxMinor, { error: 'That price is too large.' });

const stockQtyField = z
  .number({ error: 'Enter the stock as a whole number.' })
  .int({ error: 'Stock must be a whole number.' })
  .min(0, { error: 'Stock cannot be negative.' })
  .max(ADMIN_CATALOG_LIMITS.stockMax, { error: 'That stock figure is too large.' });

const thicknessField = z
  .number({ error: 'Enter the thickness in millimetres.' })
  .int({ error: 'Thickness must be a whole number of millimetres.' })
  .min(ADMIN_CATALOG_LIMITS.thicknessOptions.min, { error: 'Thickness must be at least 1 mm.' })
  .max(ADMIN_CATALOG_LIMITS.thicknessOptions.max, { error: 'Thickness cannot exceed 500 mm.' });

const thicknessListField = z
  .array(thicknessField)
  .max(ADMIN_CATALOG_LIMITS.thicknessOptions.maxItems, {
    error: `Add at most ${String(ADMIN_CATALOG_LIMITS.thicknessOptions.maxItems)} thickness options.`,
  })
  .transform((values) => [...new Set(values)].sort((a, b) => a - b));

const highlightsField = z
  .array(
    z
      .string({ error: 'Each highlight must be text.' })
      .trim()
      .max(ADMIN_CATALOG_LIMITS.highlights.maxLength, {
        error: `Keep each highlight under ${String(ADMIN_CATALOG_LIMITS.highlights.maxLength)} characters.`,
      }),
  )
  .max(ADMIN_CATALOG_LIMITS.highlights.maxItems, {
    error: `Add at most ${String(ADMIN_CATALOG_LIMITS.highlights.maxItems)} highlights.`,
  })
  .transform((values) => values.filter((value) => value !== ''));

const dimensionField = z
  .number({ error: 'Enter the size in millimetres.' })
  .int({ error: 'Sizes must be whole millimetres.' })
  .min(1, { error: 'Enter a size of at least 1 mm.' })
  .max(20_000, { error: 'That size is too large.' });

/** `?status=DRAFT,PUBLISHED` and `?status=DRAFT&status=PUBLISHED` both work. */
const queryList = <T extends z.ZodType>(item: T) =>
  z.preprocess((value) => {
    const split = (text: string): string[] =>
      text
        .split(',')
        .map((part) => part.trim())
        .filter(Boolean);
    if (typeof value === 'string') return split(value);
    if (Array.isArray(value)) {
      return (value as unknown[]).flatMap((part) =>
        typeof part === 'string' ? split(part) : [part],
      );
    }
    return value;
  }, z.array(item).max(20));

const queryBoolean = z
  .enum(['true', 'false'], { error: 'Use true or false.' })
  .transform((value) => value === 'true');

const adminIssueSchema = z.object({ path: z.string(), message: z.string() });

// ─────────────────────────────── Product lifecycle (state rules) ───────────────────────────────

export const ADMIN_PRODUCT_ACTIONS = [
  'edit',
  'publish',
  'unpublish',
  'archive',
  'restore',
  'feature',
  'unfeature',
  'duplicate',
  'delete',
] as const;
export type AdminProductAction = (typeof ADMIN_PRODUCT_ACTIONS)[number];

export const ADMIN_PRODUCT_BULK_ACTIONS = [
  'publish',
  'unpublish',
  'archive',
  'delete',
  'feature',
  'unfeature',
] as const;
export type AdminProductBulkAction = (typeof ADMIN_PRODUCT_BULK_ACTIONS)[number];

export interface AdminProductState {
  status: ProductStatus;
  /** True when the product is in the trash (soft-deleted). */
  deleted: boolean;
  isFeatured: boolean;
}

export type AdminProductActionCheck =
  { readonly ok: true } | { readonly ok: false; readonly message: string };

/**
 * Whether `action` may be applied to a product in `state` (status rules only — "is it complete enough
 * to publish?" is a separate check, see `collectPublishIssues`). The API enforces this; the web app
 * uses it to enable/disable buttons.
 *
 *   DRAFT ──publish──▶ PUBLISHED ──unpublish──▶ DRAFT
 *   DRAFT / PUBLISHED ──archive──▶ ARCHIVED ──restore──▶ DRAFT
 *   anything ──delete──▶ trash ──restore──▶ back (an archived product becomes a draft again)
 */
export function checkProductAction(
  action: AdminProductAction,
  state: AdminProductState,
): AdminProductActionCheck {
  const no = (message: string): AdminProductActionCheck => ({ ok: false, message });
  if (state.deleted) {
    if (action === 'restore') return { ok: true };
    return no(
      action === 'delete'
        ? 'This product is already in the trash.'
        : 'This product is in the trash. Restore it first.',
    );
  }
  switch (action) {
    case 'edit':
    case 'duplicate':
    case 'delete':
      return { ok: true };
    case 'publish':
      if (state.status === 'PUBLISHED') return no('This product is already published.');
      if (state.status === 'ARCHIVED')
        return no('Restore this archived product before publishing it.');
      return { ok: true };
    case 'unpublish':
      return state.status === 'PUBLISHED' ? { ok: true } : no('This product is not published.');
    case 'archive':
      return state.status === 'ARCHIVED' ? no('This product is already archived.') : { ok: true };
    case 'restore':
      return state.status === 'ARCHIVED'
        ? { ok: true }
        : no('This product is not archived or in the trash.');
    case 'feature':
      if (state.status !== 'PUBLISHED') return no('Only published products can be featured.');
      return state.isFeatured ? no('This product is already featured.') : { ok: true };
    case 'unfeature':
      return state.isFeatured ? { ok: true } : no('This product is not featured.');
  }
}

/** Every action currently available for a product in `state`. */
export function allowedProductActions(state: AdminProductState): AdminProductAction[] {
  return ADMIN_PRODUCT_ACTIONS.filter((action) => checkProductAction(action, state).ok);
}

// ─────────────────────────────── Publish readiness ───────────────────────────────

export interface PublishCheckInput {
  name: string;
  slug: string;
  sku: string;
  categoryId: string | null;
  /** `false` when the category exists but has been hidden. */
  categoryActive: boolean;
  priceUnit: PriceUnit;
  basePriceMinor: number | null;
  images: readonly { alt: string; isCover: boolean }[];
  variants: readonly { isDefault: boolean }[];
}

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Everything that stops a product going live, one entry per problem (`path` names the field so the
 * editor can highlight it). An empty list means "ready to publish". The API answers
 * `422 VALIDATION_FAILED` with exactly this list in `error.details` when publishing fails.
 */
export function collectPublishIssues(input: PublishCheckInput): FieldIssue[] {
  const issues: FieldIssue[] = [];
  const add = (path: string, message: string): void => {
    issues.push({ path, message });
  };

  if (input.name.trim().length < ADMIN_CATALOG_LIMITS.name.min) add('name', 'Add a product name.');
  if (!SLUG_PATTERN.test(input.slug)) {
    add(
      'slug',
      'Add a web address (slug) for the product page, using lowercase letters, numbers and hyphens.',
    );
  }
  if (input.sku.trim() === '') add('sku', 'Add a SKU.');
  if (input.categoryId === null) add('categoryId', 'Choose a category.');
  else if (!input.categoryActive)
    add('categoryId', 'This category is hidden. Choose an active category.');

  if (input.priceUnit === 'ON_REQUEST') {
    if (input.basePriceMinor !== null) {
      add(
        'basePriceMinor',
        'A price-on-request product should not have a price. Clear it or choose a price unit.',
      );
    }
  } else if (input.basePriceMinor === null) {
    add('basePriceMinor', 'Add a price, or switch the product to “Price on request”.');
  } else if (input.basePriceMinor <= 0) {
    add(
      'basePriceMinor',
      'The price must be above zero. Use “Price on request” if you do not want to show one.',
    );
  }

  if (input.images.length === 0) {
    add('images', 'Add at least one image.');
  } else {
    input.images.forEach((image, index) => {
      if (image.alt.trim() === '') {
        add(
          `images.${String(index)}.alt`,
          'Describe this image (alt text) for people using screen readers.',
        );
      }
    });
    if (!input.images.some((image) => image.isCover)) add('images.cover', 'Choose a cover image.');
  }

  if (input.variants.length > 0 && !input.variants.some((variant) => variant.isDefault)) {
    add('variants', 'Mark one variant as the default.');
  }
  return issues;
}

// ─────────────────────────────── Shared response pieces ───────────────────────────────

export const adminCoverThumbSchema = z.object({
  /** Smallest WebP (else AVIF) derivative of the cover image. */
  url: z.string(),
  /** Pixel width of the derivative `url` points to. */
  w: z.number().int(),
  alt: z.string(),
  dominantColor: z.string().nullable(),
});
export type AdminCoverThumb = z.infer<typeof adminCoverThumbSchema>;

/** A media asset as seen from a product or category (no usage counts). */
export const adminAssetRefSchema = z.object({
  id: uuidSchema,
  filename: z.string(),
  width: z.number().int(),
  height: z.number().int(),
  dominantColor: z.string().nullable(),
  /** Smallest WebP (else AVIF) derivative. */
  thumbUrl: z.string().nullable(),
  sources: z.array(imageSourceSchema),
});
export type AdminAssetRef = z.infer<typeof adminAssetRefSchema>;

const personRefSchema = z.object({ id: uuidSchema, name: z.string() });

// ─────────────────────────────── Dashboard ───────────────────────────────

export const adminDashboardSchema = z.object({
  generatedAt: isoDateTimeSchema,
  products: z.object({
    published: z.number().int(),
    draft: z.number().int(),
    archived: z.number().int(),
    /** Published + draft + archived (the trash is excluded everywhere). */
    total: z.number().int(),
    /** Published products with tracked stock at or below `ADMIN_CATALOG_LIMITS.lowStockThreshold`. */
    lowStock: z.number().int(),
  }),
  enquiries: z.object({
    /** NEW + IN_PROGRESS + QUOTED. */
    open: z.number().int(),
    /** Not opened by any admin yet. */
    unread: z.number().int(),
  }),
  customers: z.object({
    /** Active customer accounts (staff accounts are not counted). */
    active: z.number().int(),
    newLast7Days: z.number().int(),
    newLast30Days: z.number().int(),
  }),
  recentEnquiries: z.array(
    z.object({
      id: uuidSchema,
      ref: z.string(),
      status: z.enum(ENQUIRY_STATUSES),
      customerName: z.string(),
      createdAt: isoDateTimeSchema,
      unread: z.boolean(),
    }),
  ),
  /** Suggested next steps, most urgent first. `href` is a back-office route of the web app. */
  quickActions: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      href: z.string(),
      count: z.number().int().nullable(),
      tone: z.enum(['attention', 'info', 'neutral']),
    }),
  ),
});
export type AdminDashboard = z.infer<typeof adminDashboardSchema>;

// ─────────────────────────────── Products: list ───────────────────────────────

export const ADMIN_PRODUCT_SORTS = ['updated', 'name', 'price_asc', 'price_desc', 'stock'] as const;
export type AdminProductSort = (typeof ADMIN_PRODUCT_SORTS)[number];

/**
 * `GET /admin/products` filters. `category` is a category id or slug. `hasDiscount` means "a discount is
 * valid right now". `deleted` is absent (the trash is hidden), `only` (just the trash) or `include`.
 * Sorts: `updated` (newest edit first) · `name` (A–Z) · `price_asc` / `price_desc` (by the final price;
 * price-on-request last) · `stock` (lowest tracked stock first; untracked last).
 */
export const adminProductListQuerySchema = paginationQuerySchema.extend({
  q: z.string().trim().max(LIMITS.search.max).optional(),
  status: queryList(
    z.enum(PRODUCT_STATUSES, { error: 'Status must be DRAFT, PUBLISHED or ARCHIVED.' }),
  ).optional(),
  category: z.string().trim().min(1).max(LIMITS.slug.max).optional(),
  featured: queryBoolean.optional(),
  hasDiscount: queryBoolean.optional(),
  availability: queryList(z.enum(AVAILABILITIES, { error: 'Unknown availability.' })).optional(),
  deleted: z
    .enum(['only', 'include'], { error: 'Use deleted=only or deleted=include.' })
    .optional(),
  sort: z.enum(ADMIN_PRODUCT_SORTS, { error: 'Unknown sort order.' }).default('updated'),
});
export type AdminProductListQuery = z.output<typeof adminProductListQuerySchema>;

export const adminProductListRowSchema = z.object({
  id: uuidSchema,
  slug: z.string(),
  sku: z.string(),
  name: z.string(),
  status: z.enum(PRODUCT_STATUSES),
  category: z.object({ id: uuidSchema, name: z.string() }),
  priceUnit: z.enum(PRICE_UNITS),
  basePriceMinor: z.number().int().nullable(),
  /** Base price minus the best discount valid right now; null for price on request. */
  finalMinor: z.number().int().nullable(),
  availability: z.enum(AVAILABILITIES),
  /** null = stock is not tracked. */
  stockQty: z.number().int().nullable(),
  isFeatured: z.boolean(),
  featuredRank: z.number().int().nullable(),
  coverThumb: adminCoverThumbSchema.nullable(),
  updatedAt: isoDateTimeSchema,
  version: z.number().int(),
  /** Set when the product is in the trash. */
  deletedAt: isoDateTimeSchema.nullable(),
});
export type AdminProductListRow = z.infer<typeof adminProductListRowSchema>;

// ─────────────────────────────── Products: create / update ───────────────────────────────

/** Price coherence shared by create and update: a per-unit price needs a number, "on request" must not have one. */
function checkPrice(
  value: { priceUnit: PriceUnit; basePriceMinor?: number | null | undefined },
  ctx: z.RefinementCtx,
): void {
  const hasPrice = value.basePriceMinor !== null && value.basePriceMinor !== undefined;
  if (value.priceUnit === 'ON_REQUEST' && hasPrice) {
    ctx.addIssue({
      code: 'custom',
      path: ['basePriceMinor'],
      message:
        'A price-on-request product cannot have a price. Clear the price or choose a price unit.',
    });
  }
  if (value.priceUnit !== 'ON_REQUEST' && !hasPrice) {
    ctx.addIssue({
      code: 'custom',
      path: ['basePriceMinor'],
      message: 'Enter a price, or choose “Price on request”.',
    });
  }
}

/**
 * `POST /admin/products`. The product is always created as a DRAFT — publish it once it is complete.
 * `slug` is generated from the name when omitted (and made unique with `-2`, `-3`, …). `basePriceMinor` is
 * required for per-unit prices and must be absent/null for `ON_REQUEST`.
 */
export const adminProductCreateSchema = z
  .object({
    name: nameField('product name'),
    slug: slugSchema
      .optional()
      .meta({ description: 'Generated from the name when omitted (made unique with -2, -3…).' }),
    sku: adminSkuSchema,
    categoryId: uuidSchema,
    shortDescription: optionalText(
      ADMIN_CATALOG_LIMITS.shortDescription,
      'The short description',
    ).optional(),
    descriptionHtml: richTextField('The description').optional(),
    careNotesHtml: richTextField('The care notes').optional(),
    priceUnit: z
      .enum(PRICE_UNITS, { error: 'Choose a price unit: per sq ft, per slab or on request.' })
      .default('ON_REQUEST'),
    basePriceMinor: priceMinorField.nullable().optional().meta({
      description:
        'Paise (18500 = ₹185). Required for PER_SQ_FT / PER_SLAB; must be absent or null for ON_REQUEST.',
    }),
    availability: z.enum(AVAILABILITIES, { error: 'Choose an availability.' }).default('IN_STOCK'),
    stockQty: stockQtyField.nullable().optional(),
    thicknessOptionsMm: thicknessListField.default([]),
    highlights: highlightsField.default([]),
    seoTitle: optionalText(ADMIN_CATALOG_LIMITS.seoTitle, 'The SEO title').optional(),
    seoDescription: optionalText(
      ADMIN_CATALOG_LIMITS.seoDescription,
      'The SEO description',
    ).optional(),
    /** Selected attribute values (colour family, finishes, origin, applications…), by id. */
    attributeValueIds: z
      .array(uuidSchema)
      .max(ADMIN_CATALOG_LIMITS.attributeValues.maxItems)
      .transform((ids) => [...new Set(ids)])
      .default([]),
    /** Accepted only as `DRAFT`; anything else is refused with a hint. */
    status: z
      .literal('DRAFT', {
        error: 'New products start as drafts. Use the publish action once the product is ready.',
      })
      .optional()
      .meta({
        description: 'Optional. Only "DRAFT" is accepted: products are always created as drafts.',
      }),
  })
  .superRefine(checkPrice);
export type AdminProductCreateInput = z.input<typeof adminProductCreateSchema>;
export type AdminProductCreate = z.output<typeof adminProductCreateSchema>;

/** Names of the fields a `PATCH` can change (everything except `version`). */
export const ADMIN_PRODUCT_PATCH_FIELDS = [
  'name',
  'slug',
  'sku',
  'categoryId',
  'shortDescription',
  'descriptionHtml',
  'careNotesHtml',
  'priceUnit',
  'basePriceMinor',
  'availability',
  'stockQty',
  'thicknessOptionsMm',
  'highlights',
  'seoTitle',
  'seoDescription',
] as const;

/**
 * `PATCH /admin/products/:id` — send `version` plus only the fields that change. `status` and the
 * featured flag have their own actions and are refused here, on purpose: silently ignoring them would
 * make a forgotten "publish" look like a successful save.
 */
export const adminProductUpdateSchema = z
  .object({
    version: adminVersionSchema,
    name: nameField('product name').optional(),
    slug: slugSchema.optional(),
    sku: adminSkuSchema.optional(),
    categoryId: uuidSchema.optional(),
    shortDescription: optionalText(
      ADMIN_CATALOG_LIMITS.shortDescription,
      'The short description',
    ).optional(),
    descriptionHtml: richTextField('The description').optional(),
    careNotesHtml: richTextField('The care notes').optional(),
    priceUnit: z
      .enum(PRICE_UNITS, { error: 'Choose a price unit: per sq ft, per slab or on request.' })
      .optional(),
    basePriceMinor: priceMinorField.nullable().optional(),
    availability: z.enum(AVAILABILITIES, { error: 'Choose an availability.' }).optional(),
    stockQty: stockQtyField.nullable().optional(),
    thicknessOptionsMm: thicknessListField.optional(),
    highlights: highlightsField.optional(),
    seoTitle: optionalText(ADMIN_CATALOG_LIMITS.seoTitle, 'The SEO title').optional(),
    seoDescription: optionalText(
      ADMIN_CATALOG_LIMITS.seoDescription,
      'The SEO description',
    ).optional(),
    status: z
      .never({
        error: 'Use the publish, unpublish, archive or restore actions to change the status.',
      })
      .optional()
      .meta({
        description:
          'Not accepted here (422): use the publish / unpublish / archive / restore actions.',
      }),
    isFeatured: z
      .never({ error: 'Use the feature action to feature a product.' })
      .optional()
      .meta({ description: 'Not accepted here (422): use POST /admin/products/:id/feature.' }),
    featuredRank: z
      .never({ error: 'Use the feature action to set the featured order.' })
      .optional()
      .meta({ description: 'Not accepted here (422): use POST /admin/products/:id/feature.' }),
  })
  .refine((value) => ADMIN_PRODUCT_PATCH_FIELDS.some((field) => value[field] !== undefined), {
    error: 'Send at least one field to change.',
  });
export type AdminProductUpdateInput = z.input<typeof adminProductUpdateSchema>;
export type AdminProductUpdate = z.output<typeof adminProductUpdateSchema>;

// ─────────────────────────────── Products: sub-resources ───────────────────────────────

/** One entry of the full, ordered image list. The first entry with `isCover` is the cover. */
export const adminProductImageInputSchema = z.object({
  assetId: uuidSchema,
  kind: z
    .enum(IMAGE_KINDS, { error: 'Choose the image type: gallery, macro, texture or scene.' })
    .default('GALLERY'),
  alt: z
    .string({ error: 'Describe the image for people using screen readers.' })
    .trim()
    .min(ADMIN_CATALOG_LIMITS.images.alt.min, {
      error: `Describe the image in at least ${String(ADMIN_CATALOG_LIMITS.images.alt.min)} characters (alt text).`,
    })
    .max(ADMIN_CATALOG_LIMITS.images.alt.max, {
      error: `Keep the alt text under ${String(ADMIN_CATALOG_LIMITS.images.alt.max)} characters.`,
    }),
  isCover: z.boolean({ error: 'Say whether this is the cover image.' }).default(false).meta({
    description: 'Exactly one image of a non-empty list must be the cover (not a TEXTURE tile).',
  }),
});

/**
 * `PUT /admin/products/:id/images` — the complete, ordered list (array order = display order). Exactly
 * one image must be the cover when the list is not empty; an asset can appear once; a seamless
 * `TEXTURE` tile cannot be the cover.
 */
export const adminProductImagesPutSchema = z
  .object({
    version: adminVersionSchema,
    images: z.array(adminProductImageInputSchema).max(ADMIN_CATALOG_LIMITS.images.maxItems, {
      error: `Add at most ${String(ADMIN_CATALOG_LIMITS.images.maxItems)} images.`,
    }),
  })
  .superRefine((value, ctx) => {
    const seen = new Set<string>();
    value.images.forEach((image, index) => {
      if (seen.has(image.assetId)) {
        ctx.addIssue({
          code: 'custom',
          path: ['images', index, 'assetId'],
          message: 'This image is already in the list.',
        });
      }
      seen.add(image.assetId);
      if (image.isCover && image.kind === 'TEXTURE') {
        ctx.addIssue({
          code: 'custom',
          path: ['images', index, 'isCover'],
          message: 'A seamless texture tile cannot be the cover image.',
        });
      }
    });
    const covers = value.images.filter((image) => image.isCover).length;
    if (value.images.length > 0 && covers !== 1) {
      ctx.addIssue({
        code: 'custom',
        path: ['images'],
        message: covers === 0 ? 'Choose a cover image.' : 'Only one image can be the cover.',
      });
    }
  });
export type AdminProductImagesPut = z.output<typeof adminProductImagesPutSchema>;

/** `POST /admin/products/:id/images/upload` (multipart) — the text fields next to the `file` part. */
export const adminProductImageUploadFieldsSchema = z.object({
  version: z.coerce.number({ error: VERSION_MESSAGE }).pipe(adminVersionSchema),
  alt: adminProductImageInputSchema.shape.alt,
  kind: adminProductImageInputSchema.shape.kind,
  isCover: z
    .enum(['true', 'false'], { error: 'Use true or false.' })
    .transform((value) => value === 'true')
    .optional(),
});
export type AdminProductImageUploadFields = z.output<typeof adminProductImageUploadFieldsSchema>;

const variantShape = z.object({
  /** Existing variant id — keeps the row (and what refers to it) stable. Without it the SKU is matched. */
  id: uuidSchema.optional(),
  sku: adminSkuSchema,
  /** A value of the "finish" attribute. */
  finishId: uuidSchema.nullable().optional(),
  thicknessMm: thicknessField.nullable().optional(),
  sizeLabel: optionalText(60, 'The size label').optional(),
  lengthMm: dimensionField.nullable().optional(),
  widthMm: dimensionField.nullable().optional(),
  /** null/absent = use the product's unit. */
  priceUnit: z.enum(PRICE_UNITS, { error: 'Choose a price unit.' }).nullable().optional(),
  /** null/absent = use the product's price. */
  priceMinor: priceMinorField.nullable().optional(),
  availability: z.enum(AVAILABILITIES, { error: 'Choose an availability.' }).default('IN_STOCK'),
  stockQty: stockQtyField.nullable().optional(),
  isDefault: z.boolean({ error: 'Say whether this is the default variant.' }).default(false),
});

export const adminProductVariantInputSchema = variantShape.superRefine((variant, ctx) => {
  const hasPrice = variant.priceMinor !== null && variant.priceMinor !== undefined;
  if (variant.priceUnit === 'ON_REQUEST' && hasPrice) {
    ctx.addIssue({
      code: 'custom',
      path: ['priceMinor'],
      message: 'A price-on-request variant cannot have a price.',
    });
  }
  if (variant.priceUnit && variant.priceUnit !== 'ON_REQUEST' && !hasPrice) {
    ctx.addIssue({
      code: 'custom',
      path: ['priceMinor'],
      message: 'Enter this variant’s price, or clear the unit to use the product price.',
    });
  }
});

/**
 * `PUT /admin/products/:id/variants` — the complete set. SKUs are unique across the whole catalog;
 * exactly one variant is the default when the list is not empty. Variants missing from the list are removed.
 */
export const adminProductVariantsPutSchema = z
  .object({
    version: adminVersionSchema,
    variants: z.array(adminProductVariantInputSchema).max(ADMIN_CATALOG_LIMITS.variants.maxItems, {
      error: `Add at most ${String(ADMIN_CATALOG_LIMITS.variants.maxItems)} variants.`,
    }),
  })
  .superRefine((value, ctx) => {
    const skus = new Set<string>();
    value.variants.forEach((variant, index) => {
      if (skus.has(variant.sku)) {
        ctx.addIssue({
          code: 'custom',
          path: ['variants', index, 'sku'],
          message: 'Two variants cannot share a SKU.',
        });
      }
      skus.add(variant.sku);
    });
    const defaults = value.variants.filter((variant) => variant.isDefault).length;
    if (value.variants.length > 0 && defaults !== 1) {
      ctx.addIssue({
        code: 'custom',
        path: ['variants'],
        message:
          defaults === 0
            ? 'Mark one variant as the default.'
            : 'Only one variant can be the default.',
      });
    }
  });
export type AdminProductVariantsPut = z.output<typeof adminProductVariantsPutSchema>;

export const adminProductSpecInputSchema = z.object({
  /** Machine key, unique within the product (`density`, `water-absorption`). */
  key: z
    .string({ error: 'Enter a key for this specification, like “density”.' })
    .trim()
    .toLowerCase()
    .min(1, { error: 'Enter a key for this specification, like “density”.' })
    .max(60, { error: 'Keep the key under 60 characters.' })
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
      error: 'Use lowercase letters, numbers and single hyphens only, like “water-absorption”.',
    }),
  label: z
    .string({ error: 'Enter a label.' })
    .trim()
    .min(1, { error: 'Enter a label.' })
    .max(80, { error: 'Keep the label under 80 characters.' }),
  value: z
    .string({ error: 'Enter a value.' })
    .trim()
    .min(1, { error: 'Enter a value.' })
    .max(200, { error: 'Keep the value under 200 characters.' }),
  unit: optionalText(20, 'The unit').optional(),
  /**
   * Optional explicit position (lower first). Without it the array order is the order; with it, entries
   * are sorted by position (ties keep array order) and renumbered 0…n-1.
   */
  sortOrder: z
    .number({ error: 'The position must be a number.' })
    .int({ error: 'The position must be a whole number.' })
    .min(0, { error: 'The position cannot be negative.' })
    .max(10_000, { error: 'That position is too large.' })
    .optional(),
});

/** `PUT /admin/products/:id/specs` — the complete, ordered specification table. */
export const adminProductSpecsPutSchema = z
  .object({
    version: adminVersionSchema,
    specs: z.array(adminProductSpecInputSchema).max(ADMIN_CATALOG_LIMITS.specs.maxItems, {
      error: `Add at most ${String(ADMIN_CATALOG_LIMITS.specs.maxItems)} specifications.`,
    }),
  })
  .superRefine((value, ctx) => {
    const keys = new Set<string>();
    value.specs.forEach((spec, index) => {
      if (keys.has(spec.key)) {
        ctx.addIssue({
          code: 'custom',
          path: ['specs', index, 'key'],
          message: 'Each specification needs its own key.',
        });
      }
      keys.add(spec.key);
    });
  });
export type AdminProductSpecsPut = z.output<typeof adminProductSpecsPutSchema>;

/**
 * `PUT /admin/products/:id/attributes` — every selected attribute value, by id. Single-choice attributes
 * (colour family, origin) accept at most one value; multi-choice ones (finishes, applications) any number.
 */
export const adminProductAttributesPutSchema = z.object({
  version: adminVersionSchema,
  attributeValueIds: z
    .array(uuidSchema)
    .max(ADMIN_CATALOG_LIMITS.attributeValues.maxItems, {
      error: `Select at most ${String(ADMIN_CATALOG_LIMITS.attributeValues.maxItems)} values.`,
    })
    .transform((ids) => [...new Set(ids)]),
});
export type AdminProductAttributesPut = z.output<typeof adminProductAttributesPutSchema>;

// ─────────────────────────────── Products: lifecycle ───────────────────────────────

/** Body of publish / unpublish / archive / restore. */
export const adminProductVersionBodySchema = z.object({ version: adminVersionSchema });

export const adminProductFeatureSchema = z.object({
  version: adminVersionSchema,
  featured: z.boolean({ error: 'Say whether the product should be featured.' }),
  /** Position among the featured products (0 = first). Omitted: added at the end. */
  rank: z
    .number({ error: 'The featured position must be a number.' })
    .int({ error: 'The featured position must be a whole number.' })
    .min(0, { error: 'The featured position cannot be negative.' })
    .max(10_000, { error: 'That featured position is too large.' })
    .optional(),
});
export type AdminProductFeatureInput = z.input<typeof adminProductFeatureSchema>;

/** `DELETE /admin/products/:id?version=3` — the version is optional here (deletion is not a content edit). */
export const adminProductDeleteQuerySchema = z.object({
  version: z.coerce.number({ error: VERSION_MESSAGE }).pipe(adminVersionSchema).optional(),
});

export const adminProductDeleteResultSchema = z.object({
  id: uuidSchema,
  deletedAt: isoDateTimeSchema,
  /** Send to `POST /admin/products/undo` within `undoExpiresAt` — by the same admin. */
  undoToken: z.string(),
  undoExpiresAt: isoDateTimeSchema,
});
export type AdminProductDeleteResult = z.infer<typeof adminProductDeleteResultSchema>;

export const adminProductUndoSchema = z.object({
  token: z
    .string({ error: 'Send the undo token you received when deleting.' })
    .min(10, { error: 'That undo token is not valid.' })
    .max(4096, { error: 'That undo token is not valid.' }),
});

export const adminProductUndoResultSchema = z.object({
  restored: z.array(adminProductListRowSchema),
});
export type AdminProductUndoResult = z.infer<typeof adminProductUndoResultSchema>;

export const adminProductBulkSchema = z.object({
  action: z.enum(ADMIN_PRODUCT_BULK_ACTIONS, {
    error: 'Choose an action: publish, unpublish, archive, delete, feature or unfeature.',
  }),
  ids: z
    .array(uuidSchema, { error: 'Choose the products to change.' })
    .min(1, { error: 'Choose at least one product.' })
    .max(ADMIN_CATALOG_LIMITS.bulkMaxIds, {
      error: `Choose at most ${String(ADMIN_CATALOG_LIMITS.bulkMaxIds)} products at a time.`,
    })
    .transform((ids) => [...new Set(ids)]),
});
export type AdminProductBulkInput = z.input<typeof adminProductBulkSchema>;

export const adminBulkResultSchema = z.object({
  action: z.enum(ADMIN_PRODUCT_BULK_ACTIONS),
  results: z.array(
    z.object({
      id: uuidSchema,
      ok: z.boolean(),
      error: z
        .object({
          code: z.string(),
          message: z.string(),
          /** For failed publishes: the same `[{ path, message }]` list a single publish returns. */
          details: z.unknown().optional(),
        })
        .optional(),
    }),
  ),
  succeeded: z.number().int(),
  failed: z.number().int(),
  /** Only for `delete` with at least one success. */
  undoToken: z.string().nullable(),
  undoExpiresAt: isoDateTimeSchema.nullable(),
});
export type AdminBulkResult = z.infer<typeof adminBulkResultSchema>;

// ─────────────────────────────── Discounts ───────────────────────────────

const discountLabelField = optionalText(ADMIN_CATALOG_LIMITS.discountLabel, 'The label');

/** Fields common to create and (merged) update, checked together. */
function checkDiscount(
  value: {
    type?: (typeof DISCOUNT_TYPES)[number] | undefined;
    value?: number | undefined;
    startsAt?: string | null | undefined;
    endsAt?: string | null | undefined;
  },
  ctx: z.RefinementCtx,
): void {
  if (value.type === 'PERCENTAGE' && value.value !== undefined && value.value > 10_000) {
    ctx.addIssue({
      code: 'custom',
      path: ['value'],
      message: 'A percentage discount is stored in basis points: use 1 to 10000 (1000 = 10 %).',
    });
  }
  if (value.startsAt && value.endsAt && new Date(value.endsAt) <= new Date(value.startsAt)) {
    ctx.addIssue({
      code: 'custom',
      path: ['endsAt'],
      message: 'The end must be after the start.',
    });
  }
}

const discountValueField = z
  .number({ error: 'Enter the discount amount.' })
  .int({ error: 'The discount must be a whole number.' })
  .min(1, { error: 'The discount must be at least 1.' })
  .max(ADMIN_CATALOG_LIMITS.priceMaxMinor, { error: 'That discount is too large.' });

/**
 * `POST /admin/products/:id/discounts`. `PERCENTAGE`: `value` in basis points (1000 = 10 %).
 * `FLAT`: `value` in paise off the unit price, and less than the price it applies to. Overlapping
 * discounts are allowed — the best valid one wins.
 */
export const adminDiscountCreateSchema = z
  .object({
    type: z.enum(DISCOUNT_TYPES, { error: 'Choose a percentage or a flat amount.' }),
    value: discountValueField,
    label: discountLabelField.optional(),
    startsAt: isoDateTimeSchema.nullable().optional(),
    endsAt: isoDateTimeSchema.nullable().optional(),
    isActive: z.boolean().default(true),
  })
  .superRefine(checkDiscount);
export type AdminDiscountCreateInput = z.input<typeof adminDiscountCreateSchema>;
export type AdminDiscountCreate = z.output<typeof adminDiscountCreateSchema>;

/** `PATCH /admin/discounts/:id` — only the fields that change; the merged result is validated. */
export const adminDiscountUpdateSchema = z
  .object({
    type: z.enum(DISCOUNT_TYPES, { error: 'Choose a percentage or a flat amount.' }).optional(),
    value: discountValueField.optional(),
    label: discountLabelField.optional(),
    startsAt: isoDateTimeSchema.nullable().optional(),
    endsAt: isoDateTimeSchema.nullable().optional(),
    isActive: z.boolean().optional(),
  })
  .superRefine(checkDiscount)
  .refine((value) => Object.keys(value).length > 0, { error: 'Change at least one field.' });
export type AdminDiscountUpdate = z.output<typeof adminDiscountUpdateSchema>;

export const adminDiscountPreviewSchema = z.object({
  /** The product's price before any discount; null for price on request. */
  baseMinor: z.number().int().nullable(),
  /** The price with *this* discount applied (as if it were valid); null for price on request. */
  finalMinor: z.number().int().nullable(),
  percentOff: z.number().int(),
  /** Whether this discount is valid at this moment (active and inside its dates). */
  activeNow: z.boolean(),
});
export type AdminDiscountPreview = z.infer<typeof adminDiscountPreviewSchema>;

export const adminDiscountSchema = z.object({
  id: uuidSchema,
  productId: uuidSchema,
  type: z.enum(DISCOUNT_TYPES),
  value: z.number().int(),
  label: z.string().nullable(),
  startsAt: isoDateTimeSchema.nullable(),
  endsAt: isoDateTimeSchema.nullable(),
  isActive: z.boolean(),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
  preview: adminDiscountPreviewSchema,
});
export type AdminDiscount = z.infer<typeof adminDiscountSchema>;

// ─────────────────────────────── Products: full editing view ───────────────────────────────

export const adminProductImageSchema = z.object({
  /** Stable while the same asset stays in the list. */
  id: uuidSchema,
  assetId: uuidSchema,
  kind: z.enum(IMAGE_KINDS),
  alt: z.string(),
  isCover: z.boolean(),
  sortOrder: z.number().int(),
  asset: adminAssetRefSchema,
});
export type AdminProductImage = z.infer<typeof adminProductImageSchema>;

export const adminProductVariantSchema = z.object({
  id: uuidSchema,
  sku: z.string(),
  finishId: uuidSchema.nullable(),
  finish: z.object({ id: uuidSchema, label: z.string() }).nullable(),
  thicknessMm: z.number().int().nullable(),
  sizeLabel: z.string().nullable(),
  lengthMm: z.number().int().nullable(),
  widthMm: z.number().int().nullable(),
  priceUnit: z.enum(PRICE_UNITS).nullable(),
  priceMinor: z.number().int().nullable(),
  availability: z.enum(AVAILABILITIES),
  stockQty: z.number().int().nullable(),
  isDefault: z.boolean(),
  sortOrder: z.number().int(),
});
export type AdminProductVariant = z.infer<typeof adminProductVariantSchema>;

export const adminProductSpecSchema = z.object({
  id: uuidSchema,
  key: z.string(),
  label: z.string(),
  value: z.string(),
  unit: z.string().nullable(),
  sortOrder: z.number().int(),
});
export type AdminProductSpec = z.infer<typeof adminProductSpecSchema>;

export const adminAttributeSelectionSchema = z.object({
  attributeId: uuidSchema,
  key: z.string(),
  name: z.string(),
  isMulti: z.boolean(),
  values: z.array(
    z.object({
      id: uuidSchema,
      slug: z.string(),
      label: z.string(),
      swatchHex: z.string().nullable(),
    }),
  ),
});
export type AdminAttributeSelection = z.infer<typeof adminAttributeSelectionSchema>;

export const adminProductDetailSchema = z.object({
  id: uuidSchema,
  slug: z.string(),
  sku: z.string(),
  name: z.string(),
  status: z.enum(PRODUCT_STATUSES),
  isFeatured: z.boolean(),
  featuredRank: z.number().int().nullable(),
  publishedAt: isoDateTimeSchema.nullable(),
  /** Set when the product is in the trash. */
  deletedAt: isoDateTimeSchema.nullable(),
  categoryId: uuidSchema,
  category: z.object({ id: uuidSchema, slug: z.string(), name: z.string(), isActive: z.boolean() }),
  shortDescription: z.string().nullable(),
  /** Sanitised HTML (p, br, strong, em, ul, ol, li, h2, h3, blockquote, a). */
  descriptionHtml: z.string().nullable(),
  careNotesHtml: z.string().nullable(),
  priceUnit: z.enum(PRICE_UNITS),
  basePriceMinor: z.number().int().nullable(),
  currency: z.string(),
  /** Base price minus the best discount valid right now. */
  finalMinor: z.number().int().nullable(),
  availability: z.enum(AVAILABILITIES),
  stockQty: z.number().int().nullable(),
  thicknessOptionsMm: z.array(z.number().int()),
  highlights: z.array(z.string()),
  seoTitle: z.string().nullable(),
  seoDescription: z.string().nullable(),
  /** Flat list of the selected attribute value ids (what `PUT …/attributes` takes). */
  attributeValueIds: z.array(uuidSchema),
  /** The same selection grouped by attribute, with labels. */
  attributes: z.array(adminAttributeSelectionSchema),
  images: z.array(adminProductImageSchema),
  variants: z.array(adminProductVariantSchema),
  specs: z.array(adminProductSpecSchema),
  discounts: z.array(adminDiscountSchema),
  /** What still blocks publishing right now (empty = ready). Same entries as a failed publish returns. */
  publishIssues: z.array(adminIssueSchema),
  /** Lifecycle actions available in the current state. */
  allowedActions: z.array(z.enum(ADMIN_PRODUCT_ACTIONS)),
  version: z.number().int(),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
  createdBy: personRefSchema.nullable(),
  updatedBy: personRefSchema.nullable(),
});
export type AdminProductDetail = z.infer<typeof adminProductDetailSchema>;

/** Response of `POST /admin/products/:id/images/upload`. */
export const adminProductImageUploadResultSchema = z.object({
  product: adminProductDetailSchema,
  /** The row that was added to the product's image list. */
  image: adminProductImageSchema,
  /** True when the same file was already in the library and was reused instead of stored again. */
  duplicate: z.boolean(),
});
export type AdminProductImageUploadResult = z.infer<typeof adminProductImageUploadResultSchema>;

// ─────────────────────────────── Media library ───────────────────────────────

export const adminMediaListQuerySchema = paginationQuerySchema.extend({
  /** Case-insensitive part of the file name. */
  q: z.string().trim().max(LIMITS.search.max).optional(),
  /** `true` = only assets no product or category uses. */
  unused: queryBoolean.optional(),
});
export type AdminMediaListQuery = z.output<typeof adminMediaListQuerySchema>;

export const adminMediaAssetSchema = adminAssetRefSchema.extend({
  mimeType: z.string(),
  bytes: z.number().int(),
  usage: z.object({ products: z.number().int(), categories: z.number().int() }),
  createdAt: isoDateTimeSchema,
  createdBy: personRefSchema.nullable(),
});
export type AdminMediaAsset = z.infer<typeof adminMediaAssetSchema>;

/** Response of `POST /admin/media` (multipart, field `file`): the asset, plus whether it already existed. */
export const adminMediaUploadResultSchema = adminMediaAssetSchema.extend({
  duplicate: z.boolean(),
});
export type AdminMediaUploadResult = z.infer<typeof adminMediaUploadResultSchema>;

// ─────────────────────────────── Categories ───────────────────────────────

export const adminCategorySchema = z.object({
  id: uuidSchema,
  slug: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  /** null = top level. Categories nest at most two levels deep. */
  parentId: uuidSchema.nullable(),
  sortOrder: z.number().int(),
  isActive: z.boolean(),
  image: adminAssetRefSchema.nullable(),
  productCount: z.object({
    /** Published and not deleted. */
    published: z.number().int(),
    /** Any status, not deleted. */
    total: z.number().int(),
  }),
  childCount: z.number().int(),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
});
export type AdminCategory = z.infer<typeof adminCategorySchema>;

const categoryFields = {
  name: nameField('category name'),
  slug: slugSchema,
  description: optionalText(500, 'The description'),
  parentId: uuidSchema.nullable(),
  imageAssetId: uuidSchema.nullable(),
  sortOrder: z
    .number({ error: 'The position must be a number.' })
    .int({ error: 'The position must be a whole number.' })
    .min(0, { error: 'The position cannot be negative.' })
    .max(100_000, { error: 'That position is too large.' }),
  isActive: z.boolean({ error: 'Say whether the category is visible.' }),
};

/** `POST /admin/categories` — `slug` is generated from the name when omitted. */
export const adminCategoryCreateSchema = z.object({
  name: categoryFields.name,
  slug: categoryFields.slug.optional(),
  description: categoryFields.description.optional(),
  parentId: categoryFields.parentId.optional(),
  imageAssetId: categoryFields.imageAssetId.optional(),
  sortOrder: categoryFields.sortOrder.optional(),
  isActive: categoryFields.isActive.default(true),
});
export type AdminCategoryCreateInput = z.input<typeof adminCategoryCreateSchema>;
export type AdminCategoryCreate = z.output<typeof adminCategoryCreateSchema>;

/** `PATCH /admin/categories/:id`. */
export const adminCategoryUpdateSchema = z
  .object({
    name: categoryFields.name.optional(),
    slug: categoryFields.slug.optional(),
    description: categoryFields.description.optional(),
    parentId: categoryFields.parentId.optional(),
    imageAssetId: categoryFields.imageAssetId.optional(),
    sortOrder: categoryFields.sortOrder.optional(),
    isActive: categoryFields.isActive.optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { error: 'Change at least one field.' });
export type AdminCategoryUpdate = z.output<typeof adminCategoryUpdateSchema>;

/** A bare array is accepted as shorthand for `{ items: [...] }`. */
const itemsOrBareArray = (value: unknown): unknown =>
  Array.isArray(value) ? { items: value } : value;

export const adminCategoryOrderItemSchema = z.object({
  id: uuidSchema,
  parentId: uuidSchema.nullable(),
  sortOrder: categoryFields.sortOrder,
});

/**
 * `PUT /admin/categories/order` — new parent and position for the listed categories (categories you
 * leave out keep theirs). No cycles, at most two levels.
 */
export const adminCategoryOrderBodySchema = z.object({
  items: z
    .array(adminCategoryOrderItemSchema)
    .min(1, { error: 'Send at least one category.' })
    .max(500, { error: 'Too many categories in one request.' }),
});
/** What the route parses with: the body above, or a bare array of its items. */
export const adminCategoryOrderSchema = z.preprocess(
  itemsOrBareArray,
  adminCategoryOrderBodySchema,
);
export type AdminCategoryOrder = z.output<typeof adminCategoryOrderSchema>;

// ─────────────────────────────── Attributes & values ───────────────────────────────

export const adminAttributeValueSchema = z.object({
  id: uuidSchema,
  attributeId: uuidSchema,
  slug: z.string(),
  label: z.string(),
  /** `#RRGGBB`, only used for colour attributes. */
  swatchHex: z.string().nullable(),
  sortOrder: z.number().int(),
  isActive: z.boolean(),
  usage: z.object({
    /** Products (any status, including the trash) tagged with this value. */
    products: z.number().int(),
    /** Variants that use this value as their finish. */
    variants: z.number().int(),
  }),
});
export type AdminAttributeValue = z.infer<typeof adminAttributeValueSchema>;

export const adminAttributeSchema = z.object({
  id: uuidSchema,
  /** Stable machine key. Built-in attributes (`isSystem`) keep theirs. */
  key: z.string(),
  name: z.string(),
  isFilterable: z.boolean(),
  /** false = a product takes one value (colour family, origin); true = several (finishes, applications). */
  isMulti: z.boolean(),
  isSystem: z.boolean(),
  sortOrder: z.number().int(),
  valueCount: z.number().int(),
  /** Distinct products using any value of this attribute. */
  productCount: z.number().int(),
  values: z.array(adminAttributeValueSchema),
});
export type AdminAttribute = z.infer<typeof adminAttributeSchema>;

const attributeSortOrder = categoryFields.sortOrder;

export const adminAttributeCreateSchema = z.object({
  /** Lowercase kebab-case, unique. Generated from the name when omitted. */
  key: z
    .string({ error: 'Enter a key, like “grain-pattern”.' })
    .trim()
    .toLowerCase()
    .min(2, { error: 'Enter a key of at least 2 characters.' })
    .max(40, { error: 'Keep the key under 40 characters.' })
    .regex(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/, {
      error: 'Use lowercase letters, numbers and single hyphens, starting with a letter.',
    })
    .optional(),
  name: nameField('name'),
  isFilterable: z.boolean().default(true),
  isMulti: z.boolean().default(false),
  sortOrder: attributeSortOrder.optional(),
});
export type AdminAttributeCreateInput = z.input<typeof adminAttributeCreateSchema>;
export type AdminAttributeCreate = z.output<typeof adminAttributeCreateSchema>;

export const adminAttributeUpdateSchema = z
  .object({
    key: adminAttributeCreateSchema.shape.key,
    name: nameField('name').optional(),
    isFilterable: z.boolean().optional(),
    isMulti: z.boolean().optional(),
    sortOrder: attributeSortOrder.optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { error: 'Change at least one field.' });
export type AdminAttributeUpdate = z.output<typeof adminAttributeUpdateSchema>;

const swatchField = z
  .string({ error: 'Enter a colour like #8A8D92.' })
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, { error: 'Enter a colour as #RRGGBB, like #8A8D92.' })
  .transform((value) => value.toUpperCase());

export const adminAttributeValueCreateSchema = z.object({
  /** Generated from the label when omitted (unique within the attribute). */
  slug: slugSchema.optional(),
  label: nameField('label'),
  swatchHex: swatchField.nullable().optional(),
  sortOrder: attributeSortOrder.optional(),
  isActive: z.boolean().default(true),
});
export type AdminAttributeValueCreateInput = z.input<typeof adminAttributeValueCreateSchema>;
export type AdminAttributeValueCreate = z.output<typeof adminAttributeValueCreateSchema>;

export const adminAttributeValueUpdateSchema = z
  .object({
    slug: slugSchema.optional(),
    label: nameField('label').optional(),
    swatchHex: swatchField.nullable().optional(),
    sortOrder: attributeSortOrder.optional(),
    isActive: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, { error: 'Change at least one field.' });
export type AdminAttributeValueUpdate = z.output<typeof adminAttributeValueUpdateSchema>;

/** `PUT /admin/attributes/:id/values/order` — positions for (some of) the attribute's values. */
export const adminAttributeValueOrderBodySchema = z.object({
  items: z
    .array(z.object({ id: uuidSchema, sortOrder: attributeSortOrder }))
    .min(1, { error: 'Send at least one value.' })
    .max(500, { error: 'Too many values in one request.' }),
});
/** What the route parses with: the body above, or a bare array of its items. */
export const adminAttributeValueOrderSchema = z.preprocess(
  itemsOrBareArray,
  adminAttributeValueOrderBodySchema,
);
export type AdminAttributeValueOrder = z.output<typeof adminAttributeValueOrderSchema>;

// ─────────────────────────────── Home content ───────────────────────────────

/**
 * The YouTube video of the home page (D-333). Any normal YouTube address goes in; what comes out is the one stored
 * form (`https://www.youtube.com/watch?v=ID[&t=Ns]`) — or `null` for blank, which removes the video.
 */
const homeVideoInputSchema = z
  .string({ error: 'Paste a YouTube link.' })
  .trim()
  .max(2048, { error: 'That link is too long.' })
  .nullable()
  .transform((value) => (value === null || value === '' ? null : value))
  .transform((value, ctx) => {
    if (value === null) return null;
    const normalised = normaliseYouTubeUrl(value);
    if (normalised === null) {
      ctx.addIssue({
        code: 'custom',
        message: 'This is not a YouTube link. Paste the address of a YouTube video.',
      });
      return z.NEVER;
    }
    return normalised;
  });

/**
 * `PUT /admin/content/home` — send the featured stones, the video or both; a part you leave out stays as it is.
 * `featuredProductIds` is the complete ordered list (at most 12 published products) and replaces the
 * previous one: products not in it stop being featured.
 */
export const adminHomeContentUpdateSchema = z
  .object({
    featuredProductIds: z
      .array(uuidSchema)
      .max(ADMIN_CATALOG_LIMITS.home.featuredMax, {
        error: `Feature at most ${String(ADMIN_CATALOG_LIMITS.home.featuredMax)} products on the home page.`,
      })
      .optional(),
    /** A YouTube address, or `null` / blank to take the video off the home page. */
    homeVideoUrl: homeVideoInputSchema.optional(),
  })
  .superRefine((value, ctx) => {
    if (value.featuredProductIds === undefined && value.homeVideoUrl === undefined) {
      ctx.addIssue({
        code: 'custom',
        path: [],
        message: 'Send featuredProductIds, homeVideoUrl or both.',
      });
    }
    const seen = new Set<string>();
    value.featuredProductIds?.forEach((id, index) => {
      if (seen.has(id)) {
        ctx.addIssue({
          code: 'custom',
          path: ['featuredProductIds', index],
          message: 'This product is already in the list.',
        });
      }
      seen.add(id);
    });
  });
export type AdminHomeContentUpdateInput = z.input<typeof adminHomeContentUpdateSchema>;
export type AdminHomeContentUpdate = z.output<typeof adminHomeContentUpdateSchema>;

export const adminHomeContentSchema = z.object({
  /** Ordered ids of the featured products (what the home page shows). */
  featuredProductIds: z.array(uuidSchema),
  featuredProducts: z.array(adminProductListRowSchema),
  /** The normalised YouTube address shown on the home page, or `null` while there is none. */
  homeVideoUrl: z.string().nullable(),
});
export type AdminHomeContent = z.infer<typeof adminHomeContentSchema>;

/**
 * `GET /site/settings/public` = the public settings plus the home page video.
 */
export const publicSettingsWithHomeSchema = publicSettingsSchema.extend({
  /** The YouTube video of the home page (a `watch?v=` address) or `null`; a malformed stored value reads as none (the page checks it again with `parseYouTubeUrl`). */
  homeVideoUrl: z.string().nullable().optional().catch(null),
  /** `true` once the go-live is confirmed (D-382); anything else (or a missing value) reads as "still in testing". */
  siteLive: z.boolean().optional().catch(false),
  /** The logo, hero films and pictures a Super Admin changed, by slot (D-395). Missing = the originals everywhere. */
  media: z.record(z.string(), publicSiteMediaSchema).optional().catch(undefined),
});
export type PublicSettingsWithHome = Omit<z.infer<typeof publicSettingsWithHomeSchema>, 'media'> & {
  media?: Partial<Record<SiteMediaSlot, PublicSiteMedia>> | undefined;
};
