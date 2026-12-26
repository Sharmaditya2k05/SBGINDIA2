/** "Black Markino, Imperial Red +1" — the first two names, then how many more there are. */
export function productSummary(names: readonly string[], count: number): string {
  if (count === 0) return '';
  const shown = names.slice(0, 2);
  const more = count - shown.length;
  return `${shown.join(', ')}${more > 0 ? ` +${String(more)}` : ''}`;
}

/** `70` → `70 B`, `332416` → `325 KB`, `5242880` → `5 MB` (binary units, like a file manager). */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '';
  if (bytes < 1024) return `${String(bytes)} B`;
  const units = ['KB', 'MB', 'GB'] as const;
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const rounded = value >= 10 ? Math.round(value) : Math.round(value * 10) / 10;
  return `${String(rounded)} ${units[unit] ?? 'GB'}`;
}

/** `image/png` → `PNG image`, `application/pdf` → `PDF document`; anything else as sent. */
export function mimeLabel(mimeType: string): string {
  switch (mimeType) {
    case 'image/png':
      return 'PNG image';
    case 'image/jpeg':
      return 'JPEG image';
    case 'image/webp':
      return 'WebP image';
    case 'application/pdf':
      return 'PDF document';
    default:
      return mimeType;
  }
}
