/**
 * What the service worker caches, how, and — above all — what it never touches (docs/ARCHITECTURE.md §5.5; the
 * privacy notice promises "public pages, images and product data, never account or staff pages").
 *
 * The rules are written as plain data and as small MATCHER FUNCTIONS because Workbox's `generateSW` copies a
 * matcher's source text into `sw.js` (`fn.toString()`): a matcher must therefore be self-contained — only its
 * own parameter and literals, no module-level constant, no import. `cache-rules.test.ts` proves that (it
 * rebuilds every matcher from its source text in an empty scope) and drives each rule with the addresses of the
 * whole site. Pure, no imports: the Vite config loads this file by relative path.
 *
 * An ALLOW-LIST, not a deny-list. A request is handled only if one of the five rules below matches it; everything
 * else — every `POST`/`PUT`/`PATCH`/`DELETE` (rules match `GET` only), `/api/v1/auth`, `/me`, `/admin`,
 * `/super`, `/enquiries`, the error and CSP report beacons, the account, sign-in and
 * back-office pages — has no rule, so the browser goes straight to the network as if there were no service
 * worker. Cached content is never personal: public pages are the same static HTML for everyone (the signed-in
 * state is drawn by the client), the catalogue API is public, `/media` is content-addressed.
 */

/** The matching context Workbox passes to a route's `urlPattern` function. */
export interface RouteMatchContext {
  readonly url: URL;
  readonly request: { readonly mode: string };
  readonly sameOrigin: boolean;
}

export type RouteMatcher = (context: RouteMatchContext) => boolean;

// ── Matchers (each one self-contained — see the header) ─────────────────────────────────────────

/**
 * The public catalogue, the Gallery's photo list and the public site settings (GET). Not search-as-you-type and not any request that carries
 * free text (`q`): what a visitor typed must not be kept in the browser's cache storage after they clear their history.
 */
export const matchPublicApi: RouteMatcher = ({ url, sameOrigin }) =>
  sameOrigin &&
  (/^\/api\/v1\/catalog\/./.test(url.pathname) ||
    url.pathname === '/api/v1/gallery' ||
    url.pathname === '/api/v1/site/settings/public') &&
  url.pathname !== '/api/v1/catalog/suggest' &&
  !url.searchParams.has('q');

/** Catalogue images and uploads (`/media/<yyyy>/<mm>/<id>/<width>.<format>`, content-addressed). */
export const matchMedia: RouteMatcher = ({ url, sameOrigin }) =>
  // not the films (D-395): a browser asks for them in parts, which a cache cannot answer
  sameOrigin && /^\/media\/./.test(url.pathname) && !url.pathname.endsWith('.mp4');

/**
 * The build's content-hashed files: scripts, styles, fonts and the images the build itself emits. Not video: a
 * browser plays it with range requests (`206`), which a cache that answers with the whole file breaks, and a
 * film of several megabytes does not belong in a visitor's offline cache — it goes to the network.
 */
export const matchAssets: RouteMatcher = ({ url, sameOrigin }) =>
  sameOrigin &&
  /^\/assets\/[^/]+$/.test(url.pathname) &&
  !/\.(?:mp4|webm|m4v|mov)$/i.test(url.pathname);

/**
 * A public page: a *navigation* on this origin to a path that is not a retired `/hi` address (the host redirects those,
 * and a redirected answer is never stored), not a file, not the API, the media or
 * the build's assets, and not one of the single-page-app-only areas (`APP_AREAS` of `prerender/routes.ts`: the back-office,
 * the account, sign-in, registration, the password and e-mail-link pages, the contact confirmation, the
 * style guide).
 */
export const matchEnglishPage: RouteMatcher = ({ url, request, sameOrigin }) =>
  sameOrigin &&
  request.mode === 'navigate' &&
  !/^\/hi(?:\/|$)/.test(url.pathname) &&
  !/\.[a-z0-9]+$/i.test(url.pathname) &&
  !/^\/(?:api|media|assets)(?:\/|$)/.test(url.pathname) &&
  !/^\/(?:admin|account|login|register|forgot-password|reset-password|verify-email|confirm-email-change|restore-account|contact-us\/confirm|design)(?:\/|$)/.test(
    url.pathname,
  );

/**
 * The key a page is stored (and looked up) under: its address WITHOUT the query string and fragment. The static host
 * answers `/shop`, `/shop?color=black` and `/shop?q=granite` with the same HTML, so one entry serves them all — and what a
 * visitor searched for or which stone they were enquiring about (`/contact-us?product=…`) is never written into cache storage.
 * Also self-contained (serialised into `sw.js` like the matchers).
 */
export const pageCacheKey = ({
  request,
}: {
  readonly request: { readonly url: string };
}): Promise<string> => {
  const url = new URL(request.url);
  return Promise.resolve(url.origin + url.pathname);
};

// ── The rules ───────────────────────────────────────────────────────────────────────────────────

/** The offline page, precached: what a failed navigation shows when nothing better is cached. */
export const OFFLINE_PAGE = '/offline/index.html';

/** Names of the runtime caches (`sbg-` + what they hold). Renaming one leaves the old cache behind. */
export const CACHE_NAMES = {
  api: 'sbg-api',
  media: 'sbg-media',
  assets: 'sbg-assets',
  pages: 'sbg-pages',
} as const;

const DAY = 24 * 60 * 60;

/** How long a network answer may take before a cached copy is shown instead (seconds). */
export const NETWORK_TIMEOUT_SECONDS = 3;
/** The catalogue is only served from the cache for this long (seconds): stock and prices must not go stale. */
export const API_MAX_AGE_SECONDS = 10 * 60;
export const API_MAX_ENTRIES = 60;
export const MEDIA_MAX_ENTRIES = 150;
export const MEDIA_MAX_AGE_SECONDS = 30 * DAY;
export const ASSETS_MAX_ENTRIES = 120;
export const ASSETS_MAX_AGE_SECONDS = 30 * DAY;
export const PAGES_MAX_ENTRIES = 40;
export const PAGES_MAX_AGE_SECONDS = 7 * DAY;

/** One runtime-caching rule, in the shape Workbox's `generateSW` takes (`workbox.runtimeCaching`). */
export interface RuntimeRule {
  urlPattern: RouteMatcher;
  handler: 'NetworkFirst' | 'CacheFirst' | 'StaleWhileRevalidate';
  method: 'GET';
  options: {
    cacheName: string;
    networkTimeoutSeconds?: number;
    expiration: { maxEntries: number; maxAgeSeconds: number; purgeOnQuotaError?: boolean };
    cacheableResponse: { statuses: number[] };
    plugins?: { cacheKeyWillBeUsed: typeof pageCacheKey }[];
    precacheFallback?: { fallbackURL: string };
  };
}

/**
 * The runtime caching rules, first match wins (Workbox registers them in this order):
 *
 *   public API       NetworkFirst, 3 s, kept 10 minutes — the network when it answers in time, a copy when not
 *   /media           StaleWhileRevalidate, 150 entries, 30 days
 *   /assets          CacheFirst (content-hashed, immutable): the chunks the visited pages needed, so they open offline
 *   pages            NetworkFirst; a failed navigation with no cached copy shows `/offline`
 *
 * Pages are stored under their address without the query string (`pageCacheKey`: `/shop?color=black` finds the cached
 * `/shop`, the same HTML for every query, and no search words land in cache storage), and only `200` answers are stored —
 * never a 404 page, a redirect or an error.
 */
export function buildRuntimeCaching(): RuntimeRule[] {
  return [
    {
      urlPattern: matchPublicApi,
      handler: 'NetworkFirst',
      method: 'GET',
      options: {
        cacheName: CACHE_NAMES.api,
        networkTimeoutSeconds: NETWORK_TIMEOUT_SECONDS,
        expiration: { maxEntries: API_MAX_ENTRIES, maxAgeSeconds: API_MAX_AGE_SECONDS },
        cacheableResponse: { statuses: [200] },
      },
    },
    {
      urlPattern: matchMedia,
      handler: 'StaleWhileRevalidate',
      method: 'GET',
      options: {
        cacheName: CACHE_NAMES.media,
        expiration: {
          maxEntries: MEDIA_MAX_ENTRIES,
          maxAgeSeconds: MEDIA_MAX_AGE_SECONDS,
          purgeOnQuotaError: true,
        },
        cacheableResponse: { statuses: [200] },
      },
    },
    {
      urlPattern: matchAssets,
      handler: 'CacheFirst',
      method: 'GET',
      options: {
        cacheName: CACHE_NAMES.assets,
        expiration: {
          maxEntries: ASSETS_MAX_ENTRIES,
          maxAgeSeconds: ASSETS_MAX_AGE_SECONDS,
          purgeOnQuotaError: true,
        },
        cacheableResponse: { statuses: [200] },
      },
    },
    {
      urlPattern: matchEnglishPage,
      handler: 'NetworkFirst',
      method: 'GET',
      options: {
        cacheName: CACHE_NAMES.pages,
        networkTimeoutSeconds: NETWORK_TIMEOUT_SECONDS,
        expiration: { maxEntries: PAGES_MAX_ENTRIES, maxAgeSeconds: PAGES_MAX_AGE_SECONDS },
        cacheableResponse: { statuses: [200] },
        plugins: [{ cacheKeyWillBeUsed: pageCacheKey }],
        precacheFallback: { fallbackURL: OFFLINE_PAGE },
      },
    },
  ];
}

// ── The precache ────────────────────────────────────────────────────────────────────────────────

/**
 * The files installed with the service worker (paths relative to the build's output directory): the app shell —
 * the entry, the `vendor` and `shell` chunks the entry starts, the shell stylesheet and the one Latin font — and
 * the offline page. Not every lazy chunk, no images, no pre-rendered page (those are cached as they are visited):
 * installing must stay small and quiet. `scripts/check-pwa.ts` proves that the shell's static import graph is covered.
 */
export const PRECACHE_GLOBS: readonly string[] = [
  'assets/index-*.js',
  'assets/index-*.css',
  'assets/preload-helper-*.js',
  'assets/rolldown-runtime-*.js',
  'assets/vendor-*.js',
  'assets/shell-*.js',
  'assets/google-sans-flex-latin-wght-normal-*.woff2',
  'offline/index.html',
  'offline/offline.css',
  'favicon.svg',
  'theme-init.js',
];

/** Never precached, whatever else matches (sourcemaps, the service worker itself). */
export const PRECACHE_IGNORES: readonly string[] = ['**/*.map', 'sw.js', 'workbox-*.js'];

/** A single file must stay below this size (bytes), or the build stops: nothing large belongs in the install. */
export const PRECACHE_MAX_FILE_BYTES = 512 * 1024;
