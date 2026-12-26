import { z } from 'zod';
import { uuidSchema } from './common';
import { MSG } from './messages';

/** International format, digits only, no "+" (what `wa.me` wants). Bare Indian mobiles get `91`. */
export const whatsappNumberSchema = z
  .string({ error: MSG.whatsappInvalid })
  .trim()
  .transform((value) => {
    const digits = value.replace(/\D/g, '');
    return /^[6-9]\d{9}$/.test(digits) ? `91${digits}` : digits;
  })
  .refine((digits) => /^[1-9]\d{9,14}$/.test(digits), { error: MSG.whatsappInvalid });

const httpsUrl = z.url({ protocol: /^https$/, error: MSG.urlInvalid });

/** Response of GET /site/settings/public. */
export const publicSettingsSchema = z.object({
  whatsappNumber: whatsappNumberSchema,
  phone: z.string().nullable(),
  email: z.string().nullable(),
  address: z.string().nullable(),
  hours: z.string().nullable(),
  mapEmbedUrl: z.string().nullable(),
  social: z.record(z.string(), z.string()),
  featuredProductIds: z.array(uuidSchema),
  flags: z.object({ newsletter: z.boolean() }),
});
export type PublicSettings = z.infer<typeof publicSettingsSchema>;

/** Super Admin → Settings form. */
export const updateSettingsSchema = z
  .object({
    whatsappNumber: whatsappNumberSchema,
    phone: z.string().trim().max(40).nullable(),
    email: z.email({ error: MSG.emailInvalid }).nullable(),
    address: z.string().trim().max(400).nullable(),
    hours: z.string().trim().max(200).nullable(),
    mapEmbedUrl: httpsUrl.nullable(),
    social: z.record(z.string(), httpsUrl),
    flags: z.object({ newsletter: z.boolean() }),
    deletionGraceDays: z.number().int().min(0).max(60),
    twoFactorRequiredRoles: z.array(z.enum(['ADMIN', 'SUPER_ADMIN'])),
  })
  .partial();
export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;
