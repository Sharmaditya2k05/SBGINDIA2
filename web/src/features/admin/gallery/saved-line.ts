import type { GalleryCompression } from '@sbg/shared/schemas';
import { formatBytes } from '@/lib/admin/media/format';

/**
 * What the compression did, in one plain line: "Saved 62 % — now 1.8 MB (was 4.8 MB)". When the picture was
 * already small and nothing was saved it just says how big it is.
 */
export function savedLine(compression: GalleryCompression): string {
  const { originalBytes, storedBytes, savedPercent } = compression;
  if (savedPercent > 0) {
    return `Saved ${String(savedPercent)} % — now ${formatBytes(storedBytes)} (was ${formatBytes(originalBytes)})`;
  }
  return `Size: ${formatBytes(storedBytes)}`;
}
