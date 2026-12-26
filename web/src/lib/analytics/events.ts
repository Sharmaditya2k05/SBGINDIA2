/**
 * The closed list of analytics events (docs/SECURITY.md §Privacy) — the ONLY things the site ever
 * reports to an analytics provider besides page views. There is no free text, no identifier of a
 * person, no e-mail, no phone number and no query string in any of them; the only identifiers are
 * product slugs (which are public catalogue words). A new event is a code change here, reviewed
 * together with the privacy notice.
 *
 * Types are free (`import type`); the values below are tiny, but they live in the lazy analytics chunk —
 * the entry only ever sees the façade in `./index.ts`.
 */

export const ANALYTICS_EVENTS = [
  'enquiry_submitted',
  'whatsapp_click',
  'product_view',
  'visualizer_used',
] as const;

export type AnalyticsEventName = (typeof ANALYTICS_EVENTS)[number];

/**
 * The properties each event may carry. Values are product slugs, a short fixed word, a boolean or a
 * small count — `sanitizeProps` drops anything else, so even a bug cannot smuggle free text through.
 * Where something happened is the page the event is attributed to (the cleaned address), not a property.
 */
export interface AnalyticsEventMap {
  /** A contact-form enquiry was accepted by the API. `requirement` says whether a thickness, quantity or size was given, `products` how many stones it names. */
  enquiry_submitted: { requirement?: boolean; products?: number; attachment?: boolean };
  /** A WhatsApp button or link was tapped; `product` is the stone the chat is about, when there is one. */
  whatsapp_click: { product?: string };
  product_view: { product: string };
  /** The visualizer was changed for the first time on this page view. */
  visualizer_used: { scene?: string; product?: string };
}

export type AnalyticsProps = Readonly<Record<string, string | number | boolean>>;

const NAMES: ReadonlySet<string> = new Set(ANALYTICS_EVENTS);

export const isAnalyticsEvent = (name: unknown): name is AnalyticsEventName =>
  typeof name === 'string' && NAMES.has(name);

/** A slug / fixed word: lower-case letters, digits, `-` and `_`, 64 characters at most. */
const WORD = /^[a-z0-9][a-z0-9_-]{0,63}$/;
const KEY = /^[a-z][a-zA-Z0-9]{0,23}$/;
const MAX_PROPS = 6;
const MAX_COUNT = 100_000;

/**
 * Keep only what is safe to send: at most six properties, a plain key, and a value that is a slug-like
 * word, a whole number in `0…100000` or a boolean. Everything else is dropped (never truncated into
 * something that looks harmless). Returns `undefined` when nothing is left.
 */
export function sanitizeProps(props: unknown): AnalyticsProps | undefined {
  if (typeof props !== 'object' || props === null || Array.isArray(props)) return undefined;
  const clean: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(props)) {
    if (Object.keys(clean).length >= MAX_PROPS) break;
    if (!KEY.test(key)) continue;
    if (typeof value === 'boolean') clean[key] = value;
    else if (typeof value === 'number') {
      if (Number.isInteger(value) && value >= 0 && value <= MAX_COUNT) clean[key] = value;
    } else if (typeof value === 'string' && WORD.test(value)) clean[key] = value;
  }
  return Object.keys(clean).length > 0 ? clean : undefined;
}
