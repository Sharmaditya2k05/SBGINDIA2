import type { AdminMediaUploadResult } from '@sbg/shared/schemas';
import { checkImageFile } from '@/lib/admin/media/format';
import { uploadMedia } from '@/lib/admin/media/upload';
import type { UploadOptions } from '@/lib/admin/media/upload';
import { isAbortError, isApiError } from '@/lib/api/client';

export type UploadStatus =
  | 'queued'
  | 'uploading'
  /** Every byte is sent; the server is building the sizes (AVIF, WebP, JPEG, placeholder). */
  | 'processing'
  | 'done'
  /** The same file was already in the library — nothing new was stored. */
  | 'duplicate'
  | 'failed'
  /** Refused by the browser-side checks (type, size) before anything was sent. */
  | 'rejected';

export interface UploadItem {
  id: string;
  name: string;
  size: number;
  status: UploadStatus;
  /** 0 … 1 of the file sent. */
  progress: number;
  /** Why it failed or was refused. */
  error?: string;
  /** The library asset, once it is there (`done` and `duplicate`). */
  asset?: AdminMediaUploadResult;
}

export interface UploadQueueOptions {
  /** Uploads in flight at once (the API allows 60 an hour; a few at a time keeps a flaky link usable). */
  concurrency: number;
  upload?: (file: File, options: UploadOptions) => Promise<AdminMediaUploadResult>;
  onUploaded?: (result: AdminMediaUploadResult, item: UploadItem) => void;
}

export const isFinished = (item: UploadItem): boolean =>
  item.status === 'done' ||
  item.status === 'duplicate' ||
  item.status === 'failed' ||
  item.status === 'rejected';

const isRunning = (item: UploadItem): boolean =>
  item.status === 'uploading' || item.status === 'processing';

let counter = 0;

/**
 * The files a person dropped, uploaded a few at a time. Each file has its own status, progress and
 * result: a failure never stops the others, and a failed one can be retried. It is a plain class
 * (observable through `subscribe`/`getSnapshot`, so React reads it with `useSyncExternalStore`):
 * the scheduling does not live in effects, and it can be tested without a component.
 */
export class UploadQueue {
  private items: readonly UploadItem[] = [];
  private readonly listeners = new Set<() => void>();
  private readonly files = new Map<string, File>();
  private readonly controllers = new Map<string, AbortController>();

  private onUploaded: UploadQueueOptions['onUploaded'];

  constructor(private readonly options: UploadQueueOptions) {
    this.onUploaded = options.onUploaded;
  }

  /** Replaces the "an upload finished" callback (a component hands over its latest one). */
  setUploadedHandler(handler: UploadQueueOptions['onUploaded']): void {
    this.onUploaded = handler;
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): readonly UploadItem[] => this.items;

  /** Queues files. Anything the browser can already see is wrong (type, size) is refused with a reason. */
  add(files: readonly File[]): void {
    const added: UploadItem[] = files.map((file) => {
      counter += 1;
      const id = `upload-${String(counter)}`;
      const problem = checkImageFile(file);
      if (problem === null) this.files.set(id, file);
      return {
        id,
        name: file.name,
        size: file.size,
        status: problem === null ? 'queued' : 'rejected',
        progress: 0,
        ...(problem === null ? {} : { error: problem }),
      };
    });
    this.items = [...this.items, ...added];
    this.emit();
    this.pump();
  }

  retry(id: string): void {
    const item = this.items.find((entry) => entry.id === id);
    if (!item || item.status !== 'failed' || !this.files.has(id)) return;
    this.patch(id, { status: 'queued', progress: 0 }, ['error']);
    this.pump();
  }

  /** Takes an item off the list; one that is uploading is cancelled. */
  remove(id: string): void {
    this.controllers.get(id)?.abort();
    this.files.delete(id);
    this.items = this.items.filter((entry) => entry.id !== id);
    this.emit();
    this.pump();
  }

  /** Clears everything that is over (uploaded, duplicate, failed, refused). */
  clearFinished(): void {
    for (const item of this.items) if (isFinished(item)) this.files.delete(item.id);
    this.items = this.items.filter((entry) => !isFinished(entry));
    this.emit();
  }

  /** Stops everything in flight (the page is going away). */
  dispose(): void {
    for (const controller of this.controllers.values()) controller.abort();
  }

  private emit(): void {
    for (const listener of this.listeners) listener();
  }

  private patch(
    id: string,
    change: Partial<UploadItem>,
    drop: readonly ('error' | 'asset')[] = [],
  ) {
    this.items = this.items.map((entry) => {
      if (entry.id !== id) return entry;
      const next: UploadItem = { ...entry, ...change };
      for (const key of drop) delete next[key];
      return next;
    });
    this.emit();
  }

  private pump(): void {
    let free = this.options.concurrency - this.items.filter(isRunning).length;
    for (const item of this.items) {
      if (free <= 0) return;
      if (item.status === 'queued') {
        free -= 1;
        void this.run(item.id);
      }
    }
  }

  private async run(id: string): Promise<void> {
    const file = this.files.get(id);
    if (!file) return;
    const controller = new AbortController();
    this.controllers.set(id, controller);
    this.patch(id, { status: 'uploading', progress: 0 });
    const upload = this.options.upload ?? uploadMedia;
    try {
      const result = await upload(file, {
        signal: controller.signal,
        onProgress: (fraction) => {
          this.patch(id, { progress: fraction });
        },
        onProcessing: () => {
          this.patch(id, { status: 'processing', progress: 1 });
        },
      });
      this.patch(id, {
        status: result.duplicate ? 'duplicate' : 'done',
        progress: 1,
        asset: result,
      });
      const item = this.items.find((entry) => entry.id === id);
      if (item) this.onUploaded?.(result, item);
    } catch (error) {
      if (!isAbortError(error)) {
        this.patch(id, {
          status: 'failed',
          error: isApiError(error) ? error.message : 'The upload did not go through. Try again.',
        });
      }
    } finally {
      this.controllers.delete(id);
      this.pump();
    }
  }
}
