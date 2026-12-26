import { GalleryAdminPage } from '@/features/admin/gallery/GalleryAdminPage';
import { Seo } from '@/lib/seo';

export function Component() {
  return (
    <>
      <Seo title="Gallery" noindex path="/admin/gallery" />
      <GalleryAdminPage />
    </>
  );
}
