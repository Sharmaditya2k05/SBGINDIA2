import { Navigate, useLocation } from 'react-router';
import { movedTo } from '@/app/legacy-paths';
import { withoutRetiredPrefix } from '@/prerender/legacy-redirects';

/**
 * The retired Hindi address of a page (D-358: the site is English only, `/hi/shop` is `/shop` now).
 * A visit to one — a bookmark, a search result that is still listed, a page the service worker had
 * cached — is replaced (not pushed) by the English address of the same page, keeping the query and
 * the hash. The static host does the same with a 301 (`scripts/headers.ts`,
 * `prerender/legacy-redirects.ts`); this covers the client-side navigations that never reach the
 * host. A lazy route module of its own: it is rarely used, so it stays out of the first load.
 */
export function Component() {
  const { pathname, search, hash } = useLocation();
  const neutral = withoutRetiredPrefix(pathname);
  const target = movedTo(neutral) ?? neutral;
  return <Navigate to={`${target}${search}${hash}`} replace />;
}
