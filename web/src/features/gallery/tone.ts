/**
 * The colour of a photo, in five plain words (D-376). The gallery has no tags, but every photo knows its dominant colour, so
 * "Dark", "Light", "Grey", "Warm" and "Cool" are worked out from that colour — enough for a buyer who asks "show me the black
 * ones" to find them at once. Pure functions, no dependencies: the page and its tests use them alike.
 */

export type Tone = 'dark' | 'light' | 'grey' | 'warm' | 'cool';

/** The order the filter lists them in. */
export const TONES: readonly Tone[] = ['dark', 'light', 'grey', 'warm', 'cool'];

interface Hsl {
  /** 0–360 */
  h: number;
  /** 0–1 */
  s: number;
  /** 0–1 */
  l: number;
}

/** `#rgb`, `#rrggbb` → HSL; anything else → `null`. */
export function hslOf(hex: string | null | undefined): Hsl | null {
  if (!hex) return null;
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  const digits = match?.[1];
  if (!digits) return null;
  const full = digits.length === 3 ? [...digits].map((c) => c + c).join('') : digits;
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  let h: number;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s, l };
}

/**
 * Which of the five a colour belongs to. A photo with no known colour is `null` (it shows under "All" only).
 *   dark   very dark whatever the hue (black and deep granites)
 *   light  very light and not strongly coloured (white, cream, ivory)
 *   grey   hardly any colour (the greys)
 *   warm   reds, pinks, browns, golds and creams that are coloured
 *   cool   greens, blues, teals, violets
 */
export function toneOf(hex: string | null | undefined): Tone | null {
  const hsl = hslOf(hex);
  if (!hsl) return null;
  if (hsl.l < 0.26) return 'dark';
  if (hsl.l > 0.74 && hsl.s < 0.55) return 'light';
  if (hsl.s < 0.13) return 'grey';
  return hsl.h <= 65 || hsl.h >= 320 ? 'warm' : 'cool';
}
