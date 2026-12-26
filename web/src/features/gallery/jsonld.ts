import type { GalleryItem } from '@sbg/shared/schemas';
import { absoluteUrl } from '@/lib/config';

/** The best file to name in structured data: the widest JPEG (what crawlers read), else WebP, else AVIF. */
function bestUrl(item: GalleryItem): string | null {
  const widest = (format: string) =>
    item.sources.filter((source) => source.format === format).sort((a, b) => b.w - a.w)[0];
  return (widest('jpeg') ?? widest('webp') ?? widest('avif'))?.url ?? null;
}

/**
 * `ImageGallery` for the Gallery page. Only photos that exist are listed, each with its real caption
 * (never an invented one) and size; a gallery with no photos yet says nothing about images.
 */
export function galleryJsonLd(input: {
  name: string;
  description: string;
  path: string;
  items: readonly GalleryItem[];
  /** The caption in the language on screen, or `null` for none. */
  caption: (item: GalleryItem) => string | null;
}): Record<string, unknown> {
  const images = input.items.flatMap((item) => {
    const url = bestUrl(item);
    if (!url) return [];
    const caption = input.caption(item);
    return [
      {
        '@type': 'ImageObject',
        contentUrl: absoluteUrl(url),
        width: item.width,
        height: item.height,
        ...(caption ? { caption } : {}),
      },
    ];
  });
  return {
    '@context': 'https://schema.org',
    '@type': 'ImageGallery',
    name: input.name,
    description: input.description,
    url: absoluteUrl(input.path),
    ...(images.length > 0 ? { image: images } : {}),
  };
}
