import type { AdminEnquiryRow } from '@sbg/shared/schemas';
import { formatEnquiryRequirement } from '@sbg/shared/utils';
import { StatusPill } from '@/components/ui/StatusPill';
import { Table } from '@/components/ui/Table';
import { RelativeTime } from '@/features/admin/dashboard/RelativeTime';
import { ENQUIRY_STATUS_LABELS, ENQUIRY_STATUS_TONE } from '@/lib/status';
import { PersonCell, ReferenceCell } from '../inbox/RowParts';
import { productSummary } from '../inbox/summaries';
import '../inbox/inbox.css';

export interface EnquiriesTableProps {
  rows: readonly AdminEnquiryRow[];
  /** The list's query string, carried to the detail so its back link restores the view. */
  listSearch: string;
}

/**
 * The enquiry list: who, what they want, which stones, the status and when — newest first. Unread rows
 * are bold with a dot (and the word, for screen readers); the reference is a real link whose area covers
 * the row. On a phone every row is one block (see `.table`), so nothing scrolls sideways.
 */
export function EnquiriesTable({ rows, listSearch }: EnquiriesTableProps) {
  return (
    <Table label="Enquiries" className="ibx-table ibx-table--enquiries">
      <thead>
        <tr>
          <th scope="col">Number</th>
          <th scope="col">Customer</th>
          <th scope="col">What they need</th>
          <th scope="col">Products</th>
          <th scope="col">Status</th>
          <th scope="col">Received</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.id} data-unread={row.unread || undefined} className="ibx-row">
            <ReferenceCell
              to={`/admin/enquiries/${row.id}`}
              reference={row.ref}
              unread={row.unread}
              listSearch={listSearch}
            />
            <PersonCell
              name={row.name}
              notes={[[row.city, row.guest ? 'Guest' : null].filter(Boolean).join(' · ')]}
            />
            <td className="ibx-requirement">
              {formatEnquiryRequirement(row) ?? <span className="ibx-muted">—</span>}
            </td>
            <td className="ibx-products">
              {row.productCount === 0 ? (
                <span className="ibx-muted">General enquiry</span>
              ) : (
                productSummary(row.productNames, row.productCount)
              )}
            </td>
            <td className="ibx-cell-status">
              <StatusPill tone={ENQUIRY_STATUS_TONE[row.status]}>
                {ENQUIRY_STATUS_LABELS[row.status]}
              </StatusPill>
            </td>
            <td>
              <RelativeTime value={row.createdAt} className="ibx-muted ibx-nowrap" />
            </td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
