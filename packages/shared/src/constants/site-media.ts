/**
 * The logo, the hero films and pictures, and the section pictures a Super Admin can replace (D-395): Admin → Logo and media.
 *
 * Each place on the website that shows one is a **slot**. A slot with nothing saved shows the picture that is part of the
 * build, so the website is complete before anything is uploaded and "Back to original" is always possible.
 *
 * Never import this list from the public pages (it is admin wording): they only need a slot's name, which is a type.
 */
export type SiteMediaKind =
  /** One upload makes every size of the logo, the browser icon and the app icons. */
  | 'logo'
  /** The big picture at the top of a page; it can have a film. */
  | 'hero'
  /** A picture inside a page. */
  | 'picture'
  /** The picture WhatsApp, Facebook and others show with a link to the website. */
  | 'share';

export interface SiteMediaSlotInfo {
  slot: string;
  /** The heading it is listed under. */
  page: string;
  name: string;
  /** Where a visitor sees it. */
  where: string;
  kind: SiteMediaKind;
  /** The size to aim for, in plain words. */
  size: string;
  /** The website has a film of its own here (shown until something is uploaded or the film is switched off). */
  builtInFilm?: true;
}

const HERO_SIZE = 'Wide picture, at least 1920 × 1080';
const PICTURE_SIZE = 'At least 1200 × 900';

export const SITE_MEDIA_SLOTS = [
  {
    slot: 'logo',
    page: 'Logo',
    name: 'Logo',
    where: 'Top of every page, footer, menu, sign-in, admin, emails, browser tab and phone icon',
    kind: 'logo',
    size: 'PNG or SVG with a see-through background, at least 640 wide',
  },
  {
    slot: 'logo.dark',
    page: 'Logo',
    name: 'Logo on dark backgrounds',
    where: 'The dark theme and over dark pictures. Without one, the normal logo is used',
    kind: 'logo',
    size: 'PNG or SVG with a see-through background, at least 640 wide',
  },
  {
    slot: 'share',
    page: 'Logo',
    name: 'Picture for shared links',
    where: 'WhatsApp, Facebook and others, when someone shares the website',
    kind: 'share',
    size: '1200 × 630',
  },
  {
    slot: 'hero.home',
    page: 'Home',
    name: 'Top of the page',
    where: 'The full-screen film when the website opens',
    kind: 'hero',
    size: HERO_SIZE,
    builtInFilm: true,
  },
  {
    slot: 'hero.uses',
    page: 'Where to use',
    name: 'Top of the page',
    where: 'Behind the title of the Where to use page',
    kind: 'hero',
    size: HERO_SIZE,
  },
  {
    slot: 'use.kitchen',
    page: 'Where to use',
    name: 'Kitchens',
    where: 'The card on Home and on Where to use, and the top of the guide',
    kind: 'picture',
    size: PICTURE_SIZE,
  },
  {
    slot: 'use.flooring',
    page: 'Where to use',
    name: 'Floors',
    where: 'The card on Home and on Where to use, and the top of the guide',
    kind: 'picture',
    size: PICTURE_SIZE,
  },
  {
    slot: 'use.staircases',
    page: 'Where to use',
    name: 'Stairs',
    where: 'The card on Home and on Where to use, and the top of the guide',
    kind: 'picture',
    size: PICTURE_SIZE,
  },
  {
    slot: 'use.cladding',
    page: 'Where to use',
    name: 'Walls',
    where: 'The card on Home and on Where to use, and the top of the guide',
    kind: 'picture',
    size: PICTURE_SIZE,
  },
  {
    slot: 'use.landscaping',
    page: 'Where to use',
    name: 'Gardens and outdoors',
    where: 'The card on Home and on Where to use, and the top of the guide',
    kind: 'picture',
    size: PICTURE_SIZE,
  },
  {
    slot: 'hero.visualizer',
    page: 'Visualizer',
    name: 'Top of the page',
    where: 'Behind the title of the Visualizer page',
    kind: 'hero',
    size: HERO_SIZE,
  },
  {
    slot: 'hero.gallery',
    page: 'Gallery',
    name: 'Top of the page',
    where: 'Behind the title of the Gallery page',
    kind: 'hero',
    size: HERO_SIZE,
  },
  {
    slot: 'hero.contact',
    page: 'Contact',
    name: 'Top of the page',
    where: 'Behind the title of the Contact page',
    kind: 'hero',
    size: HERO_SIZE,
  },
  {
    slot: 'cta',
    page: 'All pages',
    name: 'Last band',
    where: 'Behind “Ask for a price” at the bottom of the pages',
    kind: 'picture',
    size: HERO_SIZE,
  },
] as const satisfies readonly SiteMediaSlotInfo[];

export type SiteMediaSlot = (typeof SITE_MEDIA_SLOTS)[number]['slot'];

export const SITE_MEDIA_LIMITS = {
  /** The uploaded film; what visitors download is made from it and is far smaller. */
  videoMaxBytes: 100 * 1024 * 1024,
  videoMaxSeconds: 60,
  /** Shortest side: anything smaller looks blurred on a full screen. */
  videoMinEdge: 480,
  videoMaxEdge: 4096,
  videoMimeTypes: ['video/mp4', 'video/quicktime', 'video/webm'],
  logoMaxBytes: 5 * 1024 * 1024,
  logoMinWidth: 200,
  altMax: 160,
} as const;
