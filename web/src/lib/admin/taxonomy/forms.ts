/**
 * Form plumbing the catalogue-taxonomy, content and super-admin screens share: validate by the same
 * Zod schema the API uses, put the API's own problems on the field that shows them, and tell whether
 * a form has unsaved edits by comparing it with what was loaded.
 */
import { get, set } from 'react-hook-form';
import type { FieldErrors, FieldValues, Path, Resolver, UseFormSetError } from 'react-hook-form';
import type { z } from 'zod';
import { toFieldIssues } from '@sbg/shared/schemas';
import type { FieldIssue } from '@sbg/shared/schemas';
import { toFormErrors } from '@/lib/api/form-errors';

/** Maps an API error path (`highlights.2.title`) to the name of the form field showing it. */
export type FieldFor = (path: string) => string;

const identity: FieldFor = (path) => path;

/** The API's body for a form's values, plus anything that could not be turned into it. */
export interface BuiltPayload {
  /** `null` = nothing to validate (an edit that changed nothing). */
  payload: unknown;
  issues: FieldIssue[];
}

/** Nested `FieldErrors` from flat `{ path, message }` issues: the first message per field wins. */
export function issuesToErrors<T extends FieldValues>(
  issues: readonly FieldIssue[],
  fieldFor: FieldFor = identity,
): FieldErrors<T> {
  const errors: Record<string, unknown> = {};
  for (const issue of issues) {
    const name = fieldFor(issue.path);
    if (name === '' || get(errors, name) !== undefined) continue;
    set(errors, name, { type: 'validate', message: issue.message });
  }
  return errors as FieldErrors<T>;
}

/**
 * A react-hook-form resolver that validates by the **API's own schema**: `build` turns what people
 * typed into the request body, the shared schema checks it, and every problem lands on its field
 * with the API's wording — so browser and server never disagree about what is acceptable.
 */
export function payloadResolver<T extends FieldValues>(options: {
  build: (values: T) => BuiltPayload;
  schema: z.ZodType;
  fieldFor?: FieldFor;
}): Resolver<T> {
  return (values) => {
    const { payload, issues } = options.build(values);
    const found = [...issues];
    if (payload !== null) {
      const result = options.schema.safeParse(payload);
      if (!result.success) found.push(...toFieldIssues(result.error));
    }
    if (found.length === 0) return { values, errors: {} };
    const errors = issuesToErrors<T>(found, options.fieldFor);
    // problems that name no field (an empty body …) must still stop the submit
    if (Object.keys(errors).length === 0) {
      const first = found[0];
      return {
        values: {},
        errors: {
          root: { server: { type: 'validate', message: first?.message ?? 'Check the form.' } },
        } as unknown as FieldErrors<T>,
      };
    }
    return { values: {}, errors };
  };
}

export interface ServerErrors {
  /** A message for the form as a whole (not tied to a field), if there is one. */
  form: string | null;
  /** True when at least one problem was put on a field the form shows. */
  hasFieldIssues: boolean;
  /** Problems about fields this form does not show (`fieldFor` gave ''): the form must say them itself. */
  unplaced: string[];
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
  const unplaced: string[] = [];
  for (const [path, message] of Object.entries(fields)) {
    const name = fieldFor(path);
    if (name === '') {
      unplaced.push(message);
      continue;
    }
    setError(name as Path<T>, { type: 'server', message }, { shouldFocus: !focused });
    focused = true;
  }
  return { form, hasFieldIssues: focused, unplaced };
}

/**
 * Structural equality for the JSON-like values form state is made of (strings, numbers, booleans,
 * `null`, arrays, plain objects).
 */
export function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    return a.every((item, index) => deepEqual(item, b[index]));
  }
  const left = a as Record<string, unknown>;
  const right = b as Record<string, unknown>;
  const keys = new Set([...Object.keys(left), ...Object.keys(right)]);
  for (const key of keys) {
    if (!deepEqual(left[key], right[key])) return false;
  }
  return true;
}

/** Blank text is "nothing" for optional fields (the API stores `null`). */
export const blankToNull = (value: string): string | null => {
  const text = value.trim();
  return text === '' ? null : text;
};
