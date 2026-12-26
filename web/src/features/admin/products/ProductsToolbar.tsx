import { SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import type { AdminProductSort } from '@sbg/shared/schemas';
import { Button } from '@/components/ui/Button';
import { Drawer } from '@/components/ui/Drawer';
import { Field } from '@/components/ui/Field';
import { Select } from '@/components/ui/Select';
import { activeFilterCount, isFiltered } from '@/lib/admin/products/list-state';
import type { ProductListFilters } from '@/lib/admin/products/list-state';
import { FilterControls } from './FilterControls';
import { SORT_OPTIONS } from './filter-options';
import { ProductSearch } from './ProductSearch';
import type { UpdateMode } from './use-list-filters';

export interface ProductsToolbarProps {
  filters: ProductListFilters;
  onChange: (patch: Partial<ProductListFilters>, mode?: UpdateMode) => void;
  onClear: () => void;
  /** Rows matching the filters (drawer's "Show N products"). */
  total: number | undefined;
}

/**
 * Search, sort and filters. On a wide screen everything is in the bar; on a phone the search and a
 * *Filters* button (with a count of what is on) are in the bar and the choices open in a bottom sheet.
 */
export function ProductsToolbar({ filters, onChange, onClear, total }: ProductsToolbarProps) {
  const [sheet, setSheet] = useState(false);
  const count = activeFilterCount(filters);

  return (
    <div className="adm-toolbar">
      <div className="adm-toolbar__row">
        <ProductSearch
          value={filters.q}
          onCommit={(q) => {
            onChange({ q }, 'replace');
          }}
        />
        <div className="adm-toolbar__sort">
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
        </div>
        <Button
          variant="glass"
          className="adm-toolbar__filters-button"
          onClick={() => {
            setSheet(true);
          }}
        >
          <SlidersHorizontal size={18} aria-hidden="true" />
          Filters
          {count > 0 ? (
            <span className="adm-count-badge">
              {count}
              <span className="sr-only"> active</span>
            </span>
          ) : null}
        </Button>
      </div>

      <div className="adm-toolbar__inline">
        <FilterControls filters={filters} onChange={onChange} collapse />
        {isFiltered(filters) ? (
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
            <Button variant="glass" disabled={!isFiltered(filters)} onClick={onClear}>
              Clear all
            </Button>
            <Button
              onClick={() => {
                setSheet(false);
              }}
            >
              {total === undefined
                ? 'Show stones'
                : `Show ${String(total)} ${total === 1 ? 'stone' : 'stones'}`}
            </Button>
          </>
        }
      >
        <FilterControls filters={filters} onChange={onChange} showSort />
      </Drawer>
    </div>
  );
}
