import { DashboardPage } from '@/features/admin/dashboard/DashboardPage';
import { Seo } from '@/lib/seo';

export function Component() {
  return (
    <>
      <Seo title="Admin home" noindex path="/admin" />
      <DashboardPage />
    </>
  );
}
