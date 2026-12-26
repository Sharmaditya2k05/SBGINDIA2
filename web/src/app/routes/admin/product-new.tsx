import { CreateProductPage } from '@/features/admin/products/editor/CreateProductPage';
import { Seo } from '@/lib/seo';

export function Component() {
  return (
    <>
      <Seo title="Add a stone" noindex path="/admin/products/new" />
      <CreateProductPage />
    </>
  );
}
