import { SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import type { AdminUserSort } from '@sbg/shared/schemas';
import { Button } from '@/components/ui/Button';
import { Drawer } from '@/components/ui/Drawer';
import { Field } from '@/components/ui/Field';
import { Select } from '@/components/ui/Select';
import { Disclosure } from '../shell/Disclosure';
import { SearchField } from '@/features/admin/taxonomy/ui/SearchField';
import { activeUserFilterCount, isUserFiltered } from '@/lib/admin/super/user-list-state';
import type { UserListFilters } from '@/lib/admin/super/user-list-state';
import { USER_SORTS } from './user-filter-options';
import { UserFilterControls } from './UserFilterControls';
import type { UpdateMode } from './use-user-filters';
import './super.css';

export interface UsersToolbarProps {
  filters: UserListFilters;
  onChange: (patch: Partial<UserListFilters>, mode?: UpdateMode) => void;
  onClear: () => void;
  /** Accounts matching the filters (the sheet's "Show N accounts"). */
  total: number | undefined;
}

/**
 * Search, sort and filters. On a wide screen everything is in the bar; on a phone the search and a
 * *Filters* button (with a count of what is on) are in the bar and the choices open in a bottom sheet.
 */
export function UsersToolbar({ filters, onChange, onClear, total }: UsersToolbarProps) {
  const [sheet, setSheet] = useState(false);
  const count = activeUserFilterCount(filters);

  return (
    <div className="sup-toolbar">
      <div className="sup-toolbar__row">
        <SearchField
          value={filters.q}
          onCommit={(q) => {
            onChange({ q }, 'replace');
          }}
          label="Search by name or e-mail"
          placeholder="Search by name or e-mail"
        />
        <div className="sup-toolbar__sort">
          <Field label="Sort by">
            {(control) => (
              <Select
                {...control}
                value={filters.sort}
                options={USER_SORTS}
                onValueChange={(value) => {
                  onChange({ sort: value as AdminUserSort });
                }}
              />
            )}
          </Field>
        </div>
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
          <UserFilterControls filters={filters} onChange={onChange} />
        </Disclosure>
        {isUserFiltered(filters) ? (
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
            <Button variant="glass" disabled={!isUserFiltered(filters)} onClick={onClear}>
              Clear all
            </Button>
            <Button
              onClick={() => {
                setSheet(false);
              }}
            >
              {total === undefined
                ? 'Show accounts'
                : `Show ${String(total)} ${total === 1 ? 'account' : 'accounts'}`}
            </Button>
          </>
        }
      >
        <UserFilterControls filters={filters} onChange={onChange} showSort />
      </Drawer>
    </div>
  );
}
