/**
 * The Legal Disclaimer a visitor accepts the first time they open the site (D-372). Dependency-free on purpose (no React, no
 * zod): the build tooling and the first page load import it.
 */

/**
 * Which wording of the disclaimer was accepted. It is the disclaimer's own effective date (18-10-2016, written as
 * year-month-day). Change it whenever the text changes in a way that needs a fresh acceptance: every visitor is then asked again.
 */
export const LEGAL_DISCLAIMER_VERSION = '2016-10-18';

/** The cookie choice that goes with the acceptance. `all` = analytics cookies allowed; `essential` = only what the site needs. */
export const LEGAL_COOKIE_CHOICES = ['all', 'essential'] as const;
export type LegalCookieChoice = (typeof LEGAL_COOKIE_CHOICES)[number];
