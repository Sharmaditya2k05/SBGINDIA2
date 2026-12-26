import { Controller, useWatch } from 'react-hook-form';
import { CheckboxField } from '@/components/ui/Checkbox';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Panel } from '@/components/ui/PageHeader';
import { Banner } from '@/features/admin/taxonomy/ui/Banner';
import { SETTING_LIMITS, STAFF_ROLES } from '@/lib/admin/super/settings-form';
import type { StaffRole } from '@/lib/admin/super/settings-form';
import { useAuth } from '@/lib/auth';
import { LastChanged } from './ContactPanel';
import type { SettingsPanelProps } from './ContactPanel';
import './super.css';

const ROLE_PLURAL: Readonly<Record<StaffRole, string>> = {
  ADMIN: 'Admins',
  SUPER_ADMIN: 'Super Admins',
};

const list = (roles: readonly string[]): string =>
  roles.length === 0
    ? 'no one'
    : roles.map((role) => ROLE_PLURAL[role as StaffRole] ?? role).join(' and ');

/**
 * Security policy. **Two-step verification by role is recorded here but not enforced yet**: the
 * sign-in and admin guards still read the deployment's `TWO_FACTOR_REQUIRED_ROLES`, so this list says
 * what is wanted and the line under it says what is really in force. The API refuses turning your own
 * role on while your own account has no two-step verification (you would lock yourself out), and the
 * boxes say so before it comes to that.
 */
export function SecurityPanel({ form, saved }: SettingsPanelProps) {
  const { control, register, formState } = form;
  const { errors } = formState;
  const { user } = useAuth();
  const roles = useWatch({ control, name: 'auth.twoFactorRequiredRoles' });
  const wantedBefore = saved.settings.auth.twoFactorRequiredRoles;
  const ownRole = user && (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN') ? user.role : null;
  const ownLocked = ownRole !== null && !user?.twoFactorEnabled;

  return (
    <Panel
      title="Security"
      description="Who must use two-step verification, and how long a deleted account can be brought back."
    >
      <LastChanged saved={saved} prefix="auth." />
      <Banner tone="warn" title="Recorded, but not yet enforced">
        This list is stored, but the sign-in and admin checks do not read it yet: they use the
        server’s own <span className="sup-mono">TWO_FACTOR_REQUIRED_ROLES</span> setting. Two-step
        verification is required of <strong>{list(saved.enforcedTwoFactorRoles)}</strong> by the
        server right now.
      </Banner>
      <fieldset className="sup-roles">
        <legend className="label">
          Roles that should be required to use two-step verification
        </legend>
        <Controller
          control={control}
          name="auth.twoFactorRequiredRoles"
          render={({ field }) => (
            <>
              {STAFF_ROLES.map((role) => {
                const checked = field.value.includes(role);
                // adding your own role without a second factor yourself is refused by the API
                const locked = ownLocked && role === ownRole && !wantedBefore.includes(role);
                return (
                  <div key={role}>
                    <CheckboxField
                      label={ROLE_PLURAL[role]}
                      checked={checked}
                      disabled={locked}
                      onCheckedChange={(next) => {
                        field.onChange(
                          next === true
                            ? [...field.value.filter((item) => item !== role), role]
                            : field.value.filter((item) => item !== role),
                        );
                      }}
                    />
                    {locked ? (
                      <p className="sup-note">
                        You can’t turn this on for your own role until your own account has two-step
                        verification.
                      </p>
                    ) : null}
                    {ownLocked && role === ownRole && wantedBefore.includes(role) && !checked ? (
                      <p className="sup-note sup-note--warn">
                        Once saved, you could not turn this back on until your own account has
                        two-step verification.
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </>
          )}
        />
        {errors.auth?.twoFactorRequiredRoles?.message ? (
          <p className="tax-inline-error" role="alert">
            {errors.auth.twoFactorRequiredRoles.message}
          </p>
        ) : null}
        <p className="sup-note">
          Wanted: {list(roles)}. Customers can always turn two-step verification on for themselves
          under Account → Security.
        </p>
      </fieldset>

      <div className="sup-fields sup-fields--spaced">
        <Field
          label="Days before a deleted account is erased"
          required
          error={errors.account?.deletionGraceDays?.message}
          hint={`When a customer deletes their account they can still restore it for this many days (${String(SETTING_LIMITS.deletionGraceDays.min)}–${String(SETTING_LIMITS.deletionGraceDays.max)}). 0 erases it at once.`}
        >
          {(c) => (
            <Input
              {...c}
              type="number"
              inputMode="numeric"
              min={SETTING_LIMITS.deletionGraceDays.min}
              max={SETTING_LIMITS.deletionGraceDays.max}
              step={1}
              aria-required="true"
              className="sup-narrow"
              {...register('account.deletionGraceDays')}
            />
          )}
        </Field>
      </div>
    </Panel>
  );
}
