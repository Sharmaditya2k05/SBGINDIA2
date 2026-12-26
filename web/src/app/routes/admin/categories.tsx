import { CategoriesPage } from '@/features/admin/taxonomy/CategoriesPage';
import { Seo } from '@/lib/seo';

export function Component() {
  return (
    <>
      <Seo title="Stone types" noindex path="/admin/categories" />
      <CategoriesPage />
    </>
  );
}
