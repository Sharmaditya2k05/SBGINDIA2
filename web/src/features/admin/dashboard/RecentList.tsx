import { AppLink } from '@/components/ui/AppLink';
import { List } from '@/components/ui/List';
import { Panel } from '@/components/ui/PageHeader';
import { StatusPill } from '@/components/ui/StatusPill';
import type { PillTone } from '@/components/ui/StatusPill';
import { RelativeTime } from './RelativeTime';

export interface RecentItem {
  id: string;
  ref: string;
  customerName: string;
  createdAt: string;
  unread: boolean;
  statusLabel: string;
  statusTone: PillTone;
}

export interface RecentListProps {
  title: string;
  /** Where "View all" goes. */
  allHref: string;
  /** Where one row goes: `/admin/enquiries` → `/admin/enquiries/:id`. */
  itemBase: string;
  items: readonly RecentItem[];
  emptyText: string;
}

/**
 * The last few enquiries: reference, who, status, how long ago, and a dot when
 * nobody has opened it yet. Names, references, status and time only — the API sends nothing more.
 */
export function RecentList({ title, allHref, itemBase, items, emptyText }: RecentListProps) {
  return (
    <Panel
      title={title}
      flush
      actions={
        <AppLink to={allHref} className="adm-link">
          See all
        </AppLink>
      }
    >
      {items.length === 0 ? (
        <p className="adm-recent__empty">{emptyText}</p>
      ) : (
        <List className="adm-recent">
          {items.map((item) => (
            <li key={item.id}>
              <AppLink to={`${itemBase}/${item.id}`} className="adm-recent__row">
                <span className="adm-recent__main">
                  <span className="adm-recent__who">
                    {item.unread ? (
                      <>
                        <span className="adm-dot" aria-hidden="true" />
                        <span className="sr-only">Unread: </span>
                      </>
                    ) : null}
                    {item.customerName}
                  </span>{' '}
                  <span className="adm-recent__ref">{item.ref}</span>
                </span>{' '}
                <span className="adm-recent__meta">
                  <StatusPill tone={item.statusTone}>{item.statusLabel}</StatusPill>{' '}
                  <RelativeTime value={item.createdAt} className="adm-recent__time" />
                </span>
              </AppLink>
            </li>
          ))}
        </List>
      )}
    </Panel>
  );
}
