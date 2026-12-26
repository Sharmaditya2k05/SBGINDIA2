import { Check, CircleAlert, RotateCcw, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { List } from '@/components/ui/List';
import { Spinner } from '@/components/ui/Spinner';
import { formatBytes } from '@/lib/admin/media/format';
import { isPhotoFinished } from './photo-queue';
import type { PhotoUpload } from './photo-queue';
import { savedLine } from './saved-line';

export interface PhotoUploadsProps {
  photos: readonly PhotoUpload[];
  onRetry: (id: string) => void;
  onRemove: (id: string) => void;
  onClearFinished: () => void;
}

function StatusLine({ photo }: { photo: PhotoUpload }) {
  switch (photo.status) {
    case 'queued':
      return <span className="adm-upload__text">Waiting…</span>;
    case 'uploading':
      return (
        <progress
          className="adm-progress"
          max={100}
          value={Math.round(photo.progress * 100)}
          aria-label={`Sending ${photo.name}`}
        />
      );
    case 'processing':
      return (
        <span className="adm-upload__text">
          <Spinner size={14} /> Making the photo smaller…
        </span>
      );
    case 'done':
      return (
        <span className="adm-upload__text adm-upload__text--ok">
          <Check size={14} aria-hidden="true" />{' '}
          {photo.item ? savedLine(photo.item.compression) : 'Added'}
        </span>
      );
    case 'failed':
    case 'rejected':
      return (
        <span className="adm-upload__text adm-upload__text--bad">
          <CircleAlert size={14} aria-hidden="true" /> {photo.error ?? 'This photo was not added.'}
        </span>
      );
  }
}

/** Every photo being added, with its own bar and, when it is in, what the smaller size saved. */
export function PhotoUploads({ photos, onRetry, onRemove, onClearFinished }: PhotoUploadsProps) {
  if (photos.length === 0) return null;
  const added = photos.filter((photo) => photo.status === 'done');
  const problems = photos.filter(
    (photo) => photo.status === 'failed' || photo.status === 'rejected',
  );
  const active = photos.filter((photo) => !isPhotoFinished(photo));

  return (
    <section className="adm-uploads" aria-label="Photos being added">
      <div className="adm-uploads__head">
        <p role="status" className="adm-uploads__summary">
          {added.length} of {photos.length} added
          {problems.length > 0 ? `, ${String(problems.length)} did not work` : ''}
          {active.length > 0 ? ` — ${String(active.length)} still going` : ''}
        </p>
        {active.length < photos.length ? (
          <Button variant="ghost" size="sm" onClick={onClearFinished}>
            Clear this list
          </Button>
        ) : null}
      </div>
      <List className="adm-uploads__list">
        {photos.map((photo) => (
          <li key={photo.id} className="adm-upload" data-status={photo.status}>
            <div className="adm-upload__main">
              <span className="adm-upload__name">{photo.name}</span>
              <span className="adm-upload__size">{formatBytes(photo.size)}</span>
            </div>
            <div className="adm-upload__state">
              <StatusLine photo={photo} />
            </div>
            <div className="adm-upload__actions">
              {photo.status === 'failed' ? (
                <Button
                  variant="glass"
                  size="sm"
                  onClick={() => {
                    onRetry(photo.id);
                  }}
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  Try again <span className="sr-only">{photo.name}</span>
                </Button>
              ) : null}
              <Button
                variant="ghost"
                size="sm"
                aria-label={
                  isPhotoFinished(photo) ? `Hide ${photo.name}` : `Stop sending ${photo.name}`
                }
                onClick={() => {
                  onRemove(photo.id);
                }}
              >
                <X size={16} aria-hidden="true" />
              </Button>
            </div>
          </li>
        ))}
      </List>
    </section>
  );
}
