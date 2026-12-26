import { useEffect } from 'react';
import type { RefObject } from 'react';
import type { SiteFilm } from '@sbg/shared/schemas';
import { afterQuiet } from '@/lib/hydration-gate';
import { filmMode, useQualityStore } from '@/lib/quality';

/** The film is an enhancement over its own first frame: it starts once the page has been quiet for this long. */
const FILM_START_DELAY_MS = 1200;

/**
 * Plays a film over the picture of a hero (`stage`), in its own chunk and only after the page has settled. `film`: the files
 * to play, `'original'` = the website's own (home page), `undefined` = none. It waits for the Play button with reduced
 * motion, Save-Data or a slow connection (D-335).
 */
export function useHeroFilm(
  stageRef: RefObject<HTMLElement | null>,
  film: SiteFilm | 'original' | undefined,
  look: 'home' | 'page',
): void {
  // the film starts once the device has been measured (before that the tier is a guess)
  const detected = useQualityStore((state) => state.detected);
  // the files as one word: a fresh copy of the same settings must not start the film again
  const files = film === undefined || film === 'original' ? film : JSON.stringify(film);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || !detected || files === undefined) return undefined;
    const manual = filmMode() === 'manual';
    let disposed = false;
    let stopFilm: (() => void) | undefined;
    void afterQuiet(FILM_START_DELAY_MS)
      .then(() => (disposed ? null : import('@/features/home/hero/film')))
      .then((module) => {
        if (!module || disposed) return;
        stopFilm = module.startHeroFilm(stage, {
          manual,
          look,
          files: files === 'original' ? undefined : (JSON.parse(files) as SiteFilm),
        });
      });
    return () => {
      disposed = true;
      stopFilm?.();
    };
  }, [detected, files, look, stageRef]);
}
