export type CodeMode = 'app' | 'recovery';

/**
 * Turn what was typed or pasted into what the API takes. Spaces and dashes never matter
 * (`123 456` = `123456`); a recovery code is upper-cased and shown as `XXXXX-XXXXX` (the API accepts
 * it with or without the dash, in any case). Anything else is passed through trimmed so the shared
 * `twoFactorCodeSchema` can explain what is wrong with it.
 */
export function normalizeCode(mode: CodeMode, raw: string): string {
  const compact = raw.replace(/[\s-]/g, '');
  if (mode === 'app') return compact;
  const upper = compact.toUpperCase();
  return upper.length === 10 ? `${upper.slice(0, 5)}-${upper.slice(5)}` : upper;
}
