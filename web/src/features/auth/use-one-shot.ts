import { useQuery } from '@tanstack/react-query';
import { verifyEmailSchema } from '@sbg/shared/schemas';
import { useSearchParams } from 'react-router';
import { isApiError } from '@/lib/api/client';
import type { ApiError } from '@/lib/api/client';
import { queryKeys } from '@/lib/api/keys';

/**
 * Where a single-use e-mailed link stands:
 *   working  the request is in flight
 *   done     the link was spent
 *   invalid  no usable token in the address, or the API refused it (expired, already used …)
 *   retry    the request got no real answer (offline, rate limit, server trouble) — the link has not
 *            been spent, so trying again is safe
 */
export type LinkPhase = 'working' | 'done' | 'invalid' | 'retry';

export interface OneShotLink<T> {
  phase: LinkPhase;
  data: T | undefined;
  /** The API's refusal, when there was one (its message is user-safe). */
  error: ApiError | null;
  retry: () => void;
}

/** `?token=…` when it has the shape a token has (the API's own bounds); `''` when malformed; `null` when absent. */
export function useLinkToken(): string | null {
  const [params] = useSearchParams();
  const raw = params.get('token');
  if (raw === null) return null;
  const parsed = verifyEmailSchema.safeParse({ token: raw });
  return parsed.success ? parsed.data.token : '';
}

const isRetryable = (error: ApiError | null): boolean =>
  error === null || error.code === 'NETWORK_ERROR' || error.status === 429 || error.status >= 500;

/**
 * Spend an e-mailed link exactly once. The request is a TanStack Query keyed by kind + token, so it is
 * made one time however often the page re-renders, StrictMode mounts it twice, or a person comes back
 * to it: the settled answer is kept, never re-asked (a spent token would only say "invalid").
 * Only a failure that did not spend the link (`retry`) may be repeated.
 */
export function useOneShotLink<T>(
  kind: string,
  run: (token: string) => Promise<T>,
): OneShotLink<T> {
  const token = useLinkToken();
  const usable = token !== null && token !== '';
  const query = useQuery({
    queryKey: queryKeys.auth.oneShot(kind, token ?? ''),
    // wrapped: a query may not resolve to `undefined`, and most links answer with nothing
    queryFn: async () => ({ value: await run(token ?? '') }),
    enabled: usable,
    retry: false,
    staleTime: Infinity,
    gcTime: 5 * 60_000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const error = isApiError(query.error) ? query.error : null;
  let phase: LinkPhase = 'working';
  if (!usable) phase = 'invalid';
  else if (query.isSuccess) phase = 'done';
  else if (query.isError) phase = isRetryable(error) ? 'retry' : 'invalid';

  return {
    phase,
    data: query.data?.value,
    error,
    retry: () => {
      void query.refetch();
    },
  };
}
