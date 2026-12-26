import { get, set } from 'react-hook-form';
import type { FieldErrors, FieldValues, Path, Resolver, UseFormSetError } from 'react-hook-form';
import type { z } from 'zod';
import { toFieldIssues } from '@sbg/shared/schemas';
import type { FieldIssue } from '@sbg/shared/schemas';
import { plainWords } from '@/lib/admin/plain-words';
import { toFormErrors } from '@/lib/api/form-errors';

/** The API's shape of a form's values, plus what could not be turned into it (an unreadable price). */
export interface BuiltPayload {
  payload: unknown;
  issues: FieldIssue[];
}

/** Maps an API error path (`basePriceMinor`, `images.2.alt`) to the name of the form field showing it. */
export type FieldFor = (path: string) => string;

const identity: FieldFor = (path) => path;

/** Nested `FieldErrors` from flat `{ path, message }` issues: the first message per field wins. */
export function issuesToErrors<T extends FieldValues>(
  issues: readonly FieldIssue[],
  fieldFor: FieldFor = identity,
): FieldErrors<T> {
  const errors: Record<string, unknown> = {};
  for (const issue of issues) {
    const name = fieldFor(issue.path);
    if (name === '' || get(errors, name) !== undefined) continue;
    set(errors, name, { type: 'validate', message: plainWords(issue.message) });
  }
  return errors as FieldErrors<T>;
}

/**
 * Validates a form by the **same schema the API uses**. The form holds what people type (rupees as
 * text, one highlight per line); `build` turns that into the API's request body, the shared Zod
 * schema checks it, and every problem comes back on the field that shows it. The messages are the
 * API's own, so the browser and the server can never disagree about what is acceptable.
 */
export function payloadResolver<T extends FieldValues>(options: {
  build: (values: T) => BuiltPayload;
  schema: z.ZodType;
  fieldFor?: FieldFor;
}): Resolver<T> {
  return (values) => {
    const { payload, issues } = options.build(values);
    const found = [...issues];
    const result = options.schema.safeParse(payload);
    if (!result.success) found.push(...toFieldIssues(result.error));
    if (found.length === 0) return { values, errors: {} };
    return { values: {}, errors: issuesToErrors<T>(found, options.fieldFor) };
  };
}

export interface ServerErrors {
  /** A message for the form as a whole (not tied to a field), if there is one. */
  form: string | null;
  /** True when the server named fields (a 422, or a duplicate slug/SKU) — the form shows them. */
  hasFieldIssues: boolean;
}

/**
 * Puts a failed save on the form: one error per field the API named (focusing the first), and a
 * form-level message for anything else (a 500, a lost connection, a rate limit).
 */
export function applyApiErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fieldFor: FieldFor = identity,
): ServerErrors {
  const { fields, form } = toFormErrors(error);
  let focused = false;
  for (const [path, message] of Object.entries(fields)) {
    const name = fieldFor(path);
    if (name === '') continue;
    setError(
      name as Path<T>,
      { type: 'server', message: plainWords(message) },
      { shouldFocus: !focused },
    );
    focused = true;
  }
  return {
    form: form === null ? null : plainWords(form),
    hasFieldIssues: Object.keys(fields).length > 0,
  };
}
