import { Download, FileText } from 'lucide-react';
import { useState } from 'react';
import type { AdminEnquiryDetail } from '@sbg/shared/schemas';
import { Button } from '@/components/ui/Button';
import { StatusPill } from '@/components/ui/StatusPill';
import type { PillTone } from '@/components/ui/StatusPill';
import { downloadEnquiryAttachment } from '@/lib/admin/inbox/api';
import { errorText, isNotFoundError } from '@/lib/admin/inbox/errors';
import { toastError } from '@/lib/toast';
import { formatBytes, mimeLabel } from '../inbox/summaries';
import '../inbox/inbox.css';
import '../inbox/inbox-detail.css';

type Attachment = AdminEnquiryDetail['attachments'][number];

const SCAN: Readonly<Record<Attachment['scanStatus'], { label: string; tone: PillTone }>> = {
  CLEAN: { label: 'Scanned, clean', tone: 'success' },
  PENDING: { label: 'Not scanned yet', tone: 'warn' },
  SKIPPED: { label: 'Not scanned', tone: 'neutral' },
  INFECTED: { label: 'Flagged by the virus scan', tone: 'danger' },
};

/**
 * The file the customer sent with their message (it sits inside the Message box, not in a section of its own).
 * A download goes through the authorised API route (the browser never sees a storage path) and is saved
 * under the file's own name; a file the virus scan flagged cannot be downloaded at all.
 */
export function AttachmentList({
  enquiryId,
  attachments,
}: {
  enquiryId: string;
  attachments: AdminEnquiryDetail['attachments'];
}) {
  const [busyId, setBusyId] = useState<string | null>(null);

  if (attachments.length === 0) return null;

  const download = (file: Attachment): void => {
    setBusyId(file.id);
    downloadEnquiryAttachment(enquiryId, file.id, file.filename)
      .catch((error: unknown) => {
        toastError(
          'The file could not be downloaded',
          isNotFoundError(error) ? 'It is no longer available.' : errorText(error),
        );
      })
      .finally(() => {
        setBusyId(null);
      });
  };

  return (
    <div className="ibx-files">
      <p className="ibx-files__title">
        {attachments.length === 1 ? 'File sent with the message' : 'Files sent with the message'}
      </p>
      <ul className="ibx-attachments">
        {attachments.map((file) => {
          const scan = SCAN[file.scanStatus];
          const blocked = file.scanStatus === 'INFECTED';
          return (
            <li key={file.id} className="ibx-attachment">
              <FileText className="ibx-attachment__icon" size={22} aria-hidden="true" />
              <div className="ibx-attachment__info">
                <p className="ibx-attachment__name">{file.filename}</p>
                <p className="ibx-attachment__meta">
                  {mimeLabel(file.mimeType)} · {formatBytes(file.bytes)}
                </p>
                <StatusPill tone={scan.tone}>{scan.label}</StatusPill>
              </div>
              <Button
                variant="glass"
                size="sm"
                loading={busyId === file.id}
                disabled={blocked || (busyId !== null && busyId !== file.id)}
                aria-label={`Download ${file.filename}`}
                onClick={() => {
                  download(file);
                }}
              >
                <Download size={16} aria-hidden="true" />
                Download
              </Button>
            </li>
          );
        })}
      </ul>
      {attachments.some((file) => file.scanStatus === 'INFECTED') ? (
        <p className="ibx-hint" role="note">
          A file the virus scan flagged is kept out of reach: it cannot be downloaded.
        </p>
      ) : null}
    </div>
  );
}
