import { ImagePlus, UploadCloud } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import type { DragEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { IMAGE_ACCEPT, UPLOAD_MAX_LABEL } from '@/lib/admin/media/format';

export interface UploadZoneProps {
  onFiles: (files: File[]) => void;
  /** A smaller zone (inside the picker). */
  compact?: boolean;
  /** Allow several files at once (default). */
  multiple?: boolean;
}

/**
 * Where images are dropped or chosen. Drag-and-drop is a convenience, never the only way: the
 * *Choose images* button opens the file dialog and is reachable by keyboard. Files are only handed
 * on — the queue checks type and size and does the uploading.
 */
export function UploadZone({ onFiles, compact = false, multiple = true }: UploadZoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const hintId = useId();
  const [dragging, setDragging] = useState(false);

  const take = (list: FileList | null): void => {
    const files = list ? Array.from(list) : [];
    if (files.length > 0) onFiles(multiple ? files : files.slice(0, 1));
  };
  const over = (event: DragEvent<HTMLDivElement>): void => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
    setDragging(true);
  };

  return (
    <div
      className="adm-dropzone"
      role="group"
      aria-label="Upload images"
      data-compact={compact || undefined}
      data-dragging={dragging || undefined}
      onDragEnter={over}
      onDragOver={over}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        take(event.dataTransfer.files);
      }}
    >
      <UploadCloud className="adm-dropzone__icon" size={compact ? 22 : 30} aria-hidden="true" />
      <div className="adm-dropzone__copy">
        <p className="adm-dropzone__title">{dragging ? 'Drop to upload' : 'Drag images here'}</p>
        <p className="adm-dropzone__hint" id={hintId}>
          JPEG, PNG, WebP or AVIF · up to {UPLOAD_MAX_LABEL} each
        </p>
      </div>
      <Button
        variant="glass"
        aria-describedby={hintId}
        onClick={() => {
          inputRef.current?.click();
        }}
      >
        <ImagePlus size={18} aria-hidden="true" />
        Choose images
      </Button>
      <input
        ref={inputRef}
        className="sr-only"
        type="file"
        multiple={multiple}
        accept={IMAGE_ACCEPT}
        tabIndex={-1}
        aria-hidden="true"
        data-testid="file-input"
        onChange={(event) => {
          take(event.target.files);
          event.target.value = ''; // the same file can be chosen again after a failure
        }}
      />
    </div>
  );
}
