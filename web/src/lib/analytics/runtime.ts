import { resolveAnalyticsConfig, type AnalyticsConfig } from './config';
import {
  isAnalyticsEvent,
  sanitizeProps,
  type AnalyticsEventMap,
  type AnalyticsEventName,
} from './events';
import { createGa4 } from './providers/ga4';
import { createPlausible } from './providers/plausible';
import type { AnalyticsProvider } from './providers/types';
import { eventUrl, pageViewUrl, referrerOrigin } from './url';

/**
 * The analytics runtime — a lazy chunk the entry only loads once the person has accepted analytics
 * (`./index.ts` decides). It owns the provider's life cycle and the page views:
 *
 *   consent accepted ──▶ provider.start() ──▶ page view of the current page ──▶ one per route change
 *   consent withdrawn ─▶ navigation hooks removed ─▶ provider.stop()   (nothing is sent after this line)
 *
 * Route changes are noticed by wrapping `history.pushState` / `replaceState` and listening for
 * `popstate` (the router lives outside the providers, so there is no hook to call). The wrappers exist
 * only while consent is granted and are removed on withdrawal.
 */

type ProviderFactory = (config: AnalyticsConfig) => AnalyticsProvider;

const defaultFactory: ProviderFactory = (config) =>
  config.provider === 'plausible' ? createPlausible(config) : createGa4(config);

let makeProvider: ProviderFactory = defaultFactory;
let provider: AnalyticsProvider | null = null;
/** The latest consent decision this runtime has been told about. */
let wanted = false;
/** True between a successful `start()` and the next withdrawal: only then may anything be sent. */
let active = false;
/** Bumped on every decision, so a slow `start()` can tell it has been overtaken. */
let ticket = 0;
let lastPageUrl: string | null = null;
let stopWatching: (() => void) | null = null;
let firstPageView = true;

function sendPageView(): void {
  if (!active || !provider) return;
  const url = pageViewUrl(window.location.href);
  if (url === null) {
    lastPageUrl = null; // a private page: coming back to a public one counts again
    return;
  }
  if (url === lastPageUrl) return; // same address (a query or hash change): not a new page view
  lastPageUrl = url;
  const referrer = firstPageView
    ? referrerOrigin(document.referrer, window.location.origin)
    : undefined;
  firstPageView = false;
  provider.pageview(url, referrer);
}

/** Notice route changes for as long as consent lasts. Returns the function that removes every hook. */
function watchNavigation(): () => void {
  const { history } = window;
  // The originals are only ever called with `history` as the receiver and put back as they were.
  // eslint-disable-next-line @typescript-eslint/unbound-method
  const originalPush = history.pushState;
  // eslint-disable-next-line @typescript-eslint/unbound-method
  const originalReplace = history.replaceState;
  let live = true;

  const wrap =
    (original: History['pushState']): History['pushState'] =>
    (...args) => {
      original.apply(history, args);
      if (live) queueMicrotask(sendPageView);
    };
  const pushed = wrap(originalPush);
  const replaced = wrap(originalReplace);
  history.pushState = pushed;
  history.replaceState = replaced;
  const onPop = (): void => {
    sendPageView();
  };
  window.addEventListener('popstate', onPop);

  return () => {
    live = false;
    window.removeEventListener('popstate', onPop);
    // Only undo our own wrapper; if someone wrapped on top of it, `live` already turned it into a pass-through.
    if (history.pushState === pushed) history.pushState = originalPush;
    if (history.replaceState === replaced) history.replaceState = originalReplace;
  };
}

function disable(): void {
  active = false;
  stopWatching?.();
  stopWatching = null;
  lastPageUrl = null;
  provider?.stop();
}

async function enable(): Promise<void> {
  const config = resolveAnalyticsConfig();
  if (!config) return;
  const mine = ticket;
  provider ??= makeProvider(config);
  const started = provider;
  try {
    await started.start();
  } catch {
    // the vendor could not be reached (a blocked script, offline): stay off, nothing was sent
    if (mine === ticket) active = false;
    return;
  }
  if (mine !== ticket) return; // a newer decision overtook this one and handles the outcome itself
  if (!wanted) {
    started.stop();
    return;
  }
  active = true;
  firstPageView = true;
  stopWatching?.();
  stopWatching = watchNavigation();
  sendPageView();
}

/** The consent decision changed: `true` = Accept, `false` = rejected, reset or never given. */
export function setConsent(allowed: boolean): void {
  ticket += 1;
  wanted = allowed;
  if (allowed) void enable();
  else disable();
}

/** Report one custom event. A no-op unless consent is active; unknown names and free-form values never pass. */
export function trackEvent<N extends AnalyticsEventName>(
  name: N,
  props?: AnalyticsEventMap[N],
): void {
  if (!active || !provider || !isAnalyticsEvent(name)) return;
  const url = eventUrl(window.location.href);
  if (url === null) return;
  provider.event(name, url, sanitizeProps(props));
}

/** Whether anything is currently being sent (tests and the privacy page's "status" use it). */
export const isAnalyticsActive = (): boolean => active;

/** Test seam: swap the provider factory (a fake vendor) and forget all state. */
export function resetAnalyticsRuntimeForTests(factory: ProviderFactory = defaultFactory): void {
  stopWatching?.();
  stopWatching = null;
  provider = null;
  wanted = false;
  active = false;
  ticket += 1;
  lastPageUrl = null;
  firstPageView = true;
  makeProvider = factory;
}
