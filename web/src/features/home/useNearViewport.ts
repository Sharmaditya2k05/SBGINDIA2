import { useCallback, useState } from 'react';

/**
 * Has the element come close to the screen yet? `false` on the server and on the first client render (so
 * the pre-rendered markup and the hydrating render agree), `true` — for good — once it is within `rootMargin`
 * of the viewport. Where there is no `IntersectionObserver` it fails open (`true`) rather than hiding content.
 *
 * It exists for images that SVG draws through a `<pattern>`: an `<image>` inside one is fetched by the browser as
 * soon as the markup is parsed — `loading="lazy"` does not exist for it — however far down the page it is. The
 * home page's visualizer teaser alone cost 320 kB (two photographs of the first stone) before anyone had
 * scrolled; with this the `<image>` is only rendered when the teaser is about to be seen.
 *
 *   const [ref, near] = useNearViewport();
 *   <svg ref={ref}>{near ? <image href={photo} /> : null}</svg>
 */
export function useNearViewport<T extends Element>(
  rootMargin = '1500px 0px',
): [ref: (element: T | null) => void | (() => void), near: boolean] {
  const [near, setNear] = useState(false);

  const ref = useCallback(
    (element: T | null): void | (() => void) => {
      if (element === null) return undefined;
      if (typeof IntersectionObserver === 'undefined') {
        // fail open: an old browser gets the photograph rather than a bare tone
        const timer = window.setTimeout(() => {
          setNear(true);
        }, 0);
        return () => {
          window.clearTimeout(timer);
        };
      }
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            setNear(true);
            observer.disconnect();
          }
        },
        { rootMargin },
      );
      observer.observe(element);
      return () => {
        observer.disconnect();
      };
    },
    [rootMargin],
  );

  return [ref, near];
}
