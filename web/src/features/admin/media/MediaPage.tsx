import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { SwitchField } from '@/components/ui/Switch';
import { ProductSearch } from '@/features/admin/products/ProductSearch';
import { useAdminMediaPages } from '@/lib/admin/media/hooks';
import { errorText, isForbiddenError } from '@/lib/admin/products/errors';
import { MediaDetailDrawer } from './MediaDetailDrawer';
import { MediaGrid, MediaGridSkeleton } from './MediaGrid';
import { parseMediaSearch, toMediaSearch } from './media-filters';
import { UploadList } from './UploadList';
import { UploadZone } from './UploadZone';
import { useUploadQueue } from './use-upload-queue';
import '@/features/admin/products/admin-common.css';
import './media.css';

/**
 * `/admin/media` — the image library. Upload several files at once (drag them in, or choose them:
 * each has its own progress and result, failures can be retried), search by file name, show only
 * images nothing uses, and open an image for its details, where it is used, and Delete.
 */
export function MediaPage() {
  const [params, setParams] = useSearchParams();
  const filters = useMemo(() => parseMediaSearch(params), [params]);
  const query = useAdminMediaPages(filters);
  const queue = useUploadQueue();
  const [openId, setOpenId] = useState<string | null>(null);

  const assets = useMemo(() => query.data?.pages.flatMap((page) => page.items) ?? [], [query.data]);
  const total = query.data?.pages.at(-1)?.total;
  const opened = openId === null ? null : (assets.find((asset) => asset.id === openId) ?? null);
  const filtered = filters.q !== '' || filters.unused;

  const update = (patch: Partial<typeof filters>, replace = false): void => {
    setParams(new URLSearchParams(toMediaSearch({ ...filters, ...patch })), {
      replace,
      preventScrollReset: true,
    });
  };

  let body: ReactNode;
  if (query.isPending) {
    body = <MediaGridSkeleton />;
  } else if (query.isError && assets.length === 0) {
    const forbidden = isForbiddenError(query.error);
    body = (
      <ErrorState
        title={
          forbidden
            ? 'You don’t have permission to see the library'
            : 'The library could not be loaded'
        }
        description={forbidden ? undefined : errorText(query.error)}
        actions={
          forbidden ? undefined : (
            <Button
              variant="glass"
              loading={query.isFetching}
              onClick={() => {
                void query.refetch();
              }}
            >
              Try again
            </Button>
          )
        }
      />
    );
  } else if (assets.length === 0) {
    body = filtered ? (
      <EmptyState
        title="No images match"
        description={
          filters.unused
            ? 'Every image that matches is used by a product or category.'
            : 'Try a different file name.'
        }
        actions={
          <Button
            variant="glass"
            onClick={() => {
              update({ q: '', unused: false });
            }}
          >
            Clear filters
          </Button>
        }
      />
    ) : (
      <EmptyState
        title="No images yet"
        description="Upload the first photos with the box above. They can then be added to products."
      />
    );
  } else {
    body = (
      <>
        <MediaGrid
          assets={assets}
          onOpen={(asset) => {
            setOpenId(asset.id);
          }}
        />
        {query.hasNextPage ? (
          <div className="adm-load-more">
            <Button
              variant="glass"
              loading={query.isFetchingNextPage}
              onClick={() => {
                void query.fetchNextPage();
              }}
            >
              Load more
            </Button>
          </div>
        ) : null}
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Photo library"
        description="All the photos on your website are kept here. Add a photo once, then use it on as many stones as you like."
      />
      <UploadZone onFiles={queue.add} />
      <UploadList
        items={queue.items}
        onRetry={queue.retry}
        onRemove={queue.remove}
        onClearFinished={queue.clearFinished}
      />

      <div className="adm-media-toolbar">
        <ProductSearch
          value={filters.q}
          label="Search images by file name"
          placeholder="Search by file name"
          onCommit={(q) => {
            update({ q }, true);
          }}
        />
        <SwitchField
          label="Unused only"
          checked={filters.unused}
          onCheckedChange={(unused) => {
            update({ unused });
          }}
        />
      </div>
      <p className="adm-count" role="status">
        {query.isPending
          ? 'Loading images…'
          : total === undefined
            ? ''
            : `${assets.length < total ? `Showing ${String(assets.length)} of ` : ''}${String(total)} ${
                total === 1 ? 'image' : 'images'
              }`}
      </p>
      {body}
      <MediaDetailDrawer
        asset={opened}
        onClose={() => {
          setOpenId(null);
        }}
      />
    </>
  );
}
