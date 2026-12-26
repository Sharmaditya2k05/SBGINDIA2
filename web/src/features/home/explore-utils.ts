import type { ImageDto } from '@sbg/shared/schemas';

const HEX = /^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/i;

/** A colour from data, only if it really is a hex colour — never paste an unchecked string into CSS. */
export function safeHex(value: string | null | undefined): string | undefined {
  return value && HEX.test(value) ? value : undefined;
}

/**
 * One file URL for places that cannot use `srcset` (an SVG `<image>`): WebP when there is one (every
 * browser reads it), else JPEG, else AVIF — at the width closest to `target`, preferring the larger.
 */
export function singleImageUrl(image: ImageDto, target: number): string | undefined {
  for (const format of ['webp', 'jpeg', 'avif'] as const) {
    let best: ImageDto['sources'][number] | undefined;
    for (const source of image.sources) {
      if (source.format !== format) continue;
      if (
        !best ||
        Math.abs(source.w - target) < Math.abs(best.w - target) ||
        (Math.abs(source.w - target) === Math.abs(best.w - target) && source.w > best.w)
      ) {
        best = source;
      }
    }
    if (best) return best.url;
  }
  return undefined;
}

/** `?scene=&product=` for the visualizer link: only what is known, and no scene for the kitchen (its default). */
export function visualizerTarget(
  slug: string | undefined,
  scene?: string,
): { pathname: string; search?: string } {
  const query = new URLSearchParams();
  if (scene && scene !== 'kitchen') query.set('scene', scene);
  if (slug) query.set('product', slug);
  const search = query.toString();
  return search ? { pathname: '/visualizer', search: `?${search}` } : { pathname: '/visualizer' };
}
