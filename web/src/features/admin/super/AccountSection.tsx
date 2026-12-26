import { useState } from 'react';
import { LIMITS } from '@sbg/shared/constants';
import type { AdminUserDetail } from '@sbg/shared/schemas';
import { Button } from '@/components/ui/Button';
import { CheckboxField } from '@/components/ui/Checkbox';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useDeactivateUser, useReactivateUser } from '@/lib/admin/super/hooks';
import { toastSuccess } from '@/lib/toast';
import type { ActionRule } from './user-rules';
import './super.css';

export interface AccountSectionProps {
  user: AdminUserDetail;
  deactivate: ActionRule;
  reactivate: ActionRule;
}

/**
 * Switch the account off or on. Deactivating signs the person out everywhere at once and stops them
 * signing in, and needs a reason (private unless you choose to put it in their e-mail); reactivating
 * lets them in again and clears any sign-in lockout. Whichever is not possible says why.
 */
export function AccountSection({ user, deactivate, reactivate }: AccountSectionProps) {
  const deactivation = useDeactivateUser();
  const reactivation = useReactivateUser();
  const [dialog, setDialog] = useState<'deactivate' | 'reactivate' | null>(null);
  const [reasonPublic, setReasonPublic] = useState(false);
  const deactivated = user.status === 'DEACTIVATED';
  const rule = deactivated ? reactivate : deactivate;

  return (
    <section className="sup-section" aria-labelledby="sup-account-title">
      <h3 id="sup-account-title" className="sup-section__title">
        Sign-in access
      </h3>
      <p className="sup-section__lead">
        {deactivated
          ? 'This account is switched off: the person cannot sign in.'
          : 'Deactivating signs the person out everywhere and stops them signing in, until you reactivate the account. Nothing is deleted.'}
      </p>
      <div>
        <Button
          variant="glass"
          disabled={!rule.allowed}
          onClick={() => {
            setReasonPublic(false);
            setDialog(deactivated ? 'reactivate' : 'deactivate');
          }}
        >
          {deactivated ? 'Reactivate account…' : 'Deactivate account…'}
        </Button>
      </div>
      {rule.reason ? <p className="sup-why">{rule.reason}</p> : null}

      <ConfirmDialog
        open={dialog === 'deactivate'}
        onOpenChange={(open) => {
          if (!open) setDialog(null);
        }}
        tone="danger"
        title={`Deactivate ${user.name}?`}
        description="They are signed out everywhere at once and cannot sign in until the account is reactivated. They get an e-mail telling them."
        confirmLabel="Deactivate account"
        reason={{
          label: 'Reason',
          required: true,
          help: 'Kept with the account, private unless you tick the box below. Please do not put personal data in it.',
          maxLength: LIMITS.reason.max,
        }}
        onConfirm={async (reason) => {
          const updated = await deactivation.mutateAsync({
            id: user.id,
            body: { reason: reason ?? '', reasonPublic },
          });
          toastSuccess('Account deactivated', `${updated.name} is signed out and cannot sign in.`);
        }}
      >
        <div className="modal__field">
          <CheckboxField
            label="Include this reason in the e-mail to the person"
            checked={reasonPublic}
            onCheckedChange={(checked) => {
              setReasonPublic(checked === true);
            }}
          />
        </div>
      </ConfirmDialog>

      <ConfirmDialog
        open={dialog === 'reactivate'}
        onOpenChange={(open) => {
          if (!open) setDialog(null);
        }}
        title={`Reactivate ${user.name}?`}
        description="They can sign in again. Any sign-in lockout is cleared, and they get an e-mail telling them."
        confirmLabel="Reactivate account"
        reason={{
          label: 'Note (optional)',
          help: 'Kept in the audit log. Please do not put personal data in it.',
          maxLength: LIMITS.reason.max,
        }}
        onConfirm={async (reason) => {
          const updated = await reactivation.mutateAsync({
            id: user.id,
            ...(reason ? { body: { reason } } : {}),
          });
          toastSuccess('Account reactivated', `${updated.name} can sign in again.`);
        }}
      />
    </section>
  );
}
