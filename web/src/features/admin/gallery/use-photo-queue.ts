import { useEffect, useState, useSyncExternalStore } from 'react';
import type { AdminGalleryItem } from '@sbg/shared/schemas';
import { useRefreshGalleryList } from '@/lib/admin/gallery/hooks';
import { PhotoQueue } from './photo-queue';
import type { PhotoUpload } from './photo-queue';

export interface PhotoQueueApi {
  photos: readonly PhotoUpload[];
  add: (files: readonly File[]) => void;
  retry: (id: string) => void;
  remove: (id: string) => void;
  clearFinished: () => void;
}

/**
 * The upload queue of the Gallery screen: add files, watch each one, try failures again. Every photo that is added
 * refreshes the list. Leaving the screen cancels whatever is still going.
 */
export function usePhotoQueue(onAdded?: (item: AdminGalleryItem) => void): PhotoQueueApi {
  const refresh = useRefreshGalleryList();
  const [queue] = useState(() => new PhotoQueue({ concurrency: 2 }));

  useEffect(() => {
    queue.setAddedHandler((item) => {
      refresh();
      onAdded?.(item);
    });
  }, [queue, refresh, onAdded]);
  useEffect(
    () => () => {
      queue.dispose();
    },
    [queue],
  );

  const photos = useSyncExternalStore(queue.subscribe, queue.getSnapshot, queue.getSnapshot);
  return {
    photos,
    add: (files) => {
      queue.add(files);
    },
    retry: (id) => {
      queue.retry(id);
    },
    remove: (id) => {
      queue.remove(id);
    },
    clearFinished: () => {
      queue.clearFinished();
    },
  };
}
