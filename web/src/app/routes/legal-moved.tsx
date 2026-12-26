import { Navigate, useLocation } from 'react-router';

/**
 * The Privacy policy (`/privacy`) and the Terms of use (`/terms`) were replaced by the one Legal Disclaimer (D-372). A visit
 * to either — a bookmark, an old link, a page the service worker had cached — is replaced (not pushed) by
 * `/legal-disclaimer`. The static host does the same with a 301 (`prerender/legacy-redirects.ts`); this covers the
 * client-side navigations that never reach the host. A lazy route module of its own, out of the first load.
 */
export function Component() {
  const { hash } = useLocation();
  return <Navigate to={`/legal-disclaimer${hash}`} replace />;
}
