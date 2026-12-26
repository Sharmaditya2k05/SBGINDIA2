import { LIMITS } from '@sbg/shared/constants';

/** `332416` → `"325 KB"` · `1_700_000` → `"1.6 MB"` (binary units, one decimal from MB up). */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${String(bytes)} B`;
  if (bytes < 1024 * 1024) return `${String(Math.round(bytes / 1024))} KB`;
  const megabytes = bytes / (1024 * 1024);
  const rounded = megabytes >= 100 ? Math.round(megabytes) : Math.round(megabytes * 10) / 10;
  return `${String(rounded)} MB`; // whole numbers stay whole: 10 MB, 1.6 MB
}

export const UPLOAD_MAX_LABEL = formatBytes(LIMITS.upload.imageMaxBytes);

const EXTENSION_TYPES: Readonly<Record<string, string>> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  avif: 'image/avif',
};

export interface FileLike {
  name: string;
  type: string;
  size: number;
}

/**
 * The checks a browser can make before sending a file: type and size (the server checks the real
 * content and the pixel count again). `null` = fine, otherwise a sentence for the person.
 */
export function checkImageFile(file: FileLike): string | null {
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  // some systems leave `type` empty for AVIF/WebP — fall back to the extension
  const type = file.type !== '' ? file.type.toLowerCase() : (EXTENSION_TYPES[extension] ?? '');
  const allowed: readonly string[] = LIMITS.upload.imageMimeTypes;
  if (!allowed.includes(type)) {
    if (
      extension === 'heic' ||
      extension === 'heif' ||
      type === 'image/heic' ||
      type === 'image/heif'
    ) {
      return `“${file.name}” is an iPhone (HEIC) photo, and the website cannot use it. Please save it as a JPEG photo.`;
    }
    return `“${file.name}” is not a JPEG, PNG, WebP or AVIF image.`;
  }
  if (file.size === 0) return `“${file.name}” is empty.`;
  if (file.size > LIMITS.upload.imageMaxBytes) {
    return `“${file.name}” is too big (${formatBytes(file.size)}). The most we can take is ${UPLOAD_MAX_LABEL}.`;
  }
  return null;
}

/** `.jpg,.jpeg,…` plus mime types, for `<input type="file" accept>`. */
export const IMAGE_ACCEPT = [
  ...LIMITS.upload.imageMimeTypes,
  ...Object.keys(EXTENSION_TYPES).map((extension) => `.${extension}`),
].join(',');
