import { Navigate, useLocation } from 'react-router';

/**
 * The Monuments guide was removed (D-361). An old link, bookmark or cached page for it is replaced (not pushed) by
 * the "Where to Use" page, keeping the query and the hash. The static host answers the same addresses with a 301
 * (`prerender/legacy-redirects.ts`); this covers client-side visits that never reach the host. A lazy route module of
 * its own: it is rarely used, so it stays out of the first load.
 */
export function Component() {
  const { search, hash } = useLocation();
  return <Navigate to={`/where-to-use${search}${hash}`} replace />;
}
