/**
 * Seeding the caches on the very first visit.
 *
 * A service worker only sees what is requested AFTER it controls the page: on the first visit the page, its
 * scripts, its styles and its images were fetched before there was a worker, so they would reach the cache only on
 * the next visit and "open it offline right after the first visit" would not work. When the first install takes
 * control, the page therefore hands over what it has already loaded:
 *
 *   · the files and images of the visit (the build's `/assets`, `/media`, the public catalogue calls — the same
 *     rules the worker applies to everything else, `cache-rules.ts`) are announced to the worker, which fetches
 *     them through its own routes (they come from the browser's HTTP cache: no extra download) and keeps them;
 *   · the page itself is stored in the pages cache, but only when it is a public page by the worker's own
 *     rules — an account or back-office page is never kept.
 */
import {
  CACHE_NAMES,
  matchAssets,
  matchEnglishPage,
  matchMedia,
  matchPublicApi,
} from './cache-rules';

/** At most this many files are announced: the seeding must stay a small, quiet job. */
export const MAX_SEED_URLS = 60;
/** The catalogue calls are re-fetched (their HTTP cache is short): keep that to a handful. */
const MAX_API_URLS = 8;

export interface SeedPlan {
  /** The page itself, without query or fragment — `null` when it is not a public page. */
  pageUrl: string | null;
  /** Files and calls the page already loaded that the worker would cache. */
  urls: string[];
}

/** Whether a worker's page rules would store `url` as a public page (navigation, same origin). */
export function isCacheablePage(url: URL, origin: string): boolean {
  const context = {
    url,
    request: { mode: 'navigate' },
    sameOrigin: url.origin === origin,
  };
  return matchEnglishPage(context);
}

/** Decide what to hand over: pure, from the page's address and the addresses it loaded (`resource` timing names). */
export function planSeed(input: {
  origin: string;
  pathname: string;
  resources: readonly string[];
}): SeedPlan {
  const { origin, pathname, resources } = input;
  const page = new URL(pathname, origin);
  const pageUrl = isCacheablePage(page, origin) ? `${origin}${pathname}` : null;

  const urls = new Set<string>();
  let api = 0;
  for (const name of resources) {
    let url: URL;
    try {
      url = new URL(name);
    } catch {
      continue;
    }
    const context = { url, request: { mode: 'cors' }, sameOrigin: url.origin === origin };
    if (matchAssets(context) || matchMedia(context)) urls.add(url.href);
    else if (matchPublicApi(context) && api < MAX_API_URLS) {
      api += 1;
      urls.add(url.href);
    }
    if (urls.size >= MAX_SEED_URLS) break;
  }
  return { pageUrl, urls: [...urls] };
}

/** The part of `Workbox` the seeding uses. */
export interface MessagingWorkbox {
  messageSW(data: Record<string, unknown>): Promise<unknown>;
}

/** Hand the first visit over to the caches. Best effort: any failure just means "available offline from the next visit". */
export async function seedCaches(
  workbox: MessagingWorkbox,
  env: {
    location: Pick<Location, 'origin' | 'pathname'>;
    resourceNames: () => string[];
    caches?: Pick<CacheStorage, 'open'> | undefined;
  },
): Promise<SeedPlan> {
  const plan = planSeed({
    origin: env.location.origin,
    pathname: env.location.pathname,
    resources: env.resourceNames(),
  });
  const store = env.caches;
  const { pageUrl } = plan;
  const jobs: (() => Promise<unknown>)[] = [];
  if (pageUrl && store) {
    jobs.push(() => store.open(CACHE_NAMES.pages).then((cache) => cache.add(pageUrl)));
  }
  if (plan.urls.length > 0) {
    jobs.push(() => workbox.messageSW({ type: 'CACHE_URLS', payload: { urlsToCache: plan.urls } }));
  }
  // a job that throws before it returns a promise (a missing API) is just as harmless as one that rejects
  await Promise.allSettled(
    jobs.map((job) => {
      try {
        return job();
      } catch (error) {
        return Promise.reject(error instanceof Error ? error : new Error('seeding failed'));
      }
    }),
  );
  return plan;
}
