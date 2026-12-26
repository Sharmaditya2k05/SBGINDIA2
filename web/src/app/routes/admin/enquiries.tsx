import { EnquiriesPage } from '@/features/admin/enquiries/EnquiriesPage';
import { Seo } from '@/lib/seo';

export function Component() {
  return (
    <>
      <Seo title="Enquiries" noindex path="/admin/enquiries" />
      <EnquiriesPage />
    </>
  );
}
