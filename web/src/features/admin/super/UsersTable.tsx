import type { AdminUserRow, AdminUserSort } from '@sbg/shared/schemas';
import { StatusPill } from '@/components/ui/StatusPill';
import { SortableHeader, Table } from '@/components/ui/Table';
import { ROLE_LABELS, ROLE_TONE, USER_STATUS_LABELS, USER_STATUS_TONE } from '@/lib/status';
import { When } from './When';
import './super.css';

export interface UsersTableProps {
  rows: readonly AdminUserRow[];
  sort: AdminUserSort;
  onSort: (sort: AdminUserSort) => void;
  /** The signed-in Super Admin, marked "You" in the list. */
  selfId: string | null;
  /** The account whose details are open. */
  selectedId: string | null;
  onOpen: (user: AdminUserRow) => void;
}

/**
 * The directory: name (opens the person's details), e-mail, role and status as pills, last sign-in
 * and when the account was made. Name, last sign-in and created are sortable from their headers.
 * On a phone every row is one block (see `.table`), so nothing scrolls sideways.
 */
export function UsersTable({ rows, sort, onSort, selfId, selectedId, onOpen }: UsersTableProps) {
  return (
    <Table label="Users" className="sup-utable">
      <thead>
        <tr>
          <SortableHeader
            direction={sort === 'name' ? 'asc' : undefined}
            onSort={() => {
              onSort(sort === 'name' ? 'newest' : 'name');
            }}
          >
            Name
          </SortableHeader>
          <th scope="col">E-mail</th>
          <th scope="col">Role</th>
          <th scope="col">Status</th>
          <SortableHeader
            direction={sort === 'lastLogin' ? 'desc' : undefined}
            onSort={() => {
              onSort(sort === 'lastLogin' ? 'newest' : 'lastLogin');
            }}
          >
            Last sign-in
          </SortableHeader>
          <SortableHeader
            direction={sort === 'newest' ? 'desc' : undefined}
            onSort={() => {
              onSort('newest');
            }}
          >
            Created
          </SortableHeader>
        </tr>
      </thead>
      <tbody>
        {rows.map((user) => (
          <tr key={user.id} data-selected={user.id === selectedId || undefined}>
            <th scope="row" className="sup-utable__name">
              <button
                type="button"
                className="sup-link"
                aria-haspopup="dialog"
                onClick={() => {
                  onOpen(user);
                }}
              >
                {user.name}
                <span className="sr-only"> — open details</span>
              </button>
              {user.id === selfId ? <span className="sup-you">You</span> : null}
            </th>
            <td className="sup-utable__email">
              <span className="sup-break">{user.email}</span>
              {user.emailVerified ? null : <span className="sup-sub">Not verified</span>}
            </td>
            <td>
              <StatusPill tone={ROLE_TONE[user.role]}>{ROLE_LABELS[user.role]}</StatusPill>
            </td>
            <td>
              <StatusPill tone={USER_STATUS_TONE[user.status]}>
                {user.status === 'DELETED' ? 'Erased' : USER_STATUS_LABELS[user.status]}
              </StatusPill>
            </td>
            <td className="sup-nowrap" data-label="Last sign-in:">
              <When value={user.lastLoginAt} never="Never signed in" />
            </td>
            <td className="sup-nowrap" data-label="Added:">
              <When value={user.createdAt} withTime={false} />
            </td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

/** Placeholder rows while the first page loads — the same shape as the real ones, so nothing jumps. */
export function UsersTableSkeleton() {
  return (
    <Table label="Users, loading" className="sup-utable" aria-busy="true">
      <tbody>
        {Array.from({ length: 8 }, (_, index) => (
          <tr key={index} className="sup-utable__skeleton">
            <td>
              <span className="skeleton-line skeleton-line--title sup-skel-md" />
            </td>
            <td>
              <span className="skeleton-line sup-skel-lg" />
            </td>
            <td>
              <span className="skeleton-line sup-skel-sm" />
            </td>
            <td>
              <span className="skeleton-line sup-skel-sm" />
            </td>
            <td>
              <span className="skeleton-line sup-skel-md" />
            </td>
            <td>
              <span className="skeleton-line sup-skel-md" />
            </td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
