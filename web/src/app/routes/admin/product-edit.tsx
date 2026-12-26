import { useParams } from 'react-router';
import { ProductEditorPage } from '@/features/admin/products/editor/ProductEditorPage';
import { Seo } from '@/lib/seo';

export function Component() {
  const { id = '' } = useParams();
  return (
    <>
      <Seo title="Change a stone" noindex path={`/admin/products/${encodeURIComponent(id)}`} />
      <ProductEditorPage />
    </>
  );
}
