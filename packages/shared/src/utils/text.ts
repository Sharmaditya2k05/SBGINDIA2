import { LIMITS } from '../constants/limits';

/** URL-safe slug. Latin diacritics are folded; scripts without a Latin mapping (e.g. Devanagari) yield ''. */
export function slugify(input: string, maxLength: number = LIMITS.slug.max): string {
  return input
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLength)
    .replace(/-+$/g, '');
}

export function truncate(text: string, max: number, ellipsis = '…'): string {
  if (text.length <= max) return text;
  return `${text.slice(0, Math.max(0, max - ellipsis.length)).trimEnd()}${ellipsis}`;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** `jane.doe@example.com` → `j***@e***.com` (for security e-mails and UI hints). */
export function maskEmail(email: string): string {
  const [local = '', domain = ''] = email.split('@');
  const [host = '', ...rest] = domain.split('.');
  const hide = (value: string): string => (value.length <= 1 ? value : `${value[0] ?? ''}***`);
  return `${hide(local)}@${hide(host)}${rest.length ? `.${rest.join('.')}` : ''}`;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

/** Sentence-case a SCREAMING_SNAKE enum value: `IN_PROGRESS` → `In progress`. */
export function humanizeEnum(value: string): string {
  const spaced = value.toLowerCase().replace(/_/g, ' ');
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}
