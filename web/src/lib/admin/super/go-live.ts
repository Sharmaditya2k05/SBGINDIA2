import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { GoLiveStatus } from '@sbg/shared/schemas';
import { apiFetch } from '@/lib/api/client';
import { queryKeys } from '@/lib/api/keys';

/** Is the website live, the wording to confirm, and who confirmed it (Super Admin only, D-382). */
export const fetchGoLive = (signal?: AbortSignal): Promise<GoLiveStatus> =>
  apiFetch<GoLiveStatus>('/super/go-live', { signal });

/** The confirmation: both boxes were ticked and the button pressed. `version` is the wording that was on the screen. */
export const confirmGoLive = (version: string): Promise<GoLiveStatus> =>
  apiFetch<GoLiveStatus>('/super/go-live', {
    method: 'POST',
    body: { confirm: true, responsibility: true, version },
  });

/** Only asked for a Super Admin (the dashboard card is not even drawn for an Admin). */
export function useGoLive(enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.super.goLive(),
    queryFn: ({ signal }) => fetchGoLive(signal),
    enabled,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });
}

export function useConfirmGoLive() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (version: string) => confirmGoLive(version),
    onSuccess: (status) => {
      queryClient.setQueryData(queryKeys.super.goLive(), status);
      // the red strip reads the public settings; the audit log has a new entry
      void queryClient.invalidateQueries({ queryKey: queryKeys.site.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.super.auditLogs() });
    },
  });
}
