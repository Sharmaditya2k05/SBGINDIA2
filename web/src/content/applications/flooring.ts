import type { GuideContent } from './types';

export const flooring = {
  name: 'Flooring',
  punch: 'Floors made for decades.',
  lead: 'Granite flooring is hard, cool underfoot and made for busy homes. The finish, the thickness and the way the floor is laid decide how well your granite floor tiles will serve you.',
  seoDescription:
    'Granite flooring guide: polished, honed and flamed granite floor tiles, thickness, laying, sealing and care. See our stones, then ask for a price.',
  glance: [
    { label: 'Usual thickness', value: '18–20 mm inside; 30 mm for heavy use' },
    { label: 'Finishes', value: 'Polished indoors; honed, leathered or flamed where wet' },
    { label: 'Underfloor heating', value: 'Works well. Granite passes heat easily.' },
    { label: 'Take care with', value: 'Hollow spots under the stone and wet, slippery doorways' },
  ],
  sections: [
    {
      id: 'why',
      title: 'Why granite makes a great floor',
      paragraphs: [
        'Granite is hard and dense. Dirt, grit and many footsteps do not wear it down like a soft floor, and the colour does not fade in the sun. It feels cool in hot weather. It also passes heat well, so it works over underfloor heating.',
        'From a quiet bedroom to a busy shop, granite floor tiles and slabs give you a clean, rich surface that is easy to keep.',
      ],
      points: [
        '**Hard-wearing:** hard and dense, it handles daily foot traffic.',
        '**Cool:** it feels pleasantly cool in hot weather.',
        '**Easy care:** sweeping and a damp mop now and then keep it looking good.',
        '**Choice:** tiles, cut-to-size slabs and big pieces in many colours.',
      ],
      tip: 'Lay the tiles out dry first. Mix tiles from several boxes before fixing. This blends the natural colour changes, so no patch looks different.',
    },
    {
      id: 'finishes',
      title: 'Polished, honed or flamed: finishes and thickness',
      paragraphs: [
        'Polished granite gives the shiniest floor, but it can be slippery when wet. For doorways, bathrooms, wet kitchens and anywhere outside, pick a honed, leathered, brushed or flamed finish. These grip better.',
      ],
      points: [
        '**Thickness:** 18–20 mm is common for floors inside, fixed on mortar or adhesive. 30 mm is better for heavy traffic, big pieces and outdoor floors.',
        '**Slip safety:** if the floor will get wet, ask for the slip rating of the finish, not only how it looks.',
        '**Size:** big pieces have fewer joints. But they need a flatter base and more care to handle.',
      ],
    },
    {
      id: 'details',
      title: 'Laying and details',
      paragraphs: [
        'How the floor is laid matters as much as the stone. The base must be flat, firm and clean. Every tile or slab needs full support from its bed of mortar or adhesive.',
      ],
      points: [
        '**Bedding:** mortar or adhesive must touch the whole back of the stone, with no hollow spots. Edges chip and tiles crack over hollow spots.',
        '**Joints:** keep them thin and even, with grout that suits the stone. Ask for white adhesive under light stone so nothing shows through.',
        '**Movement joints:** big floors need small gaps at the edges and at set spaces. Your fitter will tell you where.',
        '**Edges and skirting:** finish edges and skirting to match the floor. Do the same where the stone meets another material.',
      ],
    },
    {
      id: 'care',
      title: 'Sealing and care',
      paragraphs: [
        'Sweep or vacuum often. Fine grit scratches any floor. Mop with a mild stone cleaner. A doormat at each door stops most dirt before it reaches the stone.',
      ],
      points: [
        '**Sealing:** a sealer is a good idea for light stone, soft-surface stone, honed stone and kitchens.',
        '**Do not use:** acid cleaners, bathroom cleaners, bleach, scrubbing powder, or wax on polished floors.',
        '**Furniture:** put felt pads on chair and table legs. Lift heavy things. Do not drag them.',
        '**Spills:** wipe oil and coloured liquids fast.',
      ],
    },
    {
      id: 'mistakes',
      title: 'Mistakes to avoid',
      paragraphs: [],
      points: [
        'Using polished granite in wet doorways, bathrooms or outside.',
        'Fixing the stone on an uneven or damp base.',
        'Leaving hollow spots under the stone.',
        'Leaving out movement joints on big floors.',
        'Using dark or coloured adhesive under pale stone.',
        'Picking tiles from one small sample without checking how much the colour changes.',
      ],
    },
  ],
  faq: [
    {
      q: 'Is polished granite flooring slippery?',
      a: 'It can be slippery when wet. For bathrooms, doorways, outdoor areas and anywhere that may get wet, pick a honed, leathered, brushed or flamed finish. These grip better.',
    },
    {
      q: 'What thickness of granite should I use for a floor?',
      a: '18–20 mm is common for floors inside, on a solid base. Pick 30 mm for heavy traffic, big pieces or outdoor floors. Your fitter can tell you what suits your base.',
    },
    {
      q: 'Can granite floor tiles go over underfloor heating?',
      a: 'Yes. Granite passes heat well. Use the right adhesive and movement joints. Follow your heating fitter’s advice on how to warm up and cool down the floor.',
    },
    {
      q: 'How do I keep a granite floor looking good?',
      a: 'Sweep or vacuum often. Mop with a mild stone cleaner. Put mats at the doors. Do not use acid cleaners or wax.',
    },
    {
      q: 'Can I use granite for outdoor floors?',
      a: 'Yes, with the right finish and thickness. Pick a flamed, brushed or other rough finish for grip, a thicker slab, and a base that drains water well.',
    },
    {
      q: 'How do I get a price for granite flooring?',
      a: 'Tell us the size of the floor, the rooms and the look you like. Message Shree Balaji Granites on WhatsApp or send an enquiry. We will help you choose the stone, the finish and the thickness, and share a price.',
    },
  ],
} satisfies GuideContent;
