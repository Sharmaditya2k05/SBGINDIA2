export interface ProductCopy {
  home: string;
  shop: string;
  loading: string;
  notFound: { title: string; body: string; back: string };
  error: { title: string; body: string; retry: string };
  gallery: {
    label: string;
    zoom: string;
    previous: string;
    next: string;
    thumbnail: string;
    counter: string;
    close: string;
    lightbox: string;
  };
  variants: { title: string; size: string; sku: string; availability: string };
  actions: {
    enquire: string;
    visualizer: string;
    share: string;
    shareTitle: string;
    copied: string;
    copyFailed: string;
  };
  /** The boxed panel beside the details (D-362): stock, what happens next, the actions. */
  panel: { title: string; note: string; code: string };
  sections: {
    about: string;
    story: string;
    highlights: string;
    specs: string;
    specsNote: string;
    care: string;
    applications: string;
    related: string;
  };
  meta: {
    color: string;
    origin: string;
    finishes: string;
    thickness: string;
    sku: string;
    availability: string;
  };
  /** The page's punch line, shown as the eyebrow of the "About this granite" band. */
  cta: { title: string; body: string };
}

export const content = {
  home: 'Home',
  shop: 'Shop',
  loading: 'Loading…',
  notFound: {
    title: 'We could not find this stone',
    body: 'It may have been moved or renamed. See all our granite in the shop, or ask us about a similar stone.',
    back: 'Back to the shop',
  },
  error: {
    title: 'We could not load this stone',
    body: 'Please check your internet and try again.',
    retry: 'Try again',
  },
  gallery: {
    label: 'Photos of {name}',
    zoom: 'Make photo {index} bigger',
    previous: 'Previous photo',
    next: 'Next photo',
    thumbnail: 'Show photo {index} of {count}',
    counter: 'Photo {index} of {count}',
    close: 'Close',
    lightbox: 'Photos of {name}',
  },
  variants: {
    title: 'Pick a finish and thickness',
    size: 'Slab size',
    sku: 'Item code',
    availability: 'Stock',
  },
  actions: {
    enquire: 'Ask about this stone',
    visualizer: 'See it in a room',
    share: 'Share',
    shareTitle: 'Share this stone',
    copied: 'Link copied',
    copyFailed: 'Could not copy the link',
  },
  panel: {
    title: 'Interested in this stone?',
    note: 'Ask us, and we reply with the price, the sizes and a sample. Nothing is bought on this website.',
    code: 'Item code',
  },
  sections: {
    about: 'Get to know this stone.',
    story: 'The look',
    highlights: 'Why you will like it',
    specs: 'Facts and numbers',
    specsNote: 'These numbers are a guide. Natural granite changes a little from block to block.',
    care: 'How to keep the shine',
    applications: 'Where you can use it',
    related: 'More stones like this.',
  },
  meta: {
    color: 'Colour',
    origin: 'Where it is from',
    finishes: 'Finish',
    thickness: 'Thickness',
    sku: 'Item code',
    availability: 'Stock',
  },
  cta: {
    title: 'Love this stone? Ask for your price.',
    body: 'Tell us your size and your plan. We will help you with samples, the finish and a price.',
  },
} satisfies ProductCopy;
