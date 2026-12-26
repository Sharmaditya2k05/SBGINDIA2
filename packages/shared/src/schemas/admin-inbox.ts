/**
 * Request/response schemas for the inbox, users, audit and settings administration API
 * (`/api/v1/admin/*` = ADMIN or SUPER_ADMIN, `/api/v1/super/*` = SUPER_ADMIN only).
 *
 * Conventions (shared with the React admin UI): dates are ISO-8601 strings, money is integer minor
 * units (paise), lists are keyset-paginated (`meta.nextCursor`), entities that can be edited
 * concurrently carry a `version` that must be echoed back (stale ⇒ `409 CONFLICT`). Messages are
 * written for people; they are deliberately *not* part of `MSG` (back-office only, English only).
 */
import { z } from 'zod';
import {
  ACTOR_TYPES,
  ENQUIRY_SOURCES,
  ENQUIRY_STATUSES,
  ENQUIRY_TYPES,
  QUANTITY_UNITS,
  USER_STATUSES,
} from '../constants/enums';
import { LIMITS } from '../constants/limits';
import { ROLES } from '../constants/roles';
import { normalizePhone, phoneDigits } from '../utils/phone';
import { emailSchema, isoDateTimeSchema, reasonSchema, uuidSchema } from './common';
import { MSG } from './messages';

/** Roles that can work in the back-office. */
export const ADMIN_STAFF_ROLES = ['ADMIN', 'SUPER_ADMIN'] as const;

// ───────────────────────────── query helpers (module-private) ─────────────────────────────

const toList = (value: unknown): unknown => {
  const split = (text: string): string[] =>
    text
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean);
  if (typeof value === 'string') return split(value);
  if (Array.isArray(value)) {
    return (value as unknown[]).flatMap((part) =>
      typeof part === 'string' ? split(part) : [part],
    );
  }
  return value;
};

/** `?status=a&status=b`, `?status=a,b` (and `?status[]=a`, handled by the API) all arrive as a list. */
const listOf = <T extends z.ZodType>(item: T) => z.preprocess(toList, z.array(item).max(20));

/** `?unread=true` → `true`. */
const flag = z.enum(['true', 'false']).transform((value) => value === 'true');

/** A blank value in a query string (`?unread=`, as a cleared filter field sends it) means "not given". */
const blankIsAbsent = (value: unknown): unknown => (value === '' ? undefined : value);
const optionalParam = <T extends z.ZodType>(schema: T) =>
  z.preprocess(blankIsAbsent, schema.optional()).optional();

/** Free-text search box; blank means "no search". */
const searchText = z
  .string()
  .trim()
  .max(LIMITS.search.max, {
    error: `Keep the search under ${String(LIMITS.search.max)} characters.`,
  })
  .transform((value) => (value === '' ? undefined : value));

const DATE_HINT = 'Use a date like 2026-09-30, or a full date-time like 2026-09-30T10:00:00Z.';

const isDateOrDateTime = (value: string): boolean =>
  z.iso.date().safeParse(value).success ||
  z.iso.datetime({ offset: true }).safeParse(value).success;

/**
 * A filter boundary: a calendar date (`2026-09-30`, read as a UTC day — the start of it for a lower
 * bound, the last millisecond for an upper bound) or a full ISO date-time (with `Z` or an offset;
 * a `+` must be URL-encoded as `%2B`).
 */
const dateBound = (edge: 'start' | 'end') =>
  z
    .string({ error: DATE_HINT })
    .trim()
    .refine(isDateOrDateTime, { error: DATE_HINT })
    .transform((value) =>
      value.length === 10
        ? new Date(`${value}T${edge === 'start' ? '00:00:00.000' : '23:59:59.999'}Z`)
        : new Date(value),
    );

const pageSize = z.coerce.number().int().min(1).max(LIMITS.page.max).default(LIMITS.page.default);
const pageCursor = optionalParam(z.string().min(1).max(500));

type Range = Record<string, unknown>;
const orderedRange =
  (from: string, to: string) =>
  (value: Range, ctx: z.RefinementCtx): void => {
    const start = value[from];
    const end = value[to];
    if (start instanceof Date && end instanceof Date && start.getTime() > end.getTime()) {
      ctx.addIssue({
        code: 'custom',
        path: [to],
        message: 'The end date must not be before the start date.',
      });
    }
  };

const version = z
  .number({
    error: 'Send the version you loaded, so we can tell if someone else changed this meanwhile.',
  })
  .int()
  .min(1);

// ───────────────────────────── shared DTO pieces ─────────────────────────────

/** A staff member (or customer) as a name + id; the name of an erased account is "Deleted user". */
export const adminStaffRefSchema = z.object({ id: uuidSchema, name: z.string() });
export type AdminStaffRef = z.infer<typeof adminStaffRefSchema>;

/** `GET /admin/admins` — the active staff by name (the audit log's "who" filter). */
export const adminStaffSchema = z.object({
  id: uuidSchema,
  name: z.string(),
  role: z.enum(ADMIN_STAFF_ROLES),
});
export type AdminStaff = z.infer<typeof adminStaffSchema>;

export const adminHistoryEventSchema = z.object({
  id: uuidSchema,
  from: z.string().nullable(),
  to: z.string(),
  at: isoDateTimeSchema,
  actorType: z.enum(ACTOR_TYPES),
  actor: adminStaffRefSchema.nullable(),
  /** What the customer wrote when they withdrew the enquiry (or, in old history, the reason a staff member gave). */
  reason: z.string().nullable(),
});
export type AdminHistoryEvent = z.infer<typeof adminHistoryEventSchema>;

// ───────────────────────────── enquiries ─────────────────────────────

export const ADMIN_ENQUIRY_SORTS = ['newest', 'oldest', 'updated', 'status'] as const;
export type AdminEnquirySort = (typeof ADMIN_ENQUIRY_SORTS)[number];

const enquiryFilterShape = {
  status: listOf(z.enum(ENQUIRY_STATUSES)).optional().describe('Repeat or comma-separate.'),
  unread: optionalParam(flag),
  source: listOf(z.enum(ENQUIRY_SOURCES)).optional(),
  createdFrom: optionalParam(dateBound('start')),
  createdTo: optionalParam(dateBound('end')),
  q: searchText
    .optional()
    .describe('Name, e-mail, phone digits, reference (`ENQ-2026-000042`) or just the number.'),
  hasAttachment: optionalParam(flag),
  sort: z.preprocess(blankIsAbsent, z.enum(ADMIN_ENQUIRY_SORTS).default('newest')),
};

/** `GET /admin/enquiries`. */
export const adminEnquiryListQuerySchema = z
  .object({ ...enquiryFilterShape, limit: pageSize, cursor: pageCursor })
  .superRefine(orderedRange('createdFrom', 'createdTo'));
export type AdminEnquiryListQuery = z.output<typeof adminEnquiryListQuerySchema>;

/** `GET /admin/enquiries/export.csv` — the same filters, no paging. */
export const adminEnquiryExportQuerySchema = z
  .object(enquiryFilterShape)
  .superRefine(orderedRange('createdFrom', 'createdTo'));
export type AdminEnquiryExportQuery = z.output<typeof adminEnquiryExportQuerySchema>;

export const adminEnquiryRowSchema = z.object({
  id: uuidSchema,
  /** `ENQ-2026-000042`. */
  ref: z.string(),
  status: z.enum(ENQUIRY_STATUSES),
  name: z.string(),
  email: z.string(),
  phone: z.string(),
  city: z.string().nullable(),
  /** Only enquiries sent before D-327 have one (the form no longer asks). */
  type: z.enum(ENQUIRY_TYPES).nullable(),
  /** What the customer asked for (D-327): any of them can be `null`. */
  thicknessMm: z.number().int().nullable(),
  quantity: z.number().int().nullable(),
  quantityUnit: z.enum(QUANTITY_UNITS).nullable(),
  size: z.string().nullable(),
  source: z.enum(ENQUIRY_SOURCES),
  /** The first three product names; `productCount` is how many there are in total. */
  productNames: z.array(z.string()),
  productCount: z.number().int(),
  /** No admin has opened it yet. */
  unread: z.boolean(),
  hasAttachment: z.boolean(),
  /** `false` ⇒ the customer has not confirmed the e-mail address yet. */
  contactVerified: z.boolean(),
  /** `true` ⇒ sent without an account. */
  guest: z.boolean(),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
  lastStatusAt: isoDateTimeSchema,
  version: z.number().int(),
});
export type AdminEnquiryRow = z.infer<typeof adminEnquiryRowSchema>;

/** `meta` of the enquiry list. `counts` ignores the `status` filter (it feeds the status tabs). */
export const adminEnquiryListMetaSchema = z.object({
  nextCursor: z.string().nullable(),
  /** Matches of *all* the filters. */
  total: z.number().int(),
  /** Matches of every filter except `status`, per status (all seven statuses are present). */
  counts: z.record(z.enum(ENQUIRY_STATUSES), z.number().int()),
});
export type AdminEnquiryListMeta = z.infer<typeof adminEnquiryListMetaSchema>;

export const adminEnquiryTransitionOptionSchema = z.object({
  to: z.enum(ENQUIRY_STATUSES),
  label: z.string(),
});

export const adminAttachmentSchema = z.object({
  id: uuidSchema,
  filename: z.string(),
  bytes: z.number().int(),
  mimeType: z.string(),
  scanStatus: z.enum(['PENDING', 'CLEAN', 'INFECTED', 'SKIPPED']),
  createdAt: isoDateTimeSchema,
});

export const adminEnquiryDetailSchema = z.object({
  id: uuidSchema,
  ref: z.string(),
  status: z.enum(ENQUIRY_STATUSES),
  /** Only enquiries sent before D-327 have one (the form no longer asks). */
  type: z.enum(ENQUIRY_TYPES).nullable(),
  thicknessMm: z.number().int().nullable(),
  quantity: z.number().int().nullable(),
  quantityUnit: z.enum(QUANTITY_UNITS).nullable(),
  size: z.string().nullable(),
  source: z.enum(ENQUIRY_SOURCES),
  name: z.string(),
  email: z.string(),
  phone: z.string(),
  city: z.string().nullable(),
  message: z.string(),
  /** The account that sent it, when there is one. */
  customerId: uuidSchema.nullable(),
  guest: z.boolean(),
  contactVerified: z.boolean(),
  /** Snapshots taken when the enquiry was sent, with links while the product still exists. */
  products: z.array(
    z.object({
      id: uuidSchema,
      /** `/admin/products/:productId` target; `null` once the product was removed. */
      productId: uuidSchema.nullable(),
      variantId: uuidSchema.nullable(),
      name: z.string(),
      sku: z.string(),
      variantLabel: z.string().nullable(),
      quantityNote: z.string().nullable(),
      /** `/shop/:slug` target; `null` unless the product is published. */
      slug: z.string().nullable(),
    }),
  ),
  /** Files are downloaded through `GET /admin/enquiries/:id/attachments/:attachmentId`; storage keys are never exposed. */
  attachments: z.array(adminAttachmentSchema),
  history: z.array(adminHistoryEventSchema),
  /** What this admin may do next (from the state machine). */
  allowedTransitions: z.array(adminEnquiryTransitionOptionSchema),
  /** Always `false` right after opening (opening marks it read). */
  unread: z.boolean(),
  /** `true` when *this* request was the one that marked it read. */
  wasUnread: z.boolean(),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
  lastStatusAt: isoDateTimeSchema,
  version: z.number().int(),
});
export type AdminEnquiryDetail = z.infer<typeof adminEnquiryDetailSchema>;

/**
 * `POST /admin/enquiries/:id/transition` — the new status and the version the page loaded. Nothing else: there is no
 * reason or message (the customer is told by phone, never by the site, D-349).
 */
export const adminEnquiryTransitionSchema = z.object({
  to: z.enum(ENQUIRY_STATUSES),
  version,
});
export type AdminEnquiryTransitionInput = z.input<typeof adminEnquiryTransitionSchema>;
export type AdminEnquiryTransition = z.output<typeof adminEnquiryTransitionSchema>;

// ───────────────────────────── users (Super Admin) ─────────────────────────────

export const ADMIN_USER_SORTS = ['newest', 'name', 'lastLogin'] as const;
export type AdminUserSort = (typeof ADMIN_USER_SORTS)[number];

/** `GET /super/users`. Erased (`DELETED`) accounts are hidden unless `status=DELETED` is asked for. */
export const adminUserListQuerySchema = z.object({
  q: searchText.optional().describe('Name or e-mail.'),
  role: listOf(z.enum(ROLES)).optional(),
  status: listOf(z.enum(USER_STATUSES)).optional(),
  verified: optionalParam(flag).describe('E-mail address verified.'),
  twoFactor: optionalParam(flag).describe('Two-step verification switched on.'),
  sort: z.preprocess(blankIsAbsent, z.enum(ADMIN_USER_SORTS).default('newest')),
  limit: pageSize,
  cursor: pageCursor,
});
export type AdminUserListQuery = z.output<typeof adminUserListQuerySchema>;

export const adminUserRowSchema = z.object({
  id: uuidSchema,
  name: z.string(),
  email: z.string(),
  role: z.enum(ROLES),
  status: z.enum(USER_STATUSES),
  emailVerified: z.boolean(),
  twoFactorEnabled: z.boolean(),
  hasGoogle: z.boolean(),
  createdAt: isoDateTimeSchema,
  lastLoginAt: isoDateTimeSchema.nullable(),
  /** Enquiries still being worked on (new, in progress, quoted, accepted). */
  openEnquiries: z.number().int(),
});
export type AdminUserRow = z.infer<typeof adminUserRowSchema>;

export const adminUserDetailSchema = adminUserRowSchema.extend({
  hasPassword: z.boolean(),
  /** Signed-in devices right now. */
  activeSessions: z.number().int(),
  enquiryCount: z.number().int(),
  deactivatedAt: isoDateTimeSchema.nullable(),
  /** The internal reason given when the account was deactivated. */
  deactivatedReason: z.string().nullable(),
  anonymizedAt: isoDateTimeSchema.nullable(),
  /** A pending self-service deletion request, if any. */
  deletionRequest: z
    .object({ requestedAt: isoDateTimeSchema, scheduledFor: isoDateTimeSchema })
    .nullable(),
  auditEvents: z.object({
    /** Audit entries this user caused. */
    asActor: z.number().int(),
    /** Audit entries about this user (role changes, deactivation…). */
    asSubject: z.number().int(),
  }),
});
export type AdminUserDetail = z.infer<typeof adminUserDetailSchema>;

/** `POST /super/users/:id/role`. */
export const adminRoleChangeSchema = z.object({
  role: z.enum(ROLES, { error: 'Choose USER, ADMIN or SUPER_ADMIN.' }),
  /** Kept in the audit log — do not put personal data in it. */
  reason: reasonSchema.optional(),
});
export type AdminRoleChangeInput = z.infer<typeof adminRoleChangeSchema>;

/**
 * `POST /super/users/admins` — let a person sign in as an Admin (D-375). The address must be the Google account they will sign in
 * with; the name is optional (Google's own name replaces it at their first sign-in).
 */
export const adminProvisionSchema = z
  .object({
    email: z
      .string({ error: 'Type the Google e-mail address of the new admin.' })
      .trim()
      .toLowerCase()
      .max(254, { error: 'This e-mail address is too long.' })
      .pipe(z.email({ error: 'This is not an e-mail address.' })),
    name: z
      .string()
      .trim()
      .max(100, { error: 'The name is too long.' })
      .optional()
      .transform((value) => (value === '' ? undefined : value)),
  })
  .strict();
export type AdminProvisionInput = z.input<typeof adminProvisionSchema>;

/** `POST /super/users/:id/deactivate`. */
export const adminDeactivateSchema = z.object({
  reason: z
    .string({ error: MSG.reasonRequired })
    .trim()
    .min(1, { error: MSG.reasonRequired })
    .max(LIMITS.reason.max, { error: MSG.reasonTooLong }),
  /** Show the reason to the person in the e-mail that tells them. Default: private. */
  reasonPublic: z.boolean().default(false),
});
export type AdminDeactivateInput = z.input<typeof adminDeactivateSchema>;
export type AdminDeactivate = z.output<typeof adminDeactivateSchema>;

/** `POST /super/users/:id/reactivate`. */
export const adminReactivateSchema = z.object({ reason: reasonSchema.optional() });
export type AdminReactivateInput = z.infer<typeof adminReactivateSchema>;

/** `DELETE /super/users/:id` — erasure by anonymisation. */
export const adminDeleteUserSchema = z.object({
  confirm: z.literal('DELETE', { error: MSG.confirmDelete }),
  reason: reasonSchema.optional(),
});
export type AdminDeleteUserInput = z.input<typeof adminDeleteUserSchema>;
export type AdminDeleteUser = z.output<typeof adminDeleteUserSchema>;

export const adminDeleteUserResultSchema = z.object({
  id: uuidSchema,
  status: z.literal('DELETED'),
  /** Open enquiries that were cancelled first. */
  cancelledItems: z.number().int(),
});

// ───────────────────────────── audit log (Super Admin) ─────────────────────────────

const auditFilterShape = {
  actorId: optionalParam(uuidSchema),
  action: z
    .string()
    .trim()
    .max(100)
    .optional()
    .describe('Prefix match: `product.` finds every product action.'),
  entityType: z.string().trim().max(50).optional(),
  entityId: z.string().trim().max(100).optional(),
  from: optionalParam(dateBound('start')),
  to: optionalParam(dateBound('end')),
  q: searchText.optional().describe('Text contained in the summary.'),
};

/** `GET /super/audit-logs` (newest first). */
export const adminAuditQuerySchema = z
  .object({ ...auditFilterShape, limit: pageSize, cursor: pageCursor })
  .superRefine(orderedRange('from', 'to'));
export type AdminAuditQuery = z.output<typeof adminAuditQuerySchema>;

export const adminAuditRowSchema = z.object({
  id: uuidSchema,
  createdAt: isoDateTimeSchema,
  /** `null` for system events (jobs, anonymous visitors). `role` is the role at the time. */
  actor: z.object({ id: uuidSchema, name: z.string(), role: z.enum(ROLES).nullable() }).nullable(),
  action: z.string(),
  entityType: z.string(),
  entityId: z.string().nullable(),
  summary: z.string().nullable(),
  /** Before/after as stored (minimised — ids and field names, never secrets). */
  diff: z.unknown().nullable(),
  /** Truncated to the network prefix (/24, /48) when it was written. */
  ip: z.string().nullable(),
  requestId: z.string().nullable(),
});
export type AdminAuditRow = z.infer<typeof adminAuditRowSchema>;

// ───────────────────────────── settings (Super Admin) ─────────────────────────────

/**
 * Normalises a WhatsApp number to digits with the country code (`919024780751`), 11–15 digits.
 * Accepts `+91 90247 80751`, `0091 90247 80751`, `090247 80751`, `9024780751` (an Indian mobile gets
 * `91`) and numbers already in the stored form. Returns `null` when it cannot be interpreted.
 */
export function normalizeWhatsappNumber(input: string): string | null {
  const cleaned = input.trim().replace(/[\s().-]/g, '');
  if (cleaned === '') return null;
  const e164 = normalizePhone(cleaned);
  const digits = e164 !== null ? phoneDigits(e164) : /^[1-9]\d+$/.test(cleaned) ? cleaned : null;
  if (digits === null || !/^[1-9]\d{10,14}$/.test(digits)) return null;
  // Every number starting 91 is Indian: a mobile is 10 digits beginning 6–9.
  if (digits.startsWith('91') && !/^91[6-9]\d{9}$/.test(digits)) return null;
  return digits;
}

const whatsappField = z.string({ error: MSG.whatsappInvalid }).transform((value, ctx) => {
  const digits = normalizeWhatsappNumber(value);
  if (digits === null) {
    ctx.addIssue({ code: 'custom', message: MSG.whatsappInvalid });
    return z.NEVER;
  }
  return digits;
});

const blankToNull = (value: unknown): unknown =>
  typeof value === 'string' && value.trim() === '' ? null : value;

/**
 * Google's "Share → Embed a map" dialog hands out a whole `<iframe … src="https://www.google.com/maps/embed?…">`
 * snippet: take its `src` (the owner pastes what they were given). Any other text passes through unchanged.
 */
export const iframeSource = (value: unknown): unknown => {
  if (typeof value !== 'string') return value;
  const match = /<iframe\b[^>]*?\ssrc\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(value);
  return match ? (match[1] ?? match[2] ?? value) : value;
};

const nullableText = (max: number, what: string) =>
  z.preprocess(
    blankToNull,
    z
      .string({ error: `Enter the ${what} as text, or leave it blank to clear it.` })
      .trim()
      .max(max, { error: `Keep the ${what} under ${String(max)} characters.` })
      .nullable(),
  );

const phoneField = z.preprocess(
  blankToNull,
  z
    .string({ error: 'Enter the phone number as text, or leave it blank to clear it.' })
    .trim()
    .max(40, { error: 'Keep the phone number under 40 characters.' })
    .regex(/^[0-9+()\-./,\s]+$/, {
      error: 'Use digits, spaces and + ( ) - . / , only, e.g. +91 90247 80751.',
    })
    .refine((value) => value.replace(/\D/g, '').length >= 6, {
      error: 'Enter a phone number with at least 6 digits.',
      when: (payload) => payload.issues.length === 0,
    })
    .nullable(),
);

const emailField = z.preprocess(blankToNull, emailSchema.nullable());

const httpsUrl = z
  .url({ protocol: /^https$/, error: MSG.urlInvalid })
  .max(2048, { error: MSG.urlInvalid })
  .refine(
    (value) => {
      try {
        const url = new URL(value);
        return url.username === '' && url.password === '';
      } catch {
        return false;
      }
    },
    {
      error: 'Do not put a user name or password in the web address.',
      when: (payload) => payload.issues.length === 0,
    },
  );

const socialLinks = z
  .record(z.string(), httpsUrl, { error: 'Send the links as { "instagram": "https://…" }.' })
  .refine((links) => Object.keys(links).every((key) => /^[a-z][a-z0-9_-]{0,29}$/.test(key)), {
    error: 'Name each link with a short lowercase word such as "instagram" or "youtube".',
  })
  .refine((links) => Object.keys(links).length <= 12, {
    error: 'Add at most 12 social links.',
  });

const roleList = z
  .array(
    z.enum(ADMIN_STAFF_ROLES, {
      error: 'Only ADMIN and SUPER_ADMIN can be required to use two-step verification.',
    }),
    {
      error: 'Send a list such as ["SUPER_ADMIN"].',
    },
  )
  .max(20)
  .transform((roles) => [...new Set(roles)]);

const graceDays = z
  .number({ error: 'Enter a whole number of days, 0 to 60.' })
  .int({ error: 'Enter a whole number of days, 0 to 60.' })
  .min(0, { error: 'Use 0 (erase at once) up to 60 days.' })
  .max(60, { error: 'Use 0 (erase at once) up to 60 days.' });

const switchField = (what: string) => z.boolean({ error: `Say whether ${what} (true or false).` });

/** Turns Zod's "unrecognized key" issue into a message naming the full setting path. */
const unknownSetting = {
  error: (issue: z.core.$ZodRawIssue): string | undefined => {
    if (issue.code !== 'unrecognized_keys') return undefined;
    const parent = (issue.path ?? []).map(String);
    return `Unknown setting: ${issue.keys.map((key) => [...parent, key].join('.')).join(', ')}.`;
  },
};

/**
 * `PUT /super/settings` — partial: send only what changes, grouped like the setting keys
 * (`contact.whatsappNumber` → `{ contact: { whatsappNumber } }`). Blank text clears an optional
 * value; unknown groups or settings are rejected; values are replaced, never merged
 * (`social.links` is sent whole).
 */
export const adminSettingsUpdateSchema = z
  .strictObject(
    {
      contact: z
        .strictObject(
          {
            whatsappNumber: whatsappField.optional(),
            phone: phoneField.optional(),
            email: emailField.optional(),
            address: nullableText(400, 'address').optional(),
            hours: nullableText(200, 'opening hours').optional(),
            mapEmbedUrl: z
              .preprocess((value) => blankToNull(iframeSource(value)), httpsUrl.nullable())
              .optional(),
          },
          unknownSetting,
        )
        .optional(),
      social: z.strictObject({ links: socialLinks.optional() }, unknownSetting).optional(),
      flags: z
        .strictObject(
          {
            newsletter: switchField('the newsletter sign-up is shown').optional(),
          },
          unknownSetting,
        )
        .optional(),
      auth: z
        .strictObject({ twoFactorRequiredRoles: roleList.optional() }, unknownSetting)
        .optional(),
      account: z
        .strictObject({ deletionGraceDays: graceDays.optional() }, unknownSetting)
        .optional(),
    },
    unknownSetting,
  )
  .refine((value) => Object.values(value).some((group) => group && Object.keys(group).length > 0), {
    error: 'Change at least one setting.',
    // a typo'd key is the real problem; do not also say "nothing to change"
    when: (payload) => payload.issues.length === 0,
  });
export type AdminSettingsUpdate = z.output<typeof adminSettingsUpdateSchema>;
export type AdminSettingsUpdateInput = z.input<typeof adminSettingsUpdateSchema>;

/** The settings a Super Admin can edit, grouped by the prefix of their key. */
export const adminSettingsSchema = z.object({
  contact: z.object({
    /** Digits with the country code, e.g. `919024780751`. */
    whatsappNumber: z.string(),
    phone: z.string().nullable(),
    email: z.string().nullable(),
    address: z.string().nullable(),
    hours: z.string().nullable(),
    mapEmbedUrl: z.string().nullable(),
  }),
  social: z.object({ links: z.record(z.string(), z.string()) }),
  flags: z.object({ newsletter: z.boolean() }),
  auth: z.object({ twoFactorRequiredRoles: z.array(z.enum(ADMIN_STAFF_ROLES)) }),
  account: z.object({ deletionGraceDays: z.number().int() }),
});
export type AdminSettings = z.infer<typeof adminSettingsSchema>;

/** `GET` / `PUT /super/settings`. */
export const adminSettingsResponseSchema = z.object({
  settings: adminSettingsSchema,
  /** When each *saved* setting last changed (settings still on their default are absent). */
  updatedAt: z.record(z.string(), isoDateTimeSchema),
  /**
   * The roles the server actually forces to use two-step verification right now. This comes from the
   * `TWO_FACTOR_REQUIRED_ROLES` environment variable; `auth.twoFactorRequiredRoles` records the
   * policy the owner wants and is not yet read by the sign-in guard.
   */
  enforcedTwoFactorRoles: z.array(z.enum(ROLES)),
  /** `https://wa.me/…` for the saved WhatsApp number (handy for a "test this link" button). */
  whatsappLink: z.string(),
});
export type AdminSettingsResponse = z.infer<typeof adminSettingsResponseSchema>;
