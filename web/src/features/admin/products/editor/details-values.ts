import type { Availability } from '@sbg/shared/constants';
import type { AdminProductDetail, FieldIssue } from '@sbg/shared/schemas';
import { deepEqual } from './deep-equal';
import { buildPrice } from './price-values';
import type { PriceValues } from './price-values';

/**
 * The Details tab as a form holds it — what people type: one highlight per line, thickness as
 * "18, 20, 30", stock as text (empty = not tracked). `attributeValueIds` is the flat list of chosen
 * values across every attribute (colour, finish, origin, application, …).
 */
export interface DetailsValues {
  name: string;
  slug: string;
  sku: string;
  categoryId: string;
  shortDescription: string;
  descriptionHtml: string;
  careNotesHtml: string;
  highlights: string;
  thicknessOptions: string;
  availability: Availability;
  stockQty: string;
  seoTitle: string;
  seoDescription: string;
  attributeValueIds: string[];
}

/** Creating a product also asks for its price (it can still be changed later under Variants & prices). */
export type CreateValues = DetailsValues & PriceValues;

export const EMPTY_DETAILS: DetailsValues = {
  name: '',
  slug: '',
  sku: '',
  categoryId: '',
  shortDescription: '',
  descriptionHtml: '',
  careNotesHtml: '',
  highlights: '',
  thicknessOptions: '',
  availability: 'IN_STOCK',
  stockQty: '',
  seoTitle: '',
  seoDescription: '',
  attributeValueIds: [],
};

export const EMPTY_CREATE: CreateValues = {
  ...EMPTY_DETAILS,
  priceUnit: 'PER_SQ_FT',
  basePrice: '',
};

export function toDetailsValues(product: AdminProductDetail): DetailsValues {
  return {
    name: product.name,
    slug: product.slug,
    sku: product.sku,
    categoryId: product.categoryId,
    shortDescription: product.shortDescription ?? '',
    descriptionHtml: product.descriptionHtml ?? '',
    careNotesHtml: product.careNotesHtml ?? '',
    highlights: product.highlights.join('\n'),
    thicknessOptions: product.thicknessOptionsMm.join(', '),
    availability: product.availability,
    stockQty: product.stockQty === null ? '' : String(product.stockQty),
    seoTitle: product.seoTitle ?? '',
    seoDescription: product.seoDescription ?? '',
    attributeValueIds: [...product.attributeValueIds],
  };
}

const blankToNull = (text: string): string | null => (text.trim() === '' ? null : text);

/** One entry per non-blank line. */
export const highlightLines = (text: string): string[] =>
  text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== '');

/** `"18, 20 30"` → `{ values: [18, 20, 30], bad: [] }`; words that are not whole numbers land in `bad`. */
export function parseThickness(text: string): { values: number[]; bad: string[] } {
  const values: number[] = [];
  const bad: string[] = [];
  for (const token of text.split(/[\s,;]+/).filter(Boolean)) {
    if (/^\d{1,6}$/.test(token)) values.push(Number(token));
    else bad.push(token);
  }
  return { values, bad };
}

/**
 * The editable fields as the API's request fields (`PATCH` names, blank → `null`), plus what could
 * not be converted. Highlights, thickness and stock are parsed here; everything else is the text as typed.
 */
export function buildDetailsFields(values: DetailsValues): {
  fields: Record<string, unknown>;
  issues: FieldIssue[];
} {
  const issues: FieldIssue[] = [];
  const fields: Record<string, unknown> = {
    name: values.name,
    slug: values.slug.trim(),
    sku: values.sku,
    shortDescription: blankToNull(values.shortDescription),
    descriptionHtml: blankToNull(values.descriptionHtml),
    careNotesHtml: blankToNull(values.careNotesHtml),
    availability: values.availability,
    highlights: highlightLines(values.highlights),
    seoTitle: blankToNull(values.seoTitle),
    seoDescription: blankToNull(values.seoDescription),
  };

  if (values.categoryId === '') {
    issues.push({ path: 'categoryId', message: 'Choose a category.' });
  } else {
    fields['categoryId'] = values.categoryId;
  }

  const stock = values.stockQty.trim();
  if (stock === '') fields['stockQty'] = null;
  else if (/^\d{1,9}$/.test(stock)) fields['stockQty'] = Number(stock);
  else
    issues.push({
      path: 'stockQty',
      message: 'Enter the stock as a whole number, or leave it empty.',
    });

  const thickness = parseThickness(values.thicknessOptions);
  if (thickness.bad.length > 0) {
    issues.push({
      path: 'thicknessOptionsMm',
      message: `“${thickness.bad[0] ?? ''}” is not a thickness. Use whole millimetres separated by commas, like 18, 20, 30.`,
    });
  } else {
    fields['thicknessOptionsMm'] = thickness.values;
  }
  return { fields, issues };
}

/** The `POST /admin/products` body for the create form. A blank slug is left out (the API makes one). */
export function buildCreatePayload(values: CreateValues): {
  payload: Record<string, unknown>;
  issues: FieldIssue[];
} {
  const { fields, issues } = buildDetailsFields(values);
  const price = buildPrice(values);
  const payload: Record<string, unknown> = {
    ...fields,
    priceUnit: price.priceUnit,
    basePriceMinor: price.basePriceMinor,
    attributeValueIds: values.attributeValueIds,
  };
  if (fields['slug'] === '') delete payload['slug'];
  return { payload, issues: [...issues, ...price.issues] };
}

/** Only the fields that differ from what is saved (what `PATCH` is sent). */
export function detailsPatch(values: DetailsValues, saved: DetailsValues): Record<string, unknown> {
  const next = buildDetailsFields(values).fields;
  const before = buildDetailsFields(saved).fields;
  const patch: Record<string, unknown> = {};
  for (const key of Object.keys(next)) {
    if (!deepEqual(next[key], before[key])) patch[key] = next[key];
  }
  return patch;
}

/** Same chosen attribute values, in any order. */
export function sameAttributes(a: readonly string[], b: readonly string[]): boolean {
  const left = [...a].sort();
  const right = [...b].sort();
  return left.length === right.length && left.every((id, index) => id === right[index]);
}

/** Where an API error path is shown on the Details form (`''` = nowhere in particular). */
export function detailsFieldFor(path: string): string {
  const head = path.split('.')[0] ?? '';
  switch (head) {
    case 'thicknessOptionsMm':
      return 'thicknessOptions';
    case 'basePriceMinor':
      return 'basePrice';
    case 'status':
    case 'isFeatured':
    case 'featuredRank':
    case 'version':
      return '';
    default:
      return head;
  }
}
