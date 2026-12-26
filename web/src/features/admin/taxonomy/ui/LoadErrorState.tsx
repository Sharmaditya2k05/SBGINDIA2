import { AppLink } from '@/components/ui/AppLink';
import { Button } from '@/components/ui/Button';
import { buttonClasses } from '@/components/ui/button-classes';
import { ErrorState } from '@/components/ui/EmptyState';
import { errorText, isForbiddenError, isTwoFactorRequired } from '@/lib/admin/taxonomy/errors';

export interface LoadErrorStateProps {
  error: unknown;
  /** What failed to load, as a noun phrase: "categories", "the audit log". */
  subject: string;
  onRetry: () => void;
  retrying: boolean;
}

/**
 * A failed read: a permission problem says so (and has no pointless retry), the two-step rule links
 * to where it is set up, anything else shows the API's own message with *Try again*.
 */
export function LoadErrorState({ error, subject, onRetry, retrying }: LoadErrorStateProps) {
  if (isTwoFactorRequired(error)) {
    return (
      <ErrorState
        title="Set up two-step verification first"
        description="Staff accounts need two-step verification before the back-office shows this. It takes a minute with any authenticator app."
        actions={
          <AppLink to="/account/security" className={buttonClasses({ variant: 'primary' })}>
            Open security settings
          </AppLink>
        }
      />
    );
  }
  if (isForbiddenError(error)) {
    return (
      <ErrorState
        title={`You don’t have permission to see ${subject}`}
        description="Your account cannot open this. If your role has just changed, sign out and in again."
      />
    );
  }
  return (
    <ErrorState
      title={`${subject.charAt(0).toUpperCase()}${subject.slice(1)} could not be loaded`}
      description={errorText(error)}
      actions={
        <Button variant="glass" loading={retrying} onClick={onRetry}>
          Try again
        </Button>
      }
    />
  );
}
