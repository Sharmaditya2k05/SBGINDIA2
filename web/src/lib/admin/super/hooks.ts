import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';
import type {
  AdminDeactivateInput,
  AdminDeleteUserInput,
  AdminProvisionInput,
  AdminReactivateInput,
  AdminRoleChangeInput,
  AdminSettingsUpdateInput,
  AdminUserDetail,
} from '@sbg/shared/schemas';
import { isApiError } from '@/lib/api/client';
import { queryKeys } from '@/lib/api/keys';
import {
  AUDIT_PAGE_SIZE,
  USER_PAGE_SIZE,
  changeUserRole,
  deactivateUser,
  eraseUser,
  fetchActiveSuperAdminCount,
  fetchAuditActions,
  fetchAuditPage,
  fetchSettings,
  fetchStaff,
  fetchUser,
  fetchUserPage,
  provisionAdmin,
  reactivateUser,
  saveSettings,
} from './api';
import { toAuditQuery } from './audit-list-state';
import type { AuditFilters } from './audit-list-state';
import { toUserQuery } from './user-list-state';
import type { UserListFilters } from './user-list-state';

/** What a change to an account touches: the directory, the Super Admin count, the staff list, the audit log. */
export function invalidateUserViews(queryClient: QueryClient): void {
  void queryClient.invalidateQueries({ queryKey: queryKeys.super.users() });
  void queryClient.invalidateQueries({ queryKey: queryKeys.super.superAdminCount() });
  void queryClient.invalidateQueries({ queryKey: queryKeys.admin.admins() });
  void queryClient.invalidateQueries({ queryKey: queryKeys.super.auditLogs() });
}

// ── Users ─────────────────────────────────────────────────────────────────────────────────────

/** The directory as an infinite list: `fetchNextPage` follows the keyset cursor. */
export function useUserPages(filters: UserListFilters, limit: number = USER_PAGE_SIZE) {
  return useInfiniteQuery({
    queryKey: queryKeys.super.users({ ...toUserQuery(filters), limit }),
    queryFn: ({ pageParam, signal }) => fetchUserPage(filters, pageParam, signal, limit),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    // while a new filter set loads, keep showing the previous rows (dimmed) instead of a blank page
    placeholderData: keepPreviousData,
  });
}

/**
 * One account with its counts. Not refetched behind the person's back (focus, reconnect): what is on
 * screen is what the next action will be decided on, and the actions answer with the fresh state.
 */
export function useSuperUser(id: string | null) {
  return useQuery({
    queryKey: queryKeys.super.user(id ?? ''),
    queryFn: ({ signal }) => fetchUser(id ?? '', signal),
    enabled: id !== null && id !== '',
    staleTime: 30_000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    // a 404 or 403 will not get better by asking again; a dropped connection might
    retry: (count, error) =>
      !(isApiError(error) && error.status >= 400 && error.status < 500) && count < 2,
  });
}

/** How many active Super Admins there are (`undefined` while unknown): the last one is protected. */
export function useActiveSuperAdminCount(enabled = true) {
  return useQuery({
    queryKey: queryKeys.super.superAdminCount(),
    queryFn: ({ signal }) => fetchActiveSuperAdminCount(signal),
    staleTime: 60_000,
    enabled,
  });
}

/** Puts an account's fresh detail in the cache and refreshes everything that shows accounts. */
function adopt(queryClient: QueryClient, user: AdminUserDetail): void {
  queryClient.setQueryData(queryKeys.super.user(user.id), user);
  invalidateUserViews(queryClient);
}

export function useProvisionAdmin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: AdminProvisionInput) => provisionAdmin(body),
    onSuccess: (user) => {
      adopt(queryClient, user);
    },
  });
}

export function useChangeRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string; body: AdminRoleChangeInput }) =>
      changeUserRole(vars.id, vars.body),
    onSuccess: (user) => {
      adopt(queryClient, user);
    },
    // a refusal (the last Super Admin, an inactive account …) means what we showed may be stale
    onError: (_error, vars) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.super.user(vars.id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.super.superAdminCount() });
    },
  });
}

export function useDeactivateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string; body: AdminDeactivateInput }) =>
      deactivateUser(vars.id, vars.body),
    onSuccess: (user) => {
      adopt(queryClient, user);
    },
    onError: (_error, vars) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.super.user(vars.id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.super.superAdminCount() });
    },
  });
}

export function useReactivateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string; body?: AdminReactivateInput }) =>
      reactivateUser(vars.id, vars.body),
    onSuccess: (user) => {
      adopt(queryClient, user);
    },
    onError: (_error, vars) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.super.user(vars.id) });
    },
  });
}

export function useEraseUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string; body: AdminDeleteUserInput }) => eraseUser(vars.id, vars.body),
    onSuccess: (_result, vars) => {
      // the account is anonymised now: fetch it again to show what is left
      void queryClient.invalidateQueries({ queryKey: queryKeys.super.user(vars.id) });
      invalidateUserViews(queryClient);
      // its open enquiries were cancelled, so the inbox and the dashboard moved too
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.enquiries() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.dashboard() });
    },
    onError: (_error, vars) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.super.user(vars.id) });
    },
  });
}

// ── Audit log ─────────────────────────────────────────────────────────────────────────────────

/** The audit log as an infinite list (newest first). */
export function useAuditPages(filters: AuditFilters, limit: number = AUDIT_PAGE_SIZE) {
  return useInfiniteQuery({
    queryKey: queryKeys.super.auditLogs({ ...toAuditQuery(filters), limit }),
    queryFn: ({ pageParam, signal }) => fetchAuditPage(filters, pageParam, signal, limit),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    placeholderData: keepPreviousData,
  });
}

export function useAuditActions() {
  return useQuery({
    queryKey: queryKeys.super.auditActions(),
    queryFn: ({ signal }) => fetchAuditActions(signal),
    staleTime: 5 * 60_000,
  });
}

/** Active staff, for the audit log's "who" filter (active ADMIN and SUPER_ADMIN accounts by name). */
export function useStaff() {
  return useQuery({
    queryKey: queryKeys.admin.admins(),
    queryFn: ({ signal }) => fetchStaff(signal),
    staleTime: 60_000,
  });
}

// ── Settings ──────────────────────────────────────────────────────────────────────────────────

/** The settings. Not refetched behind the person's back: the form edits a draft of what was loaded. */
export function useSettings() {
  return useQuery({
    queryKey: queryKeys.super.settings(),
    queryFn: ({ signal }) => fetchSettings(signal),
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

export function useSaveSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: AdminSettingsUpdateInput) => saveSettings(body),
    onSuccess: (saved) => {
      queryClient.setQueryData(queryKeys.super.settings(), saved);
      // visitors read the same values (WhatsApp number, contact details, flags) through the public settings
      void queryClient.invalidateQueries({ queryKey: queryKeys.site.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.super.auditLogs() });
      // the banner is edited under Site content, but its setting lives here too
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.content() });
    },
  });
}
