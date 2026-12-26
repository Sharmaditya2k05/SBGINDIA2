import { scrollStore } from './store';
import type { ScrollStore } from './store';

/**
 * Scroll the page to its top — the back-to-top arrow (D-356).
 *
 * Why not `window.scrollTo({ top: 0, behavior: 'smooth' })`: the browser's own smooth scroll is cancelled
 * by anything else that moves the window, and on the long pages something usually does. Lenis (the wheel
 * smoothing of desktop visitors) keeps gliding for about a second after the last wheel event and writes
 * its own position every frame, so an arrow pressed in that second did nothing — the page carried on to
 * where the glide was going (measured: 0 of 10 clicks reached the top within 400 ms of a wheel flick).
 * This helper moves the window itself, frame by frame, with absolute positions (so a shifted layout
 * cannot send it astray), first telling the smooth scroller to stand still, and always ends on an exact `0`.
 *
 *   · 500 to 700 ms (longer for a longer page), ease-out;
 *   · instant for `prefers-reduced-motion` and for a page that is already (almost) at the top;
 *   · a touch, key or click on the page stops it and keeps the position; wheel events are swallowed for the
 *     half second it takes — a trackpad's momentum events after the flick that scrolled down would otherwise
 *     restart Lenis's glide against it;
 *   · a second call replaces the first.
 */

/** The part of `window` the helper uses (a fake in the tests). */
export interface ScrollWindow {
  readonly scrollY: number;
  scrollTo: (options: ScrollToOptions) => void;
  requestAnimationFrame: (callback: (time: number) => void) => number;
  cancelAnimationFrame: (id: number) => void;
  addEventListener: (
    type: string,
    listener: (event: Event) => void,
    options?: AddEventListenerOptions,
  ) => void;
  removeEventListener: (
    type: string,
    listener: (event: Event) => void,
    options?: EventListenerOptions,
  ) => void;
  matchMedia?: ((query: string) => { matches: boolean }) | undefined;
}

export interface ScrollToTopOptions {
  /** Default: the real window. */
  win?: ScrollWindow;
  /** Default: the app's scroll store (its smooth scroller is told to stand still). */
  store?: Pick<ScrollStore, 'settle'>;
  /** Default: the visitor's `prefers-reduced-motion`. */
  reducedMotion?: boolean;
  /** Called once when the page is at the top (not when the visitor stopped it). */
  onDone?: () => void;
}

const MIN_MS = 500;
const MAX_MS = 700;
/** How far below the top counts as "at the top": a jump is as good as an animation. */
const NEAR_PX = 4;
/** What the visitor does when they want to steer: it stops the animation and leaves the page where it is. */
const INTERRUPTS = ['touchstart', 'keydown', 'pointerdown', 'mousedown'] as const;

/** How long the animation lasts for a page `distance` px below the top. */
export function durationFor(distance: number): number {
  return Math.min(MAX_MS, Math.max(MIN_MS, 300 + distance * 0.04));
}

/** Ease-out cubic: fast start, a soft landing. `t` and the result are in 0…1. */
export function easeOut(t: number): number {
  const inverse = 1 - Math.min(1, Math.max(0, t));
  return 1 - inverse * inverse * inverse;
}

let cancelRunning: (() => void) | null = null;

/** Start (or restart) the scroll to the top. Returns a function that stops it. */
export function scrollToTop(options: ScrollToTopOptions = {}): () => void {
  const win: ScrollWindow | undefined =
    options.win ?? (typeof window === 'undefined' ? undefined : window);
  cancelRunning?.();
  cancelRunning = null;
  if (!win) return () => undefined;

  const store = options.store ?? scrollStore;
  const reduced =
    options.reducedMotion ?? win.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
  const jump = (): void => {
    win.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  };

  const from = Math.max(0, win.scrollY);
  // the smooth scroller drops its glide and takes the window's real position as its own
  store.settle();

  if (reduced || from <= NEAR_PX) {
    jump();
    options.onDone?.();
    return () => undefined;
  }

  const duration = durationFor(from);
  let frame = 0;
  let started: number | null = null;
  let stopped = false;

  const interrupt = (): void => {
    stop();
  };
  const swallow = (event: Event): void => {
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  const stop = (): void => {
    if (stopped) return;
    stopped = true;
    if (frame !== 0) win.cancelAnimationFrame(frame);
    frame = 0;
    for (const type of INTERRUPTS) win.removeEventListener(type, interrupt, { capture: true });
    win.removeEventListener('wheel', swallow, { capture: true });
    if (cancelRunning === stop) cancelRunning = null;
  };

  const step = (time: number): void => {
    frame = 0;
    if (stopped) return;
    started ??= time;
    const progress = Math.min(1, (time - started) / duration);
    const top = from * (1 - easeOut(progress));

    // less than half a pixel left counts as arrived: the window cannot show it, and "at the top" must mean "done"
    if (progress < 1 && top >= 0.5) {
      win.scrollTo({ top, left: 0, behavior: 'instant' });
      frame = win.requestAnimationFrame(step);
      return;
    }

    // the end: land exactly (nothing above the top can shift the page afterwards: scroll anchoring does not act at 0)
    jump();
    stop();
    options.onDone?.();
  };

  for (const type of INTERRUPTS) {
    win.addEventListener(type, interrupt, { capture: true, passive: true });
  }
  win.addEventListener('wheel', swallow, { capture: true, passive: false });
  cancelRunning = stop;
  frame = win.requestAnimationFrame(step);
  return stop;
}
