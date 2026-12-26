import type { Role } from '@sbg/shared/constants';
import { safeRedirectPath } from '@sbg/shared/utils';
import { hasRoleAtLeast } from '@/lib/auth';
import { loginRedirectTarget } from '@/lib/auth/redirect';
import { getApiBase } from '@/lib/config';
import { GOOGLE_PROBLEMS } from './content/login';
import type { GoogleProblem } from './content/login';

/**
 * Pages of the sign-in flow itself. Sending somebody back to one of them *after* signing in would
 * bounce them around (or loop), so a `next` that points at one is treated as "no next".
 */
const FLOW_PAGES = [
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
  '/confirm-email-change',
  '/restore-account',
] as const;

/** The page's address without query and hash: `/login?x` → `/login`. */
const pathnameOf = (path: string): string => path.split(/[?#]/, 1)[0] ?? '';

/**
 * The page to go to after signing in, from a `?next=` value: only a same-origin path survives
 * (`safeRedirectPath` — no other origin, no `//host`, no `/api/*`), and never one of the sign-in pages
 * themselves. Returns `''` when there is nothing usable.
 *
 * The Google round trip comes back through `/login?via=google&next=<destination>`; that one wrapper is
 * unwrapped here so the real destination is what counts.
 */
export function safeNext(raw: string | null | undefined, depth = 0): string {
  const path = safeRedirectPath(raw, '');
  if (path === '') return '';
  const pathname = pathnameOf(path);
  if (pathname === '/login' && depth < 1) {
    const inner = new URL(path, 'http://sbg.invalid').searchParams.get('next');
    return safeNext(inner, depth + 1);
  }
  return FLOW_PAGES.some((page) => pathname === page || pathname.startsWith(`${page}/`))
    ? ''
    : path;
}

/** Where a signed-in person goes: the page they asked for, else the back-office for staff, else the home page (D-375). */
export function landingPath(role: Role, next: string): string {
  if (next !== '') return next;
  return hasRoleAtLeast(role, 'ADMIN') ? '/admin' : '/';
}

/**
 * The sign-in address, `/admin` (D-391), carrying the wanted page along when there is one (a path, never personal data) — built by
 * the same `loginRedirectTarget` the route guards use, so there is one way a `?next=` is made.
 */
export const loginHref = (next: string): string =>
  next === '' ? '/admin' : loginRedirectTarget(next);

/** The sign-up page, carrying the wanted page along when there is one (a path, never personal data). */
export const registerHref = (next: string): string =>
  next === '' ? '/register' : `/register?next=${encodeURIComponent(next)}`;

/**
 * "Continue with Google" is a full-page navigation to the API, which sends the browser to Google and
 * back. The way back is `/login?via=google[&next=…]`: the sign-in
 * page then sees the new session and picks the landing page for the person's role (and shows
 * "signing you in" instead of a form flash).
 */
export function googleStartUrl(next: string): string {
  const back = `/login?via=google${next === '' ? '' : `&next=${encodeURIComponent(next)}`}`;
  return `${getApiBase()}/auth/google/start?next=${encodeURIComponent(back)}`;
}

/** The Google callback's `?error=` value, if it is one we know. */
export const googleProblemOf = (value: string | null): GoogleProblem | undefined =>
  GOOGLE_PROBLEMS.find((problem) => problem === value);
