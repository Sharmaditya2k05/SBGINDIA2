import type { AdminGalleryItem } from '@sbg/shared/schemas';
import { checkImageFile } from '@/lib/admin/media/format';
import { uploadGalleryPhoto } from '@/lib/admin/gallery/api';
import type { UploadOptions } from '@/lib/admin/media/upload';
import { isAbortError, isApiError } from '@/lib/api/client';

export type PhotoStatus =
  | 'queued'
  | 'uploading'
  /** Every byte is sent; the server is making the picture smaller and building the sizes. */
  | 'processing'
  | 'done'
  | 'failed'
  /** Refused before anything was sent (not a picture, too big). */
  | 'rejected';

export interface PhotoUpload {
  id: string;
  name: string;
  size: number;
  status: PhotoStatus;
  /** 0 … 1 of the file sent. */
  progress: number;
  /** Why it failed, in plain words. */
  error?: string;
  /** The gallery photo, once it is added. */
  item?: AdminGalleryItem;
}

export interface PhotoQueueOptions {
  /** Photos in flight at once. */
  concurrency?: number;
  upload?: (file: File, options: UploadOptions) => Promise<AdminGalleryItem>;
  onAdded?: (item: AdminGalleryItem) => void;
}

export const isPhotoFinished = (photo: PhotoUpload): boolean =>
  photo.status === 'done' || photo.status === 'failed' || photo.status === 'rejected';

const isRunning = (photo: PhotoUpload): boolean =>
  photo.status === 'uploading' || photo.status === 'processing';

let counter = 0;

/**
 * The photos a person dropped, sent a few at a time. Each has its own progress and result; one that fails never
 * stops the others and can be tried again. A plain class (read with `useSyncExternalStore`) so the scheduling
 * does not live in effects and can be tested without a component.
 */
export class PhotoQueue {
  private photos: readonly PhotoUpload[] = [];
  private readonly listeners = new Set<() => void>();
  private readonly files = new Map<string, File>();
  private readonly controllers = new Map<string, AbortController>();
  private onAdded: PhotoQueueOptions['onAdded'];

  constructor(private readonly options: PhotoQueueOptions = {}) {
    this.onAdded = options.onAdded;
  }

  setAddedHandler(handler: PhotoQueueOptions['onAdded']): void {
    this.onAdded = handler;
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): readonly PhotoUpload[] => this.photos;

  add(files: readonly File[]): void {
    const added: PhotoUpload[] = files.map((file) => {
      counter += 1;
      const id = `photo-${String(counter)}`;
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
    this.photos = [...this.photos, ...added];
    this.emit();
    this.pump();
  }

  retry(id: string): void {
    const photo = this.photos.find((entry) => entry.id === id);
    if (!photo || photo.status !== 'failed' || !this.files.has(id)) return;
    this.patch(id, { status: 'queued', progress: 0 }, ['error']);
    this.pump();
  }

  remove(id: string): void {
    this.controllers.get(id)?.abort();
    this.files.delete(id);
    this.photos = this.photos.filter((entry) => entry.id !== id);
    this.emit();
    this.pump();
  }

  clearFinished(): void {
    for (const photo of this.photos) if (isPhotoFinished(photo)) this.files.delete(photo.id);
    this.photos = this.photos.filter((entry) => !isPhotoFinished(entry));
    this.emit();
  }

  dispose(): void {
    for (const controller of this.controllers.values()) controller.abort();
  }

  private emit(): void {
    for (const listener of this.listeners) listener();
  }

  private patch(id: string, change: Partial<PhotoUpload>, drop: readonly 'error'[] = []): void {
    this.photos = this.photos.map((entry) => {
      if (entry.id !== id) return entry;
      const next: PhotoUpload = { ...entry, ...change };
      for (const key of drop) delete next[key];
      return next;
    });
    this.emit();
  }

  private pump(): void {
    let free = (this.options.concurrency ?? 2) - this.photos.filter(isRunning).length;
    for (const photo of this.photos) {
      if (free <= 0) return;
      if (photo.status === 'queued') {
        free -= 1;
        void this.run(photo.id);
      }
    }
  }

  private async run(id: string): Promise<void> {
    const file = this.files.get(id);
    if (!file) return;
    const controller = new AbortController();
    this.controllers.set(id, controller);
    this.patch(id, { status: 'uploading', progress: 0 });
    const upload = this.options.upload ?? uploadGalleryPhoto;
    try {
      const item = await upload(file, {
        signal: controller.signal,
        onProgress: (fraction) => {
          this.patch(id, { progress: fraction });
        },
        onProcessing: () => {
          this.patch(id, { status: 'processing', progress: 1 });
        },
      });
      this.patch(id, { status: 'done', progress: 1, item });
      this.onAdded?.(item);
    } catch (error) {
      if (!isAbortError(error)) {
        this.patch(id, {
          status: 'failed',
          error:
            isApiError(error) || error instanceof Error
              ? error.message
              : 'The photo did not go through. Try again.',
        });
      }
    } finally {
      this.controllers.delete(id);
      this.pump();
    }
  }
}
