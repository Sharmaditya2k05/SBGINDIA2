import { SiteMediaPage } from '@/features/admin/site-media/SiteMediaPage';
import { Seo } from '@/lib/seo';

export function Component() {
  return (
    <>
      <Seo title="Logo and media" noindex path="/admin/super/media" />
      <SiteMediaPage />
    </>
  );
}
