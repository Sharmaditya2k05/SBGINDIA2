import type { AnalyticsConfig } from '../config';
import type { AnalyticsProvider } from './types';

type PlausibleConfig = Extract<AnalyticsConfig, { provider: 'plausible' }>;

export interface PlausibleDeps {
  /** `fetch` — injectable for tests. */
  send?: typeof fetch;
}

/**
 * Plausible Analytics, driven through its documented Events API (`POST <host>/api/event`) with `fetch`.
 *
 * Why not Plausible's script: it is a third-party program running with the page's privileges, it needs a
 * `script-src` entry, and it would have to be taught to strip the query string. The Events API needs
 * none of that — the request carries the cleaned URL we built, `credentials: 'omit'` means no cookie
 * ever travels with it, and nothing is written to cookies, local or session storage. (Plausible
 * derives a daily anonymous visitor id on its server from the request itself; it sets no cookie.)
 *
 * `stop()` flips one flag: from that instant nothing is sent. There is nothing to remove afterwards.
 */
export function createPlausible(
  config: PlausibleConfig,
  deps: PlausibleDeps = {},
): AnalyticsProvider {
  let active = false;
  const endpoint = `${config.host}/api/event`;

  const post = (payload: Record<string, unknown>): void => {
    if (!active) return;
    try {
      const send = deps.send ?? globalThis.fetch.bind(globalThis);
      // Plausible's own script posts `text/plain` — a CORS-safelisted type, so no preflight request.
      send(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({ domain: config.domain, ...payload }),
        keepalive: true,
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
      }).catch(() => undefined);
    } catch {
      /* analytics must never be able to break the page */
    }
  };

  return {
    name: 'plausible',
    start: () => {
      active = true;
      return Promise.resolve();
    },
    pageview: (url, referrer) => {
      post({ name: 'pageview', url, ...(referrer ? { referrer } : {}) });
    },
    event: (name, url, props) => {
      post({
        name,
        url,
        // Plausible custom properties are strings.
        ...(props
          ? { props: Object.fromEntries(Object.entries(props).map(([k, v]) => [k, String(v)])) }
          : {}),
      });
    },
    stop: () => {
      active = false;
    },
  };
}
