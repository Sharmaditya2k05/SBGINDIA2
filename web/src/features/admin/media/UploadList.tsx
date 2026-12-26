import { Check, CircleAlert, RotateCcw, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { List } from '@/components/ui/List';
import { Spinner } from '@/components/ui/Spinner';
import { formatBytes } from '@/lib/admin/media/format';
import { isFinished } from './upload-queue';
import type { UploadItem } from './upload-queue';

export interface UploadListProps {
  items: readonly UploadItem[];
  onRetry: (id: string) => void;
  onRemove: (id: string) => void;
  onClearFinished: () => void;
}

function StatusLine({ item }: { item: UploadItem }) {
  switch (item.status) {
    case 'queued':
      return <span className="adm-upload__text">Waiting…</span>;
    case 'uploading':
      return (
        <progress
          className="adm-progress"
          max={100}
          value={Math.round(item.progress * 100)}
          aria-label={`Upload progress of ${item.name}`}
        />
      );
    case 'processing':
      return (
        <span className="adm-upload__text">
          <Spinner size={14} /> Processing — building the sizes…
        </span>
      );
    case 'done':
      return (
        <span className="adm-upload__text adm-upload__text--ok">
          <Check size={14} aria-hidden="true" /> Uploaded
        </span>
      );
    case 'duplicate':
      return (
        <span className="adm-upload__text adm-upload__text--ok">
          <Check size={14} aria-hidden="true" /> Already in the library — reused
        </span>
      );
    case 'failed':
    case 'rejected':
      return (
        <span className="adm-upload__text adm-upload__text--bad">
          <CircleAlert size={14} aria-hidden="true" /> {item.error ?? 'Not uploaded.'}
        </span>
      );
  }
}

/**
 * Every file in the queue with its own state: waiting, uploading (a real progress bar), processing,
 * done, already there, or failed with the reason and a Retry. One live summary line says how it is
 * going overall; the rows themselves stay quiet.
 */
export function UploadList({ items, onRetry, onRemove, onClearFinished }: UploadListProps) {
  if (items.length === 0) return null;
  const uploaded = items.filter((item) => item.status === 'done' || item.status === 'duplicate');
  const problems = items.filter((item) => item.status === 'failed' || item.status === 'rejected');
  const active = items.filter((item) => !isFinished(item));

  return (
    <section className="adm-uploads" aria-label="Uploads">
      <div className="adm-uploads__head">
        <p role="status" className="adm-uploads__summary">
          {uploaded.length} of {items.length} uploaded
          {problems.length > 0 ? `, ${String(problems.length)} did not upload` : ''}
          {active.length > 0 ? ` — ${String(active.length)} still going` : ''}
        </p>
        {active.length < items.length ? (
          <Button variant="ghost" size="sm" onClick={onClearFinished}>
            Clear finished
          </Button>
        ) : null}
      </div>
      <List className="adm-uploads__list">
        {items.map((item) => (
          <li key={item.id} className="adm-upload" data-status={item.status}>
            <div className="adm-upload__main">
              <span className="adm-upload__name">{item.name}</span>
              <span className="adm-upload__size">{formatBytes(item.size)}</span>
            </div>
            <div className="adm-upload__state">
              <StatusLine item={item} />
            </div>
            <div className="adm-upload__actions">
              {item.status === 'failed' ? (
                <Button
                  variant="glass"
                  size="sm"
                  onClick={() => {
                    onRetry(item.id);
                  }}
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  Retry <span className="sr-only">{item.name}</span>
                </Button>
              ) : null}
              <Button
                variant="ghost"
                size="sm"
                aria-label={
                  isFinished(item) ? `Dismiss ${item.name}` : `Cancel the upload of ${item.name}`
                }
                onClick={() => {
                  onRemove(item.id);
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
