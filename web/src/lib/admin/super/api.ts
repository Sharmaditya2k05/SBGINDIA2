import type {
  AdminAuditRow,
  AdminDeactivateInput,
  AdminDeleteUserInput,
  AdminProvisionInput,
  AdminReactivateInput,
  AdminRoleChangeInput,
  AdminSettingsResponse,
  AdminSettingsUpdateInput,
  AdminStaff,
  AdminUserDetail,
  AdminUserRow,
} from '@sbg/shared/schemas';
import { apiFetch, apiRequest } from '@/lib/api/client';
import { toAuditQuery } from './audit-list-state';
import type { AuditFilters } from './audit-list-state';
import { toUserQuery } from './user-list-state';
import type { UserListFilters } from './user-list-state';

/** Rows per request — the API default, and a page that fills a desktop screen. */
export const USER_PAGE_SIZE = 24;
export const AUDIT_PAGE_SIZE = 30;

const userPath = (id: string): string => `/super/users/${encodeURIComponent(id)}`;

export interface UserPage {
  items: AdminUserRow[];
  /** Opaque keyset cursor for the next page, `null` on the last one. */
  nextCursor: string | null;
  /** Accounts matching the filters across all pages. */
  total: number;
}

export interface AuditPage {
  items: AdminAuditRow[];
  nextCursor: string | null;
  total: number;
}

// ── Users ─────────────────────────────────────────────────────────────────────────────────────

export async function fetchUserPage(
  filters: UserListFilters,
  cursor: string | undefined,
  signal?: AbortSignal,
  limit: number = USER_PAGE_SIZE,
): Promise<UserPage> {
  const { data, meta } = await apiRequest<AdminUserRow[]>('/super/users', {
    query: toUserQuery(filters, { limit, cursor }),
    signal,
  });
  return { items: data, nextCursor: meta?.nextCursor ?? null, total: meta?.total ?? data.length };
}

/** The row plus sessions, counts, the (internal) deactivation reason and any pending deletion. */
export const fetchUser = (id: string, signal?: AbortSignal): Promise<AdminUserDetail> =>
  apiFetch<AdminUserDetail>(userPath(id), { signal });

/** How many active Super Admins there are — one `limit=1` request, the answer is `meta.total`. */
export async function fetchActiveSuperAdminCount(signal?: AbortSignal): Promise<number> {
  const { data, meta } = await apiRequest<AdminUserRow[]>('/super/users', {
    query: { role: 'SUPER_ADMIN', status: 'ACTIVE', limit: 1 },
    signal,
  });
  return meta?.total ?? data.length;
}

/** Let a person sign in as an Admin: their Google e-mail address (D-375). Takes effect at once. */
export const provisionAdmin = (body: AdminProvisionInput): Promise<AdminUserDetail> =>
  apiFetch<AdminUserDetail>('/super/users/admins', { method: 'POST', body });

/** Ends the person's sessions and e-mails them. `409` for the last Super Admin, an inactive account … */
export const changeUserRole = (id: string, body: AdminRoleChangeInput): Promise<AdminUserDetail> =>
  apiFetch<AdminUserDetail>(`${userPath(id)}/role`, { method: 'POST', body });

export const deactivateUser = (id: string, body: AdminDeactivateInput): Promise<AdminUserDetail> =>
  apiFetch<AdminUserDetail>(`${userPath(id)}/deactivate`, { method: 'POST', body });

export const reactivateUser = (
  id: string,
  body: AdminReactivateInput = {},
): Promise<AdminUserDetail> =>
  apiFetch<AdminUserDetail>(`${userPath(id)}/reactivate`, { method: 'POST', body });

export interface EraseResult {
  id: string;
  status: 'DELETED';
  /** Open enquiries that were cancelled first. */
  cancelledItems: number;
}

/** Erasure by anonymisation: the person's open enquiries are cancelled first. */
export const eraseUser = (id: string, body: AdminDeleteUserInput): Promise<EraseResult> =>
  apiFetch<EraseResult>(userPath(id), { method: 'DELETE', body });

// ── Audit log ─────────────────────────────────────────────────────────────────────────────────

export async function fetchAuditPage(
  filters: AuditFilters,
  cursor: string | undefined,
  signal?: AbortSignal,
  limit: number = AUDIT_PAGE_SIZE,
): Promise<AuditPage> {
  const { data, meta } = await apiRequest<AdminAuditRow[]>('/super/audit-logs', {
    query: toAuditQuery(filters, { limit, cursor }),
    signal,
  });
  return { items: data, nextCursor: meta?.nextCursor ?? null, total: meta?.total ?? data.length };
}

/** Every distinct action name, sorted — for the filter drop-down. */
export const fetchAuditActions = (signal?: AbortSignal): Promise<string[]> =>
  apiFetch<string[]>('/super/audit-logs/actions', { signal });

/** Active staff (ADMIN and SUPER_ADMIN) by name — who an audit entry can be filtered by. */
export const fetchStaff = (signal?: AbortSignal): Promise<AdminStaff[]> =>
  apiFetch<AdminStaff[]>('/admin/admins', { signal });

// ── Settings ──────────────────────────────────────────────────────────────────────────────────

export const fetchSettings = (signal?: AbortSignal): Promise<AdminSettingsResponse> =>
  apiFetch<AdminSettingsResponse>('/super/settings', { signal });

/** Partial: send only the groups and keys that change; the answer is the whole settings view again. */
export const saveSettings = (body: AdminSettingsUpdateInput): Promise<AdminSettingsResponse> =>
  apiFetch<AdminSettingsResponse>('/super/settings', { method: 'PUT', body });
