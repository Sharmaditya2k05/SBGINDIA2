import { z } from 'zod';
import {
  ACTOR_TYPES,
  ENQUIRY_SOURCES,
  ENQUIRY_STATUSES,
  ENQUIRY_TYPES,
  QUANTITY_UNITS,
} from '../constants/enums';
import { LIMITS } from '../constants/limits';
import {
  captchaTokenSchema,
  emailSchema,
  isoDateTimeSchema,
  nameSchema,
  phoneSchema,
  reasonSchema,
  slugSchema,
  uuidSchema,
} from './common';
import { MSG } from './messages';

// ─────────────────────────────── Create (public) ───────────────────────────────

export const enquiryProductInputSchema = z.object({
  slug: slugSchema,
  variantId: uuidSchema.optional(),
  quantityNote: z.string().trim().max(200).optional(),
});

/**
 * What the customer needs (D-327): thickness in millimetres, a quantity with its unit, and a size. Each is optional;
 * the form sends a field only when it was filled in. A quantity needs its unit.
 */
const requirementFields = {
  thicknessMm: z
    .number({ error: 'Enter the thickness in millimetres, like 18.' })
    .int({ error: 'Enter a whole number of millimetres, like 18.' })
    .min(LIMITS.enquiryThicknessMm.min, { error: 'The thickness must be at least 1 mm.' })
    .max(LIMITS.enquiryThicknessMm.max, { error: 'The thickness cannot be more than 500 mm.' })
    .optional(),
  quantity: z
    .number({ error: 'Enter the quantity as a number, like 250.' })
    .int({ error: 'Enter a whole number, like 250.' })
    .min(LIMITS.enquiryQuantity.min, { error: 'The quantity must be at least 1.' })
    .max(LIMITS.enquiryQuantity.max, { error: 'That quantity is too large.' })
    .optional(),
  quantityUnit: z.enum(QUANTITY_UNITS).optional(),
  size: z
    .string()
    .trim()
    .max(LIMITS.enquirySize.max, { error: 'Keep the size under 80 characters.' })
    .optional(),
};

/**
 * The contact form / "Enquiry" button. Guests and signed-in customers use the same shape.
 * `website` is a honeypot: humans never see it, bots fill it.
 */
export const enquiryCreateBaseSchema = z.object({
  name: nameSchema,
  phone: phoneSchema,
  email: emailSchema,
  city: z.string().trim().max(LIMITS.city.max, { error: MSG.cityTooLong }).optional(),
  ...requirementFields,
  message: z
    .string({ error: MSG.required })
    .trim()
    .min(LIMITS.message.min, { error: MSG.messageTooShort })
    .max(LIMITS.message.max, { error: MSG.messageTooLong }),
  products: z.array(enquiryProductInputSchema).max(10).default([]),
  source: z.enum(ENQUIRY_SOURCES).default('CONTACT_FORM'),
  consent: z.boolean().refine((value) => value, { error: MSG.consentRequired }),
  website: z.string().max(200).optional(),
  captchaToken: captchaTokenSchema,
});

/** The base schema is what the contact form `pick`s its fields from (a refined schema cannot be picked). */
export const enquiryCreateSchema = enquiryCreateBaseSchema.superRefine((value, ctx) => {
  if (value.quantity !== undefined && value.quantityUnit === undefined) {
    ctx.addIssue({ code: 'custom', path: ['quantityUnit'], message: 'Choose sq ft or slabs.' });
  }
  if (value.quantityUnit !== undefined && value.quantity === undefined) {
    ctx.addIssue({ code: 'custom', path: ['quantity'], message: 'Enter the quantity.' });
  }
});
export type EnquiryCreateInput = z.input<typeof enquiryCreateSchema>;
export type EnquiryCreate = z.output<typeof enquiryCreateSchema>;

export const enquiryCreatedSchema = z.object({
  ref: z.string(),
  status: z.enum(ENQUIRY_STATUSES),
  /** True when an attachment was saved with the enquiry. */
  attachmentSaved: z.boolean(),
});

// ─────────────────────────────── Customer views ───────────────────────────────

export const statusEventSchema = z.object({
  status: z.string(),
  at: isoDateTimeSchema,
  actor: z.enum(ACTOR_TYPES),
  /** Only what the customer wrote themselves when they withdrew the enquiry; staff changes carry no words. */
  reason: z.string().nullable(),
});
export type StatusEvent = z.infer<typeof statusEventSchema>;

export const enquirySummarySchema = z.object({
  id: uuidSchema,
  ref: z.string(),
  status: z.enum(ENQUIRY_STATUSES),
  /** Only enquiries sent before D-327 have one (the form no longer asks). */
  type: z.enum(ENQUIRY_TYPES).nullable(),
  thicknessMm: z.number().int().nullable(),
  quantity: z.number().int().nullable(),
  quantityUnit: z.enum(QUANTITY_UNITS).nullable(),
  size: z.string().nullable(),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
  productNames: z.array(z.string()),
  canWithdraw: z.boolean(),
});
export type EnquirySummary = z.infer<typeof enquirySummarySchema>;

export const enquiryDetailSchema = enquirySummarySchema.extend({
  name: z.string(),
  phone: z.string(),
  email: z.string(),
  city: z.string().nullable(),
  message: z.string(),
  products: z.array(
    z.object({
      name: z.string(),
      sku: z.string(),
      variantLabel: z.string().nullable(),
      quantityNote: z.string().nullable(),
      slug: z.string().nullable(),
    }),
  ),
  attachments: z.array(z.object({ id: uuidSchema, filename: z.string(), bytes: z.number().int() })),
  timeline: z.array(statusEventSchema),
  /** Optimistic-lock counter the client echoes back when withdrawing. */
  version: z.number().int(),
});
export type EnquiryDetail = z.infer<typeof enquiryDetailSchema>;

export const withdrawSchema = z.object({
  reason: reasonSchema.optional(),
  version: z.number().int().min(1),
});
export type WithdrawInput = z.infer<typeof withdrawSchema>;
