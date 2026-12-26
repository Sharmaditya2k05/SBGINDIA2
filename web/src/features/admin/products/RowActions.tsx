import { ExternalLink, MoreHorizontal, Pencil, Undo2 } from 'lucide-react';
import { allowedProductActions } from '@sbg/shared/schemas';
import type { AdminProductListRow } from '@sbg/shared/schemas';
import { AppLink } from '@/components/ui/AppLink';
import { Button } from '@/components/ui/Button';
import { Menu, MenuItem, MenuSeparator } from '@/components/ui/Menu';
import type { ProductCommand } from './use-product-commands';

export interface RowActionsProps {
  row: AdminProductListRow;
  disabled: boolean;
  onCommand: (command: ProductCommand, row: AdminProductListRow) => void;
}

/**
 * What can be done to one product, from one place. In the trash the only thing is *Restore* — shown
 * as a button, because that is the whole point of looking there. Elsewhere a menu: open the editor,
 * view it on the site (published only), duplicate, publish / unpublish, archive / restore, delete.
 */
export function RowActions({ row, disabled, onCommand }: RowActionsProps) {
  const deleted = row.deletedAt !== null;
  if (deleted) {
    return (
      <Button
        variant="glass"
        size="sm"
        disabled={disabled}
        aria-label={`Restore ${row.name}`}
        onClick={() => {
          onCommand('restore', row);
        }}
      >
        <Undo2 size={16} aria-hidden="true" />
        Restore
      </Button>
    );
  }
  const allowed = new Set(
    allowedProductActions({ status: row.status, deleted, isFeatured: row.isFeatured }),
  );
  const command = (name: ProductCommand) => () => {
    onCommand(name, row);
  };
  return (
    <Menu
      trigger={
        <Button variant="icon" size="sm" disabled={disabled} aria-label={`Actions for ${row.name}`}>
          <MoreHorizontal size={20} aria-hidden="true" />
        </Button>
      }
    >
      <MenuItem asChild>
        <AppLink to={`/admin/products/${row.id}`}>
          <Pencil size={16} aria-hidden="true" />
          Edit
        </AppLink>
      </MenuItem>
      {row.status === 'PUBLISHED' ? (
        <MenuItem asChild>
          <a href={`/shop/${row.slug}`} target="_blank" rel="noopener noreferrer">
            <ExternalLink size={16} aria-hidden="true" />
            View on site
          </a>
        </MenuItem>
      ) : null}
      {allowed.has('duplicate') ? (
        <MenuItem onSelect={command('duplicate')}>Duplicate</MenuItem>
      ) : null}
      <MenuSeparator />
      {allowed.has('publish') ? <MenuItem onSelect={command('publish')}>Publish</MenuItem> : null}
      {allowed.has('unpublish') ? (
        <MenuItem onSelect={command('unpublish')}>Unpublish</MenuItem>
      ) : null}
      {allowed.has('archive') ? <MenuItem onSelect={command('archive')}>Archive</MenuItem> : null}
      {allowed.has('restore') ? <MenuItem onSelect={command('restore')}>Restore</MenuItem> : null}
      <MenuSeparator />
      <MenuItem tone="danger" onSelect={command('delete')}>
        Move to trash
      </MenuItem>
    </Menu>
  );
}
