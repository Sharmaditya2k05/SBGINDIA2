import type { Availability, PriceUnit } from '@sbg/shared/constants';
import { SITE_NAME, absoluteUrl } from '@/lib/config';

/** Structured-data builders (schema.org). Plain objects: hand them to `<Seo jsonLd={[…]}>`. */

export interface BreadcrumbItem {
  name: string;
  /** Site path (`/shop`) or absolute URL. */
  path: string;
}

/** `BreadcrumbList` — Home › Shop › Black Markino. */
export function breadcrumbJsonLd(items: readonly BreadcrumbItem[]): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

const AVAILABILITY: Readonly<Record<Availability, string>> = {
  IN_STOCK: 'https://schema.org/InStock',
  LOW_STOCK: 'https://schema.org/LimitedAvailability',
  MADE_TO_ORDER: 'https://schema.org/MadeToOrder',
  OUT_OF_STOCK: 'https://schema.org/OutOfStock',
};

/** UN/CEFACT unit codes schema.org understands: FTK = square foot. */
const UNIT_CODE: Readonly<Partial<Record<PriceUnit, string>>> = { PER_SQ_FT: 'FTK' };

export interface ProductJsonLdInput {
  name: string;
  description?: string | null | undefined;
  sku: string;
  path: string;
  /** Absolute or site-relative image URLs, best first. */
  images: readonly string[];
  category?: string | undefined;
  availability: Availability;
  /** Final unit price in minor units; `null`/absent = price on request (no `offers`). */
  priceMinor?: number | null | undefined;
  currency?: string | undefined;
  unit?: PriceUnit | undefined;
}

/**
 * `Product` for a stone. A price-on-request product deliberately has **no** `offers` block: an offer
 * without a price is invalid structured data, and inventing one would be wrong.
 */
export function productJsonLd(input: ProductJsonLdInput): Record<string, unknown> {
  const url = absoluteUrl(input.path);
  const priced = typeof input.priceMinor === 'number' && input.unit !== 'ON_REQUEST';
  const price = priced ? (input.priceMinor as number) / 100 : null;
  const unitCode = input.unit ? UNIT_CODE[input.unit] : undefined;
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: input.name,
    sku: input.sku,
    url,
    ...(input.description ? { description: input.description } : {}),
    ...(input.images.length > 0 ? { image: input.images.map((image) => absoluteUrl(image)) } : {}),
    ...(input.category ? { category: input.category } : {}),
    brand: { '@type': 'Brand', name: SITE_NAME },
    ...(price !== null
      ? {
          offers: {
            '@type': 'Offer',
            url,
            price: price.toFixed(2),
            priceCurrency: input.currency ?? 'INR',
            availability: AVAILABILITY[input.availability],
            ...(unitCode
              ? {
                  priceSpecification: {
                    '@type': 'UnitPriceSpecification',
                    price: price.toFixed(2),
                    priceCurrency: input.currency ?? 'INR',
                    unitCode,
                  },
                }
              : {}),
          },
        }
      : {}),
  };
}

/** `CollectionPage` + `ItemList` for a listing (name + URL of each item, no prices). */
export function itemListJsonLd(options: {
  name: string;
  path: string;
  items: readonly { name: string; path: string }[];
}): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: options.name,
    url: absoluteUrl(options.path),
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: options.items.map((item, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: item.name,
        url: absoluteUrl(item.path),
      })),
    },
  };
}
