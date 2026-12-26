import type { ApplicationSlug } from '@/content/applications';
import { AppLink } from '@/components/ui/AppLink';
import { buttonClasses } from '@/components/ui/button-classes';
import { Button } from '@/components/ui/Button';
import { ProductGrid } from '@/components/product/ProductGrid';
import { useProductPages } from '@/lib/catalog';
import { useT } from '@/lib/i18n';
import './applications.css';

/** How many stones the guide shows before sending the visitor to the shop. */
export const PRODUCT_LIMIT = 4;

export interface ApplicationProductsProps {
  slug: ApplicationSlug;
  /** "No stones are listed for this space yet. Ask us and we will suggest the right one." */
  emptyText: string;
  /** "Browse the whole collection" */
  browseLabel: string;
  /** "View all in the shop" — shown under the stones, linking to the shop filtered by this application. */
  viewAllLabel: string;
}

/**
 * The real catalogue filtered by application (`GET /catalog/products?application=<slug>&limit=4`):
 * skeleton cards while loading, the product grid when there are stones, a calm message with a way
 * on to the shop when there are none, and a message with "Try again" when the request fails.
 */
export function ApplicationProducts({
  slug,
  emptyText,
  browseLabel,
  viewAllLabel,
}: ApplicationProductsProps) {
  const t = useT();
  const query = useProductPages({ application: [slug] }, { limit: PRODUCT_LIMIT });
  const firstPage = query.data?.pages[0];
  const items = Array.isArray(firstPage?.items) ? firstPage.items : [];

  if (query.isPending) {
    return <ProductGrid products={[]} loading skeletonCount={4} priorityCount={0} />;
  }

  if (query.isError) {
    return (
      <div className="apps-state" role="alert">
        <p>{t('shop.loadError')}</p>
        <Button
          variant="outline"
          onClick={() => {
            void query.refetch();
          }}
        >
          {t('common.retry')}
        </Button>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="apps-state">
        <p>{emptyText}</p>
        <AppLink to="/shop" className={buttonClasses({ variant: 'outline' })}>
          {browseLabel}
        </AppLink>
      </div>
    );
  }

  return (
    <>
      <ProductGrid products={items} priorityCount={0} sizes="(min-width: 1024px) 300px, 50vw" />
      <div className="section__more">
        <AppLink
          to={`/shop?application=${slug}`}
          className={buttonClasses({ variant: 'primary', size: 'lg' })}
        >
          {viewAllLabel}
        </AppLink>
      </div>
    </>
  );
}
