import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, useSyncExternalStore } from 'react';
import type { AdminMediaUploadResult } from '@sbg/shared/schemas';
import { queryKeys } from '@/lib/api/keys';
import { UploadQueue } from './upload-queue';
import type { UploadItem } from './upload-queue';

export interface UploadQueueApi {
  items: readonly UploadItem[];
  add: (files: readonly File[]) => void;
  retry: (id: string) => void;
  remove: (id: string) => void;
  clearFinished: () => void;
}

/**
 * The upload queue of a screen: add files, watch each one's progress, retry failures. Every finished
 * upload refreshes the library lists; `onUploaded` lets the screen react to one (the picker ticks
 * what was just uploaded). Leaving the screen cancels whatever is still in flight.
 */
export function useUploadQueue(
  options: {
    concurrency?: number;
    onUploaded?: (result: AdminMediaUploadResult) => void;
  } = {},
): UploadQueueApi {
  const queryClient = useQueryClient();
  const { onUploaded, concurrency = 3 } = options;
  const [queue] = useState(() => new UploadQueue({ concurrency }));

  useEffect(() => {
    queue.setUploadedHandler((result) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.media() });
      onUploaded?.(result);
    });
  }, [queue, queryClient, onUploaded]);
  useEffect(
    () => () => {
      queue.dispose();
    },
    [queue],
  );

  const items = useSyncExternalStore(queue.subscribe, queue.getSnapshot, queue.getSnapshot);
  return {
    items,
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
