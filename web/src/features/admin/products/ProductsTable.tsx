import { Star } from 'lucide-react';
import type { AdminProductListRow, AdminProductSort } from '@sbg/shared/schemas';
import { UNIT_SUFFIX } from '@sbg/shared/pricing';
import { AppLink } from '@/components/ui/AppLink';
import { Checkbox } from '@/components/ui/Checkbox';
import { StatusPill } from '@/components/ui/StatusPill';
import { SortableHeader, Table } from '@/components/ui/Table';
import { RelativeTime } from '@/features/admin/dashboard/RelativeTime';
import { useFormatters } from '@/lib/i18n';
import {
  AVAILABILITY_LABELS,
  AVAILABILITY_TONE,
  PRODUCT_STATUS_LABELS,
  PRODUCT_STATUS_TONE,
} from '@/lib/status';
import { ProductThumb } from './ProductThumb';
import { RowActions } from './RowActions';
import type { ProductCommand } from './use-product-commands';

function PriceCell({ row }: { row: AdminProductListRow }) {
  const { formatMoney } = useFormatters();
  if (row.priceUnit === 'ON_REQUEST' || row.finalMinor === null) {
    return <span className="adm-muted adm-nowrap">On request</span>;
  }
  const suffix = UNIT_SUFFIX[row.priceUnit];
  const discounted = row.basePriceMinor !== null && row.basePriceMinor > row.finalMinor;
  return (
    <span className="adm-price">
      <span className="adm-price__line">
        <span className="adm-price__final">{formatMoney(row.finalMinor)}</span>
        {suffix ? <span className="adm-muted"> {suffix}</span> : null}
      </span>
      {discounted && row.basePriceMinor !== null ? (
        <del className="adm-price__was">
          <span className="sr-only">Original price </span>
          {formatMoney(row.basePriceMinor)}
        </del>
      ) : null}
    </span>
  );
}

export interface ProductsTableProps {
  rows: readonly AdminProductListRow[];
  selected: ReadonlySet<string>;
  onToggle: (id: string) => void;
  onToggleAll: () => void;
  sort: AdminProductSort;
  onSort: (sort: AdminProductSort) => void;
  /** A command is running: the row menus wait. */
  busy: boolean;
  onCommand: (command: ProductCommand, row: AdminProductListRow) => void;
}

/**
 * The product list: a dense, keyboard-friendly table. The cover thumbnail, name and SKU, category,
 * status, availability, price (with the discount struck through), featured star and last change —
 * every column that has a sort in the API is sortable from its header. Phones scroll it sideways
 * inside its own region (the page never overflows).
 */
export function ProductsTable({
  rows,
  selected,
  onToggle,
  onToggleAll,
  sort,
  onSort,
  busy,
  onCommand,
}: ProductsTableProps) {
  const { formatNumber } = useFormatters();
  const selectedCount = rows.filter((row) => selected.has(row.id)).length;
  const allSelected = rows.length > 0 && selectedCount === rows.length;

  return (
    <Table label="Products" className="adm-ptable">
      <thead>
        <tr>
          <th scope="col" className="adm-ptable__select">
            <Checkbox
              className="adm-check"
              aria-label="Select all products on this page"
              checked={allSelected ? true : selectedCount > 0 ? 'indeterminate' : false}
              onCheckedChange={onToggleAll}
            />
          </th>
          <th scope="col">
            <span className="sr-only">Image</span>
          </th>
          <SortableHeader
            direction={sort === 'name' ? 'asc' : undefined}
            onSort={() => {
              onSort(sort === 'name' ? 'updated' : 'name');
            }}
          >
            Stone
          </SortableHeader>
          <th scope="col" className="adm-ptable__type">
            Stone type
          </th>
          <th scope="col">Status</th>
          <SortableHeader
            direction={sort === 'stock' ? 'asc' : undefined}
            onSort={() => {
              onSort(sort === 'stock' ? 'updated' : 'stock');
            }}
          >
            In stock?
          </SortableHeader>
          <SortableHeader
            className="table__num"
            direction={sort === 'price_asc' ? 'asc' : sort === 'price_desc' ? 'desc' : undefined}
            onSort={() => {
              onSort(
                sort === 'price_asc'
                  ? 'price_desc'
                  : sort === 'price_desc'
                    ? 'updated'
                    : 'price_asc',
              );
            }}
          >
            Price
          </SortableHeader>
          <th scope="col" className="adm-ptable__star">
            <span className="sr-only">Featured</span>
          </th>
          <SortableHeader
            className="adm-ptable__updated"
            direction={sort === 'updated' ? 'desc' : undefined}
            onSort={() => {
              onSort('updated');
            }}
          >
            Updated
          </SortableHeader>
          <th scope="col" className="adm-ptable__actions">
            <span className="sr-only">Change, hide or delete</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => {
          const deleted = row.deletedAt !== null;
          return (
            <tr key={row.id} data-selected={selected.has(row.id) || undefined}>
              <td className="adm-ptable__select">
                <Checkbox
                  className="adm-check"
                  aria-label={`Select ${row.name}`}
                  checked={selected.has(row.id)}
                  onCheckedChange={() => {
                    onToggle(row.id);
                  }}
                />
              </td>
              <td className="adm-ptable__thumb">
                <ProductThumb thumb={row.coverThumb} />
              </td>
              <th scope="row" className="adm-ptable__name">
                <AppLink to={`/admin/products/${row.id}`} className="adm-pname">
                  {row.name}
                </AppLink>
                <span className="adm-sku">{row.sku}</span>
              </th>
              <td className="adm-ptable__type">{row.category.name}</td>
              <td>
                {deleted ? (
                  <StatusPill tone="danger">In trash</StatusPill>
                ) : (
                  <StatusPill tone={PRODUCT_STATUS_TONE[row.status]}>
                    {PRODUCT_STATUS_LABELS[row.status]}
                  </StatusPill>
                )}
              </td>
              <td>
                <StatusPill tone={AVAILABILITY_TONE[row.availability]}>
                  {AVAILABILITY_LABELS[row.availability]}
                </StatusPill>
                {row.stockQty !== null ? (
                  <span className="adm-stock">Stock {formatNumber(row.stockQty)}</span>
                ) : null}
              </td>
              <td className="table__num">
                <PriceCell row={row} />
              </td>
              <td className="adm-ptable__star">
                {row.isFeatured ? (
                  <>
                    <Star className="adm-star" size={18} aria-hidden="true" />
                    <span className="sr-only">Featured</span>
                  </>
                ) : (
                  <span className="sr-only">Not featured</span>
                )}
              </td>
              <td className="adm-ptable__updated" data-label="Updated:">
                <RelativeTime value={row.updatedAt} className="adm-muted adm-nowrap" />
              </td>
              <td className="adm-ptable__actions">
                <RowActions row={row} disabled={busy} onCommand={onCommand} />
              </td>
            </tr>
          );
        })}
      </tbody>
    </Table>
  );
}

/** Placeholder rows while the first page loads — the same shape as the real ones, so nothing jumps. */
export function ProductsTableSkeleton() {
  return (
    <Table label="Products, loading" className="adm-ptable" aria-busy="true">
      <tbody>
        {Array.from({ length: 8 }, (_, index) => (
          <tr key={index} className="adm-ptable__skeleton">
            <td className="adm-ptable__select" />
            <td className="adm-ptable__thumb">
              <span className="skeleton-line adm-thumb" />
            </td>
            <td>
              <span className="skeleton-line skeleton-line--title adm-skel-w-lg" />
            </td>
            <td>
              <span className="skeleton-line adm-skel-w-md" />
            </td>
            <td>
              <span className="skeleton-line adm-skel-w-sm" />
            </td>
            <td>
              <span className="skeleton-line adm-skel-w-md" />
            </td>
            <td>
              <span className="skeleton-line adm-skel-w-sm" />
            </td>
            <td />
            <td>
              <span className="skeleton-line adm-skel-w-sm" />
            </td>
            <td />
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
