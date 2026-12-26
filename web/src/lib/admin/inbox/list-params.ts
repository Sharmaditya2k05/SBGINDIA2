/**
 * Small, pure helpers the enquiry list uses to read and write its URL
 * (`/admin/enquiries?status=NEW&unread=true`) and to turn it into an API call.
 * Anything malformed in a hand-edited URL is ignored, never an error.
 */

export const splitList = (values: readonly string[]): string[] =>
  values.flatMap((value) =>
    value
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean),
  );

export const unique = <T>(values: readonly T[]): T[] => [...new Set(values)];

/** Repeated (`?status=A&status=B`) or comma-separated (`?status=A,B`) values that are in `allowed`. */
export function readEnumList<T extends string>(
  params: URLSearchParams,
  key: string,
  allowed: readonly T[],
): T[] {
  const known = new Set<string>(allowed);
  return unique(
    splitList(params.getAll(key))
      .map((word) => word.toUpperCase())
      .filter((word): word is T => known.has(word)),
  );
}

/** `true` / `false` in a URL; anything else (including nothing) is "not set". */
export const readTri = (value: string | null): boolean | null =>
  value === 'true' ? true : value === 'false' ? false : null;

export const readText = (value: string | null, max: number): string =>
  (value ?? '').trim().slice(0, max);
