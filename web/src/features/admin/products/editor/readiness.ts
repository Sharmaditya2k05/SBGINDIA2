import type { SectionId } from './section';

export interface PublishIssue {
  path: string;
  message: string;
}

export interface ReadinessItem {
  id: string;
  /** What the product needs, as a requirement ("A cover image"). */
  label: string;
  ok: boolean;
  /** Why not — the API's own sentences. */
  messages: string[];
  /** The tab where it is fixed. */
  tab: SectionId;
}

interface Requirement {
  id: string;
  label: string;
  tab: SectionId;
  matches: (path: string) => boolean;
  /** Only listed when the product has what the rule is about, or fails it. */
  onlyIfFailing?: boolean;
}

const REQUIREMENTS: readonly Requirement[] = [
  { id: 'name', label: 'A product name', tab: 'details', matches: (path) => path === 'name' },
  { id: 'slug', label: 'A web address', tab: 'details', matches: (path) => path === 'slug' },
  { id: 'sku', label: 'An item code', tab: 'details', matches: (path) => path === 'sku' },
  {
    id: 'category',
    label: 'An active category',
    tab: 'details',
    matches: (path) => path === 'categoryId',
  },
  {
    id: 'price',
    label: 'A price above ₹0 — or “Price on request”',
    tab: 'pricing',
    matches: (path) => path === 'basePriceMinor',
  },
  {
    id: 'images',
    label: 'At least one image',
    tab: 'images',
    matches: (path) => path === 'images',
  },
  {
    id: 'alt',
    label: 'A description on every photo',
    tab: 'images',
    matches: (path) => /^images\.\d+\.alt$/.test(path),
  },
  {
    id: 'cover',
    label: 'A cover image',
    tab: 'images',
    matches: (path) => path === 'images.cover',
  },
  {
    id: 'default',
    label: 'A main size',
    tab: 'pricing',
    matches: (path) => path === 'variants',
    onlyIfFailing: true,
  },
];

/** `images.2.alt` → "Image 3: Describe this image…" so the person knows which one. */
function messageFor(issue: PublishIssue): string {
  const alt = /^images\.(\d+)\.alt$/.exec(issue.path);
  return alt ? `Image ${String(Number(alt[1]) + 1)}: ${issue.message}` : issue.message;
}

/**
 * What a product needs before it can be published, as a checklist: every requirement of the API's
 * publish check, ticked or not, with the API's own sentence for what is missing. `publishIssues`
 * (from the editing view, or from a refused publish) is the single source of truth — this only
 * arranges it for people.
 */
export function buildChecklist(issues: readonly PublishIssue[]): ReadinessItem[] {
  const items: ReadinessItem[] = [];
  for (const requirement of REQUIREMENTS) {
    const failing = issues.filter((issue) => requirement.matches(issue.path));
    if (requirement.onlyIfFailing && failing.length === 0) continue;
    items.push({
      id: requirement.id,
      label: requirement.label,
      ok: failing.length === 0,
      messages: failing.map(messageFor),
      tab: requirement.tab,
    });
  }
  // anything the checklist does not know about must still be shown, never swallowed
  const known = issues.filter((issue) => REQUIREMENTS.some((r) => r.matches(issue.path)));
  const stray = issues.filter((issue) => !known.includes(issue));
  if (stray.length > 0) {
    items.push({
      id: 'other',
      label: 'Something else needs attention',
      ok: false,
      messages: stray.map(messageFor),
      tab: 'details',
    });
  }
  return items;
}
