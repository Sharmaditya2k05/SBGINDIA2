import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { AdminAuditRow } from '@sbg/shared/schemas';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { LoadErrorState } from '@/features/admin/taxonomy/ui/LoadErrorState';
import { LoadMore } from '@/features/admin/taxonomy/ui/LoadMore';
import { isAuditFiltered } from '@/lib/admin/super/audit-list-state';
import { useAuditPages } from '@/lib/admin/super/hooks';
import { errorText } from '@/lib/admin/taxonomy/errors';
import { useFormatters } from '@/lib/i18n';
import { AuditDetailDrawer } from './AuditDetailDrawer';
import { AuditTable, AuditTableSkeleton } from './AuditTable';
import { AuditToolbar } from './AuditToolbar';
import { useAuditFilters } from './use-audit-filters';
import './super.css';

/**
 * `/admin/super/audit` — who did what, newest first. Filters (who, action, entity, dates, summary text)
 * live in the URL; "Load more" follows the cursor; a row opens the full entry with its recorded
 * changes as JSON. Read-only: the API has no route to change or delete an entry, and offers no export.
 */
export function AuditPage() {
  const { filters, update, clear } = useAuditFilters();
  const query = useAuditPages(filters);
  const { formatNumber } = useFormatters();
  const [open, setOpen] = useState<AdminAuditRow | null>(null);

  const rows = useMemo(() => query.data?.pages.flatMap((page) => page.items) ?? [], [query.data]);
  const total = query.data?.pages.at(-1)?.total;
  const refreshing = query.isFetching && !query.isFetchingNextPage && !query.isPending;
  const filtered = isAuditFiltered(filters);

  let body: ReactNode;
  if (query.isPending) {
    body = <AuditTableSkeleton />;
  } else if (query.isError && rows.length === 0) {
    body = (
      <LoadErrorState
        error={query.error}
        subject="the audit log"
        retrying={query.isFetching}
        onRetry={() => {
          void query.refetch();
        }}
      />
    );
  } else if (rows.length === 0) {
    body = filtered ? (
      <EmptyState
        title="No entries match"
        description="Try a wider date range, a different action, or clear the filters."
        actions={
          <Button variant="glass" onClick={clear}>
            Clear filters
          </Button>
        }
      />
    ) : (
      <EmptyState
        title="Nothing has been recorded yet"
        description="Sign-ins, catalogue changes, role changes and settings changes appear here as they happen."
      />
    );
  } else {
    body = (
      <>
        <div
          className="sup-table-area"
          data-refreshing={refreshing || undefined}
          aria-busy={refreshing}
        >
          <AuditTable rows={rows} onOpen={setOpen} />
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
        title="Activity history"
        description="A list of the important changes made in the admin panel: what changed, who did it and when. You can only read it; nothing here can be changed or deleted."
      />
      <AuditToolbar filters={filters} onChange={update} onClear={clear} total={total} />
      <p className="sup-count" role="status">
        {query.isPending
          ? 'Loading entries…'
          : total === undefined
            ? ''
            : `${rows.length < total ? `Showing ${formatNumber(rows.length)} of ` : ''}${formatNumber(total)} ${total === 1 ? 'entry' : 'entries'}`}
      </p>
      {body}
      <AuditDetailDrawer
        entry={open}
        onClose={() => {
          setOpen(null);
        }}
      />
    </>
  );
}
