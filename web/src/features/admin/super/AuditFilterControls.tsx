import { useMemo } from 'react';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import type { SelectOption } from '@/components/ui/Select';
import { actionChoices } from '@/lib/admin/super/audit-list-state';
import type { AuditFilters } from '@/lib/admin/super/audit-list-state';
import { useAuditActions, useStaff, useSuperUser } from '@/lib/admin/super/hooks';
import { ROLE_LABELS } from '@/lib/status';
import { FilterInput } from './FilterInput';
import type { UpdateMode } from './use-audit-filters';
import './super.css';

/** Radix Select items need a non-empty value: this stands for "no filter". */
const ANY = '__any';

export interface AuditFilterControlsProps {
  filters: AuditFilters;
  onChange: (patch: Partial<AuditFilters>, mode?: UpdateMode) => void;
}

/**
 * Who, what, about what and when: the filters of the audit log. Each choice is written to the URL by
 * the caller — these controls hold no state of their own (the text boxes only debounce typing).
 */
export function AuditFilterControls({ filters, onChange }: AuditFilterControlsProps) {
  const staff = useStaff();
  const actions = useAuditActions();

  // someone who is not staff (a customer, reached from their account's page) is not in the staff list
  const unknownActor =
    filters.actorId !== '' && !staff.data?.some((person) => person.id === filters.actorId)
      ? filters.actorId
      : null;
  const actor = useSuperUser(unknownActor);

  const actorOptions = useMemo<SelectOption[]>(() => {
    const options: SelectOption[] = [
      { value: ANY, label: 'Anyone' },
      ...(staff.data ?? []).map((person) => ({
        value: person.id,
        label: `${person.name} (${ROLE_LABELS[person.role]})`,
      })),
    ];
    if (unknownActor !== null) {
      options.push({ value: unknownActor, label: actor.data?.name ?? 'The person you chose' });
    }
    return options;
  }, [staff.data, unknownActor, actor.data]);

  const actionOptions = useMemo<SelectOption[]>(() => {
    const options: SelectOption[] = [
      { value: ANY, label: 'Any action' },
      ...actionChoices(actions.data ?? []).map((choice) => ({
        value: choice.value,
        label: choice.label,
      })),
    ];
    // an action typed into the address that the list does not know must still show as chosen
    if (filters.action !== '' && !options.some((option) => option.value === filters.action)) {
      options.push({ value: filters.action, label: filters.action });
    }
    return options;
  }, [actions.data, filters.action]);

  return (
    <div className="sup-filters sup-filters--audit">
      <Field label="Who">
        {(control) => (
          <Select
            {...control}
            value={filters.actorId === '' ? ANY : filters.actorId}
            options={actorOptions}
            onValueChange={(value) => {
              onChange({ actorId: value === ANY ? '' : value });
            }}
          />
        )}
      </Field>
      <Field label="Action">
        {(control) => (
          <Select
            {...control}
            value={filters.action === '' ? ANY : filters.action}
            options={actionOptions}
            onValueChange={(value) => {
              onChange({ action: value === ANY ? '' : value });
            }}
          />
        )}
      </Field>
      <FilterInput
        label="Entity type"
        value={filters.entityType}
        placeholder="e.g. product, user, enquiry"
        maxLength={50}
        onCommit={(entityType) => {
          onChange({ entityType }, 'replace');
        }}
      />
      <FilterInput
        label="Entity id"
        value={filters.entityId}
        placeholder="The id of a record"
        maxLength={100}
        onCommit={(entityId) => {
          onChange({ entityId }, 'replace');
        }}
      />
      <Field label="From" hint="The start of that day, UTC.">
        {(control) => (
          <Input
            {...control}
            type="date"
            value={filters.from}
            max={filters.to === '' ? undefined : filters.to}
            onChange={(event) => {
              onChange({ from: event.target.value });
            }}
          />
        )}
      </Field>
      <Field label="To" hint="The end of that day, UTC.">
        {(control) => (
          <Input
            {...control}
            type="date"
            value={filters.to}
            min={filters.from === '' ? undefined : filters.from}
            onChange={(event) => {
              onChange({ to: event.target.value });
            }}
          />
        )}
      </Field>
    </div>
  );
}
