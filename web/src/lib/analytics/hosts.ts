/**
 * The third-party hosts the site's optional integrations talk to — the ONE place the response-header /
 * Content-Security-Policy generator (`scripts/headers.ts`) reads them from: analytics, error
 * monitoring and Cloudflare Turnstile.
 *
 * Pure data and string handling on purpose: no imports, no `import.meta`, no DOM. A Node script can
 * import this file directly (`../apps/web/src/lib/analytics/hosts`), and the browser code reads the
 * very same table, so the policy and the code can never drift apart.
 *
 * Nothing here is loaded or contacted until the person accepts analytics (error reports are the one
 * exception, see `lib/monitoring`, and so is Google Tag Manager, D-357: its container script is part of every
 * page of a build with `VITE_GTM_ID`, and is told "denied" by Consent Mode until the person accepts). A host is
 * therefore added to the CSP only when its integration is switched on in the build (`VITE_ANALYTICS_PROVIDER`,
 * `VITE_SENTRY_DSN`, `VITE_TURNSTILE_SITE_KEY`, `VITE_GTM_ID`) — `thirdPartyCspSources` does that in one call.
 */

export const ANALYTICS_PROVIDERS = ['plausible', 'ga4'] as const;
export type AnalyticsProviderName = (typeof ANALYTICS_PROVIDERS)[number];

/** Plausible's cloud. A self-hosted or proxied instance is set with `VITE_ANALYTICS_HOST`. */
export const PLAUSIBLE_DEFAULT_HOST = 'https://plausible.io';

/** `gtag.js` is the only script the site ever loads from an analytics vendor (Google Analytics 4 only). */
export const GA4_SCRIPT_HOST = 'https://www.googletagmanager.com';

/** Cloudflare Turnstile (D-180): script, challenge frame and verification calls. */
export const TURNSTILE_HOST = 'https://challenges.cloudflare.com';

/** Google Tag Manager (D-357): the container script (`gtm.js`), the Google tags it loads and the `<noscript>` frame. */
export const GTM_HOST = 'https://www.googletagmanager.com';

/** A Google Tag Manager container ID, e.g. `GTM-K947KBZG`. */
const GTM_ID = /^GTM-[A-Z0-9]{4,12}$/;
export const isGtmId = (value: string | undefined | null): boolean =>
  value !== undefined && value !== null && GTM_ID.test(value);

/** A site domain such as `www.example.com` (what Plausible calls the "domain" of a site). */
const DOMAIN = /^(?=.{4,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;
/** A GA4 measurement ID, e.g. `G-ABCDE12345`. */
const MEASUREMENT_ID = /^G-[A-Z0-9]{6,14}$/;

export const isPlausibleDomain = (value: string | undefined): value is string =>
  value !== undefined && DOMAIN.test(value);
export const isGa4MeasurementId = (value: string | undefined): value is string =>
  value !== undefined && MEASUREMENT_ID.test(value);

/** What one integration adds to each CSP directive. */
export interface CspSources {
  readonly scriptSrc: readonly string[];
  readonly connectSrc: readonly string[];
  readonly imgSrc: readonly string[];
  readonly frameSrc: readonly string[];
}

const NOTHING: CspSources = { scriptSrc: [], connectSrc: [], imgSrc: [], frameSrc: [] };

/**
 * `https://host[:port]` of an absolute `https:` URL, or `null` for anything else (plain `http:`,
 * credentials in the URL, a bare word, an empty value). Only HTTPS origins ever reach a policy.
 */
export function httpsOrigin(value: string | undefined | null): string | null {
  const text = value?.trim();
  if (!text) return null;
  try {
    const url = new URL(text);
    if (url.protocol !== 'https:' || url.username !== '' || url.password !== '') return null;
    return url.origin;
  } catch {
    return null;
  }
}

/**
 * CSP additions for the analytics provider selected at build time. Pass `id` (`VITE_ANALYTICS_ID`) to
 * get exactly what the runtime will do: a provider whose id is missing or malformed stays off and adds
 * nothing.
 *
 *  · `plausible` is driven through its Events API with `fetch` — **no third-party script is loaded**,
 *    so only `connect-src` grows (the cloud host, or `VITE_ANALYTICS_HOST` when self-hosted).
 *  · `ga4` loads `gtag.js` (`script-src`), which sends hits to Google's collection endpoints
 *    (`connect-src`, with an image fallback in `img-src`) — the hosts Google documents for CSP.
 *  · empty / unknown ⇒ analytics is off and the policy gains nothing.
 */
export function analyticsCspSources(
  provider: string | undefined,
  host?: string,
  id?: string,
): CspSources {
  const given = id?.trim();
  switch (provider?.trim().toLowerCase()) {
    case 'plausible': {
      const custom = host?.trim() ? httpsOrigin(host) : PLAUSIBLE_DEFAULT_HOST;
      if (custom === null || (given !== undefined && !isPlausibleDomain(given))) return NOTHING;
      return { ...NOTHING, connectSrc: [custom] };
    }
    case 'ga4':
      if (given !== undefined && !isGa4MeasurementId(given)) return NOTHING;
      return {
        scriptSrc: [GA4_SCRIPT_HOST],
        connectSrc: [
          'https://*.google-analytics.com',
          'https://*.analytics.google.com',
          'https://*.googletagmanager.com',
        ],
        imgSrc: ['https://*.google-analytics.com', 'https://*.googletagmanager.com'],
        frameSrc: [],
      };
    default:
      return NOTHING;
  }
}

/** Where a Sentry-compatible DSN (`https://<key>@<host>/<project>`) sends events: its host origin. */
export function sentryIngestOrigin(dsn: string | undefined | null): string | null {
  const parsed = parseSentryDsn(dsn);
  return parsed ? parsed.origin : null;
}

export interface SentryDsn {
  /** `https://o123.ingest.sentry.io` */
  origin: string;
  publicKey: string;
  projectId: string;
  /** Path before `/api/<project>/…` for self-hosted installations under a sub-path (usually empty). */
  pathPrefix: string;
}

/** Strict DSN parser: `https` only, a public key, a numeric project id. Anything else is "not configured". */
export function parseSentryDsn(dsn: string | undefined | null): SentryDsn | null {
  const text = dsn?.trim();
  if (!text) return null;
  try {
    const url = new URL(text);
    if (url.protocol !== 'https:' || url.username === '') return null;
    const segments = url.pathname.split('/').filter(Boolean);
    const projectId = segments.pop();
    if (!projectId || !/^\d{1,12}$/.test(projectId)) return null;
    const pathPrefix = segments.length > 0 ? `/${segments.join('/')}` : '';
    return {
      origin: url.origin,
      publicKey: decodeURIComponent(url.username),
      projectId,
      pathPrefix,
    };
  } catch {
    return null;
  }
}

/** CSP additions for optional error reporting to a Sentry-compatible service (`connect-src` only). */
export function errorReportingCspSources(dsn: string | undefined | null): CspSources {
  const origin = sentryIngestOrigin(dsn);
  return origin ? { ...NOTHING, connectSrc: [origin] } : NOTHING;
}

/** Cloudflare Turnstile is on whenever the build has a site key (D-180). */
export function turnstileCspSources(siteKey: string | undefined | null): CspSources {
  return siteKey?.trim()
    ? {
        scriptSrc: [TURNSTILE_HOST],
        connectSrc: [TURNSTILE_HOST],
        imgSrc: [],
        frameSrc: [TURNSTILE_HOST],
      }
    : NOTHING;
}

/**
 * CSP additions for Google Tag Manager (`VITE_GTM_ID`, D-357); nothing for an empty or malformed ID (the build
 * writes no snippet then either — `apps/web/src/lib/gtm`). Beside the container script this lists the endpoints
 * Google's own tags (GA4, the Google tag) use: collection requests (`connect-src`, with an image fallback in
 * `img-src`) and the `<noscript>` frame (`frame-src`). The two inline scripts of the snippet are NOT here: they
 * are allowed by their SHA-256 hash, which `scripts/headers.ts` computes from the text the build writes. Tags added
 * inside the container may need more hosts — `CSP_SCRIPT_SRC`, `CSP_CONNECT_SRC`, `CSP_IMG_SRC`, `CSP_FRAME_SRC`.
 */
export function gtmCspSources(id: string | undefined | null): CspSources {
  if (!isGtmId(id?.trim())) return NOTHING;
  const collect = [
    'https://www.google-analytics.com',
    'https://*.google-analytics.com',
    // GA4 also posts to the bare host, which a `*.` source does not cover (found by `pnpm check:csp`, group `gtm`)
    'https://analytics.google.com',
    'https://*.analytics.google.com',
    'https://stats.g.doubleclick.net',
    'https://*.googletagmanager.com',
  ];
  return {
    scriptSrc: [GTM_HOST],
    connectSrc: [GTM_HOST, ...collect],
    imgSrc: [GTM_HOST, ...collect],
    frameSrc: [GTM_HOST],
  };
}

/** The build-time variables that decide which third parties exist (names as in docs/ENVIRONMENT.md). */
export interface ThirdPartyEnv {
  VITE_GTM_ID?: string | undefined;
  VITE_ANALYTICS_PROVIDER?: string | undefined;
  VITE_ANALYTICS_ID?: string | undefined;
  VITE_ANALYTICS_HOST?: string | undefined;
  VITE_SENTRY_DSN?: string | undefined;
  VITE_TURNSTILE_SITE_KEY?: string | undefined;
}

const unique = (lists: readonly (readonly string[])[]): string[] => [...new Set(lists.flat())];

/**
 * Everything the optional third parties add to the CSP, merged and de-duplicated, for one build's
 * variables: analytics (only when the provider and its id are valid), the error-monitoring host, and
 * Turnstile. The first-party error beacon (`POST /api/v1/client-errors`) is same-origin and needs
 * nothing beyond `connect-src 'self'`.
 */
export function thirdPartyCspSources(env: ThirdPartyEnv): CspSources {
  const parts = [
    analyticsCspSources(
      env.VITE_ANALYTICS_PROVIDER,
      env.VITE_ANALYTICS_HOST,
      env.VITE_ANALYTICS_ID ?? '',
    ),
    errorReportingCspSources(env.VITE_SENTRY_DSN),
    turnstileCspSources(env.VITE_TURNSTILE_SITE_KEY),
    gtmCspSources(env.VITE_GTM_ID),
  ];
  return {
    scriptSrc: unique(parts.map((part) => part.scriptSrc)),
    connectSrc: unique(parts.map((part) => part.connectSrc)),
    imgSrc: unique(parts.map((part) => part.imgSrc)),
    frameSrc: unique(parts.map((part) => part.frameSrc)),
  };
}
