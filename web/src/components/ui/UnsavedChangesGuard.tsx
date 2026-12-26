import { useEffect, useRef } from 'react';
import { useBlocker } from 'react-router';
import { useT } from '@/lib/i18n';
import { ConfirmDialog } from './ConfirmDialog';

export interface UnsavedChangesGuardProps {
  /** `true` while the form has edits that have not been saved (usually `formState.isDirty`). */
  when: boolean;
}

/**
 * Stops a form from losing work: an in-app navigation (link, back button) while `when` is true opens
 * a "Leave without saving?" dialog, and closing or reloading the tab asks the browser's own
 * confirmation. Render it next to the form — `<UnsavedChangesGuard when={form.formState.isDirty} />`;
 * set `when` to `false` right before navigating after a successful save.
 */
export function UnsavedChangesGuard({ when }: UnsavedChangesGuardProps) {
  const t = useT();
  // Only leaving the page counts: a change of query string or hash on the same path (a tab or a
  // filter kept in the URL) must not interrupt editing.
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      when && currentLocation.pathname !== nextLocation.pathname,
  );
  const proceeding = useRef(false);

  useEffect(() => {
    if (blocker.state === 'blocked') proceeding.current = false;
  }, [blocker.state]);

  useEffect(() => {
    if (!when) return undefined;
    const warn = (event: BeforeUnloadEvent): void => {
      event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => {
      window.removeEventListener('beforeunload', warn);
    };
  }, [when]);

  return (
    <ConfirmDialog
      open={blocker.state === 'blocked'}
      onOpenChange={(open) => {
        // Closing the dialog (Esc, "Keep editing") cancels the navigation; confirming has already
        // told the router to proceed, which must not be undone.
        if (!open && blocker.state === 'blocked' && !proceeding.current) blocker.reset();
      }}
      title={t('unsaved.title')}
      description={t('unsaved.body')}
      confirmLabel={t('unsaved.leave')}
      cancelLabel={t('unsaved.stay')}
      tone="danger"
      onConfirm={() => {
        if (blocker.state !== 'blocked') return;
        proceeding.current = true;
        blocker.proceed();
      }}
    />
  );
}
