import portraitFilm from '@/assets/videos/process-portrait.mp4';
import smallFilm from '@/assets/videos/process-small.mp4';
import largeFilm from '@/assets/videos/process.mp4';
import type { SiteFilm } from '@sbg/shared/schemas';

/**
 * The film of the home hero (D-324, D-329, D-331): the film of the stone's journey from the quarry, full screen behind the
 * headline (the animated WebGL slab it used to play behind is gone). A silent ten-second loop laid over the hero's
 * poster, which is the film's own first frame.
 *
 * Three files, one per kind of screen (`chooseFile`; made by scripts/clean-film.ts). Its own chunk, started by the hero
 * once the page has been quiet, on every device (D-335); with reduced motion, Save-Data or a slow connection it only
 * waits for the Play button (`manual`) and downloads nothing before: no code of it is in the entry. The elements are made by hand, so React never renders or
 * hydrates them. The other page heroes use it too, for a film a Super Admin uploaded (D-395). It plays while the hero is on screen, pauses otherwise, and a visible button stops it (WCAG 2.2.2).
 */

/** The button's names (this chunk is not part of the i18n tables that the entry carries). */
const LABELS = {
  pause: 'Pause the background video',
  play: 'Play the background video',
  watch: 'Play video',
} as const;

const PAUSE =
  '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true" focusable="false"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
const PLAY =
  '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true" focusable="false"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z"/></svg>';

/**
 * The file for this screen: a tall one (540 × 960, the middle of the picture) on a portrait screen, a small landscape
 * one (640 × 360, about a sixth of the large file's bytes) on a narrow window, the large one (1280 × 720) otherwise.
 */
function chooseFile(files: SiteFilm, fullScreen: boolean): string {
  if (fullScreen && window.matchMedia('(orientation: portrait)').matches) return files.portrait;
  return window.innerWidth < 900 ? files.small : files.large;
}

const ORIGINAL: SiteFilm = { large: largeFilm, small: smallFilm, portrait: portraitFilm };

/** The class names of the two kinds of hero: the full-screen one of the home page and the page heroes (hero-film.css). */
const LOOKS = {
  home: { root: '.hero', video: 'hero__film', toggle: 'hero__film-toggle' },
  page: { root: '.film__media', video: 'film__video', toggle: 'film__toggle' },
} as const;

export interface HeroFilmOptions {
  manual?: boolean;
  /** The files to play; the website's own film without it. */
  files?: SiteFilm | undefined;
  look?: keyof typeof LOOKS;
}

/**
 * Add the film to the hero (`stage` is its `.hero__media`); returns what removes it again. With `manual` the film does not
 * start by itself and downloads nothing: the Play button starts it (reduced motion, Save-Data, slow connection).
 */
export function startHeroFilm(stage: HTMLElement, options: HeroFilmOptions = {}): () => void {
  const manual = options.manual === true;
  const look = LOOKS[options.look ?? 'home'];
  const hero = stage.closest<HTMLElement>(look.root);
  const stageBox = stage.parentElement;
  if (!hero || !stageBox) return () => undefined;
  const labels = LABELS;

  const video = document.createElement('video');
  video.className = look.video;
  video.src = chooseFile(options.files ?? ORIGINAL, look === LOOKS.home);
  video.muted = true; // the attribute alone is not always honoured before the first play()
  video.loop = true;
  video.playsInline = true;
  video.preload = manual ? 'none' : 'auto';
  video.disablePictureInPicture = true;
  video.tabIndex = -1;
  video.setAttribute('aria-hidden', 'true');
  stage.prepend(video);

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = look.toggle;
  toggle.setAttribute('aria-label', manual ? labels.play : labels.pause);
  // waiting for the visitor (reduced motion, Save-Data): a pill that says "Play video", so nobody has to guess
  toggle.classList.toggle(`${look.toggle}--word`, manual);
  toggle.innerHTML = manual ? `${PLAY}<span>${labels.watch}</span>` : PAUSE;
  stageBox.appendChild(toggle);

  let userPaused = manual;
  let onScreen = true;

  const sync = (): void => {
    if (onScreen && !userPaused && !document.hidden) {
      video.play().catch(() => {
        // autoplay refused (a low-power mode): the poster stays and the button offers "play"
        userPaused = true;
        label();
      });
    } else {
      video.pause();
    }
  };
  const label = (): void => {
    toggle.setAttribute('aria-label', userPaused ? labels.play : labels.pause);
    toggle.classList.remove(`${look.toggle}--word`);
    toggle.innerHTML = userPaused ? PLAY : PAUSE;
  };

  const onPlaying = (): void => {
    hero.dataset['film'] = 'playing';
  };
  video.addEventListener('playing', onPlaying);

  toggle.addEventListener('click', () => {
    userPaused = !userPaused;
    label();
    sync();
  });

  const visibility = new IntersectionObserver(([entry]) => {
    onScreen = entry?.isIntersecting ?? true;
    sync();
  });
  visibility.observe(stage);
  document.addEventListener('visibilitychange', sync);
  sync();

  return () => {
    document.removeEventListener('visibilitychange', sync);
    visibility.disconnect();
    video.removeEventListener('playing', onPlaying);
    video.pause();
    video.remove();
    toggle.remove();
    delete hero.dataset['film'];
  };
}
