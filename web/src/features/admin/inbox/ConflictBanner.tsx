import { TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import './inbox.css';
import './inbox-detail.css';

/**
 * Shown when a write came back "somebody else changed this" — nothing was applied, nothing was
 * overwritten. It stays (stuck under the top bar) until *Reload* has fetched the latest copy.
 */
export function ConflictBanner({
  what,
  currentStatus,
  onReload,
}: {
  /** "enquiry". */
  what: string;
  /** The status the record has now, as a word, when the API said. */
  currentStatus: string | null;
  onReload: () => Promise<void>;
}) {
  const [loading, setLoading] = useState(false);
  return (
    <div role="alert" className="ibx-banner" data-tone="warn">
      <TriangleAlert className="ibx-banner__icon" size={20} aria-hidden="true" />
      <div className="ibx-banner__body">
        <p className="ibx-banner__title">This {what} changed while you were looking</p>
        <p>
          Somebody else updated it
          {currentStatus ? ` — it is now ${currentStatus.toLowerCase()}` : ''}. What you just did
          was not applied. Reload to see the latest state, then try again.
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
