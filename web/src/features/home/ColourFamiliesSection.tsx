import { useQueryClient } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';
import { Tabs } from 'radix-ui';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import type { FacetRef, ProductCard } from '@sbg/shared/schemas';
import { Picture } from '@/components/media/Picture';
import { StoneSkeleton } from '@/components/media/StoneSkeleton';
import { useSharedElement } from '@/components/product/shared-element';
import { AppLink } from '@/components/ui/AppLink';
import { Button } from '@/components/ui/Button';
import { buttonClasses } from '@/components/ui/button-classes';
import { Section } from '@/components/ui/Section';
import { VisuallyHidden } from '@/components/ui/VisuallyHidden';
import { queryKeys } from '@/lib/api/keys';
import { fetchProductPage, useAttributes, useProductPages } from '@/lib/catalog';
import type { CatalogFilterState } from '@/lib/catalog';
import { useHydrated } from '@/lib/hooks/useHydrated';
import { interpolate, useT } from '@/lib/i18n';
import { SpecularSurface } from '@/motion/SpecularSurface';
import { content } from './content';
import { SectionMessage } from './SectionMessage';
import { safeHex } from './explore-utils';
import { POOL_FILTERS, POOL_SIZE } from './stone-pool';

/** Cards in the "all colours" panel: four stones picked at random from the catalogue (D-369). */
const PANEL_SIZE = 4;
/** Stones shown for one colour: all of that colour's stones, up to this many (the link on goes to the rest). */
const COLOUR_LIMIT = 12;
/** The value of the first tab, which shows the random four. */
const ALL = '__all';
/** The attribute whose values are the colour families (black, white, grey, red, brown …). */
const COLOUR_ATTRIBUTE = 'color-family';

const filtersFor = (slug: string): CatalogFilterState => ({ color: [slug], sort: 'featured' });

/**
 * The seed of the random four, as a tiny external store: on the server and in the first client render (hydration) it is
 * `null`, so the markup matches what the server sent; from then on it is a random number, drawn again whenever
 * `redraw()` is called (on every visit to the page and every time "All colours" is chosen).
 */
let clientSeed: number | null = null;
const seedListeners = new Set<() => void>();
const subscribeSeed = (listener: () => void): (() => void) => {
  seedListeners.add(listener);
  return () => {
    seedListeners.delete(listener);
  };
};
const getSeed = (): number => (clientSeed ??= Math.random());
const getServerSeed = (): null => null;
function redrawSeed(): void {
  clientSeed = Math.random();
  for (const listener of seedListeners) listener();
}

/** A small seeded generator (mulberry32): the same seed always gives the same shuffle. */
function shuffled<T>(items: readonly T[], seed: number): T[] {
  let state = Math.floor(seed * 2 ** 32) >>> 0;
  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let r = Math.imul(state ^ (state >>> 15), 1 | state);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 2 ** 32;
  };
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(next() * (i + 1));
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
}

/**
 * Warm a colour's first page before it is asked for. The key and function are exactly what
 * `useProductPages` uses for that colour, so opening the tab finds the data already in the cache.
 */
function usePrefetchColour(): (slug: string) => void {
  const queryClient = useQueryClient();
  return useCallback(
    (slug: string) => {
      const filters = filtersFor(slug);
      void queryClient.prefetchInfiniteQuery({
        queryKey: queryKeys.catalog.products({ ...filters, limit: COLOUR_LIMIT }),
        queryFn: ({ pageParam, signal }) =>
          fetchProductPage(filters, pageParam, signal, COLOUR_LIMIT),
        initialPageParam: undefined as string | undefined,
        staleTime: 60_000,
      });
    },
    [queryClient],
  );
}

/** One stone in a colour panel: photograph, name (the link), colour · finish. The whole card is the link. */
function MiniCard({ product }: { product: ProductCard }) {
  const { imageRef, titleRef, activate } = useSharedElement<HTMLDivElement, HTMLHeadingElement>();
  const name = product.name;
  const meta = [
    product.color ? product.color.label : null,
    product.finishes[0] ? product.finishes[0].label : null,
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <li className="home-mini">
      <SpecularSurface className="home-mini__media">
        <div ref={imageRef} className="home-mini__photo">
          {product.cover ? (
            <Picture
              image={product.cover}
              sizes="(min-width: 1024px) 290px, (min-width: 600px) 45vw, 46vw"
              alt=""
              className="home-mini__img"
            />
          ) : (
            <StoneSkeleton tone="still" className="home-mini__img" />
          )}
        </div>
      </SpecularSurface>
      <h3 ref={titleRef} className="home-mini__name">
        <AppLink to={`/shop/${product.slug}`} className="home-mini__link" onClick={activate}>
          {name}
        </AppLink>
      </h3>
      {meta ? <p className="home-mini__meta">{meta}</p> : null}
    </li>
  );
}

function MiniSkeleton() {
  return (
    <li className="home-mini home-mini--skeleton" aria-hidden="true">
      <StoneSkeleton className="home-mini__media" />
      <span className="skeleton-line skeleton-line--title" style={{ width: '70%' }} />
      <span className="skeleton-line" style={{ width: '48%' }} />
    </li>
  );
}

/** What one colour tab shows: that colour's stones (and only those) and the way on to the shop. */
function ColourPanel({ family }: { family: FacetRef }) {
  const copy = content.colours;
  const t = useT();
  const query = useProductPages(filtersFor(family.slug), { limit: COLOUR_LIMIT });
  const colour = family.label;
  const items = query.data?.pages[0]?.items.slice(0, COLOUR_LIMIT) ?? [];

  if (query.isPending) {
    return (
      <div aria-busy="true">
        <VisuallyHidden role="status">{copy.loading}</VisuallyHidden>
        <ul className="home-colours__grid" aria-hidden="true">
          {Array.from({ length: PANEL_SIZE }, (_, index) => (
            <MiniSkeleton key={index} />
          ))}
        </ul>
      </div>
    );
  }

  if (query.isError) {
    return (
      <SectionMessage title={copy.errorTitle} body={copy.errorBody}>
        <Button
          variant="outline"
          onClick={() => {
            void query.refetch();
          }}
        >
          {t('common.retry')}
        </Button>
      </SectionMessage>
    );
  }

  if (items.length === 0) {
    return (
      <SectionMessage title={interpolate(copy.emptyTitle, { colour })} body={copy.emptyBody}>
        <AppLink to="/shop" className={buttonClasses({ variant: 'primary' })}>
          {copy.browse}
        </AppLink>
      </SectionMessage>
    );
  }

  return (
    <>
      <ul className="home-colours__grid" aria-label={interpolate(copy.stonesLabel, { colour })}>
        {items.map((product) => (
          <MiniCard key={product.id} product={product} />
        ))}
      </ul>
      <div className="home-colours__more">
        <AppLink
          to={{ pathname: '/shop', search: `?color=${encodeURIComponent(family.slug)}` }}
          className={buttonClasses({ variant: 'outline' })}
        >
          {interpolate(copy.viewAll, { colour })}
          <ArrowRight size={16} aria-hidden="true" />
        </AppLink>
      </div>
    </>
  );
}

/**
 * What the first tab shows: four stones picked at random from the featured ones (D-369). The server HTML and the first
 * client render show the first four (a random pick there would not match what the server sent); once the page is alive
 * a seed is drawn and the four are picked with it, and picking "All colours" again draws a new seed.
 */
function AllPanel({ seed }: { seed: number | null }) {
  const copy = content.colours;
  const t = useT();
  const query = useProductPages(POOL_FILTERS, { limit: POOL_SIZE });
  const pool = useMemo(() => query.data?.pages[0]?.items ?? [], [query.data]);
  const items = useMemo(
    () => (seed === null ? pool : shuffled(pool, seed)).slice(0, PANEL_SIZE),
    [pool, seed],
  );

  if (query.isPending) {
    return (
      <div aria-busy="true">
        <VisuallyHidden role="status">{copy.loading}</VisuallyHidden>
        <ul className="home-colours__grid" aria-hidden="true">
          {Array.from({ length: PANEL_SIZE }, (_, index) => (
            <MiniSkeleton key={index} />
          ))}
        </ul>
      </div>
    );
  }

  if (query.isError || items.length === 0) {
    return (
      <SectionMessage title={copy.errorTitle} body={copy.errorBody}>
        <Button
          variant="outline"
          onClick={() => {
            void query.refetch();
          }}
        >
          {t('common.retry')}
        </Button>
      </SectionMessage>
    );
  }

  return (
    <>
      <ul className="home-colours__grid" aria-label={copy.randomLabel}>
        {items.map((product) => (
          <MiniCard key={product.id} product={product} />
        ))}
      </ul>
      <div className="home-colours__more">
        <AppLink to="/shop" className={buttonClasses({ variant: 'outline' })}>
          {copy.viewEverything}
          <ArrowRight size={16} aria-hidden="true" />
        </AppLink>
      </div>
    </>
  );
}

function TabsSkeleton({ label, browse }: { label: string; browse: string }) {
  return (
    <div className="home-colours__loading" aria-busy="true">
      <VisuallyHidden role="status">{label}</VisuallyHidden>
      <div className="home-colours__list" aria-hidden="true">
        {Array.from({ length: 9 }, (_, index) => (
          <span key={index} className="skeleton-pill home-colours__tab-skeleton" />
        ))}
      </div>
      <ul className="home-colours__grid" aria-hidden="true">
        {Array.from({ length: PANEL_SIZE }, (_, index) => (
          <MiniSkeleton key={index} />
        ))}
      </ul>
      <div className="home-colours__more" aria-hidden="true">
        <span className="skeleton-pill home-colours__more-skeleton" />
      </div>
      <noscript>
        <div className="home-noscript">
          <AppLink to="/shop" className={buttonClasses({ variant: 'primary' })}>
            {browse}
          </AppLink>
        </div>
      </noscript>
    </div>
  );
}

/**
 * Home — "By colour family": a row of pill tabs, one per colour family (from the
 * catalogue's `color-family` attribute), each opening four of that colour's stones as mini-cards and
 * a link on to the shop filtered by the colour. Radix Tabs gives the arrow-key roving focus; the row
 * scrolls sideways on phones; hovering or focusing a tab warms its data. Loading shows skeletons,
 * errors a calm message with a retry, and a colour with no stones says so and points to the shop.
 */
export function ColourFamiliesSection({ tone = 'bg' }: { tone?: 'bg' | 'surface' }) {
  const copy = content.colours;
  const t = useT();
  const attributes = useAttributes();
  const prefetch = usePrefetchColour();
  const [selected, setSelected] = useState<string | null>(null);
  // the seed of the random four: none until the page is alive (see AllPanel)
  const seed = useSyncExternalStore(subscribeSeed, getSeed, getServerSeed);
  useEffect(() => {
    redrawSeed(); // a new pick on every visit
  }, []);
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  // Radix makes the tabs reachable by keyboard when it hydrates (roving focus); until then — the sections are
  // hydrated on first use, so that can be a while — the sideways-scrolling row has nothing to focus. The row itself
  // is the tab stop in that time (WCAG 2.1.1; axe: scrollable-region-focusable).
  const hydrated = useHydrated();

  const families: readonly FacetRef[] =
    attributes.data?.find((attribute) => attribute.key === COLOUR_ATTRIBUTE)?.values ?? [];
  // nothing chosen: the first tab, "All colours", with four stones picked at random
  const value = families.find((family) => family.slug === selected)?.slug ?? ALL;

  const choose = (slug: string): void => {
    setSelected(slug === ALL ? null : slug);
    if (slug === ALL) redrawSeed(); // "All colours" again: four other stones
    // a tab half out of view on a phone slides to the middle of the row
    const trigger = [
      ...(scrollerRef.current?.querySelectorAll<HTMLElement>('[data-slug]') ?? []),
    ].find((element) => element.dataset['slug'] === slug);
    trigger?.scrollIntoView({ inline: 'center', block: 'nearest' });
  };

  let body: ReactNode;
  if (attributes.isPending) {
    body = <TabsSkeleton label={copy.loading} browse={copy.browse} />;
  } else if (attributes.isError) {
    body = (
      <SectionMessage title={copy.errorTitle} body={copy.errorBody}>
        <Button
          variant="outline"
          onClick={() => {
            void attributes.refetch();
          }}
        >
          {t('common.retry')}
        </Button>
      </SectionMessage>
    );
  } else {
    body = (
      <Tabs.Root className="home-colours__tabs" value={value} onValueChange={choose}>
        <div
          ref={scrollerRef}
          className="home-colours__scroller"
          {...(hydrated ? {} : { tabIndex: 0, role: 'group', 'aria-label': copy.tablist })}
        >
          <Tabs.List className="home-colours__list" aria-label={copy.tablist}>
            <Tabs.Trigger
              value={ALL}
              className="home-colours__tab home-colours__tab--all"
              data-slug={ALL}
            >
              {copy.all}
            </Tabs.Trigger>
            {families.map((family) => {
              const hex = safeHex(family.swatchHex);
              return (
                <Tabs.Trigger
                  key={family.slug}
                  value={family.slug}
                  className="home-colours__tab"
                  data-slug={family.slug}
                  onPointerEnter={() => {
                    prefetch(family.slug);
                  }}
                  onFocus={() => {
                    prefetch(family.slug);
                  }}
                >
                  {hex ? (
                    <span
                      className="home-colours__swatch"
                      style={{ backgroundColor: hex }}
                      aria-hidden="true"
                    />
                  ) : null}
                  {family.label}
                </Tabs.Trigger>
              );
            })}
          </Tabs.List>
        </div>
        <Tabs.Content value={ALL} className="home-colours__panel">
          <AllPanel seed={seed} />
        </Tabs.Content>
        {families.map((family) => (
          <Tabs.Content key={family.slug} value={family.slug} className="home-colours__panel">
            <ColourPanel family={family} />
          </Tabs.Content>
        ))}
        {/* tabs need a script: without one, each colour is a plain link into the shop */}
        <noscript>
          <ul className="home-noscript home-noscript--list">
            {families.map((family) => {
              const colour = family.label;
              return (
                <li key={family.slug}>
                  <AppLink
                    to={{ pathname: '/shop', search: `?color=${encodeURIComponent(family.slug)}` }}
                    className={buttonClasses({ variant: 'outline', size: 'sm' })}
                  >
                    {interpolate(copy.viewAll, { colour })}
                  </AppLink>
                </li>
              );
            })}
          </ul>
        </noscript>
      </Tabs.Root>
    );
  }

  return (
    <Section tone={tone} divider={false} align="center" title={copy.title} lead={copy.lead}>
      {body}
    </Section>
  );
}
