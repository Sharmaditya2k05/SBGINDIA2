import { z } from 'zod';
import { LIMITS } from '../constants/limits';
import { normalizePhone } from '../utils/phone';
import { MSG } from './messages';

/** Trimmed, lower-cased, RFC-shaped e-mail. */
export const emailSchema = z
  .string({ error: MSG.required })
  .trim()
  .toLowerCase()
  .max(LIMITS.email.max, { error: MSG.emailTooLong })
  .pipe(z.email({ error: MSG.emailInvalid }));

/** Length only — strength is judged server-side (breach list) and by the UI meter. No composition rules (NIST 800-63B). */
export const passwordSchema = z
  .string({ error: MSG.required })
  .min(LIMITS.password.min, { error: MSG.passwordTooShort })
  .max(LIMITS.password.max, { error: MSG.passwordTooLong });

export const nameSchema = z
  .string({ error: MSG.required })
  .trim()
  .min(LIMITS.name.min, { error: MSG.nameTooShort })
  .max(LIMITS.name.max, { error: MSG.nameTooLong });

/** Accepts common Indian/international formats, outputs E.164 (`+919876543210`). */
export const phoneSchema = z
  .string({ error: MSG.required })
  .trim()
  .refine((value) => normalizePhone(value) !== null, { error: MSG.phoneInvalid })
  .transform((value) => normalizePhone(value) ?? value);

/** Optional phone: empty string / null / undefined all mean "no phone". */
export const optionalPhoneSchema = z.preprocess(
  (value) => (value === '' || value === undefined ? null : value),
  phoneSchema.nullable(),
);

export const uuidSchema = z.uuid({ error: MSG.idInvalid });

export const slugSchema = z
  .string({ error: MSG.required })
  .trim()
  .min(1, { error: MSG.required })
  .max(LIMITS.slug.max)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, { error: MSG.slugInvalid });

export const cursorSchema = z.string().min(1).max(500);

export const paginationQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(LIMITS.page.max).default(LIMITS.page.default),
  cursor: cursorSchema.optional(),
});
export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

/** Integer minor units (paise). */
export const minorMoneySchema = z
  .number({ error: MSG.priceInvalid })
  .int()
  .min(0, { error: MSG.priceInvalid });

export const reasonSchema = z.string().trim().max(LIMITS.reason.max, { error: MSG.reasonTooLong });

export const isoDateTimeSchema = z.iso.datetime({ offset: true });

/** Path param `{ id }`. */
export const idParamSchema = z.object({ id: uuidSchema });

/** Optional captcha token sent by forms when Turnstile/hCaptcha is enabled. */
export const captchaTokenSchema = z.string().max(4096).optional();
