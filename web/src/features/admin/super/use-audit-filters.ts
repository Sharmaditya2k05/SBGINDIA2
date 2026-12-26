import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import {
  DEFAULT_AUDIT_FILTERS,
  parseAuditSearch,
  toAuditSearch,
} from '@/lib/admin/super/audit-list-state';
import type { AuditFilters } from '@/lib/admin/super/audit-list-state';

export type UpdateMode = 'push' | 'replace';

/**
 * The audit log's filters live in the URL (`/admin/super/audit?action=product.&from=2026-10-01`):
 * shareable, back-button friendly, the single source of truth. `update` merges a change into the
 * *current* URL — `push` adds a history entry (a deliberate choice), `replace` does not (typing).
 */
export function useAuditFilters(): {
  filters: AuditFilters;
  update: (patch: Partial<AuditFilters>, mode?: UpdateMode) => void;
  clear: () => void;
} {
  const [params, setParams] = useSearchParams();
  const filters = useMemo(() => parseAuditSearch(params), [params]);

  const update = useCallback(
    (patch: Partial<AuditFilters>, mode: UpdateMode = 'push') => {
      setParams(
        (previous) =>
          new URLSearchParams(toAuditSearch({ ...parseAuditSearch(previous), ...patch })),
        { replace: mode === 'replace', preventScrollReset: true },
      );
    },
    [setParams],
  );

  const clear = useCallback(() => {
    setParams(new URLSearchParams(toAuditSearch(DEFAULT_AUDIT_FILTERS)), {
      preventScrollReset: true,
    });
  }, [setParams]);

  return { filters, update, clear };
}
