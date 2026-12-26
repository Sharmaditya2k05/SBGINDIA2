import { SITE_MEDIA_SLOTS } from '@sbg/shared/constants';
import type { SiteMediaSlotInfo } from '@sbg/shared/constants';
import { PageHeader, Panel } from '@/components/ui/PageHeader';
import { Banner } from '@/features/admin/taxonomy/ui/Banner';
import { LoadErrorState } from '@/features/admin/taxonomy/ui/LoadErrorState';
import { useSiteMediaAdmin } from '@/lib/admin/super/site-media';
import { SiteMediaCard } from './SiteMediaCard';
import './site-media.css';

/** The places, page by page, in the order of the list. */
const GROUPS = SITE_MEDIA_SLOTS.reduce<
  { page: string; slots: (typeof SITE_MEDIA_SLOTS)[number][] }[]
>((groups, info) => {
  const group = groups.find((entry) => entry.page === info.page);
  if (group) group.slots.push(info);
  else groups.push({ page: info.page, slots: [info] });
  return groups;
}, []);

/** `/admin/super/media` — change the logo, the videos and the pictures of the website (D-395, Super Admin only). */
export function SiteMediaPage() {
  const query = useSiteMediaAdmin();
  const view = query.data;
  return (
    <>
      <PageHeader
        title="Logo and media"
        description="Change the logo, the videos and the pictures of the website. The change is live as soon as the website has rebuilt itself, usually in a few minutes. You can always go back to the original."
      />
      {query.isPending ? (
        <div className="sm-grid" aria-busy="true" role="status" aria-label="Loading">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="sm-card sm-card--loading" />
          ))}
        </div>
      ) : view ? (
        <div className="sm-groups">
          {view.videoReady ? null : (
            <Banner tone="warn" title="Videos cannot be uploaded yet">
              The server needs a small free program called ffmpeg. Ask the person who looks after
              the server to run “apt-get install -y ffmpeg”. Pictures and logos work as usual.
            </Banner>
          )}
          {GROUPS.map((group) => (
            <Panel key={group.page} title={group.page}>
              <div className="sm-grid">
                {group.slots.map((info) => {
                  const item = view.items.find((entry) => entry.slot === info.slot);
                  return item ? (
                    <SiteMediaCard
                      key={info.slot}
                      info={info satisfies SiteMediaSlotInfo}
                      item={item}
                      videoReady={view.videoReady}
                    />
                  ) : null;
                })}
              </div>
            </Panel>
          ))}
        </div>
      ) : (
        <LoadErrorState
          error={query.error}
          subject="the logo and media"
          retrying={query.isFetching}
          onRetry={() => {
            void query.refetch();
          }}
        />
      )}
    </>
  );
}
