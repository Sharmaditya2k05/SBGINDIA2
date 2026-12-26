import { ShieldCheck } from 'lucide-react';
import { AppLink } from '@/components/ui/AppLink';
import { buttonClasses } from '@/components/ui/button-classes';

/**
 * Shown instead of the page when the API answers `403 TWO_FACTOR_REQUIRED`: staff must enrol
 * two-step verification before any back-office data is served. Enrolment lives in the account
 * area's security page.
 */
export function TwoFactorGate() {
  return (
    <div className="state" role="alert">
      <ShieldCheck className="state__icon" size={28} aria-hidden="true" />
      <h1 className="state__title">Set up two-step verification first</h1>
      <p className="state__description">
        Staff accounts need two-step verification before the back-office can be used. It takes a
        minute with any authenticator app. Come back here when it is on.
      </p>
      <div className="state__actions">
        <AppLink to="/account/security" className={buttonClasses({ variant: 'primary' })}>
          Open security settings
        </AppLink>
      </div>
    </div>
  );
}
