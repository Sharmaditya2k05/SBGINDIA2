import type { EnquirySource, EnquiryType } from '@sbg/shared/constants';

/** Only an enquiry sent before D-327 has one: the detail page still says what it was. */
export const ENQUIRY_TYPE_LABELS: Readonly<Record<EnquiryType, string>> = {
  RESIDENTIAL: 'Residential',
  COMMERCIAL: 'Commercial',
  DEALER: 'Dealer / trade',
  OTHER: 'Other',
};

export const ENQUIRY_SOURCE_LABELS: Readonly<Record<EnquirySource, string>> = {
  CONTACT_FORM: 'Contact form',
  PRODUCT_PAGE: 'Product page',
};
