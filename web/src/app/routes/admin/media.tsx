import { MediaPage } from '@/features/admin/media/MediaPage';
import { Seo } from '@/lib/seo';

export function Component() {
  return (
    <>
      <Seo title="Photo library" noindex path="/admin/media" />
      <MediaPage />
    </>
  );
}
