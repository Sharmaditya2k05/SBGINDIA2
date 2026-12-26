import { ProductsPage } from '@/features/admin/products/ProductsPage';
import { Seo } from '@/lib/seo';

export function Component() {
  return (
    <>
      <Seo title="Stones" noindex path="/admin/products" />
      <ProductsPage />
    </>
  );
}
