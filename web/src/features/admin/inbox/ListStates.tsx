import { AppLink } from '@/components/ui/AppLink';
import { Button } from '@/components/ui/Button';
import { buttonClasses } from '@/components/ui/button-classes';
import { ErrorState } from '@/components/ui/EmptyState';
import { Table } from '@/components/ui/Table';
import { errorText, isForbiddenError, isTwoFactorRequired } from '@/lib/admin/inbox/errors';
import './inbox.css';

/** Placeholder rows while the first page loads — the shape of the real ones, so nothing jumps. */
export function TableSkeleton({
  label,
  columns,
  className,
}: {
  label: string;
  columns: number;
  className: string;
}) {
  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">Loading {label.toLowerCase()}…</span>
      <Table label={`${label}, loading`} className={className}>
        <tbody>
          {Array.from({ length: 8 }, (_, row) => (
            <tr key={row} className="ibx-skeleton-row">
              {Array.from({ length: columns }, (_, column) => (
                <td key={column}>
                  <span
                    className="skeleton-line"
                    style={{ width: column === 0 ? '7rem' : column === 1 ? '9rem' : '5rem' }}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </Table>
    </div>
  );
}

/** A list that could not be loaded: permission, two-step verification, or a failure worth retrying. */
export function ListError({
  error,
  what,
  onRetry,
  retrying,
}: {
  error: unknown;
  /** "enquiries". */
  what: string;
  onRetry: () => void;
  retrying: boolean;
}) {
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
        title={`You don’t have permission to see ${what}`}
        description="If your role has just changed, sign out and in again."
      />
    );
  }
  return (
    <ErrorState
      title={`The ${what} could not be loaded`}
      description={errorText(error)}
      actions={
        <Button variant="glass" loading={retrying} onClick={onRetry}>
          Try again
        </Button>
      }
    />
  );
}

/** The cursor-pagination button under a list: only while the API has another page. */
export function LoadMore({
  visible,
  loading,
  failed,
  failure,
  onClick,
}: {
  visible: boolean;
  loading: boolean;
  /** The last "Load more" failed. */
  failed: boolean;
  failure: unknown;
  onClick: () => void;
}) {
  return (
    <>
      {failed ? (
        <p className="ibx-inline-error" role="alert">
          More could not be loaded. {errorText(failure, '')}
        </p>
      ) : null}
      {visible ? (
        <div className="ibx-load-more">
          <Button variant="glass" loading={loading} onClick={onClick}>
            Load more
          </Button>
        </div>
      ) : null}
    </>
  );
}
