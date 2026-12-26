export interface ApplicationsUiCopy {
  hub: {
    seoTitle: string;
    seoDescription: string;
    title: string;
    lead: string;
    browseShop: string;
    cardsTitle: string;
    tipsTitle: string;
    tipsLead: string;
    /** Three questions to ask yourself, then three checks on the slab. */
    tips: readonly { title: string; body: string }[];
    ctaTitle: string;
    ctaBody: string;
  };
  detail: {
    shopStones: string;
    glanceTitle: string;
    tip: string;
    disclaimer: string;
    productsTitle: string;
    productsLead: string;
    viewAll: string;
    productsEmpty: string;
    browseShop: string;
    faqTitle: string;
    relatedTitle: string;
    ctaTitle: string;
    ctaBody: string;
  };
}

export const content = {
  hub: {
    seoTitle: 'Granite for Kitchens, Floors & Walls',
    seoDescription:
      'Where to use granite: kitchen countertops, floors, stairs, garden paving and wall cladding. Pick your stone and finish, then ask for a price.',
    title: 'Where to use granite',
    lead: 'Kitchens, floors, stairs, walls and gardens. Pick your space and see which granite suits it.',
    browseShop: 'See all stones',
    cardsTitle: 'Pick your space',
    tipsTitle: 'Choose the right slab.',
    tipsLead: 'Ask yourself three questions. Then check three things on the stone.',
    tips: [
      {
        title: 'How hard will it work?',
        body: 'A kitchen top, a floor and a garden path live different lives. Match the thickness and the finish to the wear.',
      },
      {
        title: 'Inside or outside?',
        body: 'Polished granite looks superb indoors but can be slippery when wet. Outside, pick flamed or brushed for a safe grip.',
      },
      {
        title: 'How much care will you give?',
        body: 'Most granite only needs a wipe. Light and honed stones like a sealer now and then.',
      },
      {
        title: 'Is the slab flat?',
        body: 'Put a straight edge on it. A good slab lies flat and has one thickness all over, often 18 to 30 mm.',
      },
      {
        title: 'Is the shine even?',
        body: 'Look at it in low, side light. There should be no dull spots, holes or cracks. Natural lines and specks are fine.',
      },
      {
        title: 'Do the slabs match?',
        body: 'For one job, take slabs from the same batch. Look at them side by side in daylight.',
      },
    ],
    ctaTitle: 'Not sure? Just ask.',
    ctaBody:
      'Tell us about your space and its size. We will help you choose the stone, the finish and the thickness.',
  },
  detail: {
    shopStones: 'Shop these stones',
    glanceTitle: 'At a glance',
    tip: 'Tip',
    disclaimer:
      'This is general advice. Always follow your stone fitter or engineer, and your local building rules.',
    productsTitle: 'Stones that suit this space',
    productsLead: 'Real stones from our collection.',
    viewAll: 'See all in the shop',
    productsEmpty:
      'No stones are listed for this space yet. Ask us and we will suggest the right one.',
    browseShop: 'Browse the whole collection',
    faqTitle: 'Granite questions, answered',
    relatedTitle: 'More places to use granite',
    ctaTitle: 'Ready to choose your stone?',
    ctaBody: 'Tell us about your space and its size. We will help you choose and give you a price.',
  },
} satisfies ApplicationsUiCopy;
