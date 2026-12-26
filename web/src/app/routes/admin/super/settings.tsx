import { SettingsPage } from '@/features/admin/super/SettingsPage';
import { Seo } from '@/lib/seo';

export function Component() {
  return (
    <>
      <Seo title="Settings" noindex path="/admin/super/settings" />
      <SettingsPage />
    </>
  );
}
