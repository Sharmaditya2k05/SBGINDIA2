import { CircleAlert } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Banner } from '@/features/admin/taxonomy/ui/Banner';
import './content.css';

export interface PanelFooterProps {
  dirty: boolean;
  saving: boolean;
  /** "Save featured stones" — names the section so each button is its own. */
  saveLabel: string;
  /** Submit the form with this id (`<button form>`); without it the button calls `onSave`. */
  formId?: string;
  onSave?: () => void;
  onDiscard: () => void;
}

/** The end of a panel: whether there are unsaved edits, Discard, and this section's own Save. */
export function PanelFooter({
  dirty,
  saving,
  saveLabel,
  formId,
  onSave,
  onDiscard,
}: PanelFooterProps) {
  return (
    <div className="cnt-footer">
      <p className="cnt-footer__state" role="status">
        {dirty ? 'You have unsaved changes.' : 'Everything is saved.'}
      </p>
      <div className="cnt-footer__actions">
        <Button variant="ghost" disabled={!dirty || saving} onClick={onDiscard}>
          Discard changes
        </Button>
        <Button
          {...(formId ? { type: 'submit' as const, form: formId } : {})}
          disabled={!dirty}
          loading={saving}
          onClick={formId ? undefined : onSave}
        >
          {saveLabel}
        </Button>
      </div>
    </div>
  );
}

/** A failed save, announced where the person is looking. */
export function SaveError({ message }: { message: string | undefined }) {
  if (!message) return null;
  return (
    <p className="tax-form-error" role="alert">
      <CircleAlert size={18} aria-hidden="true" />
      <span>{message}</span>
    </p>
  );
}

/**
 * Shown when a save found that somebody else changed the section meanwhile. Nothing was overwritten;
 * *Reload* takes their version (and drops this draft).
 */
export function ChangedBanner({ what, onReload }: { what: string; onReload: () => Promise<void> }) {
  const [loading, setLoading] = useState(false);
  return (
    <Banner
      title={`Someone else changed the ${what}`}
      action={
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
      }
    >
      Your save was not applied, so nothing was overwritten. Reload to see their version — your
      edits to this section will be replaced by it.
    </Banner>
  );
}
