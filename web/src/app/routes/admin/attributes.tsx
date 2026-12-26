import { AttributesPage } from '@/features/admin/taxonomy/AttributesPage';
import { Seo } from '@/lib/seo';

export function Component() {
  return (
    <>
      <Seo title="Colours and details" noindex path="/admin/attributes" />
      <AttributesPage />
    </>
  );
}
