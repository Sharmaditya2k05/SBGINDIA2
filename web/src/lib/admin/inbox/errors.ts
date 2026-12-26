import { isApiError } from '@/lib/api/client';

export {
  errorText,
  isForbiddenError,
  isNotFoundError,
  isStaleVersionError,
  isTwoFactorRequired,
} from '@/lib/admin/products/errors';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** What a `409 CONFLICT` for a stale `version` says the record is now: `details = { status, version }`. */
export function currentStateOf(error: unknown): { status: string | null; version: number | null } {
  const details = isApiError(error) && isRecord(error.details) ? error.details : null;
  const status = details?.['status'];
  const version = details?.['version'];
  return {
    status: typeof status === 'string' ? status : null,
    version: typeof version === 'number' ? version : null,
  };
}

/** `429 RATE_LIMITED` — the API says in `details.retryAfterSeconds` when the allowance frees up. */
export const isRateLimited = (error: unknown): boolean => isApiError(error) && error.status === 429;

/** Seconds until a rate limit lets the person try again (`null` when the API did not say). */
export function retryAfterSeconds(error: unknown): number | null {
  if (!isApiError(error) || !isRecord(error.details)) return null;
  const seconds = error.details['retryAfterSeconds'];
  return typeof seconds === 'number' && Number.isFinite(seconds) && seconds > 0
    ? Math.ceil(seconds)
    : null;
}

/** `422 INVALID_TRANSITION` — the record moved on (somebody else changed its status). */
export const isInvalidTransition = (error: unknown): boolean =>
  isApiError(error) && error.status === 422 && error.code === 'INVALID_TRANSITION';

/** "in about 5 minutes" / "in about 1 hour" / "in under a minute" — for the rate-limit notices. */
export function waitPhrase(seconds: number | null): string {
  if (seconds === null) return 'in a little while';
  if (seconds < 60) return 'in under a minute';
  const minutes = Math.ceil(seconds / 60);
  if (minutes < 60) return `in about ${String(minutes)} ${minutes === 1 ? 'minute' : 'minutes'}`;
  const hours = Math.round(minutes / 60);
  return `in about ${String(hours)} ${hours === 1 ? 'hour' : 'hours'}`;
}
