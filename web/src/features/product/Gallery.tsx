import useEmblaCarousel from 'embla-carousel-react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { lazy, Suspense, useRef, useState } from 'react';
import type { ImageDto } from '@sbg/shared/schemas';
import { Picture } from '@/components/media/Picture';
import { Button } from '@/components/ui/Button';
import { useHydrated } from '@/lib/hooks/useHydrated';
import { interpolate } from '@/lib/i18n';
import { useQuality } from '@/lib/quality';
import type { ProductCopy } from './content';
import { useSelectedIndex } from './use-selected-index';

// The full-screen viewer (Radix Dialog, its scroll lock, a second carousel) is a chunk of its own: most visitors
// never press a photo. It is fetched when one is pressed — or as soon as a pointer or a finger is on one.
const loadLightbox = () => import('./Lightbox');
const Lightbox = lazy(loadLightbox);
const preloadLightbox = (): void => {
  void loadLightbox();
};

export interface GalleryProps {
  images: readonly ImageDto[];
  /** Product name, for accessible labels. */
  name: string;
  copy: ProductCopy['gallery'];
}

/**
 * The product's photographs: a large, swipeable main image (the page's shared-element target — it
 * carries the `product-image` transition name), arrows, a counter, a thumbnail strip, and a
 * full-screen viewer opened by pressing the photo.
 */
export function Gallery({ images, name, copy }: GalleryProps) {
  const tier = useQuality();
  const [viewportRef, embla] = useEmblaCarousel({
    align: 'start',
    duration: tier === 'minimal' ? 0 : 28,
  });
  const index = useSelectedIndex(embla);
  const [lightbox, setLightbox] = useState<number | null>(null);
  // the photo that opened the viewer: focus goes back to it when the viewer closes
  const opener = useRef<HTMLElement | null>(null);
  // until the page is alive the photographs after the first are left out of rendering (see pdp.css)
  const live = useHydrated();

  if (images.length === 0) return null;

  return (
    <div
      className="gallery"
      role="group"
      aria-label={interpolate(copy.label, { name })}
      data-live={live || undefined}
    >
      <div className="gallery__stage">
        <div
          ref={viewportRef}
          className="gallery__viewport"
          data-vt-product-image=""
          style={{ viewTransitionName: 'product-image' }}
        >
          <div className="gallery__track">
            {images.map((image, i) => (
              <div key={image.id} className="gallery__slide">
                <button
                  type="button"
                  className="gallery__zoom"
                  aria-label={interpolate(copy.zoom, { index: i + 1 })}
                  onPointerEnter={preloadLightbox}
                  onFocus={preloadLightbox}
                  onClick={(event) => {
                    opener.current = event.currentTarget;
                    setLightbox(i);
                  }}
                >
                  <Picture
                    image={image}
                    sizes="(min-width: 1024px) 52vw, 100vw"
                    priority={i === 0}
                    className="gallery__picture"
                    imgClassName="gallery__img"
                  />
                </button>
              </div>
            ))}
          </div>
        </div>
        {images.length > 1 ? (
          <>
            <Button
              variant="icon"
              className="gallery__nav gallery__nav--prev on-dark"
              aria-label={copy.previous}
              disabled={index === 0}
              onClick={() => embla?.scrollPrev()}
            >
              <ChevronLeft size={22} aria-hidden="true" />
            </Button>
            <Button
              variant="icon"
              className="gallery__nav gallery__nav--next on-dark"
              aria-label={copy.next}
              disabled={index === images.length - 1}
              onClick={() => embla?.scrollNext()}
            >
              <ChevronRight size={22} aria-hidden="true" />
            </Button>
            <p className="gallery__counter on-dark" aria-hidden="true">
              {index + 1} / {images.length}
            </p>
          </>
        ) : null}
      </div>

      {images.length > 1 ? (
        <ul className="gallery__thumbs">
          {images.map((image, i) => (
            <li key={image.id}>
              <button
                type="button"
                className="gallery__thumb"
                aria-label={interpolate(copy.thumbnail, { index: i + 1, count: images.length })}
                aria-current={i === index}
                onClick={() => embla?.scrollTo(i)}
              >
                <Picture
                  image={image}
                  sizes="96px"
                  alt=""
                  className="gallery__thumb-picture"
                  deferred={!live}
                />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {lightbox !== null ? (
        <Suspense fallback={null}>
          <Lightbox
            images={images}
            name={name}
            startIndex={lightbox}
            copy={copy}
            returnFocus={() => opener.current}
            onClose={() => {
              setLightbox(null);
            }}
          />
        </Suspense>
      ) : null}
    </div>
  );
}
