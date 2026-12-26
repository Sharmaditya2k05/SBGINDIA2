import type { PriceUnit } from '@sbg/shared/constants';
import type { FieldIssue } from '@sbg/shared/schemas';
import { formatRupeesInput, parseRupees } from '@/lib/admin/products/money';

/** The product-level price as a form holds it: a unit and the amount **in rupees, as typed**. */
export interface PriceValues {
  priceUnit: PriceUnit;
  basePrice: string;
}

export const priceValuesOf = (product: {
  priceUnit: PriceUnit;
  basePriceMinor: number | null;
}): PriceValues => ({
  priceUnit: product.priceUnit,
  basePrice: product.basePriceMinor === null ? '' : formatRupeesInput(product.basePriceMinor),
});

/**
 * Typed rupees → the API's `{ priceUnit, basePriceMinor }` (paise, exactly). A price on request has
 * no amount whatever is left in the box; a priced product needs a readable amount.
 */
export function buildPrice(values: PriceValues): {
  priceUnit: PriceUnit;
  basePriceMinor: number | null;
  issues: FieldIssue[];
} {
  if (values.priceUnit === 'ON_REQUEST') {
    return { priceUnit: values.priceUnit, basePriceMinor: null, issues: [] };
  }
  if (values.basePrice.trim() === '') {
    return {
      priceUnit: values.priceUnit,
      basePriceMinor: null,
      issues: [{ path: 'basePriceMinor', message: 'Enter a price, or choose “Price on request”.' }],
    };
  }
  const parsed = parseRupees(values.basePrice);
  return parsed.ok
    ? { priceUnit: values.priceUnit, basePriceMinor: parsed.minor, issues: [] }
    : {
        priceUnit: values.priceUnit,
        basePriceMinor: null,
        issues: [{ path: 'basePriceMinor', message: parsed.message }],
      };
}
