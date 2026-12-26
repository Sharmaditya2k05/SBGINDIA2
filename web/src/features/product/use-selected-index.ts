import type { UseEmblaCarouselType } from 'embla-carousel-react';
import { useEffect, useState } from 'react';

/** The index an Embla carousel is showing, kept in React state (shared by the gallery and its full-screen viewer). */
export function useSelectedIndex(embla: UseEmblaCarouselType[1]): number {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (!embla) return undefined;
    const onSelect = (): void => {
      setIndex(embla.selectedScrollSnap());
    };
    embla.on('select', onSelect);
    embla.on('reInit', onSelect);
    return () => {
      embla.off('select', onSelect);
      embla.off('reInit', onSelect);
    };
  }, [embla]);
  return index;
}
