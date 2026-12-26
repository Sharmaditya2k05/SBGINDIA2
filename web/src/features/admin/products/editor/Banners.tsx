import { TriangleAlert, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';

/**
 * Shown when a save came back "somebody else changed this product". Nothing was overwritten. *Reload*
 * fetches the latest version while the person's unsaved edits stay in the forms — review them, then
 * save again if they still apply.
 */
export function ConflictBanner({ onReload }: { onReload: () => Promise<void> }) {
  const [loading, setLoading] = useState(false);
  return (
    <div role="alert" className="adm-banner" data-tone="warn">
      <TriangleAlert className="adm-banner__icon" size={20} aria-hidden="true" />
      <div className="adm-banner__body">
        <p className="adm-banner__title">Someone else changed this stone</p>
        <p>
          Your save was not applied, so nothing was overwritten. Reload to get the latest version —
          what you have typed stays in the forms. Look it over before saving again: saving replaces
          the other person’s changes to the same fields.
        </p>
      </div>
      <Button
        variant="glass"
        loading={loading}
        onClick={() => {
          setLoading(true);
          void onReload().finally(() => {
            setLoading(false);
          });
        }}
      >
        Reload
      </Button>
    </div>
  );
}

/** A product in the trash is read-only; the way out is Restore. */
export function TrashBanner({ onRestore, busy }: { onRestore: () => void; busy: boolean }) {
  return (
    <div role="status" className="adm-banner" data-tone="danger">
      <Trash2 className="adm-banner__icon" size={20} aria-hidden="true" />
      <div className="adm-banner__body">
        <p className="adm-banner__title">This stone is in the trash</p>
        <p>
          It is hidden from the website and cannot be changed. Press Restore to work on it again.
        </p>
      </div>
      <Button variant="glass" disabled={busy} onClick={onRestore}>
        Restore
      </Button>
    </div>
  );
}
