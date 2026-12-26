import { Button } from '@/components/ui/Button';
import type { SectionState } from './section';

export interface SectionFooterProps {
  section: SectionState;
  /** Another tab is saving. */
  busy: boolean;
  /** In the trash: nothing can be saved. */
  readOnly: boolean;
  /** "Save details", "Save images" … */
  saveLabel: string;
}

/**
 * The bar at the end of a tab: whether there is anything unsaved, Discard, and the tab's own Save.
 * Each tab saves by itself, and says so — "Unsaved changes in Details" — so nobody wonders whether
 * the other tabs were saved along with it.
 */
export function SectionFooter({ section, busy, readOnly, saveLabel }: SectionFooterProps) {
  return (
    <div className="adm-footer" data-dirty={section.dirty || undefined}>
      <p className="adm-footer__status" role="status">
        {section.saving
          ? 'Saving…'
          : readOnly
            ? 'In the trash — restore the product to edit it.'
            : section.dirty
              ? `Unsaved changes in ${section.label}. Other tabs are saved separately.`
              : `${section.label}: all changes saved.`}
      </p>
      <Button variant="glass" disabled={!section.dirty || section.saving} onClick={section.discard}>
        Discard changes
      </Button>
      <Button type="submit" loading={section.saving} disabled={!section.dirty || busy || readOnly}>
        {saveLabel}
      </Button>
    </div>
  );
}
