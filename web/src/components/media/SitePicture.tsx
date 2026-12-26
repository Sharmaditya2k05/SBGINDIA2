import type { ReactElement } from 'react';
import type { SiteMediaSlot } from '@sbg/shared/constants';
import { useSiteMedia } from '@/lib/site/site-media';

export interface SitePictureProps {
  /** The place on the website; a Super Admin can put another picture here (D-395). */
  slot: SiteMediaSlot;
  /** The built-in picture (AVIF) and its size, shown until then. */
  src: string;
  width: number;
  height: number;
  /** What the built-in picture shows. `''` = decoration. */
  alt: string;
  sizes: string;
  className?: string;
  /** The first picture of the page: loaded at once. Every other one waits until it is near. */
  priority?: boolean;
}

/** A section picture: the built-in one, or the one saved for this place. The caller's CSS sets the frame and the crop. */
export function SitePicture({
  slot,
  src,
  width,
  height,
  alt,
  sizes,
  className,
  priority = false,
}: SitePictureProps): ReactElement {
  const own = useSiteMedia(slot);
  const image = own?.image;
  const words = own?.alt ?? alt;
  const common = {
    className,
    decoding: 'async',
    ...(priority ? { fetchPriority: 'high' as const } : { loading: 'lazy' as const }),
  } as const;
  if (!image) return <img {...common} alt={words} src={src} width={width} height={height} />;
  return (
    <picture>
      {image.avif ? <source type="image/avif" srcSet={image.avif} sizes={sizes} /> : null}
      {image.webp ? <source type="image/webp" srcSet={image.webp} sizes={sizes} /> : null}
      <img {...common} alt={words} src={image.src} width={image.width} height={image.height} />
    </picture>
  );
}
