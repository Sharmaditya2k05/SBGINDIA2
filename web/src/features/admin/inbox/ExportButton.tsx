import { Download } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { CsvExport } from './use-csv-export';
import './inbox.css';

/** "Export CSV" for the filters on screen; disabled (and explained by `ExportNotice`) while the hourly allowance is used up. */
export function ExportButton({ csv }: { csv: CsvExport }) {
  return (
    <Button
      variant="outline"
      loading={csv.busy}
      disabled={csv.blocked}
      aria-describedby={csv.notice ? csv.noticeId : undefined}
      onClick={csv.run}
    >
      <Download size={18} aria-hidden="true" />
      Export CSV
    </Button>
  );
}

/** Why the export is blocked and when it frees up — on screen, not only in a toast that disappears. */
export function ExportNotice({ csv }: { csv: CsvExport }) {
  if (!csv.notice) return null;
  return (
    <p id={csv.noticeId} className="ibx-export-notice" role="status">
      {csv.notice}
    </p>
  );
}
