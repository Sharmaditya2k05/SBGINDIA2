import { SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Drawer } from '@/components/ui/Drawer';
import { SearchField } from '@/features/admin/taxonomy/ui/SearchField';
import { Disclosure } from '../shell/Disclosure';
import { activeAuditFilterCount, isAuditFiltered } from '@/lib/admin/super/audit-list-state';
import type { AuditFilters } from '@/lib/admin/super/audit-list-state';
import { AuditFilterControls } from './AuditFilterControls';
import type { UpdateMode } from './use-audit-filters';
import './super.css';

export interface AuditToolbarProps {
  filters: AuditFilters;
  onChange: (patch: Partial<AuditFilters>, mode?: UpdateMode) => void;
  onClear: () => void;
  /** Entries matching the filters (the sheet's "Show N entries"). */
  total: number | undefined;
}

/**
 * Search the summaries and narrow by who, what and when. On a wide screen everything is in the bar;
 * on a phone the search and a *Filters* button (with a count of what is on) are in the bar and the
 * choices open in a bottom sheet.
 */
export function AuditToolbar({ filters, onChange, onClear, total }: AuditToolbarProps) {
  const [sheet, setSheet] = useState(false);
  const count = activeAuditFilterCount(filters);

  return (
    <div className="sup-toolbar">
      <div className="sup-toolbar__row sup-toolbar__row--audit">
        <SearchField
          value={filters.q}
          onCommit={(q) => {
            onChange({ q }, 'replace');
          }}
          label="Search the summaries"
          placeholder="Search what happened, e.g. “role”"
        />
        <Button
          variant="glass"
          className="sup-toolbar__filters-button"
          onClick={() => {
            setSheet(true);
          }}
        >
          <SlidersHorizontal size={18} aria-hidden="true" />
          Filters
          {count > 0 ? (
            <span className="sup-count-badge">
              {count}
              <span className="sr-only"> active</span>
            </span>
          ) : null}
        </Button>
      </div>

      <div className="sup-toolbar__inline">
        <Disclosure
          defaultOpen={count > 0}
          summary={
            <>
              More filters
              {count > 0 ? (
                <span className="sup-count-badge">
                  {count}
                  <span className="sr-only"> on</span>
                </span>
              ) : null}
            </>
          }
        >
          <AuditFilterControls filters={filters} onChange={onChange} />
        </Disclosure>
        {isAuditFiltered(filters) ? (
          <Button variant="ghost" size="sm" onClick={onClear}>
            Clear filters
          </Button>
        ) : null}
      </div>

      <Drawer
        open={sheet}
        onOpenChange={setSheet}
        title="Filters"
        footer={
          <>
            <Button variant="glass" disabled={!isAuditFiltered(filters)} onClick={onClear}>
              Clear all
            </Button>
            <Button
              onClick={() => {
                setSheet(false);
              }}
            >
              {total === undefined
                ? 'Show entries'
                : `Show ${String(total)} ${total === 1 ? 'entry' : 'entries'}`}
            </Button>
          </>
        }
      >
        <AuditFilterControls filters={filters} onChange={onChange} />
      </Drawer>
    </div>
  );
}
