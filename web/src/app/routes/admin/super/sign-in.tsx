import { SignInSettingsPage } from '@/features/admin/super/SignInSettingsPage';
import { Seo } from '@/lib/seo';

export function Component() {
  return (
    <>
      <Seo title="Sign-in and email" noindex path="/admin/super/sign-in" />
      <SignInSettingsPage />
    </>
  );
}
