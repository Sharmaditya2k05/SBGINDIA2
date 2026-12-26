import type { ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { Drawer } from '@/components/ui/Drawer';
import { ErrorState } from '@/components/ui/EmptyState';
import { Spinner } from '@/components/ui/Spinner';
import { Banner } from '@/features/admin/taxonomy/ui/Banner';
import { LoadErrorState } from '@/features/admin/taxonomy/ui/LoadErrorState';
import { isNotFoundError } from '@/lib/admin/taxonomy/errors';
import { useActiveSuperAdminCount, useSuperUser } from '@/lib/admin/super/hooks';
import { useAuth } from '@/lib/auth';
import { AccountSection } from './AccountSection';
import { EraseSection } from './EraseSection';
import { RoleSection } from './RoleSection';
import { UserFacts } from './UserFacts';
import { userActionRules } from './user-rules';
import './super.css';

export interface UserDrawerProps {
  /** The account to show; `null` = closed. */
  id: string | null;
  onClose: () => void;
}

/**
 * One account in a side sheet: who they are, what they have done, and the actions only a Super Admin
 * has — change the role, deactivate or reactivate, erase. The actions the safeguards forbid (your own
 * account, the last Super Admin) stay visible but disabled, with the reason beside them.
 */
export function UserDrawer({ id, onClose }: UserDrawerProps) {
  const query = useSuperUser(id);
  // only needed once an account is open (the safeguard for the last Super Admin)
  const superAdmins = useActiveSuperAdminCount(id !== null);
  const { user: me } = useAuth();
  const user = query.data;

  let title = 'Account details';
  let body: ReactNode;
  if (user) {
    title = user.name;
    const rules = userActionRules(user, {
      selfId: me?.id ?? null,
      lastSuperAdmin: superAdmins.data === undefined ? undefined : superAdmins.data <= 1,
    });
    const erased = user.status === 'DELETED';
    body = (
      <div className="sup-detail">
        {user.id === me?.id ? (
          <Banner tone="info" title="This is your own account">
            You can’t change your own role, deactivate it or erase it here — ask another Super
            Admin.
          </Banner>
        ) : null}
        {erased ? (
          <Banner tone="info" title="This account has been erased">
            Their personal data is gone. What is left is shown below, and nothing more can be done
            to it.
          </Banner>
        ) : null}
        <UserFacts user={user} />
        {erased ? null : (
          <>
            <RoleSection key={`role-${user.id}`} user={user} rule={rules.changeRole} />
            <AccountSection
              key={`account-${user.id}`}
              user={user}
              deactivate={rules.deactivate}
              reactivate={rules.reactivate}
            />
            <EraseSection key={`erase-${user.id}`} user={user} rule={rules.erase} />
          </>
        )}
      </div>
    );
  } else if (query.isPending) {
    body = (
      <p className="sup-loading" role="status">
        <Spinner size={20} /> Loading the account…
      </p>
    );
  } else if (isNotFoundError(query.error)) {
    body = (
      <ErrorState
        title="That account could not be found"
        description="It may have been erased, or the link is wrong."
        actions={
          <Button variant="glass" onClick={onClose}>
            Close
          </Button>
        }
      />
    );
  } else {
    body = (
      <LoadErrorState
        error={query.error}
        subject="this account"
        retrying={query.isFetching}
        onRetry={() => {
          void query.refetch();
        }}
      />
    );
  }

  return (
    <Drawer
      open={id !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      side="end"
      className="sup-drawer"
      title={title}
      description={user ? 'Account details and Super Admin actions.' : undefined}
    >
      {body}
    </Drawer>
  );
}
