import { LIMITS } from '../constants/limits';

/**
 * Every user-facing validation message lives here. Schemas use these strings.
 * Messages are specific and actionable — never just "invalid".
 */
export const MSG = {
  required: 'This field is required.',
  emailInvalid: 'Enter a valid email address, like name@example.com.',
  emailTooLong: 'That email address is too long.',
  passwordTooShort: `Use at least ${String(LIMITS.password.min)} characters.`,
  passwordTooLong: `Use at most ${String(LIMITS.password.max)} characters.`,
  passwordsMismatch: 'The two passwords do not match.',
  passwordReused: 'Choose a new password that is different from the current one.',
  nameTooShort: `Enter your full name (at least ${String(LIMITS.name.min)} characters).`,
  nameTooLong: `Keep the name under ${String(LIMITS.name.max)} characters.`,
  phoneInvalid: 'Enter a valid phone number: 10 digits for India, or include the +country code.',
  termsRequired: 'Please accept the Terms and Privacy Policy to continue.',
  consentRequired: 'Please confirm that we may contact you about this enquiry.',
  messageTooShort: `Tell us a little more (at least ${String(LIMITS.message.min)} characters).`,
  messageTooLong: `Please keep the message under ${String(LIMITS.message.max)} characters.`,
  cityTooLong: `Keep the city under ${String(LIMITS.city.max)} characters.`,
  reasonTooLong: `Keep the reason under ${String(LIMITS.reason.max)} characters.`,
  reasonRequired: 'Please give a reason.',
  tokenInvalid: 'This link is invalid or has expired. Request a new one.',
  codeInvalid: 'Enter the 6-digit code from your authenticator app, or a recovery code.',
  otpInvalid: 'Enter the 6-digit code we emailed you.',
  confirmDelete: 'Type DELETE (in capitals) to confirm.',
  credentialRequired: 'Enter your password or the one-time code to confirm.',
  idInvalid: 'That identifier is not valid.',
  slugInvalid: 'Use lowercase letters, numbers and single hyphens only.',
  whatsappInvalid: 'Enter the WhatsApp number with country code, e.g. 919024780751.',
  urlInvalid: 'Enter a full web address starting with https://',
  quantityInvalid: 'Enter a quantity greater than zero.',
  priceInvalid: 'Enter a price of zero or more.',
} as const;
