import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  IntegrationsUpdateInput,
  IntegrationsView,
  MailTestResult,
} from '@sbg/shared/schemas';
import { apiFetch } from '@/lib/api/client';
import { queryKeys } from '@/lib/api/keys';

/**
 * Sign-in & e-mail (D-392, Super Admin only): who may sign in and how, the Google client and the mail server. No secret ever
 * comes back from these calls — only whether one is saved.
 */
export const fetchIntegrations = (signal?: AbortSignal): Promise<IntegrationsView> =>
  apiFetch<IntegrationsView>('/super/integrations', { signal });

/** Partial: send only what changes. A secret that is left out stays; `null` removes it; `mail.host: null` goes back to the server's own mail. */
export const saveIntegrations = (body: IntegrationsUpdateInput): Promise<IntegrationsView> =>
  apiFetch<IntegrationsView>('/super/integrations', { method: 'PUT', body });

/** One test message through the mail settings in use. Always answers 200: `sent` says how it went. */
export const sendTestMail = (to?: string): Promise<MailTestResult> =>
  apiFetch<MailTestResult>('/super/integrations/mail/test', {
    method: 'POST',
    body: to ? { to } : {},
  });

export function useIntegrations() {
  return useQuery({
    queryKey: queryKeys.super.integrations(),
    queryFn: ({ signal }) => fetchIntegrations(signal),
    staleTime: 0,
    refetchOnWindowFocus: false,
  });
}

export function useSaveIntegrations() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: IntegrationsUpdateInput) => saveIntegrations(body),
    onSuccess: (view) => {
      queryClient.setQueryData(queryKeys.super.integrations(), view);
      // the sign-in page reads which ways in are on; the audit log has a new entry
      void queryClient.invalidateQueries({ queryKey: queryKeys.auth.providers() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.super.auditLogs() });
    },
  });
}

export function useSendTestMail() {
  return useMutation({ mutationFn: (to?: string) => sendTestMail(to) });
}
