import { useState } from 'react';
import type { Role } from '@sbg/shared/constants';
import { LIMITS } from '@sbg/shared/constants';
import type { AdminUserDetail } from '@sbg/shared/schemas';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Field } from '@/components/ui/Field';
import { Select } from '@/components/ui/Select';
import { useChangeRole } from '@/lib/admin/super/hooks';
import { ROLE_LABELS } from '@/lib/status';
import { toastSuccess } from '@/lib/toast';
import { ROLE_CHOICES, roleChangeConsequence } from './user-rules';
import type { ActionRule } from './user-rules';
import './super.css';

export interface RoleSectionProps {
  user: AdminUserDetail;
  rule: ActionRule;
}

/**
 * Promote or demote: pick the new role, then confirm (with an optional reason for the audit log).
 * The confirmation says what changes for the person — their sessions end and they are e-mailed — and
 * the API's own refusals (the last Super Admin, an unverified e-mail, two-step verification missing)
 * are shown in the dialog as sent.
 */
export function RoleSection({ user, rule }: RoleSectionProps) {
  const change = useChangeRole();
  const [selected, setSelected] = useState<Role>(user.role);
  const [confirming, setConfirming] = useState(false);

  const unverified = !user.emailVerified && user.role !== 'SUPER_ADMIN';
  const options = ROLE_CHOICES.map((role) => ({
    value: role,
    label: ROLE_LABELS[role],
    disabled: role === 'SUPER_ADMIN' && unverified,
  }));

  return (
    <section className="sup-section" aria-labelledby="sup-role-title">
      <h3 id="sup-role-title" className="sup-section__title">
        Role
      </h3>
      <p className="sup-section__lead">
        Only Admins and Super Admins can sign in (with Google). An Admin works in the back-office; a
        Super Admin also manages users, the audit log and the settings. A Customer cannot sign in.
      </p>
      <div className="sup-role">
        <Field label="New role">
          {(control) => (
            <Select
              {...control}
              value={selected}
              options={options}
              disabled={!rule.allowed}
              onValueChange={(next) => {
                setSelected(next as Role);
              }}
            />
          )}
        </Field>
        <Button
          variant="glass"
          disabled={!rule.allowed || selected === user.role}
          onClick={() => {
            setConfirming(true);
          }}
        >
          Change role…
        </Button>
        {user.role === 'ADMIN' ? (
          <Button
            variant="outline"
            disabled={!rule.allowed}
            onClick={() => {
              setSelected('USER');
              setConfirming(true);
            }}
          >
            Remove admin access…
          </Button>
        ) : null}
      </div>
      {rule.reason ? <p className="sup-why">{rule.reason}</p> : null}
      {rule.allowed && unverified ? (
        <p className="sup-why">
          Their e-mail address is not verified yet, so they can’t be made a Super Admin.
        </p>
      ) : null}

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={`Change ${user.name}’s role?`}
        description={`${ROLE_LABELS[user.role]} → ${ROLE_LABELS[selected]}. ${roleChangeConsequence(user.role, selected)}`}
        confirmLabel={`Make ${ROLE_LABELS[selected]}`}
        reason={{
          label: 'Reason (optional)',
          help: 'Kept in the audit log. Please do not put personal data in it.',
          maxLength: LIMITS.reason.max,
        }}
        onConfirm={async (reason) => {
          const updated = await change.mutateAsync({
            id: user.id,
            body: { role: selected, ...(reason ? { reason } : {}) },
          });
          toastSuccess('Role changed', `${updated.name} is now ${ROLE_LABELS[updated.role]}.`);
        }}
      />
    </section>
  );
}
