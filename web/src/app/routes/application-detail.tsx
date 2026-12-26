import { useParams } from 'react-router';
import { isApplicationSlug } from '@/content/applications';
import { ApplicationPage } from '@/features/applications/ApplicationPage';
import { NotFoundContent } from '@/features/notfound/NotFoundContent';

/** One of the six application guides — or the 404 content (noindex) for any other slug. */
export function Component() {
  const { slug } = useParams();
  if (!isApplicationSlug(slug)) {
    return <NotFoundContent path={`/where-to-use/${encodeURIComponent(slug ?? '')}`} />;
  }
  return <ApplicationPage slug={slug} />;
}
