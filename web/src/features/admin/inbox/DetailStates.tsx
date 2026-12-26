import { AppLink } from '@/components/ui/AppLink';
import { Button } from '@/components/ui/Button';
import { buttonClasses } from '@/components/ui/button-classes';
import { EmptyState, ErrorState } from '@/components/ui/EmptyState';
import { VisuallyHidden } from '@/components/ui/VisuallyHidden';
import { StoneSkeleton } from '@/components/media';
import { isApiError } from '@/lib/api/client';
import { errorText, isForbiddenError, isTwoFactorRequired } from '@/lib/admin/inbox/errors';
import './inbox.css';
import './inbox-detail.css';

/** Placeholder panels while a record loads (the layout of the real page, so nothing jumps). */
export function DetailSkeleton({ label }: { label: string }) {
  return (
    <div role="status" className="ibx-detail" aria-busy="true">
      <VisuallyHidden>{label}</VisuallyHidden>
      <StoneSkeleton className="ibx-skel--panel" />
      <StoneSkeleton className="ibx-skel--panel" />
      <StoneSkeleton className="ibx-skel--panel" />
    </div>
  );
}

/** An unknown id (`404`) and a malformed one (`422` on `id`) both mean "no such record". */
const isMissing = (error: unknown): boolean =>
  isApiError(error) &&
  (error.status === 404 || (error.status === 422 && error.issues.some((i) => i.path === 'id')));

/** A record that could not be loaded: gone, not allowed, two-step needed, or worth another try. */
export function DetailError({
  error,
  what,
  listPath,
  listLabel,
  onRetry,
  retrying,
}: {
  error: unknown;
  /** "enquiry". */
  what: string;
  listPath: string;
  listLabel: string;
  onRetry: () => void;
  retrying: boolean;
}) {
  const back = (
    <AppLink to={listPath} className={buttonClasses({ variant: 'primary' })}>
      {listLabel}
    </AppLink>
  );
  if (isMissing(error)) {
    return (
      <EmptyState
        title={`That ${what} does not exist`}
        description="It may have been removed, or the address is wrong."
        actions={back}
      />
    );
  }
  if (isTwoFactorRequired(error)) {
    return (
      <ErrorState
        title="Two-step verification is required"
        description="Your role must use two-step verification before the back-office opens. Turn it on under Account, then Security."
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
        title={`You don’t have permission to open this ${what}`}
        description="If your role has just changed, sign out and in again."
        actions={back}
      />
    );
  }
  return (
    <ErrorState
      title={`The ${what} could not be loaded`}
      description={errorText(error)}
      actions={
        <>
          <Button variant="glass" loading={retrying} onClick={onRetry}>
            Try again
          </Button>
          {back}
        </>
      }
    />
  );
}
