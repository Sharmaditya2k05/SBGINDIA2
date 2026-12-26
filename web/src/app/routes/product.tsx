import { Navigate, useLocation, useParams } from 'react-router';
import { ProductPage } from '@/features/product/ProductPage';
import { RENAMED_STONES } from '@/prerender/legacy-redirects';

/**
 * `/shop/:slug`. The 14 catalogue stones used to have short addresses (`/shop/crystal-green`); each now says what it
 * is (`/shop/crystal-green-granite-slab`, D-364). A visit to an old address — a bookmark, an old link, an old WhatsApp
 * message — is replaced (not pushed) by the new one, keeping the query and the hash. The static host answers the same
 * addresses with a 301 (`prerender/legacy-redirects.ts`); this covers navigations that never reach the host.
 */
export function Component() {
  const { slug } = useParams();
  const { search, hash } = useLocation();
  const renamed = slug === undefined ? undefined : RENAMED_STONES[slug];
  if (renamed) return <Navigate to={`/shop/${renamed}${search}${hash}`} replace />;
  return <ProductPage />;
}
