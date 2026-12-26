/**
 * Addresses this site used to answer on, and where they went (D-319). The catch-all route sends an old link, a
 * bookmark or an old e-mail on to the new address — in the visitor's language, with its query and hash — instead
 * of showing "not found". `/projects`, `/about` and `/about-us` are not here: those pages were removed, not moved.
 */
export const LEGACY_PATHS: Readonly<Record<string, string>> = {
  '/contact': '/contact-us',
  '/contact/confirm': '/contact-us/confirm',
};

/** The new address of an old one (a language prefix and a trailing slash are ignored), or `null`. */
export function movedTo(neutralPathname: string): string | null {
  const clean = neutralPathname.length > 1 ? neutralPathname.replace(/\/+$/, '') : neutralPathname;
  return LEGACY_PATHS[clean] ?? null;
}
