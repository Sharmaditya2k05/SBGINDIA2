/** The API overwrites a forgotten customer's e-mail with an address on this reserved domain. */
export const ERASED_EMAIL_DOMAIN = '@anonymized.invalid';

export const isErasedContact = (email: string): boolean =>
  email.toLowerCase().endsWith(ERASED_EMAIL_DOMAIN);
