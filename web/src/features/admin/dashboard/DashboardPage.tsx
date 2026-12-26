import { RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { StoneSkeleton } from '@/components/media';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { VisuallyHidden } from '@/components/ui/VisuallyHidden';
import { useAdminDashboard } from '@/features/admin/shell/use-admin-dashboard';
import { errorText, isForbiddenError } from '@/lib/admin/products/errors';
import { useAuth } from '@/lib/auth';
import { useFormatters } from '@/lib/i18n';
import { ENQUIRY_STATUS_LABELS, ENQUIRY_STATUS_TONE } from '@/lib/status';
import { Disclosure } from '../shell/Disclosure';
import { Attention } from './Attention';
import { GoLiveCard } from './GoLiveCard';
import { HeadlineNumbers } from './HeadlineNumbers';
import { RecentList } from './RecentList';
import { StatGroups } from './StatGroups';
import { TaskButtons } from './TaskButtons';
import { isBrandNew, statGroups } from './stat-groups';
import './dashboard.css';

function DashboardSkeleton() {
  return (
    <div className="adm-dash" role="status">
      <VisuallyHidden>Loading the home page…</VisuallyHidden>
      <div className="adm-stats adm-stats--big" data-count="4">
        {Array.from({ length: 4 }, (_, index) => (
          <StoneSkeleton key={index} className="adm-stat adm-stat--skeleton" />
        ))}
      </div>
      <div className="adm-dash__split">
        <StoneSkeleton className="adm-panel-skeleton" />
        <StoneSkeleton className="adm-panel-skeleton" />
      </div>
    </div>
  );
}

/**
 * The back-office home (D-334): "What do you want to do?" as big buttons, four plain numbers, what needs
 * attention — and, collapsed under "More details", the grouped figures and the latest enquiries.
 * Numbers come from the one dashboard request the shell already makes for its badges.
 */
export function DashboardPage() {
  const { isSuperAdmin } = useAuth();
  const { formatDate } = useFormatters();
  const { data, error, isPending, refetch } = useAdminDashboard();
  const [refreshing, setRefreshing] = useState(false);

  const refresh = (): void => {
    setRefreshing(true);
    void refetch().finally(() => {
      setRefreshing(false);
    });
  };

  const actions = data ? (
    <>
      <p className="adm-updated" role="status">
        Updated{' '}
        <time dateTime={data.generatedAt}>
          {formatDate(data.generatedAt, { dateStyle: 'medium', timeStyle: 'short' })}
        </time>
      </p>
      <Button variant="glass" size="sm" loading={refreshing} onClick={refresh}>
        <RefreshCw size={16} aria-hidden="true" />
        Refresh
      </Button>
    </>
  ) : undefined;

  return (
    <>
      <PageHeader
        title="Admin home"
        description="Choose what you want to do. Your numbers and anything waiting for you are below."
        {...(actions ? { actions } : {})}
      />
      {isPending ? (
        <DashboardSkeleton />
      ) : error || !data ? (
        <ErrorState
          title={
            isForbiddenError(error)
              ? 'You don’t have permission to see this page'
              : 'This page could not be loaded'
          }
          description={
            isForbiddenError(error)
              ? 'Your account cannot open this page. If your role has just changed, sign out and in again.'
              : errorText(error)
          }
          actions={
            isForbiddenError(error) ? undefined : (
              <Button variant="glass" onClick={refresh} loading={refreshing}>
                Try again
              </Button>
            )
          }
        />
      ) : (
        <div className="adm-dash">
          {isSuperAdmin ? <GoLiveCard /> : null}
          {isBrandNew(data) ? null : <HeadlineNumbers data={data} />}
          <div className="adm-dash__split">
            <TaskButtons />
            {isBrandNew(data) ? (
              <EmptyState
                title="Nothing here yet"
                description="Start by adding your first stone and its photos. Enquiries from customers will show up here."
              />
            ) : (
              <Attention actions={data.quickActions} />
            )}
          </div>
          <Disclosure summary="More details: all the numbers and the latest messages">
            {isBrandNew(data) ? null : <StatGroups groups={statGroups(data, isSuperAdmin)} />}
            <RecentList
              title="Latest enquiries"
              allHref="/admin/enquiries"
              itemBase="/admin/enquiries"
              emptyText="No enquiries yet."
              items={data.recentEnquiries.map((item) => ({
                id: item.id,
                ref: item.ref,
                customerName: item.customerName,
                createdAt: item.createdAt,
                unread: item.unread,
                statusLabel: ENQUIRY_STATUS_LABELS[item.status],
                statusTone: ENQUIRY_STATUS_TONE[item.status],
              }))}
            />
          </Disclosure>
        </div>
      )}
    </>
  );
}
