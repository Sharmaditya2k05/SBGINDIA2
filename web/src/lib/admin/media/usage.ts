import { useQuery } from '@tanstack/react-query';
import type { AdminProductListRow } from '@sbg/shared/schemas';
import { fetchAdminProduct } from '@/lib/admin/products/api';
import { apiRequest } from '@/lib/api/client';

/**
 * Which products use an image. The API only counts them (`usage.products`) — there is no endpoint
 * that lists them — so this looks: it walks the product list (trash included, because a trashed
 * product still holds its images) and opens each product until it has found as many as the count
 * says. It is only ever run on request, from the media drawer.
 */

export interface AssetUser {
  id: string;
  name: string;
  sku: string;
  /** In the trash — it cannot be edited until restored. */
  deleted: boolean;
}

export interface AssetUsageResult {
  users: AssetUser[];
  /** Products inspected. */
  scanned: number;
  /** False when the scan stopped at the safety limit before it found them all. */
  complete: boolean;
}

/** Never open more products than this for one lookup (a few seconds on a normal catalogue). */
export const USAGE_SCAN_LIMIT = 400;
const LIST_PAGE = 60;
const PARALLEL = 5;

export async function findProductsUsingAsset(
  assetId: string,
  expected: number,
  signal?: AbortSignal,
): Promise<AssetUsageResult> {
  const rows: AdminProductListRow[] = [];
  let cursor: string | undefined;
  do {
    const { data, meta } = await apiRequest<AdminProductListRow[]>('/admin/products', {
      query: { deleted: 'include', limit: LIST_PAGE, cursor },
      signal,
    });
    rows.push(...data);
    cursor = meta?.nextCursor ?? undefined;
  } while (cursor !== undefined && rows.length < USAGE_SCAN_LIMIT);

  const candidates = rows.slice(0, USAGE_SCAN_LIMIT);
  const users: AssetUser[] = [];
  let scanned = 0;
  let next = 0;
  const worker = async (): Promise<void> => {
    for (;;) {
      if (users.length >= expected || signal?.aborted) return;
      const row = candidates[next];
      next += 1;
      if (row === undefined) return;
      const detail = await fetchAdminProduct(row.id, signal);
      scanned += 1;
      if (detail.images.some((image) => image.assetId === assetId)) {
        users.push({
          id: row.id,
          name: row.name,
          sku: row.sku,
          deleted: row.deletedAt !== null,
        });
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(PARALLEL, candidates.length) }, worker));
  return {
    users,
    scanned,
    complete: users.length >= expected || (cursor === undefined && next >= candidates.length),
  };
}

/** Starts the lookup when `enabled` turns on (a button press), and keeps the answer for a minute. */
export function useAssetUsage(assetId: string, expected: number, enabled: boolean) {
  return useQuery({
    queryKey: ['admin', 'media-usage', assetId, expected] as const,
    queryFn: ({ signal }) => findProductsUsingAsset(assetId, expected, signal),
    enabled: enabled && expected > 0,
    staleTime: 60_000,
    retry: false,
  });
}
