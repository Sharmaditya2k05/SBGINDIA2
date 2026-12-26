import { useMemo } from 'react';
import type { Availability, ProductStatus } from '@sbg/shared/constants';
import type { AdminProductSort } from '@sbg/shared/schemas';
import { Field } from '@/components/ui/Field';
import { Disclosure } from '../shell/Disclosure';
import { Select } from '@/components/ui/Select';
import type { SelectOption } from '@/components/ui/Select';
import { useAdminCategories } from '@/lib/admin/products/hooks';
import type { ProductListFilters } from '@/lib/admin/products/list-state';
import { PRODUCT_STATUS_LABELS } from '@/lib/status';
import { categoryOptions } from './category-options';
import {
  ANY,
  AVAILABILITY_CHOICES,
  DISCOUNT_CHOICES,
  FEATURED_CHOICES,
  SORT_OPTIONS,
  STATUS_CHIPS,
  triState,
} from './filter-options';
import type { UpdateMode } from './use-list-filters';

export interface FilterControlsProps {
  filters: ProductListFilters;
  onChange: (patch: Partial<ProductListFilters>, mode?: UpdateMode) => void;
  /** The sort select belongs to the phone's drawer; on a wide screen the toolbar and the table headers carry it. */
  showSort?: boolean;
  /** Put the less common filters behind a "More filters" section (the wide-screen bar); the phone's sheet lists them all. */
  collapse?: boolean;
}

/**
 * Every way to narrow the product list: status chips (several can be on; Trash stands alone), and
 * selects for category, availability, featured and discounts. Each choice is written to the URL by
 * the caller — these controls hold no state of their own.
 */
export function FilterControls({
  filters,
  onChange,
  showSort = false,
  collapse = false,
}: FilterControlsProps) {
  const { data: categories } = useAdminCategories();
  const categoryChoices = useMemo<SelectOption[]>(
    () => [
      { value: ANY, label: 'Any stone type' },
      ...categoryOptions(categories ?? [], (category) => category.slug),
    ],
    [categories],
  );
  // a category in the URL (by id, or one the list does not know yet) must still show as chosen
  const categoryValue =
    filters.category === ''
      ? ANY
      : (categories?.find(
          (category) => category.slug === filters.category || category.id === filters.category,
        )?.slug ?? filters.category);
  const choices: SelectOption[] =
    categoryValue !== ANY && !categoryChoices.some((choice) => choice.value === categoryValue)
      ? [...categoryChoices, { value: categoryValue, label: categoryValue }]
      : categoryChoices;

  const toggleStatus = (status: ProductStatus): void => {
    const next = filters.statuses.includes(status)
      ? filters.statuses.filter((current) => current !== status)
      : [...filters.statuses, status];
    onChange({ statuses: next, trash: false });
  };

  const moreCount =
    (filters.category !== '' ? 1 : 0) +
    (filters.availability.length > 0 ? 1 : 0) +
    (filters.featured !== null ? 1 : 0) +
    (filters.hasDiscount !== null ? 1 : 0);

  const grid = (
    <div className="adm-filters__grid">
      <Field label="Stone type">
        {(control) => (
          <Select
            {...control}
            value={categoryValue}
            options={choices}
            onValueChange={(value) => {
              onChange({ category: value === ANY ? '' : value });
            }}
          />
        )}
      </Field>
      <Field label="Availability">
        {(control) => (
          <Select
            {...control}
            value={filters.availability[0] ?? ANY}
            options={AVAILABILITY_CHOICES}
            onValueChange={(value) => {
              onChange({ availability: value === ANY ? [] : [value as Availability] });
            }}
          />
        )}
      </Field>
      <Field label="Featured">
        {(control) => (
          <Select
            {...control}
            value={triState(filters.featured)}
            options={FEATURED_CHOICES}
            onValueChange={(value) => {
              onChange({ featured: value === ANY ? null : value === 'true' });
            }}
          />
        )}
      </Field>
      <Field label="Discount">
        {(control) => (
          <Select
            {...control}
            value={triState(filters.hasDiscount)}
            options={DISCOUNT_CHOICES}
            onValueChange={(value) => {
              onChange({ hasDiscount: value === ANY ? null : value === 'true' });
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
              options={SORT_OPTIONS}
              onValueChange={(value) => {
                onChange({ sort: value as AdminProductSort });
              }}
            />
          )}
        </Field>
      ) : null}
    </div>
  );

  return (
    <div className="adm-filters">
      <div className="adm-filters__status" role="group" aria-label="Status">
        {STATUS_CHIPS.map((status) => (
          <button
            key={status}
            type="button"
            className="adm-chip"
            aria-pressed={filters.statuses.includes(status)}
            onClick={() => {
              toggleStatus(status);
            }}
          >
            {PRODUCT_STATUS_LABELS[status]}
          </button>
        ))}
        <button
          type="button"
          className="adm-chip"
          aria-pressed={filters.trash}
          onClick={() => {
            onChange(filters.trash ? { trash: false } : { trash: true, statuses: [] });
          }}
        >
          Trash
        </button>
      </div>

      {collapse ? (
        <Disclosure
          defaultOpen={moreCount > 0}
          summary={
            <>
              More filters
              {moreCount > 0 ? (
                <span className="adm-count-badge">
                  {moreCount}
                  <span className="sr-only"> on</span>
                </span>
              ) : null}
            </>
          }
        >
          {grid}
        </Disclosure>
      ) : (
        grid
      )}
    </div>
  );
}
