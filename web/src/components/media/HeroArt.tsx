import { useRef } from 'react';
import type { CSSProperties, ReactElement } from 'react';
import type { SiteMediaSlot } from '@sbg/shared/constants';
import type { HeroArtImages } from '@/assets/heroes';
import { useSiteMedia } from '@/lib/site/site-media';
import { useHeroFilm } from './useHeroFilm';
import './hero-film.css';

export interface HeroArtProps {
  /** The place on the website: a Super Admin can put another picture or a film here (D-395). */
  slot: SiteMediaSlot;
  /** The built-in picture: its three sizes, or one AVIF file (the pictures of the places granite is used, 1200 × 900). */
  art: HeroArtImages | string;
  /**
   * Which part of the picture a short hero keeps, as a percentage down it (0 = the top edge, 100 = the bottom): the
   * 16:9 picture is cropped to the hero's height around this line. Default 45.
   */
  focusY?: number;
}

/**
 * The picture of a page hero, behind its words (`hero-film.css`). Three widths, AVIF with
 * a WebP fallback; it is the page's LCP, so it is in the server HTML and marked high priority. It is decoration (`alt=""`):
 * the page's title, lead and links carry all the meaning. With a film saved for the page, the picture is what shows first and
 * the film plays over it once the page has settled.
 */
export function HeroArt({ slot, art, focusY }: HeroArtProps): ReactElement {
  const own = useSiteMedia(slot);
  const stage = useRef<HTMLDivElement | null>(null);
  useHeroFilm(stage, own?.film === false ? undefined : own?.film, 'page');
  const set = (images: HeroArtImages['avif']): string =>
    `${images[640]} 640w, ${images[1280]} 1280w, ${images[1920]} 1920w`;
  const image =
    own?.image ??
    (typeof art === 'string'
      ? { avif: '', webp: '', src: art, width: 1200, height: 900 }
      : {
          avif: set(art.avif),
          webp: set(art.webp),
          src: art.webp[1280],
          width: 1920,
          height: 1080,
        });
  return (
    <div className="film__media">
      {/* the film's button goes next to the stage, above the shade */}
      <div
        ref={stage}
        className="film__stage"
        aria-hidden="true"
        {...(focusY === undefined || own?.image
          ? {}
          : { style: { '--film-y': `${String(focusY)}%` } as CSSProperties })}
      >
        <picture>
          {image.avif ? <source type="image/avif" srcSet={image.avif} sizes="100vw" /> : null}
          {image.webp ? <source type="image/webp" srcSet={image.webp} sizes="100vw" /> : null}
          <img
            className="film__poster"
            src={image.src}
            width={image.width}
            height={image.height}
            alt=""
            decoding="async"
            fetchPriority="high"
          />
        </picture>
      </div>
      <div className="film__scrim" aria-hidden="true" />
    </div>
  );
}
