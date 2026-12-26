import { useState } from 'react';
import type { AdminUserDetail } from '@sbg/shared/schemas';
import { Button } from '@/components/ui/Button';
import { EraseDialog } from './EraseDialog';
import type { ActionRule } from './user-rules';
import './super.css';

/** The danger zone of an account: erase it by anonymisation. Not available for yourself or the last Super Admin. */
export function EraseSection({ user, rule }: { user: AdminUserDetail; rule: ActionRule }) {
  const [open, setOpen] = useState(false);
  return (
    <section className="sup-section sup-section--danger" aria-labelledby="sup-erase-title">
      <h3 id="sup-erase-title" className="sup-section__title">
        Erase this account
      </h3>
      <p className="sup-section__lead">
        Removes their personal data for good while keeping the enquiries they made (without names).
        Use it when someone asks to be forgotten. You will see exactly what goes before you confirm.
      </p>
      <div>
        <Button
          variant="outline"
          className="sup-erase-button"
          disabled={!rule.allowed}
          onClick={() => {
            setOpen(true);
          }}
        >
          Erase account…
        </Button>
      </div>
      {rule.reason ? <p className="sup-why">{rule.reason}</p> : null}
      {open ? (
        <EraseDialog
          user={user}
          onClose={() => {
            setOpen(false);
          }}
        />
      ) : null}
    </section>
  );
}
