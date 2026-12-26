import { ExternalLink } from 'lucide-react';
import type { AdminHomeContent } from '@sbg/shared/schemas';
import { buttonClasses } from '@/components/ui/button-classes';
import { PageHeader } from '@/components/ui/PageHeader';
import { UnsavedChangesGuard } from '@/components/ui/UnsavedChangesGuard';
import { LoadErrorState } from '@/features/admin/taxonomy/ui/LoadErrorState';
import { useHomeContent } from '@/lib/admin/content/hooks';
import { FeaturedPanel } from './FeaturedPanel';
import { useFeaturedSection } from './use-featured-section';
import { useVideoSection } from './use-video-section';
import { VideoPanel } from './VideoPanel';
import './content.css';

/** The two parts, each with its own draft and its own Save; leaving with any unsaved asks first. */
function ContentEditor({ home }: { home: AdminHomeContent }) {
  const featured = useFeaturedSection(home);
  const video = useVideoSection(home);
  return (
    <>
      <UnsavedChangesGuard when={featured.dirty || video.dirty} />
      <div className="cnt-panels">
        <VideoPanel section={video} />
        <FeaturedPanel section={featured} />
      </div>
    </>
  );
}

function ContentSkeleton() {
  return (
    <div
      className="cnt-panels"
      aria-busy="true"
      role="status"
      aria-label="Loading the home page content"
    >
      {Array.from({ length: 2 }, (_, index) => (
        <div key={index} className="cnt-skeleton">
          <span className="skeleton-line skeleton-line--title cnt-skeleton__title" />
          <span className="skeleton-line cnt-skeleton__line" />
          <span className="skeleton-line cnt-skeleton__block" />
        </div>
      ))}
    </div>
  );
}

/**
 * `/admin/content` — what an admin can change on the home page: the video and the featured stones.
 * Each part is saved on its own, and live on the site at once.
 */
export function ContentPage() {
  const query = useHomeContent();
  return (
    <>
      <PageHeader
        title="Home page"
        description="Your video and your featured stones. Press Save in each box. A saved change is on the website at once."
        actions={
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClasses({ variant: 'glass' })}
          >
            See the home page
            <ExternalLink size={16} aria-hidden="true" />
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        }
      />
      {query.isPending ? (
        <ContentSkeleton />
      ) : query.data ? (
        <ContentEditor home={query.data} />
      ) : (
        <LoadErrorState
          error={query.error}
          subject="the home page content"
          retrying={query.isFetching}
          onRetry={() => {
            void query.refetch();
          }}
        />
      )}
    </>
  );
}
