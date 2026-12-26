/**
 * Which addresses analytics may see, and in what form.
 *
 *  · Only the origin and the path are ever reported. The query string and the hash are stripped
 *    unconditionally: e-mailed links keep a one-time `?token=` in the address bar, shop filters and
 *    campaign parameters are not ours to forward.
 *  · The signed-in and staff areas are never reported at all — a page view of
 *    `/account/enquiries/ENQ-2026-000001` or `/admin/enquiries/<id>` would put a customer's reference or
 *    an internal record in a vendor's dashboard. Events fired from there carry the area's root only.
 */

/** The first path segment(s) of the private areas. */
const PRIVATE_PREFIXES = [
  '/account',
  '/admin',
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
  '/confirm-email-change',
  '/restore-account',
  '/contact-us/confirm',
  '/design',
  '/preview',
] as const;

export function isPrivatePath(pathname: string): boolean {
  return PRIVATE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

/** The area root of a private path (`/account/enquiries/X` → `/account`), used instead of the full path. */
function areaRoot(pathname: string): string {
  const prefix = PRIVATE_PREFIXES.find((p) => pathname === p || pathname.startsWith(`${p}/`));
  return prefix ?? '';
}

/** `https://site.example/shop?color=black#top` → `https://site.example/shop`. `null` for anything unparsable. */
export function cleanUrl(href: string): string | null {
  try {
    const url = new URL(href);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    return `${url.origin}${url.pathname}`;
  } catch {
    return null;
  }
}

/** The address to report for a page view, or `null` when the page must not be counted. */
export function pageViewUrl(href: string): string | null {
  try {
    if (isPrivatePath(new URL(href).pathname)) return null;
  } catch {
    return null;
  }
  return cleanUrl(href);
}

/** The address an *event* is attributed to: the page, or the root of the private area it happened in. */
export function eventUrl(href: string): string | null {
  try {
    const { pathname, origin } = new URL(href);
    return isPrivatePath(pathname) ? `${origin}${areaRoot(pathname)}` : cleanUrl(href);
  } catch {
    return null;
  }
}

/**
 * Where the visit came from: the *origin* of a cross-site referrer. A referrer from this site, or
 * with a path and query (a webmail message, a search result with the typed words), is reduced to
 * its origin or dropped — never forwarded as is.
 */
export function referrerOrigin(referrer: string, ownOrigin: string): string | undefined {
  try {
    const origin = new URL(referrer).origin;
    return origin === ownOrigin || origin === 'null' ? undefined : origin;
  } catch {
    return undefined;
  }
}
