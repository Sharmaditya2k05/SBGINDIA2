import { UserPlus } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { LoadErrorState } from '@/features/admin/taxonomy/ui/LoadErrorState';
import { LoadMore } from '@/features/admin/taxonomy/ui/LoadMore';
import { errorText } from '@/lib/admin/taxonomy/errors';
import { useUserPages } from '@/lib/admin/super/hooks';
import { isUserFiltered } from '@/lib/admin/super/user-list-state';
import { useAuth } from '@/lib/auth';
import { useFormatters } from '@/lib/i18n';
import { AddAdminDialog } from './AddAdminDialog';
import { UserDrawer } from './UserDrawer';
import { UsersTable, UsersTableSkeleton } from './UsersTable';
import { UsersToolbar } from './UsersToolbar';
import { useUserFilters } from './use-user-filters';
import './super.css';

/**
 * `/admin/super/users` — everyone with an account: search, filters (role, status, verified e-mail,
 * two-step verification) and sort, all in the URL; "Load more" for the next page; a row opens the
 * person's details in a side sheet, where the Super Admin actions are.
 */
export function UsersPage() {
  const { filters, update, clear, selectedId, select } = useUserFilters();
  const query = useUserPages(filters);
  const { user: me } = useAuth();
  const { formatNumber } = useFormatters();
  const [adding, setAdding] = useState(false);

  const rows = useMemo(() => query.data?.pages.flatMap((page) => page.items) ?? [], [query.data]);
  const total = query.data?.pages.at(-1)?.total;
  const refreshing = query.isFetching && !query.isFetchingNextPage && !query.isPending;
  const filtered = isUserFiltered(filters);

  let body: ReactNode;
  if (query.isPending) {
    body = <UsersTableSkeleton />;
  } else if (query.isError && rows.length === 0) {
    body = (
      <LoadErrorState
        error={query.error}
        subject="the users"
        retrying={query.isFetching}
        onRetry={() => {
          void query.refetch();
        }}
      />
    );
  } else if (rows.length === 0) {
    body = filtered ? (
      <EmptyState
        title="No accounts match"
        description="Try a different search, or clear the filters."
        actions={
          <Button variant="glass" onClick={clear}>
            Clear filters
          </Button>
        }
      />
    ) : (
      <EmptyState title="No accounts yet" description="Add an admin to let someone sign in." />
    );
  } else {
    body = (
      <>
        <div
          className="sup-table-area"
          data-refreshing={refreshing || undefined}
          aria-busy={refreshing}
        >
          <UsersTable
            rows={rows}
            sort={filters.sort}
            onSort={(sort) => {
              update({ sort });
            }}
            selfId={me?.id ?? null}
            selectedId={selectedId}
            onOpen={(user) => {
              select(user.id);
            }}
          />
        </div>
        <LoadMore
          hasMore={Boolean(query.hasNextPage)}
          loading={query.isFetchingNextPage}
          error={query.isFetchNextPageError ? errorText(query.error, '') : undefined}
          onLoad={() => {
            void query.fetchNextPage();
          }}
        />
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="People"
        description="The people who can sign in. Add an admin by email. Open a person to change or remove their access."
        actions={
          <Button
            onClick={() => {
              setAdding(true);
            }}
          >
            <UserPlus size={18} aria-hidden="true" />
            Add an admin
          </Button>
        }
      />
      <UsersToolbar filters={filters} onChange={update} onClear={clear} total={total} />
      <p className="sup-count" role="status">
        {query.isPending
          ? 'Loading accounts…'
          : total === undefined
            ? ''
            : `${rows.length < total ? `Showing ${formatNumber(rows.length)} of ` : ''}${formatNumber(total)} ${total === 1 ? 'account' : 'accounts'}`}
      </p>
      {body}
      <AddAdminDialog
        open={adding}
        onOpenChange={setAdding}
        onAdded={(id) => {
          select(id);
        }}
      />
      <UserDrawer
        id={selectedId}
        onClose={() => {
          select(null);
        }}
      />
    </>
  );
}
