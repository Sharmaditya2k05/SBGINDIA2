import type { GuideContent } from './types';

export const kitchen = {
  name: 'Kitchen',
  punch: 'Cook on stone that lasts.',
  lead: 'Granite kitchen countertops are hard, handle heat and keep their shine, which is why cooks love them. Here is how to choose the kitchen granite slab, the finish and the edge that suit your home.',
  seoDescription:
    'Choose granite kitchen countertops with confidence: black granite worktops, finish, thickness, edges and care. See our slabs, then ask for a price.',
  glance: [
    { label: 'Usual thickness', value: '20 mm or 30 mm' },
    { label: 'Common finishes', value: 'Polished, honed, leathered' },
    { label: 'Sealing', value: 'A sealer is wise. Test it now and then.' },
    { label: 'Take care with', value: 'Long overhangs and sharp inside corners' },
  ],
  sections: [
    {
      id: 'why',
      title: 'Why granite is a smart kitchen countertop',
      paragraphs: [
        'Granite is a hard natural stone. It stands up to scratches and handles the heat of a busy kitchen, so it stays handsome through years of cooking. Every slab is different, so your worktop is one of a kind.',
        'A black granite countertop looks bold and clean. A speckled or lighter stone feels warm and hides crumbs. Whatever the colour, a good granite slab gives you a surface that works as hard as you do.',
      ],
      points: [
        '**Strong:** it stands up to the knocks and scratches of daily cooking.',
        '**Heat-friendly:** warm pans are fine. A pan straight from the stove should still go on a trivet (a stand).',
        '**Clean:** a sealed, polished top wipes clean in seconds.',
        '**Choice:** from near-black with gold specks to soft cream, there is a stone for almost every kitchen.',
      ],
      tip: 'Look at the whole slab, not only a small sample. The colour and the pattern change across a slab.',
    },
    {
      id: 'finishes',
      title: 'Finishes, colours and thickness',
      paragraphs: [
        'Polished granite has the deepest colour and is the easiest to wipe. Dark polished stone, like black granite, shows fingerprints and water spots. Honed (matte) and leathered (soft, a little rough) finishes hide marks better. They soak up a little more, so sealing matters more.',
      ],
      points: [
        '**Thickness:** 20 mm and 30 mm are common. A 30 mm slab can cover a longer gap. A 20 mm slab needs full support under it, like a solid base or plywood.',
        '**Colour:** dark stone looks strong next to light cabinets. Light, speckled stone hides crumbs and marks better.',
        '**Same block:** for a long worktop, ask for slabs from the same block so the colour matches.',
      ],
    },
    {
      id: 'details',
      title: 'Edges, cut-outs and details',
      paragraphs: [
        'After the stone, the edge is what people see first. Rounded edges are safer around children and chip less than sharp square edges. Fancy shapes suit older-style kitchens.',
      ],
      points: [
        '**Cut-outs:** the inside corners of sink and hob openings must be rounded. Sharp corners crack.',
        '**Overhang:** a breakfast bar that sticks out about 25 cm or more needs brackets under it. Follow your stone fitter’s advice.',
        '**Joins:** ask where the joins will be. Keep them away from the sink and hob.',
        '**Splashback:** a stone strip or full-height panel on the wall protects it and is easy to clean.',
      ],
    },
    {
      id: 'care',
      title: 'Sealing and daily care',
      paragraphs: [
        'Granite is dense but not fully waterproof, so most fitters put a sealer on it. To test it, drop a little water on the stone. If it turns dark after a few minutes, seal it again.',
      ],
      points: [
        '**Every day:** wipe with a soft cloth, warm water and mild liquid soap.',
        '**Do not use:** scrubbing pads, bleach or strong cleaners. They can dull the shine and remove the sealer.',
        '**Spills:** wipe up oil, wine and coffee fast, before they soak in.',
        '**Heat and weight:** use a trivet for very hot pans. Do not stand or sit on an overhang.',
      ],
    },
    {
      id: 'mistakes',
      title: 'Mistakes to avoid',
      paragraphs: [],
      points: [
        'Picking from a small sample without seeing the real slab.',
        'Using a thin slab with nothing under it.',
        'Leaving sharp inside corners on sink and hob openings.',
        'Cutting food on the stone. It blunts knives and wears off the sealer. Use a chopping board.',
        'Using strong cleaners that remove the sealer or dull the shine.',
        'Skipping the measuring visit. Make the stone to your fitted cabinets and appliances, not only to the drawing.',
      ],
    },
  ],
  faq: [
    {
      q: 'Is a granite countertop heat resistant?',
      a: 'Granite handles everyday cooking heat very well. But a sudden big change in heat can stress any stone, so put a trivet under a pan straight from the stove or oven.',
    },
    {
      q: 'Do I need to seal a granite countertop?',
      a: 'Most fitters say yes. A sealer keeps stains out, mostly on honed and light stones. Test with a few drops of water now and then. If the stone turns dark, seal it again.',
    },
    {
      q: 'Which finish is best for a kitchen: polished, honed or leathered?',
      a: 'Polished is the quickest to wipe clean and shows the deepest colour. Honed and leathered hide fingerprints and water marks better. They need sealing and a little more care with spills.',
    },
    {
      q: 'How thick should a granite kitchen countertop be?',
      a: '20 mm and 30 mm are both common. A 30 mm slab can cover a longer gap between cabinets. A 20 mm slab needs full support underneath. Your stone fitter can advise for your kitchen.',
    },
    {
      q: 'Can I cut food on a granite worktop?',
      a: 'You can, but do not. It blunts knives and wears off the sealer. Use a chopping board and your granite will keep its shine.',
    },
    {
      q: 'How do I get a price for a granite kitchen countertop?',
      a: 'Send us your kitchen size, a photo or a drawing, and the look you like. Message Shree Balaji Granites on WhatsApp or send an enquiry. We will help you choose the stone, the finish and the thickness, and share a price.',
    },
  ],
} satisfies GuideContent;
