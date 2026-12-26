/**
 * The system-settings form: the API's grouped settings as the strings and switches people edit, the
 * partial update that sends only what changed, and validation by the API's own schema with every
 * problem on the field it is about. Pure functions — the screen only wires them up.
 */
import type { FieldErrors, Resolver } from 'react-hook-form';
import {
  adminSettingsUpdateSchema,
  normalizeWhatsappNumber,
  toFieldIssues,
} from '@sbg/shared/schemas';
import type { AdminSettings, AdminSettingsUpdateInput, FieldIssue } from '@sbg/shared/schemas';
import { blankToNull, deepEqual, issuesToErrors } from '@/lib/admin/taxonomy/forms';

export type StaffRole = 'ADMIN' | 'SUPER_ADMIN';

/** The roles that can be required to use two-step verification (customers cannot). */
export const STAFF_ROLES: readonly StaffRole[] = ['ADMIN', 'SUPER_ADMIN'];

export interface SocialRow {
  /** A short lowercase word: `instagram`. */
  name: string;
  url: string;
}

/** What the form edits: text as typed, switches, a list of link rows. */
export interface SettingsFormValues {
  contact: {
    whatsappNumber: string;
    phone: string;
    email: string;
    address: string;
    hours: string;
    mapEmbedUrl: string;
  };
  social: { links: SocialRow[] };
  flags: { newsletter: boolean };
  auth: { twoFactorRequiredRoles: StaffRole[] };
  account: { deletionGraceDays: string };
}

/** Limits the API enforces on the free-text settings (see `adminSettingsUpdateSchema`). */
export const SETTING_LIMITS = {
  address: 400,
  hours: 200,
  phone: 40,
  socialLinks: 12,
  deletionGraceDays: { min: 0, max: 60 },
} as const;

/** What each setting is called on screen, by its key (`group.name`). */
export const SETTING_LABELS: Readonly<Record<string, string>> = {
  'contact.whatsappNumber': 'WhatsApp number',
  'contact.phone': 'Phone',
  'contact.email': 'E-mail',
  'contact.address': 'Address',
  'contact.hours': 'Opening hours',
  'contact.mapEmbedUrl': 'Map link',
  'social.links': 'Social links',
  'flags.newsletter': 'Newsletter sign-up',
  'auth.twoFactorRequiredRoles': 'Two-step verification policy',
  'account.deletionGraceDays': 'Account deletion grace period',
};

export const describeSettings = (keys: readonly string[]): string =>
  keys.map((key) => SETTING_LABELS[key] ?? key).join(', ');

export function toSettingsValues(settings: AdminSettings): SettingsFormValues {
  const { contact } = settings;
  return {
    contact: {
      whatsappNumber: contact.whatsappNumber,
      phone: contact.phone ?? '',
      email: contact.email ?? '',
      address: contact.address ?? '',
      hours: contact.hours ?? '',
      mapEmbedUrl: contact.mapEmbedUrl ?? '',
    },
    social: {
      links: Object.entries(settings.social.links).map(([name, url]) => ({ name, url })),
    },
    flags: { newsletter: settings.flags.newsletter },
    auth: { twoFactorRequiredRoles: [...settings.auth.twoFactorRequiredRoles] },
    account: { deletionGraceDays: String(settings.account.deletionGraceDays) },
  };
}

type Changes = Record<string, Record<string, unknown>>;

export interface SettingsDiff {
  /** Only the groups and keys that changed, in the API's shape. */
  payload: Changes;
  /** The keys that changed (`contact.hours`). */
  changed: string[];
  /** Problems found before asking the API (an unreadable number, a link with no name). */
  issues: FieldIssue[];
}

const sameSet = (a: readonly string[], b: readonly string[]): boolean =>
  a.length === b.length && a.every((item) => b.includes(item));

/** The link rows as the API's `{ name: url }` record: lower-case names, empty rows dropped. */
export function linksRecord(rows: readonly SocialRow[]): Record<string, string> {
  const record: Record<string, string> = {};
  for (const row of rows) {
    const name = row.name.trim().toLowerCase();
    const url = row.url.trim();
    if (name === '' && url === '') continue;
    record[name] = url;
  }
  return record;
}

/**
 * What the form changes compared with what was loaded: **only** the keys that really differ are in
 * the payload, so unchanged values are never rewritten (and never audited). Typed values are compared
 * as the API would store them — `+91 90247 80751` is the same WhatsApp number as `919024780751`.
 */
export function diffSettings(values: SettingsFormValues, baseline: AdminSettings): SettingsDiff {
  const payload: Changes = {};
  const changed: string[] = [];
  const issues: FieldIssue[] = [];
  const set = (group: string, key: string, value: unknown): void => {
    (payload[group] ??= {})[key] = value;
    changed.push(`${group}.${key}`);
  };

  const whatsapp = values.contact.whatsappNumber.trim();
  if ((normalizeWhatsappNumber(whatsapp) ?? whatsapp) !== baseline.contact.whatsappNumber) {
    set('contact', 'whatsappNumber', whatsapp);
  }
  const text = (key: 'phone' | 'address' | 'hours' | 'mapEmbedUrl'): void => {
    const typed = blankToNull(values.contact[key]);
    if (typed !== baseline.contact[key]) set('contact', key, typed);
  };
  text('phone');
  const email = blankToNull(values.contact.email)?.toLowerCase() ?? null;
  if (email !== baseline.contact.email) set('contact', 'email', email);
  text('address');
  text('hours');
  text('mapEmbedUrl');

  const seen = new Set<string>();
  values.social.links.forEach((row, index) => {
    const name = row.name.trim().toLowerCase();
    const url = row.url.trim();
    if (name === '' && url === '') return;
    const here = `social.links.${String(index)}`;
    if (name === '')
      issues.push({ path: `${here}.name`, message: 'Name this link, like “instagram”.' });
    else if (seen.has(name)) {
      issues.push({ path: `${here}.name`, message: 'Each link needs its own name.' });
    }
    seen.add(name);
  });
  const links = linksRecord(values.social.links);
  if (!deepEqual(links, baseline.social.links)) set('social', 'links', links);

  if (values.flags.newsletter !== baseline.flags.newsletter) {
    set('flags', 'newsletter', values.flags.newsletter);
  }

  if (!sameSet(values.auth.twoFactorRequiredRoles, baseline.auth.twoFactorRequiredRoles)) {
    set('auth', 'twoFactorRequiredRoles', [...values.auth.twoFactorRequiredRoles]);
  }

  const days = values.account.deletionGraceDays.trim();
  if (!/^\d+$/.test(days)) {
    issues.push({
      path: 'account.deletionGraceDays',
      message: 'Enter a whole number of days, 0 to 60.',
    });
  } else if (Number(days) !== baseline.account.deletionGraceDays) {
    set('account', 'deletionGraceDays', Number(days));
  }

  return { payload, changed, issues };
}

const FIELD_PATHS: readonly string[] = [
  'contact.whatsappNumber',
  'contact.phone',
  'contact.email',
  'contact.address',
  'contact.hours',
  'contact.mapEmbedUrl',
  'flags.newsletter',
  'auth.twoFactorRequiredRoles',
  'account.deletionGraceDays',
];

/**
 * The API's error path → the form field that shows it. A problem with one link lands on that link's
 * row; one with the list as a whole on its own message (`root.links`); a path that names no field of
 * the form (an unknown setting) has none, and is shown as a message for the whole form.
 */
export function settingsFieldFor(values: SettingsFormValues): (path: string) => string {
  return (path) => {
    if (path === 'social.links') return 'root.links';
    const link = /^social\.links\.(.+)$/.exec(path);
    if (link) {
      const key = link[1] ?? '';
      if (/^\d+\./.test(key)) return path; // already a row path (found before asking the API)
      const index = values.social.links.findIndex((row) => row.name.trim().toLowerCase() === key);
      return index >= 0 ? `social.links.${String(index)}.url` : 'root.links';
    }
    const field = FIELD_PATHS.find(
      (candidate) => path === candidate || path.startsWith(`${candidate}.`),
    );
    return field ?? '';
  };
}

/** Validation by the API's own schema, on the partial update the form would send. */
export function settingsResolver(baseline: AdminSettings): Resolver<SettingsFormValues> {
  return (values) => {
    const { payload, changed, issues } = diffSettings(values, baseline);
    const found = [...issues];
    if (changed.length > 0) {
      const parsed = adminSettingsUpdateSchema.safeParse(payload);
      if (!parsed.success) found.push(...toFieldIssues(parsed.error));
    }
    if (found.length === 0) return { values, errors: {} };
    const errors = issuesToErrors<SettingsFormValues>(found, settingsFieldFor(values));
    if (Object.keys(errors).length === 0) {
      // problems that name no field must still stop the submit
      return {
        values: {},
        errors: {
          root: { server: { type: 'validate', message: found[0]?.message ?? 'Check the form.' } },
        } as unknown as FieldErrors<SettingsFormValues>,
      };
    }
    return { values: {}, errors };
  };
}

/** The partial update to send (the caller has already checked the form is valid). */
export const settingsUpdate = (
  values: SettingsFormValues,
  baseline: AdminSettings,
): { body: AdminSettingsUpdateInput; changed: string[] } => {
  const { payload, changed } = diffSettings(values, baseline);
  return { body: payload, changed };
};

/** What a typed WhatsApp number will be stored as, and the link visitors get — or `null` if it cannot be read. */
export function whatsappPreview(input: string): { digits: string; link: string } | null {
  const digits = normalizeWhatsappNumber(input);
  return digits === null ? null : { digits, link: `https://wa.me/${digits}` };
}

/** The most recent time any setting of a group (`contact.`) was saved, or `null` if none ever was. */
export function groupUpdatedAt(
  updatedAt: Readonly<Record<string, string>>,
  prefix: string,
): string | null {
  let latest: string | null = null;
  for (const [key, value] of Object.entries(updatedAt)) {
    if (key.startsWith(prefix) && (latest === null || value > latest)) latest = value;
  }
  return latest;
}
