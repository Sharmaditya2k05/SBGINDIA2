import stonesRaw from './data/stones.json';
import siteRaw from './data/site.json';
import usesRaw from './data/uses.json';
import legalRaw from './data/legal.json';

export type Img = { src: string; alt: string; kind: string | null; color: string | null };
export type Spec = { key: string; label: string; value: number; unit: string | null };
export type Stone = {
  slug: string;
  sku: string;
  name: string;
  desc: string;
  category: { slug: string; name: string };
  color: { slug: string; label: string; hex: string };
  finishes: string[];
  uses: { slug: string; label: string }[];
  thickness: number[];
  featured: boolean;
  cover: Img;
  macro: Img;
  gallery: Img[];
  specs: Spec[];
};

export const stones = stonesRaw as unknown as Stone[];
export const site = siteRaw as { whatsappNumber: string; phone: string; email: string; address: string; mapEmbedUrl: string };
export const legal = legalRaw as unknown as [string, string][];
export const faqs = usesRaw as Record<string, { faq: { q: string; a: string }[]; desc: string; h1: string }>;

export const stone = (slug?: string | null) => stones.find((s) => s.slug === slug);
export const featured = stones.filter((s) => s.featured).length >= 4 ? stones.filter((s) => s.featured) : stones;

function uniq<T extends { slug: string }>(list: T[]) {
  const seen = new Map<string, T & { count: number }>();
  list.forEach((x) => {
    const hit = seen.get(x.slug);
    if (hit) hit.count += 1;
    else seen.set(x.slug, { ...x, count: 1 });
  });
  return [...seen.values()];
}
export const colors = uniq(stones.map((s) => s.color));
export const categories = uniq(stones.map((s) => s.category));
export const allFinishes = [...new Set(stones.flatMap((s) => s.finishes))];
export const allThickness = [...new Set(stones.flatMap((s) => s.thickness))].sort((a, b) => a - b);

export type Use = {
  slug: string;
  name: string;
  title: string;
  img: string;
  line: string;
  room: 'kitchen' | 'living' | 'staircase' | 'bathroom' | 'courtyard';
  slot: 'counter' | 'floor' | 'wall';
  benefits: [string, string][];
};
export const USES: Use[] = [
  {
    slug: 'kitchen', name: 'Kitchen', title: 'Granite for kitchens', img: '/img/use-kitchen.webp', room: 'kitchen', slot: 'counter',
    line: 'A strong, easy-to-clean surface for everyday cooking.',
    benefits: [['Handles kitchen heat', 'Copes well with everyday cooking heat. Use a trivet for pans straight off the stove.'], ['Wipes clean quickly', 'A polished, sealed surface cleans with a soft cloth and mild soap.'], ['Made to last', 'A hard natural stone that keeps its look for many years.']],
  },
  {
    slug: 'flooring', name: 'Flooring', title: 'Granite for floors', img: '/img/use-flooring.webp', room: 'living', slot: 'floor',
    line: 'A premium floor that takes daily footfall and stays easy to maintain.',
    benefits: [['Takes heavy footfall', 'Hard-wearing stone for living rooms, halls and shops.'], ['Easy to maintain', 'Sweep and mop. Reseal now and then to keep stains out.'], ['Finish for every room', 'Polished for shine indoors, honed or flamed where grip matters.']],
  },
  {
    slug: 'staircases', name: 'Staircase', title: 'Granite for staircases', img: '/img/use-staircases.webp', room: 'staircase', slot: 'counter',
    line: 'Solid treads and risers that give your home an elegant centrepiece.',
    benefits: [['Strong treads', 'Thick granite treads stand up to years of daily use.'], ['Safer finishes', 'Ask for an anti-slip finish or grooves on the tread edge.'], ['Cut to your stairs', 'Treads and risers are cut to the sizes you share.']],
  },
  {
    slug: 'cladding', name: 'Wall cladding', title: 'Granite for walls', img: '/img/use-cladding.webp', room: 'living', slot: 'wall',
    line: 'A lasting stone face for feature walls and building fronts.',
    benefits: [['Inside and outside', 'Works for feature walls, lift lobbies and facades.'], ['Weather resistant', 'Low water absorption helps granite cope with sun and rain.'], ['Rich natural pattern', 'Every slab has its own grain, so no two walls look the same.']],
  },
  {
    slug: 'landscaping', name: 'Garden and driveway', title: 'Granite for outdoors', img: '/img/use-landscaping.webp', room: 'courtyard', slot: 'floor',
    line: 'Tough paving for gardens, paths and driveways.',
    benefits: [['Built for outdoors', 'Stands up to sun, rain and vehicle loads when laid correctly.'], ['Better grip', 'Flamed and brushed finishes give more grip in wet weather.'], ['Low upkeep', 'An occasional wash keeps paving looking fresh.']],
  },
];
export const use = (slug?: string) => USES.find((u) => u.slug === slug);
export const stonesFor = (useSlug: string) => stones.filter((s) => s.uses.some((u) => u.slug === useSlug));

/* Indicative lab values from the catalogue, scored 1-5 relative to the range we stock. */
export const SPEC_ROWS = [
  { key: 'mohs-hardness', label: 'Scratch resistance', note: 'Mohs hardness', invert: false },
  { key: 'water-absorption', label: 'Stain resistance', note: 'Water absorption', invert: true },
  { key: 'compressive-strength', label: 'Load strength', note: 'Compressive strength', invert: false },
  { key: 'flexural-strength', label: 'Bending strength', note: 'Flexural strength', invert: false },
  { key: 'density', label: 'Density', note: 'Density', invert: false },
];
const ranges = new Map<string, [number, number]>();
SPEC_ROWS.forEach(({ key }) => {
  const vals = stones.map((s) => s.specs.find((x) => x.key === key)?.value).filter((v): v is number => typeof v === 'number');
  ranges.set(key, [Math.min(...vals), Math.max(...vals)]);
});
export function specOf(s: Stone, key: string) {
  const row = SPEC_ROWS.find((r) => r.key === key)!;
  const sp = s.specs.find((x) => x.key === key);
  if (!sp) return null;
  const [min, max] = ranges.get(key)!;
  const t = max === min ? 1 : (sp.value - min) / (max - min);
  const score = Math.round(1 + 4 * (row.invert ? 1 - t : t));
  return { score, text: `${sp.value}${sp.unit ? ' ' + sp.unit : ''}`, note: row.note };
}

export const wa = (text: string) => `https://wa.me/${site.whatsappNumber}?text=${encodeURIComponent(text)}`;
export const tel = 'tel:' + site.phone.replace(/[^+\d]/g, '');
export const mapsLink = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(site.address.replace(/\n/g, ' '));
export const WA_HELLO = 'Hello Shree Balaji Granites! I am looking for granite for my home or project. Please share your advice and the best price.';

export function pairsFor(s: Stone) {
  const order = ['white', 'black', 'grey', 'brown', 'red', 'pink'];
  return stones
    .filter((x) => x.color.slug !== s.color.slug)
    .sort((a, b) => order.indexOf(a.color.slug) - order.indexOf(b.color.slug))
    .filter((x, i, arr) => arr.findIndex((y) => y.color.slug === x.color.slug) === i)
    .slice(0, 3);
}
