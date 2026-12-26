import { Navigate, useLocation, useParams } from 'react-router';

/**
 * The old address of "Where to Use" (D-356: `/applications` and `/applications/:slug` became `/where-to-use…`).
 * A visit to it — a bookmark, an old link, a page the service worker had cached — is replaced (not pushed) by
 * the new address, keeping the guide's slug, the query and the hash. The static host does the same with a 301
 * (`scripts/headers.ts`, `prerender/legacy-redirects.ts`); this covers the client-side navigations that never
 * reach the host. A lazy route module of its own: it is rarely used, so it stays out of the first load.
 */
export function Component() {
  const { slug } = useParams();
  const { search, hash } = useLocation();
  const tail = slug === undefined ? '' : `/${encodeURIComponent(slug)}`;
  return <Navigate to={`/where-to-use${tail}${search}${hash}`} replace />;
}
