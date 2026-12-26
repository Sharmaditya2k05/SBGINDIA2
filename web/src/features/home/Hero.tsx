import { ArrowRight } from 'lucide-react';
import { useRef, type CSSProperties } from 'react';
import posterAvif1280 from '@/assets/videos/process-poster-1280.avif';
import posterWebp1280 from '@/assets/videos/process-poster-1280.webp';
import posterAvif640 from '@/assets/videos/process-poster-640.avif';
import posterWebp640 from '@/assets/videos/process-poster-640.webp';
import { AppLink } from '@/components/ui/AppLink';
import { Button } from '@/components/ui/Button';
import { useT } from '@/lib/i18n';
import { useHeroFilm } from '@/components/media/useHeroFilm';
import { useSiteMedia } from '@/lib/site/site-media';
import './hero-compact.css';

/** The opening frame of the website's own film. */
const ORIGINAL = {
  avif: `${posterAvif640} 640w, ${posterAvif1280} 1280w`,
  webp: `${posterWebp640} 640w, ${posterWebp1280} 1280w`,
  src: posterWebp1280,
  width: 1280,
  height: 720,
};

/**
 * Home hero (D-331): a film of the stone's journey, full screen, with the headline, one line of help and the two main
 * buttons over it. Nothing else — the animated WebGL slab of the first design is gone.
 *
 *   poster <picture>   the film's opening frame, the LCP image; the only picture on `lite` / `minimal` tiers
 *   <video>            added after load on every device (`./hero/film`, its own chunk), fades in over the poster; it
 *                      waits for the Play button only with reduced motion, Save-Data or a slow connection (D-335)
 *   vignette + copy    eyebrow · headline · lead · buttons rise into view at once, 80 ms apart (pure CSS, no JS needed)
 *
 * The page is complete without the film (poster and words); a visible button stops and starts it (WCAG 2.2.2).
 */
export function Hero() {
  const t = useT();
  const stageRef = useRef<HTMLDivElement | null>(null);
  // a Super Admin can put another picture or film here, or switch the film off (D-395)
  const own = useSiteMedia('hero.home');
  useHeroFilm(stageRef, own?.film === false ? undefined : (own?.film ?? 'original'), 'home');
  const image = own?.image ?? ORIGINAL;

  return (
    <section className="hero on-dark" aria-labelledby="hero-title">
      <div className="hero__stage">
        <div ref={stageRef} className="hero__media">
          <picture className="hero__poster">
            {image.avif ? <source type="image/avif" srcSet={image.avif} sizes="100vw" /> : null}
            {image.webp ? <source type="image/webp" srcSet={image.webp} sizes="100vw" /> : null}
            <img
              src={image.src}
              alt=""
              width={image.width}
              height={image.height}
              fetchPriority="high"
              decoding="async"
            />
          </picture>
          <div className="hero__vignette" aria-hidden="true" />
        </div>

        <div className="hero__copy">
          <p className="hero__eyebrow t-eyebrow" style={{ '--d': '0s' } as CSSProperties}>
            {t('hero.eyebrow')}
          </p>
          <h1
            id="hero-title"
            className="hero__title t-display"
            style={{ '--d': '0.08s' } as CSSProperties}
          >
            {t('hero.title')}
          </h1>
          <p className="hero__lead t-lead" style={{ '--d': '0.16s' } as CSSProperties}>
            {t('hero.lead')}
          </p>
          <div className="hero__actions" style={{ '--d': '0.24s' } as CSSProperties}>
            <Button asChild size="lg">
              <AppLink to="/shop">
                {t('hero.cta.shop')}
                <ArrowRight className="hero__arrow" size={18} aria-hidden="true" />
              </AppLink>
            </Button>
            <Button asChild size="lg" variant="glass">
              <AppLink to={{ pathname: '/contact-us', hash: '#enquiry' }}>
                {t('hero.cta.enquiry')}
              </AppLink>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
