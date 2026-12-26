import useEmblaCarousel from 'embla-carousel-react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import type { KeyboardEvent } from 'react';
import type { ImageDto } from '@sbg/shared/schemas';
import { Picture } from '@/components/media/Picture';
import { Button } from '@/components/ui/Button';
import { useReturnFocus } from '@/lib/hooks/useReturnFocus';
import { interpolate } from '@/lib/i18n';
import { useScrollLock } from '@/motion/scroll';
import type { ProductCopy } from './content';
import { useSelectedIndex } from './use-selected-index';

export interface LightboxProps {
  images: readonly ImageDto[];
  name: string;
  startIndex: number;
  onClose: () => void;
  copy: ProductCopy['gallery'];
  /**
   * The photo that was pressed. Focus goes back to whichever control had it when the viewer opened;
   * this is where it goes when none did (a mouse click does not focus a button in every browser).
   */
  returnFocus?: (() => HTMLElement | null) | undefined;
}

/**
 * Full-screen viewer: the photo as large as the screen allows, ←/→ and swipe between photos, Esc
 * (or the button) closes. Radix Dialog underneath, so focus is trapped; it is given back to the
 * photo that opened the viewer by `useReturnFocus` (there is no `Dialog.Trigger` in this lazily
 * loaded chunk for Radix to return it to). Its own chunk (Radix Dialog and its scroll lock are the
 * heavy part): the gallery fetches it when a photo is pressed, or a moment earlier when the pointer
 * or a finger is on one (`preloadLightbox`).
 */
export default function Lightbox({
  images,
  name,
  startIndex,
  onClose,
  copy,
  returnFocus,
}: LightboxProps) {
  const [viewportRef, embla] = useEmblaCarousel({ startIndex, align: 'center' });
  const index = useSelectedIndex(embla);
  const focus = useReturnFocus(returnFocus);
  useScrollLock(true);

  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      embla?.scrollPrev();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      embla?.scrollNext();
    }
  };

  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="lightbox-overlay" />
        <Dialog.Content
          className="lightbox on-dark"
          aria-describedby={undefined}
          data-lenis-prevent=""
          onKeyDown={onKeyDown}
          onOpenAutoFocus={focus.onOpenAutoFocus}
          onCloseAutoFocus={focus.onCloseAutoFocus}
        >
          <Dialog.Title className="sr-only">{interpolate(copy.lightbox, { name })}</Dialog.Title>
          <div className="lightbox__viewport" ref={viewportRef}>
            <div className="lightbox__track">
              {images.map((image) => (
                <div key={image.id} className="lightbox__slide">
                  <Picture
                    image={image}
                    sizes="100vw"
                    className="lightbox__picture"
                    imgClassName="lightbox__img"
                  />
                </div>
              ))}
            </div>
          </div>
          <div className="lightbox__bar">
            <p className="lightbox__counter" aria-live="polite">
              {interpolate(copy.counter, { index: index + 1, count: images.length })}
            </p>
            <Dialog.Close asChild>
              <Button variant="icon" aria-label={copy.close}>
                <X size={22} aria-hidden="true" />
              </Button>
            </Dialog.Close>
          </div>
          {images.length > 1 ? (
            <>
              <Button
                variant="icon"
                size="lg"
                className="lightbox__nav lightbox__nav--prev"
                aria-label={copy.previous}
                disabled={index === 0}
                onClick={() => embla?.scrollPrev()}
              >
                <ChevronLeft size={26} aria-hidden="true" />
              </Button>
              <Button
                variant="icon"
                size="lg"
                className="lightbox__nav lightbox__nav--next"
                aria-label={copy.next}
                disabled={index === images.length - 1}
                onClick={() => embla?.scrollNext()}
              >
                <ChevronRight size={26} aria-hidden="true" />
              </Button>
            </>
          ) : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
