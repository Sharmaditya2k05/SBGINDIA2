import { enquiryCreateBaseSchema } from '@sbg/shared/schemas';
import type { z } from 'zod';

/**
 * The visible fields of the enquiry form, validated with the very schema the API uses — one set of
 * rules, one set of (localisable) messages. The products, the quantity's unit, the source, the honeypot and the
 * captcha token are not form fields; they are added when the request is built.
 */
export const enquiryFormSchema = enquiryCreateBaseSchema.pick({
  name: true,
  phone: true,
  email: true,
  city: true,
  thicknessMm: true,
  quantity: true,
  size: true,
  message: true,
  consent: true,
});

export type EnquiryFormInput = z.input<typeof enquiryFormSchema>;
export type EnquiryFormValues = z.output<typeof enquiryFormSchema>;

export { checkAttachment } from './attachment';
export type { AttachmentProblem } from './attachment';
