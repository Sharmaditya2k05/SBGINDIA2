import { lazy, Suspense, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { useSearchParams } from 'react-router';
import type { GalleryItem, ImageDto } from '@sbg/shared/schemas';
import { HERO_ART } from '@/assets/heroes';
import { CtaBand } from '@/components/layout/CtaBand';
import { PageHero } from '@/components/layout/PageHero';
import { HeroArt } from '@/components/media/HeroArt';
import { Picture } from '@/components/media/Picture';
import { StoneSkeleton } from '@/components/media/StoneSkeleton';
import { AppLink } from '@/components/ui/AppLink';
import { Button } from '@/components/ui/Button';
import { buttonClasses } from '@/components/ui/button-classes';
import { Section } from '@/components/ui/Section';
import { breadcrumbJsonLd } from '@/content/jsonld';
import { useGallery } from '@/lib/gallery';
import { interpolate, useFormatters, useT } from '@/lib/i18n';
import { Seo } from '@/lib/seo';
import { Reveal } from '@/motion/Reveal';
import { content } from './content';
import { galleryJsonLd } from './jsonld';
import { TONES, toneOf } from './tone';
import type { Tone } from './tone';
import './gallery.css';
// The full-screen viewer shares its styles with the product page's.
import '@/features/product/pdp.css';

// The full-screen viewer (Radix Dialog, its scroll lock, a carousel) is a chunk of its own: most visitors never press
// a photo. It is fetched when one is pressed — or as soon as a pointer or a finger is on one.
const loadLightbox = () => import('@/features/product/Lightbox');
const Lightbox = lazy(loadLightbox);
const preloadLightbox = (): void => {
  void loadLightbox();
};

/** Placeholder tiles while the photos load (shaped like the rows they become). */
const SKELETON_RATIOS = [1.5, 0.8, 1.5, 1.5, 1, 1.5, 0.8, 1.5] as const;

/** Photos drawn at first, and added by each press of "Show more photos": a long page costs images the visitor never sees. */
const PAGE_SIZE = 18;

/** The widest and the narrowest a tile may be. A panorama or a tall strip is cropped a little, never a whole row. */
const MIN_RATIO = 0.7;
const MAX_RATIO = 2;

const TONE_PARAM = 'colour';

const isTone = (value: string | null): value is Tone =>
  value !== null && (TONES as readonly string[]).includes(value);

const ratioOf = (item: GalleryItem): number =>
  Math.min(MAX_RATIO, Math.max(MIN_RATIO, item.width / Math.max(1, item.height)));

/**
 * `/gallery` — the owner's photos as justified rows: every photo keeps its own shape (nothing is cropped to a grid), the
 * rows fill the width on every screen, and a buyer can narrow them to a colour (Dark, Light, Grey, Warm, Cool; worked out
 * from each photo's dominant colour; the choice is in the address, `?colour=dark`). A photo opens in the full-screen viewer
 * and swipes through the colour that is chosen. The owner chooses which photos show and in which order (Admin → Gallery);
 * the page lists them as the API sends them (D-376).
 */
export function GalleryPage() {
  const copy = content;
  const t = useT();
  const { formatNumber } = useFormatters();
  const gallery = useGallery();
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = useState<number | null>(null);
  const [limit, setLimit] = useState(PAGE_SIZE);
  // the photo that opened the viewer: focus goes back to it when the viewer closes
  const opener = useRef<HTMLElement | null>(null);

  const items = useMemo(() => gallery.data ?? [], [gallery.data]);
  const captionOf = (item: GalleryItem): string | null => {
    const text = item.caption?.trim();
    return text ? text : null;
  };

  // how many photos each colour has (a colour with none is not offered)
  const counts = useMemo(() => {
    const found: Record<Tone, number> = { dark: 0, light: 0, grey: 0, warm: 0, cool: 0 };
    for (const item of items) {
      const tone = toneOf(item.dominantColor);
      if (tone) found[tone] += 1;
    }
    return found;
  }, [items]);
  const offered = useMemo(() => TONES.filter((tone) => counts[tone] > 0), [counts]);
  // one colour is no choice: the chips appear when there are at least two
  const showFilter = offered.length >= 2;

  const asked = params.get(TONE_PARAM);
  const tone: Tone | null = showFilter && isTone(asked) ? asked : null;
  const shownItems = useMemo(
    () => (tone ? items.filter((item) => toneOf(item.dominantColor) === tone) : items),
    [items, tone],
  );

  const chooseTone = (next: Tone | null): void => {
    setLimit(PAGE_SIZE);
    setParams(
      (previous) => {
        const copyOfParams = new URLSearchParams(previous);
        if (next) copyOfParams.set(TONE_PARAM, next);
        else copyOfParams.delete(TONE_PARAM);
        return copyOfParams;
      },
      { replace: true, preventScrollReset: true },
    );
  };

  // The photos as the viewer wants them (a caption, or "Granite photo 3", is the text a screen reader gets).
  const images: ImageDto[] = useMemo(
    () =>
      shownItems.map((item, index) => {
        const alt = item.caption?.trim() || interpolate(copy.photoAlt, { index: index + 1 });
        return {
          id: item.id,
          kind: 'GALLERY' as const,
          alt,
          width: item.width,
          height: item.height,
          blurDataUrl: item.blurDataUrl,
          dominantColor: item.dominantColor,
          sources: item.sources,
        };
      }),
    [shownItems, copy.photoAlt],
  );

  const total = shownItems.length;
  const visible = shownItems.slice(0, limit);
  const countLabel =
    total === 1 ? copy.count.one : interpolate(copy.count.many, { count: formatNumber(total) });

  return (
    <div className="gallery-page">
      <Seo
        title={copy.seoTitle}
        description={copy.seoDescription}
        path="/gallery"
        jsonLd={[
          breadcrumbJsonLd([
            { name: t('nav.home'), path: '/' },
            { name: copy.title, path: '/gallery' },
          ]),
          galleryJsonLd({
            name: copy.title,
            description: copy.seoDescription,
            path: '/gallery',
            items,
            caption: captionOf,
          }),
        ]}
      />
      <PageHero
        compact
        className="film-hero film-hero--compact on-dark"
        media={<HeroArt slot="hero.gallery" art={HERO_ART.gallery} focusY={50} />}
        title={copy.title}
        lead={copy.lead}
        breadcrumbs={[{ label: t('nav.home'), to: '/' }, { label: copy.title }]}
      />

      <Section tone="bg" divider={false} className="gallery-section" aria-label={copy.listTitle}>
        {gallery.isError && !gallery.data ? (
          <div className="gallery__state" role="alert">
            <h2 className="t-h3">{copy.error.title}</h2>
            <p className="t-body text-fg-muted">{copy.error.body}</p>
            <Button
              onClick={() => {
                void gallery.refetch();
              }}
            >
              {copy.error.retry}
            </Button>
          </div>
        ) : gallery.isSuccess && items.length === 0 ? (
          <div className="gallery__state">
            <h2 className="t-h3">{copy.empty.title}</h2>
            <p className="t-body text-fg-muted">{copy.empty.body}</p>
            <AppLink to="/shop" className={buttonClasses({ variant: 'primary' })}>
              {copy.empty.shop}
            </AppLink>
          </div>
        ) : (
          <>
            <div className="gallery__bar">
              <p className="gallery__count t-small text-fg-muted" aria-live="polite">
                {gallery.isSuccess ? countLabel : ' '}
              </p>
              {showFilter ? (
                <div className="gallery__filter" role="group" aria-label={copy.filter.label}>
                  <button
                    type="button"
                    className="gallery__chip"
                    aria-pressed={tone === null}
                    onClick={() => {
                      chooseTone(null);
                    }}
                  >
                    {copy.filter.all}
                  </button>
                  {offered.map((name) => (
                    <button
                      key={name}
                      type="button"
                      className="gallery__chip"
                      data-tone={name}
                      aria-pressed={tone === name}
                      aria-label={interpolate(copy.filter.named, {
                        tone: copy.filter.tones[name],
                        count: counts[name],
                      })}
                      onClick={() => {
                        chooseTone(name);
                      }}
                    >
                      <span className="gallery__swatch" aria-hidden="true" />
                      {copy.filter.tones[name]}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            <ul
              className="gallery__grid"
              aria-label={copy.listTitle}
              aria-busy={gallery.isPending || undefined}
            >
              {gallery.isPending
                ? SKELETON_RATIOS.map((ratio, index) => (
                    <li
                      key={`skeleton-${String(index)}`}
                      className="gallery__item"
                      style={{ '--ar': ratio } as CSSProperties}
                    >
                      <StoneSkeleton className="gallery__skeleton" />
                    </li>
                  ))
                : visible.map((item, index) => {
                    const caption = captionOf(item);
                    const image = images[index];
                    return (
                      <Reveal
                        as="li"
                        variant="rise"
                        key={item.id}
                        delay={(index % 4) * 60}
                        className="gallery__item"
                        style={{ '--ar': ratioOf(item) } as CSSProperties}
                      >
                        <button
                          type="button"
                          className="gallery__open"
                          aria-label={
                            caption
                              ? interpolate(copy.openCaptioned, { index: index + 1, caption })
                              : interpolate(copy.open, { index: index + 1 })
                          }
                          onPointerEnter={preloadLightbox}
                          onFocus={preloadLightbox}
                          onClick={(event) => {
                            opener.current = event.currentTarget;
                            setOpen(index);
                          }}
                        >
                          {image ? (
                            <Picture
                              image={image}
                              alt=""
                              // a row holds 2 photos on a phone and about 4 on a laptop: ask for the width they draw at
                              sizes="(min-width: 1024px) 28vw, (min-width: 640px) 40vw, 62vw"
                              className="gallery__picture"
                              imgClassName="gallery__img"
                            />
                          ) : null}
                          <span className="gallery__veil" aria-hidden="true">
                            {caption ? <span className="gallery__caption">{caption}</span> : null}
                            {/* the span, not the svg, is hidden on touch screens (an svg reset outside the layers wins) */}
                            <span className="gallery__mark">
                              <svg
                                viewBox="0 0 24 24"
                                width="18"
                                height="18"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.75"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              >
                                <circle cx="10.5" cy="10.5" r="6" />
                                <path d="m15 15 5 5M10.5 8v5M8 10.5h5" />
                              </svg>
                            </span>
                          </span>
                        </button>
                      </Reveal>
                    );
                  })}
            </ul>

            {gallery.isSuccess && total === 0 ? (
              <div className="gallery__state gallery__state--filter">
                <h2 className="t-h3">{copy.filter.noMatch.title}</h2>
                <p className="t-body text-fg-muted">{copy.filter.noMatch.body}</p>
                <Button
                  variant="outline"
                  onClick={() => {
                    chooseTone(null);
                  }}
                >
                  {copy.filter.noMatch.reset}
                </Button>
              </div>
            ) : null}

            {gallery.isSuccess && total > visible.length ? (
              <div className="gallery__more">
                <p className="t-small text-fg-muted">
                  {interpolate(copy.showing, {
                    shown: formatNumber(visible.length),
                    total: formatNumber(total),
                  })}
                </p>
                <Button
                  variant="outline"
                  onClick={() => {
                    setLimit((current) => current + PAGE_SIZE);
                  }}
                >
                  {copy.more}
                </Button>
              </div>
            ) : null}
          </>
        )}
      </Section>

      <CtaBand title={copy.ctaTitle} body={copy.ctaBody} />

      {open !== null && images.length > 0 ? (
        <Suspense fallback={null}>
          <Lightbox
            images={images}
            name={copy.title}
            startIndex={open}
            copy={copy.viewer}
            returnFocus={() => opener.current}
            onClose={() => {
              setOpen(null);
            }}
          />
        </Suspense>
      ) : null}
    </div>
  );
}
