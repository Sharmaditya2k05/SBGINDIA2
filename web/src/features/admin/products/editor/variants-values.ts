import type { Availability, PriceUnit } from '@sbg/shared/constants';
import type { AdminProductDetail, AdminProductVariantsPut, FieldIssue } from '@sbg/shared/schemas';
import { formatRupeesInput, parseRupees } from '@/lib/admin/products/money';
import { buildPrice, priceValuesOf } from './price-values';
import type { PriceValues } from './price-values';

/** A variant as `PUT …/variants` takes it. */
export type VariantPayload = AdminProductVariantsPut['variants'][number];

/** One variant as the form holds it — numbers and rupees as typed. */
export interface VariantRow {
  /** The saved variant's id; empty for a new one. Keeps the row (and what refers to it) stable. */
  variantId: string;
  sku: string;
  /** A value of the "finish" attribute; empty = none. */
  finishId: string;
  thicknessMm: string;
  sizeLabel: string;
  lengthMm: string;
  widthMm: string;
  /** `inherit` = use the product's unit. */
  priceUnit: PriceUnit | 'inherit';
  /** Rupees as typed; empty = use the product's price. */
  price: string;
  availability: Availability;
  stockQty: string;
  isDefault: boolean;
}

export interface PricingValues extends PriceValues {
  variants: VariantRow[];
}

export function toVariantRow(variant: AdminProductDetail['variants'][number]): VariantRow {
  return {
    variantId: variant.id,
    sku: variant.sku,
    finishId: variant.finishId ?? '',
    thicknessMm: variant.thicknessMm === null ? '' : String(variant.thicknessMm),
    sizeLabel: variant.sizeLabel ?? '',
    lengthMm: variant.lengthMm === null ? '' : String(variant.lengthMm),
    widthMm: variant.widthMm === null ? '' : String(variant.widthMm),
    priceUnit: variant.priceUnit ?? 'inherit',
    price: variant.priceMinor === null ? '' : formatRupeesInput(variant.priceMinor),
    availability: variant.availability,
    stockQty: variant.stockQty === null ? '' : String(variant.stockQty),
    isDefault: variant.isDefault,
  };
}

export function toPricingValues(product: AdminProductDetail): PricingValues {
  return {
    ...priceValuesOf(product),
    variants: [...product.variants].sort((a, b) => a.sortOrder - b.sortOrder).map(toVariantRow),
  };
}

/** A blank variant. The first one is the default; `sku` is a suggestion based on the product's. */
export function newVariantRow(options: { sku?: string; isDefault?: boolean } = {}): VariantRow {
  return {
    variantId: '',
    sku: options.sku ?? '',
    finishId: '',
    thicknessMm: '',
    sizeLabel: '',
    lengthMm: '',
    widthMm: '',
    priceUnit: 'inherit',
    price: '',
    availability: 'IN_STOCK',
    stockQty: '',
    isDefault: options.isDefault ?? false,
  };
}

const blankToNull = (text: string): string | null => (text.trim() === '' ? null : text);

/** `''` → `null`; digits → the number; anything else → an issue on `path`. */
function wholeNumber(
  text: string,
  path: string,
  message: string,
  issues: FieldIssue[],
): number | null {
  const trimmed = text.trim();
  if (trimmed === '') return null;
  if (/^\d{1,9}$/.test(trimmed)) return Number(trimmed);
  issues.push({ path, message });
  return null;
}

/** The variants as `PUT …/variants` takes them (paise, nulls for "inherit"), plus what could not be read. */
export function buildVariants(rows: readonly VariantRow[]): {
  variants: VariantPayload[];
  issues: FieldIssue[];
} {
  const issues: FieldIssue[] = [];
  const variants = rows.map((row, index): VariantPayload => {
    const at = (field: string): string => `variants.${String(index)}.${field}`;
    let priceMinor: number | null = null;
    if (row.priceUnit !== 'ON_REQUEST' && row.price.trim() !== '') {
      const parsed = parseRupees(row.price);
      if (parsed.ok) priceMinor = parsed.minor;
      else issues.push({ path: at('priceMinor'), message: parsed.message });
    }
    return {
      ...(row.variantId === '' ? {} : { id: row.variantId }),
      sku: row.sku,
      finishId: row.finishId === '' ? null : row.finishId,
      thicknessMm: wholeNumber(
        row.thicknessMm,
        at('thicknessMm'),
        'Enter the thickness in whole millimetres.',
        issues,
      ),
      sizeLabel: blankToNull(row.sizeLabel),
      lengthMm: wholeNumber(
        row.lengthMm,
        at('lengthMm'),
        'Enter the length in whole millimetres.',
        issues,
      ),
      widthMm: wholeNumber(
        row.widthMm,
        at('widthMm'),
        'Enter the width in whole millimetres.',
        issues,
      ),
      priceUnit: row.priceUnit === 'inherit' ? null : row.priceUnit,
      priceMinor,
      availability: row.availability,
      stockQty: wholeNumber(
        row.stockQty,
        at('stockQty'),
        'Enter the stock as a whole number.',
        issues,
      ),
      isDefault: row.isDefault,
    };
  });
  return { variants, issues };
}

export interface PricingPayloads {
  /** `PATCH` part: the product's own price. */
  price: { priceUnit: PriceUnit; basePriceMinor: number | null };
  /** `PUT …/variants` part. */
  variants: VariantPayload[];
  issues: FieldIssue[];
}

export function buildPricing(values: PricingValues): PricingPayloads {
  const price = buildPrice(values);
  const variants = buildVariants(values.variants);
  return {
    price: { priceUnit: price.priceUnit, basePriceMinor: price.basePriceMinor },
    variants: variants.variants,
    issues: [...price.issues, ...variants.issues],
  };
}

/**
 * Where an API error path is shown on the pricing form: the product price fields, a variant's
 * fields (`variants.2.priceMinor` → `variants.2.price`), or the list as a whole (`variants.root`,
 * "Mark one variant as the default"). The combined validation prefixes the two requests.
 */
export function pricingFieldFor(path: string): string {
  const parts = path.split('.');
  if (parts[0] === 'product') {
    return parts[1] === 'basePriceMinor'
      ? 'basePrice'
      : parts[1] === 'priceUnit'
        ? 'priceUnit'
        : '';
  }
  const rest = parts[0] === 'variants' && parts[1] === 'variants' ? parts.slice(1) : parts;
  if (rest[0] === 'basePriceMinor') return 'basePrice';
  if (rest[0] === 'priceUnit') return 'priceUnit';
  if (rest[0] !== 'variants') return '';
  if (rest.length === 1) return 'variants.root';
  const field = rest[2] === 'priceMinor' ? 'price' : (rest[2] ?? '');
  return field === '' ? `variants.${rest[1] ?? '0'}.sku` : `variants.${rest[1] ?? '0'}.${field}`;
}
