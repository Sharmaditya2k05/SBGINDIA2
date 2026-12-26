import type { AnalyticsConfig } from '../config';
import { GA4_SCRIPT_HOST } from '../hosts';
import type { AnalyticsProvider } from './types';

type Ga4Config = Extract<AnalyticsConfig, { provider: 'ga4' }>;

type GtagWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
} & Record<string, unknown>;

export interface Ga4Deps {
  doc?: Document;
  win?: Window;
}

/** 13 months — the longest a first-party analytics cookie should live (CNIL guidance). */
const COOKIE_LIFETIME_SECONDS = 34_128_000;

/** Every cookie `gtag.js` can write (`_ga`, `_ga_<id>`, `_gid`, `_gat…`, `_gac_…`). */
const GA_COOKIE = /^(?:_ga(?:_[A-Z0-9]+)?|_gid|_gat(?:_[\w-]+)?|_gac_[\w-]+)$/;

/** Candidate cookie domains for a host: the host itself and each parent below the public suffix. */
function cookieDomains(hostname: string): (string | undefined)[] {
  const parts = hostname.split('.');
  const domains: (string | undefined)[] = [undefined, hostname];
  for (let index = 1; index < parts.length - 1; index += 1) {
    domains.push(`.${parts.slice(index).join('.')}`);
  }
  return domains;
}

/** Expire every Google Analytics cookie this site could have received (host-only and parent-domain). */
export function removeGaCookies(doc: Document, hostname: string): void {
  const names = doc.cookie
    .split(';')
    .map((part) => part.split('=')[0]?.trim() ?? '')
    .filter((name) => GA_COOKIE.test(name));
  for (const name of names) {
    for (const domain of cookieDomains(hostname)) {
      doc.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${
        domain ? `; domain=${domain}` : ''
      }`;
    }
  }
}

/**
 * Google Analytics 4 through `gtag.js`, loaded only after consent.
 *
 *  · Consent Mode: everything advertising-related is `denied` from the first command; analytics storage
 *    is `granted` only because the person accepted. Google signals and ad personalisation are off.
 *  · No automatic page view: the runtime sends one per route change with the query string and hash
 *    already stripped (`page_location`).
 *  · Withdrawing consent sets Google's documented `ga-disable-<ID>` switch (gtag.js checks it on every
 *    hit), denies analytics storage and deletes the `_ga*` cookies. A script that has run cannot be
 *    unloaded — which is why it is never loaded before consent.
 */
export function createGa4(config: Ga4Config, deps: Ga4Deps = {}): AnalyticsProvider {
  const doc = deps.doc ?? document;
  const win = (deps.win ?? window) as GtagWindow;
  const disableKey = `ga-disable-${config.measurementId}`;
  let configured = false;
  let script: Promise<void> | undefined;

  const gtag = (...args: unknown[]): void => {
    win.gtag?.(...args);
  };

  const setup = (): void => {
    if (configured) return;
    configured = true;
    win.dataLayer ??= [];
    const layer = win.dataLayer;
    // gtag.js only understands the `Arguments` object in the data layer, not an array — Google's own
    // snippet is `function gtag(){dataLayer.push(arguments)}`.
    win.gtag = function gtagCommand() {
      // eslint-disable-next-line prefer-rest-params -- gtag.js requires the Arguments object
      layer.push(arguments);
    };
    gtag('consent', 'default', {
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: 'granted',
    });
    gtag('js', new Date());
    gtag('config', config.measurementId, {
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_expires: COOKIE_LIFETIME_SECONDS,
      cookie_flags: win.location.protocol === 'https:' ? 'SameSite=Lax;Secure' : 'SameSite=Lax',
    });
  };

  const load = (): Promise<void> => {
    script ??= new Promise<void>((resolve, reject) => {
      const element = doc.createElement('script');
      element.async = true;
      element.referrerPolicy = 'no-referrer';
      element.src = `${GA4_SCRIPT_HOST}/gtag/js?id=${encodeURIComponent(config.measurementId)}`;
      element.addEventListener('load', () => {
        resolve();
      });
      element.addEventListener('error', () => {
        script = undefined; // an ad blocker, or offline: a later Accept may try again
        element.remove();
        reject(new Error('gtag.js could not be loaded'));
      });
      doc.head.append(element);
    });
    return script;
  };

  return {
    name: 'ga4',
    start: () => {
      win[disableKey] = false;
      setup();
      gtag('consent', 'update', { analytics_storage: 'granted' });
      return load();
    },
    pageview: (url, referrer) => {
      gtag('event', 'page_view', {
        page_location: url,
        ...(referrer ? { page_referrer: referrer } : {}),
      });
    },
    event: (name, url, props) => {
      gtag('event', name, { page_location: url, ...props });
    },
    stop: () => {
      win[disableKey] = true;
      gtag('consent', 'update', { analytics_storage: 'denied' });
      removeGaCookies(doc, win.location.hostname);
    },
  };
}
