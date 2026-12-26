import { AuditPage } from '@/features/admin/super/AuditPage';
import { Seo } from '@/lib/seo';

export function Component() {
  return (
    <>
      <Seo title="Activity history" noindex path="/admin/super/audit" />
      <AuditPage />
    </>
  );
}
