import { UsersPage } from '@/features/admin/super/UsersPage';
import { Seo } from '@/lib/seo';

export function Component() {
  return (
    <>
      <Seo title="People" noindex path="/admin/super/users" />
      <UsersPage />
    </>
  );
}
