import { ImagePlus, UploadCloud } from 'lucide-react';
import { useId, useMemo, useRef, useState } from 'react';
import type { DragEvent } from 'react';
import type { AdminGalleryItem } from '@sbg/shared/schemas';
import { StoneSkeleton } from '@/components/media';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState, ErrorState } from '@/components/ui/EmptyState';
import { List } from '@/components/ui/List';
import { PageHeader } from '@/components/ui/PageHeader';
import {
  useAdminGallery,
  useDeleteGalleryItem,
  useReorderGallery,
  useUpdateGalleryItem,
} from '@/lib/admin/gallery/hooks';
import { IMAGE_ACCEPT, UPLOAD_MAX_LABEL } from '@/lib/admin/media/format';
import { errorText } from '@/lib/admin/products/errors';
import { toastError, toastSuccess } from '@/lib/toast';
import { GalleryTile } from './GalleryTile';
import { moved } from './move-id';
import { PhotoUploads } from './PhotoUploads';
import { usePhotoQueue } from './use-photo-queue';
import '@/features/admin/products/admin-common.css';
import '@/features/admin/media/media.css';
import './gallery-admin.css';

/**
 * `/admin/gallery` — the photos of the website's Gallery page, on one screen. Add photos (the big button, or drop
 * them here): each is made smaller without hurting the picture, and the screen says how much was saved. Every photo
 * has a "Show on website" switch, a caption, earlier / later buttons (or drag it), and Delete.
 */
export function GalleryAdminPage() {
  const query = useAdminGallery();
  const update = useUpdateGalleryItem();
  const reorder = useReorderGallery();
  const remove = useDeleteGalleryItem();
  const queue = usePhotoQueue();

  const inputRef = useRef<HTMLInputElement | null>(null);
  const hintId = useId();
  const [dropping, setDropping] = useState(false);
  const [deleting, setDeleting] = useState<AdminGalleryItem | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);

  const items = useMemo(() => query.data ?? [], [query.data]);
  const ids = useMemo(() => items.map((item) => item.id), [items]);
  const shown = items.filter((item) => item.isPublished).length;

  const take = (list: FileList | null): void => {
    const files = list ? Array.from(list) : [];
    if (files.length > 0) queue.add(files);
  };
  const dragOverZone = (event: DragEvent<HTMLElement>): void => {
    if (dragId !== null) return; // moving a photo, not dropping files
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
    setDropping(true);
  };

  const move = (id: string, direction: -1 | 1): void => {
    const from = ids.indexOf(id);
    if (from < 0) return;
    const next = moved(ids, from, from + direction);
    reorder.mutate(next, {
      onError: () => {
        toastError('The order was not saved', 'Please try again.');
      },
    });
  };

  const dragProps = (item: AdminGalleryItem) => ({
    dragging: dragId === item.id,
    over: overId === item.id && dragId !== item.id,
    onStart: (event: DragEvent<HTMLElement>) => {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', item.id);
      setDragId(item.id);
    },
    onOver: (event: DragEvent<HTMLElement>) => {
      if (dragId === null) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
      setOverId(item.id);
    },
    onDrop: (event: DragEvent<HTMLElement>) => {
      if (dragId === null) return;
      event.preventDefault();
      const from = ids.indexOf(dragId);
      const to = ids.indexOf(item.id);
      setDragId(null);
      setOverId(null);
      if (from >= 0 && to >= 0 && from !== to) {
        reorder.mutate(moved(ids, from, to), {
          onError: () => {
            toastError('The order was not saved', 'Please try again.');
          },
        });
      }
    },
    onEnd: () => {
      setDragId(null);
      setOverId(null);
    },
  });

  let body;
  if (query.isPending) {
    body = (
      <List className="adm-gallery-grid" aria-busy="true">
        {Array.from({ length: 3 }, (_, index) => (
          <li key={index}>
            <StoneSkeleton className="adm-gallery-skeleton" />
          </li>
        ))}
      </List>
    );
  } else if (query.isError && items.length === 0) {
    body = (
      <ErrorState
        title="The photos could not be loaded"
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
  } else if (items.length === 0) {
    body = (
      <EmptyState
        title="No photos yet"
        description="Add your first photos. They will show on the Gallery page of your website."
        actions={
          <Button
            onClick={() => {
              inputRef.current?.click();
            }}
          >
            <ImagePlus size={18} aria-hidden="true" />
            Add photos
          </Button>
        }
      />
    );
  } else {
    body = (
      <>
        <p className="adm-gallery__count adm-muted" role="status">
          {items.length === 1 ? '1 photo' : `${String(items.length)} photos`} · {shown} showing on
          the website
        </p>
        <List className="adm-gallery-grid">
          {items.map((item, index) => (
            <GalleryTile
              key={item.id}
              item={item}
              position={index + 1}
              count={items.length}
              drag={dragProps(item)}
              onChange={(patch) =>
                update.mutateAsync({ id: item.id, patch }).catch((error: unknown) => {
                  toastError('That was not saved', errorText(error));
                  throw error;
                })
              }
              onMove={(direction) => {
                move(item.id, direction);
              }}
              onDelete={() => {
                setDeleting(item);
              }}
            />
          ))}
        </List>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Gallery"
        description="These photos show on the Gallery page of your website. Add photos, switch them on or off, and put them in the order you like."
        actions={
          <Button
            size="lg"
            aria-describedby={hintId}
            onClick={() => {
              inputRef.current?.click();
            }}
          >
            <ImagePlus size={20} aria-hidden="true" />
            Add photos
          </Button>
        }
      />

      <div
        className="adm-gallery-drop"
        role="group"
        aria-label="Add photos"
        data-dragging={dropping || undefined}
        onDragEnter={dragOverZone}
        onDragOver={dragOverZone}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            setDropping(false);
          }
        }}
        onDrop={(event) => {
          if (dragId !== null) return;
          event.preventDefault();
          setDropping(false);
          take(event.dataTransfer.files);
        }}
      >
        <UploadCloud className="adm-dropzone__icon" size={28} aria-hidden="true" />
        <p className="adm-dropzone__title">
          {dropping ? 'Drop the photos here' : 'Drag photos here, or use the Add photos button'}
        </p>
        <p className="adm-dropzone__hint" id={hintId}>
          You can add many at once. JPEG, PNG, WebP or AVIF, up to {UPLOAD_MAX_LABEL} each. Big
          photos are made smaller for you, and they still look just as good. iPhone HEIC photos do
          not work: save them as JPEG first.
        </p>
        <input
          ref={inputRef}
          className="sr-only"
          type="file"
          multiple
          accept={IMAGE_ACCEPT}
          tabIndex={-1}
          aria-hidden="true"
          data-testid="file-input"
          onChange={(event) => {
            take(event.target.files);
            event.target.value = ''; // the same photo can be chosen again after a mistake
          }}
        />
      </div>

      <PhotoUploads
        photos={queue.photos}
        onRetry={queue.retry}
        onRemove={queue.remove}
        onClearFinished={queue.clearFinished}
      />

      {body}

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        title="Delete this photo?"
        description="It will be taken off your website, and the photo will be deleted. This cannot be undone."
        confirmLabel="Delete photo"
        cancelLabel="Keep it"
        tone="danger"
        onConfirm={async () => {
          if (!deleting) return;
          await remove.mutateAsync(deleting.id);
          toastSuccess('The photo was deleted');
        }}
      />
    </>
  );
}
