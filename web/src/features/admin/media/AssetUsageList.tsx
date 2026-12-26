import { AppLink } from '@/components/ui/AppLink';
import { Button } from '@/components/ui/Button';
import { List } from '@/components/ui/List';
import { Spinner } from '@/components/ui/Spinner';
import { StatusPill } from '@/components/ui/StatusPill';
import { useAssetUsage } from '@/lib/admin/media/usage';
import { errorText } from '@/lib/admin/products/errors';

export interface AssetUsageListProps {
  assetId: string;
  /** How many products the library says use the image (the lookup stops once it has found them all). */
  expected: number;
  /** The lookup runs only when asked for. */
  enabled: boolean;
}

/**
 * The products that use an image, as links to their editors. The API only counts them, so this runs
 * a lookup through the catalogue (see `findProductsUsingAsset`) — on request, with a spinner, a
 * retry, and an honest note when it had to stop before it could check every product.
 */
export function AssetUsageList({ assetId, expected, enabled }: AssetUsageListProps) {
  const query = useAssetUsage(assetId, expected, enabled);
  if (!enabled || expected === 0) return null;
  if (query.isPending) {
    return (
      <p role="status" className="adm-usage__note">
        <Spinner size={16} /> Looking through the products…
      </p>
    );
  }
  if (query.isError) {
    return (
      <div role="alert" className="adm-usage__note">
        <p>Could not look up the products. {errorText(query.error, '')}</p>
        <Button
          variant="glass"
          size="sm"
          onClick={() => {
            void query.refetch();
          }}
        >
          Try again
        </Button>
      </div>
    );
  }
  const { users, complete, scanned } = query.data;
  return (
    <>
      <List className="adm-usage__list">
        {users.map((user) => (
          <li key={user.id}>
            <AppLink to={`/admin/products/${user.id}`} className="adm-link">
              {user.name}
            </AppLink>{' '}
            <span className="adm-sku">{user.sku}</span>
            {user.deleted ? <StatusPill tone="danger">In trash</StatusPill> : null}
          </li>
        ))}
      </List>
      {!complete ? (
        <p className="adm-usage__note">
          Checked {scanned} products and found {users.length} of {expected}. The rest are further
          down the catalogue.
        </p>
      ) : null}
    </>
  );
}
