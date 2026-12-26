import { ENQUIRY_STATUSES } from '@sbg/shared/constants';
import type { EnquiryStatus } from '@sbg/shared/constants';
import type {
  AdminEnquiryDetail,
  AdminEnquiryRow,
  AdminEnquiryTransitionInput,
  ApiMeta,
} from '@sbg/shared/schemas';
import { apiFetch, apiRequest } from '@/lib/api/client';
import { downloadFile, exportFallbackName } from './download';
import type { DownloadedFile } from './download';
import { toEnquiryExportQuery, toEnquiryQuery } from './enquiry-filters';
import type { EnquiryFilters } from './enquiry-filters';

/** Rows per request — the API default, and a page that fills a desktop screen. */
export const INBOX_PAGE_SIZE = 24;

export interface InboxPage<Row, Status extends string> {
  items: Row[];
  /** Opaque keyset cursor for the next page, `null` on the last one. */
  nextCursor: string | null;
  /** Rows matching every filter, across all pages. */
  total: number;
  /** Matches of every filter *except* the status, per status — the numbers on the status chips. */
  counts: Record<Status, number>;
}

export type EnquiryPage = InboxPage<AdminEnquiryRow, EnquiryStatus>;

const enquiryPath = (id: string): string => `/admin/enquiries/${encodeURIComponent(id)}`;

/** `meta.counts` as numbers for every status (anything missing or malformed counts as 0). */
function readCounts<S extends string>(meta: ApiMeta | undefined, statuses: readonly S[]) {
  const raw: unknown = meta?.['counts'];
  const source = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  const counts = {} as Record<S, number>;
  for (const status of statuses) {
    const value = source[status];
    counts[status] = typeof value === 'number' && Number.isFinite(value) ? value : 0;
  }
  return counts;
}

// ── Enquiries ─────────────────────────────────────────────────────────────────────────────────

export async function fetchEnquiryPage(
  filters: EnquiryFilters,
  cursor: string | undefined,
  signal?: AbortSignal,
  limit: number = INBOX_PAGE_SIZE,
): Promise<EnquiryPage> {
  const { data, meta } = await apiRequest<AdminEnquiryRow[]>('/admin/enquiries', {
    query: toEnquiryQuery(filters, { limit, cursor }),
    signal,
  });
  return {
    items: data,
    nextCursor: meta?.nextCursor ?? null,
    total: meta?.total ?? data.length,
    counts: readCounts(meta, ENQUIRY_STATUSES),
  };
}

/** Opening an enquiry **marks it read** on the server (`wasUnread` says whether this call did it). */
export const fetchEnquiry = (id: string, signal?: AbortSignal): Promise<AdminEnquiryDetail> =>
  apiFetch<AdminEnquiryDetail>(enquiryPath(id), { signal });

/** One click: the new status and the version that was loaded — no words, nothing is sent to the customer (D-349). */
export const postEnquiryTransition = (
  id: string,
  body: AdminEnquiryTransitionInput,
): Promise<AdminEnquiryDetail> =>
  apiFetch<AdminEnquiryDetail>(`${enquiryPath(id)}/transition`, { method: 'POST', body });

// ── Exports and attachments ───────────────────────────────────────────────────────────────────

/** Downloads the CSV for exactly the filters on screen (paging not included). */
export const exportEnquiries = (filters: EnquiryFilters): Promise<DownloadedFile> =>
  downloadFile('/admin/enquiries/export.csv', {
    query: toEnquiryExportQuery(filters),
    fallbackName: exportFallbackName('enquiries'),
  });

/** A customer's file, through the authorised route (storage paths are never exposed). */
export const downloadEnquiryAttachment = (
  enquiryId: string,
  attachmentId: string,
  filename: string,
): Promise<DownloadedFile> =>
  downloadFile(`${enquiryPath(enquiryId)}/attachments/${encodeURIComponent(attachmentId)}`, {
    fallbackName: filename,
  });
