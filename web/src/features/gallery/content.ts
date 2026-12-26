/** Everything the Gallery page says. `{…}` are placeholders filled at runtime. Plain, short sentences (D-332). */
export interface GalleryCopy {
  seoTitle: string;
  seoDescription: string;
  title: string;
  lead: string;
  /** Heading of the photo list (read by screen readers). */
  listTitle: string;
  count: { one: string; many: string };
  /** Alternative text of a photo that has no caption. `{index}` is its place in the list. */
  photoAlt: string;
  /** Name of the button on each photo. `{index}` / `{caption}` */
  open: string;
  openCaptioned: string;
  /** The colour filter above the photos (D-376). */
  filter: {
    label: string;
    all: string;
    tones: { dark: string; light: string; grey: string; warm: string; cool: string };
    /** "{tone}, {count} photos" — the name of a filter button with its count. */
    named: string;
    noMatch: { title: string; body: string; reset: string };
  };
  /** `{shown}` of `{total}` */
  showing: string;
  more: string;
  /** The row of ways on, under the photos. */
  empty: { title: string; body: string; shop: string };
  error: { title: string; body: string; retry: string };
  /** The big-photo viewer (same keys the product viewer uses). */
  viewer: {
    label: string;
    zoom: string;
    previous: string;
    next: string;
    thumbnail: string;
    counter: string;
    close: string;
    lightbox: string;
  };
  ctaTitle: string;
  ctaBody: string;
}

export const content = {
  seoTitle: 'Granite Photo Gallery',
  seoDescription:
    'See natural granite from Shree Balaji Granites in close-up photos. Look at the colour and shine, then ask us for the stone you like.',
  title: 'Granite photo gallery',
  lead: 'Real slabs, up close. See the colour, the grain and the shine.',
  listTitle: 'Photos',
  count: { one: '1 photo', many: '{count} photos' },
  photoAlt: 'Granite photo {index}',
  open: 'Make photo {index} bigger',
  openCaptioned: 'Make photo {index} bigger: {caption}',
  filter: {
    label: 'Show photos by colour',
    all: 'All',
    tones: { dark: 'Dark', light: 'Light', grey: 'Grey', warm: 'Warm', cool: 'Cool' },
    named: '{tone}, {count} photos',
    noMatch: {
      title: 'No photos in this colour yet',
      body: 'Pick another colour, or see all the photos.',
      reset: 'Show all photos',
    },
  },
  showing: 'Showing {shown} of {total} photos',
  more: 'Show more photos',
  empty: {
    title: 'New photos are coming soon',
    body: 'We are adding photos. Please come back soon. You can also see every stone in the shop.',
    shop: 'See our stones',
  },
  error: {
    title: 'The photos did not load',
    body: 'Please check your internet and try again.',
    retry: 'Try again',
  },
  viewer: {
    label: 'Photos',
    zoom: 'Make photo {index} bigger',
    previous: 'Previous photo',
    next: 'Next photo',
    thumbnail: 'Show photo {index} of {count}',
    counter: 'Photo {index} of {count}',
    close: 'Close',
    lightbox: 'Photo gallery',
  },
  ctaTitle: 'Found a stone you like?',
  ctaBody: 'Tell us your plan. We will help you pick the right granite and send you a price.',
} satisfies GalleryCopy;
