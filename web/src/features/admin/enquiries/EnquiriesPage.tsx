import { useMemo } from 'react';
import type { ReactNode } from 'react';
import { useLocation } from 'react-router';
import { ENQUIRY_STATUSES } from '@sbg/shared/constants';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { exportEnquiries } from '@/lib/admin/inbox/api';
import { isEnquiryFiltered } from '@/lib/admin/inbox/enquiry-filters';
import { useEnquiryPages } from '@/lib/admin/inbox/hooks';
import { ENQUIRY_STATUS_LABELS } from '@/lib/status';
import { ExportButton, ExportNotice } from '../inbox/ExportButton';
import { InboxToolbar } from '../inbox/InboxToolbar';
import { ListError, LoadMore, TableSkeleton } from '../inbox/ListStates';
import { ResultCount } from '../inbox/RowParts';
import { StatusChips } from '../inbox/StatusChips';
import { useCsvExport } from '../inbox/use-csv-export';
import { useUrlFilters } from '../inbox/use-url-filters';
import { ENQUIRY_CODEC, ENQUIRY_NOUN } from './enquiry-codec';
import { enquiryEmptyCopy } from './empty-copy';
import { EnquiriesTable } from './EnquiriesTable';
import '../inbox/inbox.css';

/**
 * `/admin/enquiries` — the enquiry list, newest first. Search, the status chips (with the API's per-status
 * counts) and "Only unread" are all there is, and they live in the URL; a cursor "Load more" follows the
 * API's pages; the CSV export sends exactly the filters on screen.
 */
export function EnquiriesPage() {
  const { filters, update, clear } = useUrlFilters(ENQUIRY_CODEC);
  const query = useEnquiryPages(filters);
  const csv = useCsvExport(() => exportEnquiries(filters), ENQUIRY_NOUN);
  const { search: listSearch } = useLocation();

  const rows = useMemo(() => query.data?.pages.flatMap((page) => page.items) ?? [], [query.data]);
  const latest = query.data?.pages.at(-1);
  // dim the old rows only while a different set of filters loads — not on every background refresh
  const refreshing = query.isPlaceholderData;

  let body: ReactNode;
  if (query.isPending) {
    body = (
      <TableSkeleton label="Enquiries" columns={6} className="ibx-table ibx-table--enquiries" />
    );
  } else if (query.isError && rows.length === 0) {
    body = (
      <ListError
        error={query.error}
        what="enquiries"
        retrying={query.isFetching}
        onRetry={() => {
          void query.refetch();
        }}
      />
    );
  } else if (rows.length === 0) {
    const copy = enquiryEmptyCopy(filters);
    body = (
      <EmptyState
        title={copy.title}
        description={copy.description}
        actions={
          isEnquiryFiltered(filters) ? (
            <Button variant="glass" onClick={clear}>
              Clear filters
            </Button>
          ) : undefined
        }
      />
    );
  } else {
    body = (
      <>
        <div
          className="ibx-table-area"
          data-refreshing={refreshing || undefined}
          aria-busy={refreshing}
        >
          <EnquiriesTable rows={rows} listSearch={listSearch} />
        </div>
        <LoadMore
          visible={query.hasNextPage}
          loading={query.isFetchingNextPage}
          failed={query.isFetchNextPageError}
          failure={query.error}
          onClick={() => {
            void query.fetchNextPage();
          }}
        />
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Enquiries"
        description="Messages from customers who filled in a form on the website. Click one to read it and phone the customer. To find one, type a name, phone number or e-mail in the search box."
        actions={<ExportButton csv={csv} />}
      />
      <ExportNotice csv={csv} />
      <InboxToolbar
        searchLabel="Search enquiries"
        searchPlaceholder="Type a name, phone number or e-mail"
        search={filters.q}
        onSearch={(q) => {
          update({ q }, 'replace');
        }}
        chips={
          <StatusChips
            label="Status"
            statuses={ENQUIRY_STATUSES}
            labels={ENQUIRY_STATUS_LABELS}
            counts={latest?.counts}
            selected={filters.statuses}
            onChange={(statuses) => {
              update({ statuses });
            }}
          />
        }
        unreadOnly={filters.unread === true}
        onUnreadOnly={(on) => {
          update({ unread: on ? true : null });
        }}
        filtered={isEnquiryFiltered(filters)}
        onClear={clear}
      />
      <ResultCount
        loading={query.isPending}
        shown={rows.length}
        total={latest?.total}
        noun={ENQUIRY_NOUN}
      />
      {body}
    </>
  );
}
