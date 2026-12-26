import { Eye } from 'lucide-react';
import type { AdminAuditRow } from '@sbg/shared/schemas';
import { Button } from '@/components/ui/Button';
import { StatusPill } from '@/components/ui/StatusPill';
import { Table } from '@/components/ui/Table';
import { ROLE_LABELS, ROLE_TONE } from '@/lib/status';
import { When } from './When';
import './super.css';

/** A record id shortened for a table cell: the first eight characters, the whole id in the tooltip. */
const shortId = (id: string | null): string => (id === null ? '' : id.slice(0, 8));

export interface AuditTableProps {
  rows: readonly AdminAuditRow[];
  onOpen: (row: AdminAuditRow) => void;
}

/**
 * The audit trail, newest first: when, who (and in which role at the time), what, about what, the
 * summary and the network the request came from — already truncated to the /24 or /48 when it was
 * written. Read-only: there is nothing here to edit, and no route to.
 */
export function AuditTable({ rows, onOpen }: AuditTableProps) {
  return (
    <Table label="Audit log" className="sup-atable">
      <thead>
        <tr>
          <th scope="col">When</th>
          <th scope="col">Who</th>
          <th scope="col">Action</th>
          <th scope="col">About</th>
          <th scope="col">What happened</th>
          <th scope="col">IP</th>
          <th scope="col">
            <span className="sr-only">Details</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.id}>
            <th scope="row" className="sup-nowrap sup-atable__when">
              <When value={row.createdAt} />
            </th>
            <td>
              {row.actor ? (
                <>
                  <span className="sup-atable__actor">{row.actor.name}</span>
                  {row.actor.role ? (
                    <StatusPill tone={ROLE_TONE[row.actor.role]} className="sup-atable__role">
                      {ROLE_LABELS[row.actor.role]}
                    </StatusPill>
                  ) : null}
                </>
              ) : (
                <span className="sup-muted">System</span>
              )}
            </td>
            <td>
              <code className="sup-code">{row.action}</code>
            </td>
            <td>
              <span>{row.entityType}</span>
              {row.entityId ? (
                <span className="sup-sub sup-mono" title={row.entityId}>
                  {shortId(row.entityId)}
                </span>
              ) : null}
            </td>
            <td className="sup-atable__summary">
              {row.summary ?? <span className="sup-muted">—</span>}
            </td>
            <td>
              {row.ip ? (
                <span className="sup-mono">{row.ip}</span>
              ) : (
                <span className="sup-muted">—</span>
              )}
            </td>
            <td className="sup-atable__open">
              <Button
                variant="glass"
                size="sm"
                aria-label={`Details of ${row.action}, ${row.createdAt}`}
                onClick={() => {
                  onOpen(row);
                }}
              >
                <Eye size={16} aria-hidden="true" />
                Details
              </Button>
            </td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

/** Placeholder rows while the first page loads — the same shape as the real ones, so nothing jumps. */
export function AuditTableSkeleton() {
  return (
    <Table label="Audit log, loading" className="sup-atable" aria-busy="true">
      <tbody>
        {Array.from({ length: 8 }, (_, index) => (
          <tr key={index} className="sup-atable__skeleton">
            <td>
              <span className="skeleton-line sup-skel-md" />
            </td>
            <td>
              <span className="skeleton-line sup-skel-md" />
            </td>
            <td>
              <span className="skeleton-line sup-skel-md" />
            </td>
            <td>
              <span className="skeleton-line sup-skel-sm" />
            </td>
            <td>
              <span className="skeleton-line sup-skel-lg" />
            </td>
            <td>
              <span className="skeleton-line sup-skel-sm" />
            </td>
            <td />
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
