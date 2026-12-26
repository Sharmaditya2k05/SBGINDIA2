import { ContentPage } from '@/features/admin/content/ContentPage';
import { Seo } from '@/lib/seo';

export function Component() {
  return (
    <>
      <Seo title="Home page" noindex path="/admin/content" />
      <ContentPage />
    </>
  );
}
