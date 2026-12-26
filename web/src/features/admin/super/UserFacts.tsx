import type { ReactNode } from 'react';
import type { AdminUserDetail } from '@sbg/shared/schemas';
import { AppLink } from '@/components/ui/AppLink';
import { StatusPill } from '@/components/ui/StatusPill';
import { useFormatters } from '@/lib/i18n';
import { ROLE_LABELS, ROLE_TONE, USER_STATUS_LABELS, USER_STATUS_TONE } from '@/lib/status';
import { When } from './When';
import './super.css';

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="sup-fact">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

const plural = (n: number, one: string, many: string): string =>
  `${String(n)} ${n === 1 ? one : many}`;

/**
 * Who the person is and what they have done, from `GET /super/users/:id`: sign-in methods, how many
 * enquiries (and how many are still open), and links to the audit entries they made or
 * that were about them. Never an IP address, a password hash or a secret — the API sends none.
 */
export function UserFacts({ user }: { user: AdminUserDetail }) {
  const { formatNumber } = useFormatters();
  const methods = [user.hasPassword ? 'Password' : null, user.hasGoogle ? 'Google' : null].filter(
    (method): method is string => method !== null,
  );
  return (
    <dl className="sup-facts">
      <Fact label="E-mail">
        <span className="sup-break">{user.email}</span>{' '}
        <StatusPill tone={user.emailVerified ? 'success' : 'warn'}>
          {user.emailVerified ? 'Verified' : 'Not verified'}
        </StatusPill>
      </Fact>
      <Fact label="Role">
        <StatusPill tone={ROLE_TONE[user.role]}>{ROLE_LABELS[user.role]}</StatusPill>
      </Fact>
      <Fact label="Status">
        <StatusPill tone={USER_STATUS_TONE[user.status]}>
          {user.status === 'DELETED' ? 'Erased' : USER_STATUS_LABELS[user.status]}
        </StatusPill>
        {user.anonymizedAt ? (
          <span className="sup-sub">
            Erased on <When value={user.anonymizedAt} />
          </span>
        ) : null}
      </Fact>
      {user.deactivatedAt ? (
        <Fact label="Deactivated">
          <When value={user.deactivatedAt} />
          {user.deactivatedReason ? (
            <span className="sup-sub">Reason (internal): {user.deactivatedReason}</span>
          ) : null}
        </Fact>
      ) : null}
      {user.deletionRequest ? (
        <Fact label="Asked to delete the account">
          <When value={user.deletionRequest.requestedAt} />
          <span className="sup-sub">
            Erased automatically on <When value={user.deletionRequest.scheduledFor} />, unless they
            restore it first.
          </span>
        </Fact>
      ) : null}
      <Fact label="Member since">
        <When value={user.createdAt} />
      </Fact>
      <Fact label="Last sign-in">
        <When value={user.lastLoginAt} never="Never signed in" />
      </Fact>
      <Fact label="Signs in with">
        {methods.length > 0 ? methods.join(' and ') : 'No sign-in method'}
      </Fact>
      <Fact label="Two-step verification">{user.twoFactorEnabled ? 'On' : 'Off'}</Fact>
      <Fact label="Signed in on">{plural(user.activeSessions, 'device', 'devices')} right now</Fact>
      <Fact label="Enquiries">
        {formatNumber(user.enquiryCount)} in total, {formatNumber(user.openEnquiries)} open
      </Fact>
      <Fact label="Audit log">
        <span className="sup-linklist">
          <AppLink
            className="sup-textlink"
            to={{ pathname: '/admin/super/audit', search: `?actorId=${user.id}` }}
          >
            {plural(user.auditEvents.asActor, 'entry', 'entries')} by this person
          </AppLink>
          <AppLink
            className="sup-textlink"
            to={{
              pathname: '/admin/super/audit',
              search: `?entityType=user&entityId=${user.id}`,
            }}
          >
            {plural(user.auditEvents.asSubject, 'entry', 'entries')} about this person
          </AppLink>
        </span>
      </Fact>
    </dl>
  );
}
