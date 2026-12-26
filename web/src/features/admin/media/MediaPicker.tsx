import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { AdminMediaAsset } from '@sbg/shared/schemas';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { ProductSearch } from '@/features/admin/products/ProductSearch';
import { useAdminMediaPages } from '@/lib/admin/media/hooks';
import { errorText } from '@/lib/admin/products/errors';
import { MediaGrid, MediaGridSkeleton } from './MediaGrid';
import { UploadList } from './UploadList';
import { UploadZone } from './UploadZone';
import { useUploadQueue } from './use-upload-queue';
import './media.css';

export interface MediaPickerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called once with what was chosen, in the order it was ticked; the picker closes itself. */
  onSelect: (assets: AdminMediaAsset[]) => void;
  /** Pick several images (default) or exactly one. */
  multiple?: boolean;
  /** Images that cannot be chosen again (already on the product): shown, dimmed, labelled. */
  excludeIds?: readonly string[];
  title?: string;
}

const NO_IDS: readonly string[] = [];

function PickerDialog({
  onOpenChange,
  onSelect,
  multiple = true,
  excludeIds = NO_IDS,
  title,
}: Omit<MediaPickerProps, 'open'>) {
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState<ReadonlyMap<string, AdminMediaAsset>>(new Map());
  const query = useAdminMediaPages({ q, unused: false }, 24);
  const disabledIds = useMemo(() => new Set(excludeIds), [excludeIds]);
  const assets = useMemo(() => query.data?.pages.flatMap((page) => page.items) ?? [], [query.data]);

  const choose = (asset: AdminMediaAsset): void => {
    if (disabledIds.has(asset.id)) return;
    setSelected((current) => {
      const next = new Map(multiple ? current : []);
      if (multiple && current.has(asset.id)) next.delete(asset.id);
      else if (!multiple && current.has(asset.id))
        return next; // clicking the chosen one again clears it
      else next.set(asset.id, asset);
      return next;
    });
  };

  // What was just uploaded is what the person wants next: tick it for them.
  const queue = useUploadQueue({
    onUploaded: (result) => {
      choose(result);
    },
  });

  const count = selected.size;
  const dialogTitle = title ?? (multiple ? 'Choose images' : 'Choose an image');

  let body: ReactNode;
  if (query.isPending) {
    body = <MediaGridSkeleton count={8} />;
  } else if (query.isError && assets.length === 0) {
    body = (
      <ErrorState
        title="The library could not be loaded"
        description={errorText(query.error)}
        actions={
          <Button
            variant="glass"
            loading={query.isFetching}
            onClick={() => {
              void query.refetch();
            }}
          >
            Try again
          </Button>
        }
      />
    );
  } else if (assets.length === 0) {
    body =
      q !== '' ? (
        <EmptyState title="No images match" description="Try a different file name." />
      ) : (
        <EmptyState
          title="No images yet"
          description="Upload some with the box above — they appear here, ready to use."
        />
      );
  } else {
    body = (
      <>
        <MediaGrid
          assets={assets}
          selection={{
            selectedIds: new Set(selected.keys()),
            disabledIds,
            onToggle: choose,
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
    <Modal
      open
      onOpenChange={onOpenChange}
      size="lg"
      title={dialogTitle}
      description="Pick from the library, or upload new images — they are ticked for you."
      footer={
        <>
          <p className="adm-picker__count" role="status">
            {count === 0 ? 'Nothing chosen yet' : `${String(count)} chosen`}
          </p>
          <Button
            variant="glass"
            onClick={() => {
              onOpenChange(false);
            }}
          >
            Cancel
          </Button>
          <Button
            disabled={count === 0}
            onClick={() => {
              onSelect([...selected.values()]);
              onOpenChange(false);
            }}
          >
            {multiple
              ? `Use ${String(count)} ${count === 1 ? 'image' : 'images'}`
              : 'Use this image'}
          </Button>
        </>
      }
    >
      <div className="adm-picker">
        <UploadZone compact multiple={multiple} onFiles={queue.add} />
        <UploadList
          items={queue.items}
          onRetry={queue.retry}
          onRemove={queue.remove}
          onClearFinished={queue.clearFinished}
        />
        <div className="adm-picker__tools">
          <ProductSearch
            value={q}
            label="Search the library by file name"
            placeholder="Search by file name"
            onCommit={setQ}
          />
        </div>
        {body}
      </div>
    </Modal>
  );
}

/**
 * Choose images from the library (or upload new ones on the spot) and get them back. The product
 * editor's Images tab uses it; so can anything else that needs a picture. It renders nothing while
 * closed, so each opening starts fresh: nothing chosen, no search, an empty upload queue.
 */
export function MediaPicker({ open, ...rest }: MediaPickerProps) {
  return open ? <PickerDialog {...rest} /> : null;
}
