import { isApiError } from '@/lib/api/client';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** `403 FORBIDDEN` — the account may not do this (a role change applies to the very next call). */
export const isForbiddenError = (error: unknown): boolean =>
  isApiError(error) && error.status === 403 && error.code !== 'TWO_FACTOR_REQUIRED';

/** `403 TWO_FACTOR_REQUIRED` — the role must have two-step verification switched on first. */
export const isTwoFactorRequired = (error: unknown): boolean =>
  isApiError(error) && error.code === 'TWO_FACTOR_REQUIRED';

export const isNotFoundError = (error: unknown): boolean =>
  isApiError(error) && error.status === 404;

/** The API's message (written for people) or a generic one. Never a stack trace. */
export function errorText(error: unknown, fallback = 'Something went wrong. Please try again.') {
  return isApiError(error) && error.message ? error.message : fallback;
}

const count = (value: unknown): number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0;

/** What still holds a category, from the `409` on `DELETE /admin/categories/:id`. */
export interface CategoryUsage {
  /** Live products (any status, not in the trash). */
  products: number;
  /** Products in the trash — the database keeps their link, so they block deletion too. */
  deletedProducts: number;
  children: number;
}

export function categoryUsageFromConflict(error: unknown): CategoryUsage | null {
  if (!isApiError(error) || error.status !== 409 || !isRecord(error.details)) return null;
  const usage = {
    products: count(error.details['products']),
    deletedProducts: count(error.details['deletedProducts']),
    children: count(error.details['children']),
  };
  return usage.products + usage.deletedProducts + usage.children > 0 ? usage : null;
}

const plural = (n: number, one: string, many: string): string =>
  `${String(n)} ${n === 1 ? one : many}`;

/**
 * Plain sentences for what blocks deleting a category: "12 products use this category — move them
 * to another category first."
 */
export function describeCategoryUsage(usage: CategoryUsage): string[] {
  const lines: string[] = [];
  if (usage.products > 0) {
    lines.push(
      `${plural(usage.products, 'stone uses', 'stones use')} this stone type — move ${
        usage.products === 1 ? 'it' : 'them'
      } to another stone type first.`,
    );
  }
  if (usage.deletedProducts > 0) {
    lines.push(
      `${plural(usage.deletedProducts, 'stone', 'stones')} in the trash still ${
        usage.deletedProducts === 1 ? 'points' : 'point'
      } to it — restore ${usage.deletedProducts === 1 ? 'it' : 'them'} from the trash and move ${
        usage.deletedProducts === 1 ? 'it' : 'them'
      } first.`,
    );
  }
  if (usage.children > 0) {
    lines.push(
      `It has ${plural(usage.children, 'stone type', 'stone types')} inside it — move or delete ${
        usage.children === 1 ? 'it' : 'them'
      } first.`,
    );
  }
  return lines;
}

/** What still uses an attribute value, from the `409` on `DELETE …/values/:valueId`. */
export interface ValueUsage {
  products: number;
  variants: number;
}

export function valueUsageFromConflict(error: unknown): ValueUsage | null {
  if (!isApiError(error) || error.status !== 409 || !isRecord(error.details)) return null;
  const usage = {
    products: count(error.details['products']),
    variants: count(error.details['variants']),
  };
  return usage.products + usage.variants > 0 ? usage : null;
}

export function describeValueUsage(usage: ValueUsage): string {
  const parts: string[] = [];
  if (usage.products > 0) parts.push(plural(usage.products, 'product', 'products'));
  if (usage.variants > 0) parts.push(plural(usage.variants, 'variant', 'variants'));
  return parts.join(' and ');
}

/** `409` because the thing is built in (`details.isSystem`). */
export const isSystemConflict = (error: unknown): boolean =>
  isApiError(error) &&
  error.status === 409 &&
  isRecord(error.details) &&
  error.details['isSystem'] === true;

/** `409` with field issues (a web address or key that is already taken): the form shows them. */
export const isFieldConflict = (error: unknown): boolean =>
  isApiError(error) && error.status === 409 && error.issues.length > 0;
