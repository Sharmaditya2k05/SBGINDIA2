import { CornerDownRight, MoreHorizontal, Package, Pencil, Plus, Trash2 } from 'lucide-react';
import type { AdminCategory } from '@sbg/shared/schemas';
import { AppLink } from '@/components/ui/AppLink';
import { Button } from '@/components/ui/Button';
import { Menu, MenuItem, MenuSeparator } from '@/components/ui/Menu';
import { StatusPill } from '@/components/ui/StatusPill';
import { Table } from '@/components/ui/Table';
import { categoryRows } from '@/lib/admin/taxonomy/category-tree';
import type { CategoryRow } from '@/lib/admin/taxonomy/category-tree';
import { useFormatters } from '@/lib/i18n';
import { MoveButtons } from './ui/MoveButtons';
import { Thumb } from './ui/Thumb';
import './taxonomy.css';

export interface CategoryTableProps {
  categories: readonly AdminCategory[];
  /** A move is on its way to the server: the move buttons wait. */
  moving: boolean;
  onMove: (category: AdminCategory, direction: 'up' | 'down') => void;
  onEdit: (category: AdminCategory) => void;
  onAddChild: (parent: AdminCategory) => void;
  onDelete: (category: AdminCategory) => void;
}

function Counts({ category }: { category: AdminCategory }) {
  const { formatNumber } = useFormatters();
  const { published, total } = category.productCount;
  return (
    <>
      <span>{formatNumber(published)}</span>
      <span className="tax-muted"> published</span>
      {total > published ? (
        <span className="tax-sub">{formatNumber(total - published)} not published</span>
      ) : null}
    </>
  );
}

function Row({
  row,
  moving,
  onMove,
  onEdit,
  onAddChild,
  onDelete,
}: Omit<CategoryTableProps, 'categories'> & { row: CategoryRow }) {
  const { category } = row;
  return (
    <tr data-depth={row.depth} data-hidden={!category.isActive || undefined}>
      <td className="tax-ctable__move">
        <div className="tax-ctable__order">
          <span className="tax-ctable__pos" aria-hidden="true">
            {row.index + 1}
          </span>
          <MoveButtons
            label={category.name}
            canMoveUp={row.index > 0}
            canMoveDown={row.index < row.siblings - 1}
            busy={moving}
            onMove={(direction) => {
              onMove(category, direction);
            }}
          />
        </div>
      </td>
      <th scope="row" className="tax-ctable__name">
        <div className="tax-cname" data-depth={row.depth}>
          {row.depth === 1 ? (
            <CornerDownRight className="tax-cname__branch" size={16} aria-hidden="true" />
          ) : null}
          <Thumb
            url={category.image?.thumbUrl}
            color={category.image?.dominantColor}
            size={row.depth === 1 ? 36 : 48}
          />
          <div className="tax-cname__text">
            <span className="tax-cname__title">
              {category.name}
              {row.parent ? <span className="sr-only"> (inside {row.parent.name})</span> : null}
            </span>
            {category.description ? (
              <span className="tax-sub tax-clamp" title={category.description}>
                {category.description}
              </span>
            ) : null}
            <span className="tax-sub tax-mono">/{category.slug}</span>
          </div>
        </div>
      </th>
      <td className="tax-ctable__products">
        <Counts category={category} />
      </td>
      <td>
        <StatusPill tone={category.isActive ? 'success' : 'neutral'}>
          {category.isActive ? 'Visible' : 'Hidden'}
        </StatusPill>
      </td>
      <td className="tax-ctable__actions">
        <div className="tax-row-actions">
          <Button
            variant="glass"
            size="sm"
            aria-label={`Edit ${category.name}`}
            onClick={() => {
              onEdit(category);
            }}
          >
            <Pencil size={16} aria-hidden="true" />
            Edit
          </Button>
          <Menu
            trigger={
              <Button variant="icon" size="sm" aria-label={`More actions for ${category.name}`}>
                <MoreHorizontal size={20} aria-hidden="true" />
              </Button>
            }
          >
            {row.depth === 0 ? (
              <MenuItem
                onSelect={() => {
                  onAddChild(category);
                }}
              >
                <Plus size={16} aria-hidden="true" />
                Add a stone type inside this one
              </MenuItem>
            ) : null}
            <MenuItem asChild>
              <AppLink to={{ pathname: '/admin/products', search: `?category=${category.slug}` }}>
                <Package size={16} aria-hidden="true" />
                View products
              </AppLink>
            </MenuItem>
            <MenuSeparator />
            <MenuItem
              tone="danger"
              onSelect={() => {
                onDelete(category);
              }}
            >
              <Trash2 size={16} aria-hidden="true" />
              Delete…
            </MenuItem>
          </Menu>
        </div>
      </td>
    </tr>
  );
}

/**
 * Categories as a tree: every top-level category followed by its sub-categories, each level in the
 * order the shop shows it. The arrows move a category among its siblings.
 */
export function CategoryTable({ categories, ...handlers }: CategoryTableProps) {
  const rows = categoryRows(categories);
  return (
    <Table label="Categories" className="tax-ctable">
      <thead>
        <tr>
          <th scope="col" className="tax-ctable__move">
            Order
          </th>
          <th scope="col">Category</th>
          <th scope="col">Products</th>
          <th scope="col">In the shop</th>
          <th scope="col" className="tax-ctable__actions">
            <span className="sr-only">Actions</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <Row key={row.category.id} row={row} {...handlers} />
        ))}
      </tbody>
    </Table>
  );
}

/** Placeholder rows while the list loads — the same shape as the real ones, so nothing jumps. */
export function CategoryTableSkeleton() {
  return (
    <Table label="Categories, loading" className="tax-ctable" aria-busy="true">
      <tbody>
        {Array.from({ length: 5 }, (_, index) => (
          <tr key={index} className="tax-ctable__skeleton">
            <td className="tax-ctable__move" />
            <td>
              <span className="tax-cname">
                <span className="skeleton-line tax-skeleton-thumb" />
                <span className="skeleton-line skeleton-line--title tax-skeleton-w-lg" />
              </span>
            </td>
            <td>
              <span className="skeleton-line tax-skeleton-w-md" />
            </td>
            <td>
              <span className="skeleton-line tax-skeleton-w-sm" />
            </td>
            <td />
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
