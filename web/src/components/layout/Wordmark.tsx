import { clsx } from 'clsx';
import { AppLink } from '@/components/ui/AppLink';
import type { LinkProps } from 'react-router';
import { SITE_NAME } from '@/lib/config';
import { useT } from '@/lib/i18n';
import { useSiteMedia } from '@/lib/site/site-media';

interface LogoImage {
  webp: string;
  src: string;
  width: number;
  height: number;
}

const ORIGINAL: LogoImage = {
  webp: '/logo/sbg-logo-160.webp 160w, /logo/sbg-logo-320.webp 320w, /logo/sbg-logo-640.webp 640w',
  src: '/logo/sbg-logo-320.webp',
  width: 320,
  height: 196,
};

/**
 * The SBG INDIA logo — the owner's artwork (`scripts/brand/sbg-logo.png`, red letters and tilak on a
 * transparent background, D-326, replaced by the owner's flat red version in D-339), shown straight on the dark site. The files are made by
 * `scripts/gen-pwa-icons.ts` and served from `/logo` (not imported, so the bundle stays as small as it was).
 * Decorative: the name is on the link that wraps it. A Super Admin can put another logo in its place, and one more for dark
 * backgrounds (D-395): then both are in the page and CSS shows the right one (a hidden lazy image is never downloaded).
 */
export function BrandLogo({
  className,
  sizes = '168px',
}: {
  className?: string;
  /** What the browser should assume about the width the image is shown at, for picking a file. */
  sizes?: string;
}) {
  const own = useSiteMedia('logo')?.image;
  const dark = useSiteMedia('logo.dark')?.image;
  const image = (logo: LogoImage, only?: 'light' | 'dark') => (
    <img
      className="brand-logo__img"
      data-only={only}
      src={logo.src}
      srcSet={logo.webp}
      sizes={sizes}
      width={logo.width}
      height={logo.height}
      alt=""
      decoding="async"
      loading="lazy" /* React would hoist an eager <img> into <head> as a preload, ahead of <title> */
      draggable={false}
    />
  );
  return (
    <span className={clsx('brand-logo', className)}>
      {image(own ?? ORIGINAL, dark ? 'light' : undefined)}
      {dark ? image(dark, 'dark') : null}
    </span>
  );
}

/**
 * The logo as a link home (header, footer, mobile menu). In the header and the mobile menu the firm's name is written
 * just below the logo (the owner asked for it, D-329, and for bigger type, D-331) — it is for the eye only: the link's own name
 * ("Shree Balaji Granites — home") already says it. The footer shows a larger logo with the name in larger type (D-331), then the tagline.
 */
export function Wordmark({
  className,
  large = false,
  caption = !large,
  ...props
}: Omit<LinkProps, 'to' | 'children'> & { large?: boolean; caption?: boolean }) {
  const t = useT();
  return (
    <AppLink
      to="/"
      className={clsx('wordmark', !caption && 'wordmark--plain', className)}
      aria-label={t('nav.homeLink', { brand: SITE_NAME })}
      {...props}
    >
      <BrandLogo
        className={large ? 'wordmark__logo wordmark__logo--lg' : 'wordmark__logo'}
        sizes={large ? '192px' : '132px'}
      />
      {caption ? (
        <span className="wordmark__caption" aria-hidden="true">
          {SITE_NAME}
        </span>
      ) : null}
    </AppLink>
  );
}
