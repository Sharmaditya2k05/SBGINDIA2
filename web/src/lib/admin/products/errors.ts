import { isApiError } from '@/lib/api/client';
import type { ApiError } from '@/lib/api/client';
import { plainWords } from '../plain-words';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * A `409 CONFLICT` because the `version` you sent is no longer the current one — somebody else saved
 * the product first. (Duplicate slug/SKU conflicts are also 409 but carry a list of field issues.)
 */
export function isStaleVersionError(error: unknown): error is ApiError {
  return (
    isApiError(error) &&
    error.status === 409 &&
    isRecord(error.details) &&
    typeof error.details['version'] === 'number'
  );
}

/** `403 FORBIDDEN` — the account may not do this (a role change applies to the very next call). */
export const isForbiddenError = (error: unknown): boolean =>
  isApiError(error) && error.status === 403 && error.code !== 'TWO_FACTOR_REQUIRED';

export const isTwoFactorRequired = (error: unknown): boolean =>
  isApiError(error) && error.code === 'TWO_FACTOR_REQUIRED';

export const isNotFoundError = (error: unknown): boolean =>
  isApiError(error) && error.status === 404;

/** The API's message (written for people) or a generic one. Never a stack trace. */
export function errorText(error: unknown, fallback = 'Something went wrong. Please try again.') {
  return isApiError(error) && error.message ? plainWords(error.message) : fallback;
}

/** Counts of what still uses an asset, from a `409` on `DELETE /admin/media/:id`. */
export function usageFromConflict(error: unknown): { products: number; categories: number } | null {
  if (!isApiError(error) || error.status !== 409 || !isRecord(error.details)) return null;
  const usage = error.details['usage'];
  if (!isRecord(usage)) return null;
  const products = usage['products'];
  const categories = usage['categories'];
  return {
    products: typeof products === 'number' ? products : 0,
    categories: typeof categories === 'number' ? categories : 0,
  };
}
