import { useId, useState } from 'react';
import type { DownloadedFile } from '@/lib/admin/inbox/download';
import { errorText, isRateLimited, retryAfterSeconds, waitPhrase } from '@/lib/admin/inbox/errors';
import { useNow } from '@/features/admin/dashboard/relative-time';
import { useFormatters } from '@/lib/i18n';
import { toast, toastError, toastSuccess } from '@/lib/toast';

/** The API caps an export at this many rows (`X-Export-Truncated: true` says it did). */
const EXPORT_ROW_CAP = 10_000;
/** Exports allowed per staff member per hour, shared by both lists. */
const EXPORT_ALLOWANCE = 20;

export interface CsvExport {
  run: () => void;
  busy: boolean;
  /** The allowance is used up and has not freed up yet. */
  blocked: boolean;
  /** Why, and when it frees up — shown under the page header while it is blocked. */
  notice: string | null;
  /** The id of the notice element (the button points at it with aria-describedby). */
  noticeId: string;
}

/**
 * Runs a CSV export and tells the person what happened: a toast with the row count (and a warning
 * when the 10 000-row cap cut the file short), or — when the hourly allowance of 20 exports is
 * used up — the API's `429` turned into "export again in about 38 minutes, at 5:12 pm". While the
 * allowance is blocked the button stays disabled and the notice stays on screen.
 */
export function useCsvExport(
  exporter: () => Promise<DownloadedFile>,
  noun: { one: string; other: string },
): CsvExport {
  const { formatDate, formatNumber } = useFormatters();
  const now = useNow();
  const noticeId = useId();
  const [busy, setBusy] = useState(false);
  const [limit, setLimit] = useState<{ until: number | null; message: string } | null>(null);

  const blocked = limit !== null && (limit.until === null || now < limit.until);

  const run = (): void => {
    setBusy(true);
    exporter()
      .then((file) => {
        setLimit(null);
        if (file.truncated) {
          toast({
            title: 'Export downloaded, but cut short',
            description: `The file holds the first ${formatNumber(EXPORT_ROW_CAP)} rows. Narrow the filters to export the rest.`,
          });
        } else {
          toastSuccess(
            'Export downloaded',
            file.rows === null
              ? `Saved as ${file.filename}`
              : `${formatNumber(file.rows)} ${file.rows === 1 ? noun.one : noun.other} saved as ${file.filename}`,
          );
        }
      })
      .catch((error: unknown) => {
        if (isRateLimited(error)) {
          const seconds = retryAfterSeconds(error);
          const until = seconds === null ? null : Date.now() + seconds * 1000;
          const at =
            until === null
              ? ''
              : `, at ${formatDate(until, { hour: 'numeric', minute: '2-digit' })}`;
          const message = `You have used this hour’s ${String(EXPORT_ALLOWANCE)} exports. You can export again ${waitPhrase(seconds)}${at}.`;
          setLimit({ until, message });
          toastError('Export limit reached', message);
          return;
        }
        toastError('The export could not be created', errorText(error));
      })
      .finally(() => {
        setBusy(false);
      });
  };

  return { run, busy, blocked, notice: limit !== null && blocked ? limit.message : null, noticeId };
}
