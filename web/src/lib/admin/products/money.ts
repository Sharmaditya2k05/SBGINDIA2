/**
 * Money and percentage input for the back-office. The API speaks integer **paise** and **basis
 * points**; people type rupees and percent. Everything here works on the digits of the text — never
 * on floats — so `19.99` can never become `1998.9999999999998`.
 */

/** Largest amount an INTEGER column holds (mirrors `ADMIN_CATALOG_LIMITS.priceMaxMinor`; a test keeps them equal). */
export const MAX_MINOR = 2_147_483_647;

export type MoneyParse = { ok: true; minor: number } | { ok: false; message: string };
export type PercentParse = { ok: true; basisPoints: number } | { ok: false; message: string };

const AMOUNT_HINT = 'Enter an amount in rupees, like 185 or 185.50.';
const DECIMALS_HINT = 'Use at most two decimal places (paise), like 185.50.';

function splitDecimal(text: string): { whole: string; fraction: string } | null {
  if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)) return null;
  const [whole = '', fraction = ''] = text.split('.');
  return { whole: whole === '' ? '0' : whole, fraction };
}

/**
 * Rupees typed by a person → paise. Accepts a leading ₹, spaces and (Indian or Western) thousands
 * commas: `"₹ 1,85,000.5"` → `18500050`. Rejects negatives, letters and more than two decimals.
 */
export function parseRupees(input: string): MoneyParse {
  const cleaned = input.replace(/[₹\s,]/g, '');
  if (cleaned === '') return { ok: false, message: AMOUNT_HINT };
  const parts = splitDecimal(cleaned);
  if (!parts) return { ok: false, message: AMOUNT_HINT };
  if (parts.fraction.length > 2) return { ok: false, message: DECIMALS_HINT };
  const whole = parts.whole.replace(/^0+(?=\d)/, '');
  if (whole.length > 10) return { ok: false, message: 'That price is too large.' };
  const minor = Number(whole) * 100 + Number(parts.fraction.padEnd(2, '0'));
  if (!Number.isSafeInteger(minor) || minor > MAX_MINOR) {
    return { ok: false, message: 'That price is too large.' };
  }
  return { ok: true, minor };
}

/** Paise → what an editable field shows: `18500` → `"185"`, `18550` → `"185.50"` (no grouping, no symbol). */
export function formatRupeesInput(minor: number): string {
  const whole = Math.trunc(minor / 100);
  const paise = Math.abs(minor % 100);
  return paise === 0 ? String(whole) : `${String(whole)}.${String(paise).padStart(2, '0')}`;
}

/** A percentage typed by a person → basis points: `"12.5"` → `1250`. Allowed range 0.01 – 100. */
export function parsePercent(input: string): PercentParse {
  const cleaned = input.replace(/[%\s]/g, '');
  const hint = 'Enter a percentage between 1 and 100, like 10 or 12.5.';
  if (cleaned === '') return { ok: false, message: hint };
  const parts = splitDecimal(cleaned);
  if (!parts) return { ok: false, message: hint };
  if (parts.fraction.length > 2) return { ok: false, message: 'Use at most two decimal places.' };
  const whole = parts.whole.replace(/^0+(?=\d)/, '');
  if (whole.length > 3) return { ok: false, message: 'A discount cannot be more than 100%.' };
  const basisPoints = Number(whole) * 100 + Number(parts.fraction.padEnd(2, '0'));
  if (basisPoints < 1) return { ok: false, message: 'The discount must be above 0%.' };
  if (basisPoints > 10_000) return { ok: false, message: 'A discount cannot be more than 100%.' };
  return { ok: true, basisPoints };
}

/** Basis points → what an editable field shows: `1000` → `"10"`, `1250` → `"12.5"`, `1` → `"0.01"`. */
export function formatPercentInput(basisPoints: number): string {
  const whole = Math.trunc(basisPoints / 100);
  const rest = basisPoints % 100;
  if (rest === 0) return String(whole);
  return `${String(whole)}.${String(rest).padStart(2, '0').replace(/0$/, '')}`;
}
