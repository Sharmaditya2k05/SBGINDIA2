import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { isApiError } from '@/lib/api/client';
import { toFormErrors } from '@/lib/api/form-errors';
import { retryAfterSeconds } from '@/lib/auth/api';
import { useT } from '@/lib/i18n';
import type { TFunction } from '@/lib/i18n';

/** A failed call, in words a person can act on. */
export interface Problem {
  /** The API's `ErrorCode`, `NETWORK_ERROR`, or `UNKNOWN` for anything else. */
  code: string;
  message: string;
  /** Seconds until the request may be repeated (lock-out, rate limit). */
  retryAfter: number | undefined;
}

export interface ProblemContext {
  t: TFunction;
}

/** What `describeProblem` needs. */
export function useProblemContext(): ProblemContext {
  return { t: useT() };
}

/**
 * The words for one API error. The API's own message is shown verbatim — it is written for people
 * and, for sign-in, deliberately says nothing about *which* field was wrong. Network failures, server
 * errors and rate limits have words of their own.
 * `signIn: false` is for the screens that are not about signing in (see the lock-out note below).
 */
export function describeProblem(
  error: unknown,
  context: ProblemContext,
  { signIn = true }: { signIn?: boolean } = {},
): Problem {
  const { t } = context;
  if (!isApiError(error)) {
    return { code: 'UNKNOWN', message: t('errors.generic'), retryAfter: undefined };
  }
  const retryAfter = retryAfterSeconds(error);
  const base = { code: error.code, retryAfter };

  if (error.code === 'NETWORK_ERROR') return { ...base, message: t('errors.network') };
  if (error.status >= 500) return { ...base, message: t('errors.server') };
  // The API words its per-address limiter as a sign-in lock-out wherever it applies — sign-up and
  // forgot-password included. Away from sign-in that is simply "too many attempts".
  if (!signIn && error.code === 'ACCOUNT_LOCKED')
    return { ...base, message: t('errors.rateLimited') };
  return { ...base, message: error.message };
}

export interface AppliedErrors {
  /** The first field that now shows an error — move focus there. */
  focus: string | null;
  /** What did not belong to any field: show it as a banner. */
  form: string | null;
}

/**
 * Feed a failed call into a form: each field issue lands under its field, anything the
 * form does not have a field for — or a failure that is not about a field at all — comes back as the
 * message for a banner. Never clears what was typed.
 */
export function applyServerErrors<T extends FieldValues>(
  setError: UseFormSetError<T>,
  error: unknown,
  fields: readonly string[],
  found: Problem,
): AppliedErrors {
  const mapped = toFormErrors(error);
  let focus: string | null = null;
  const strays: string[] = [];
  for (const [name, message] of Object.entries(mapped.fields)) {
    if (fields.includes(name)) {
      setError(name as Path<T>, { type: 'server', message });
      focus ??= name;
    } else {
      strays.push(message);
    }
  }
  // A validation failure speaks through its fields; everything else (lock-out, rate limit, 5xx …) is a banner.
  if (Object.keys(mapped.fields).length > 0) {
    if (mapped.form !== null) strays.push(mapped.form);
  } else {
    strays.push(found.message);
  }
  return { focus, form: strays.length > 0 ? strays.join(' ') : null };
}
