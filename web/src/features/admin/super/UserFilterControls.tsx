import type { Role, UserStatus } from '@sbg/shared/constants';
import type { AdminUserSort } from '@sbg/shared/schemas';
import { Field } from '@/components/ui/Field';
import { Select } from '@/components/ui/Select';
import type { UserListFilters } from '@/lib/admin/super/user-list-state';
import {
  ANY,
  ROLE_FILTER,
  STATUS_FILTER,
  TWO_FACTOR_FILTER,
  USER_SORTS,
  VERIFIED_FILTER,
  triState,
} from './user-filter-options';
import type { UpdateMode } from './use-user-filters';
import './super.css';

export interface UserFilterControlsProps {
  filters: UserListFilters;
  onChange: (patch: Partial<UserListFilters>, mode?: UpdateMode) => void;
  /** The sort belongs to the phone's sheet; on a wide screen the table headers and the toolbar carry it. */
  showSort?: boolean;
}

/**
 * Every way to narrow the directory: role, status, verified e-mail and two-step verification. Each
 * choice is written to the URL by the caller — these controls hold no state of their own.
 */
export function UserFilterControls({
  filters,
  onChange,
  showSort = false,
}: UserFilterControlsProps) {
  return (
    <div className="sup-filters">
      <Field label="Role">
        {(control) => (
          <Select
            {...control}
            value={filters.role === '' ? ANY : filters.role}
            options={ROLE_FILTER}
            onValueChange={(value) => {
              onChange({ role: value === ANY ? '' : (value as Role) });
            }}
          />
        )}
      </Field>
      <Field label="Status">
        {(control) => (
          <Select
            {...control}
            value={filters.status === '' ? ANY : filters.status}
            options={STATUS_FILTER}
            onValueChange={(value) => {
              onChange({ status: value === ANY ? '' : (value as UserStatus) });
            }}
          />
        )}
      </Field>
      <Field label="E-mail">
        {(control) => (
          <Select
            {...control}
            value={triState(filters.verified)}
            options={VERIFIED_FILTER}
            onValueChange={(value) => {
              onChange({ verified: value === ANY ? null : value === 'true' });
            }}
          />
        )}
      </Field>
      <Field label="Two-step verification">
        {(control) => (
          <Select
            {...control}
            value={triState(filters.twoFactor)}
            options={TWO_FACTOR_FILTER}
            onValueChange={(value) => {
              onChange({ twoFactor: value === ANY ? null : value === 'true' });
            }}
          />
        )}
      </Field>
      {showSort ? (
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
      ) : null}
    </div>
  );
}
