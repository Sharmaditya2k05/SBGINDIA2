import { useQuery } from '@tanstack/react-query';
import type { AdminDashboard } from '@sbg/shared/schemas';
import { apiFetch } from '@/lib/api/client';
import { queryKeys } from '@/lib/api/keys';
import { useAuth } from '@/lib/auth';

/**
 * The back-office dashboard numbers (`GET /admin/dashboard`). One query serves the dashboard page,
 * the unread badges in the navigation and the "two-step verification required" gate, so the
 * shell and the page never disagree and the request is made once.
 */
export function useAdminDashboard() {
  const { isAdmin } = useAuth();
  return useQuery({
    queryKey: queryKeys.admin.dashboard(),
    queryFn: ({ signal }) => apiFetch<AdminDashboard>('/admin/dashboard', { signal }),
    enabled: isAdmin,
    staleTime: 30_000,
    // New enquiries should show up without a reload, but only while someone is looking.
    refetchInterval: 120_000,
    refetchIntervalInBackground: false,
  });
}
