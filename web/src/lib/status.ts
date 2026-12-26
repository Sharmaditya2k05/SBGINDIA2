import type {
  Availability,
  EnquiryStatus,
  ProductStatus,
  Role,
  UserStatus,
} from '@sbg/shared/constants';
import { ENQUIRY_STATUS_LABELS } from '@sbg/shared/state';
import type { PillTone } from '@/components/ui/StatusPill';

/**
 * Words and colours for every status the account area and the back-office show. Labels are English
 * (the back-office is English-only, D-123; customer-facing status labels come from `@sbg/shared`
 * so e-mails and the UI never disagree). The tone is a hint, never the only cue — `StatusPill`
 * always prints the label.
 */

export { ENQUIRY_STATUS_LABELS };

export const ENQUIRY_STATUS_TONE: Readonly<Record<EnquiryStatus, PillTone>> = {
  NEW: 'accent',
  IN_PROGRESS: 'info',
  QUOTED: 'info',
  ACCEPTED: 'success',
  REJECTED: 'danger',
  CANCELLED: 'neutral',
  CLOSED: 'neutral',
};

export const PRODUCT_STATUS_LABELS: Readonly<Record<ProductStatus, string>> = {
  DRAFT: 'Draft',
  PUBLISHED: 'Published',
  ARCHIVED: 'Archived',
};

export const PRODUCT_STATUS_TONE: Readonly<Record<ProductStatus, PillTone>> = {
  DRAFT: 'warn',
  PUBLISHED: 'success',
  ARCHIVED: 'neutral',
};

export const AVAILABILITY_LABELS: Readonly<Record<Availability, string>> = {
  IN_STOCK: 'In stock',
  LOW_STOCK: 'Low stock',
  MADE_TO_ORDER: 'Made to order',
  OUT_OF_STOCK: 'Out of stock',
};

export const AVAILABILITY_TONE: Readonly<Record<Availability, PillTone>> = {
  IN_STOCK: 'success',
  LOW_STOCK: 'warn',
  MADE_TO_ORDER: 'info',
  OUT_OF_STOCK: 'danger',
};

export const USER_STATUS_LABELS: Readonly<Record<UserStatus, string>> = {
  ACTIVE: 'Active',
  DEACTIVATED: 'Deactivated',
  PENDING_DELETION: 'Pending deletion',
  DELETED: 'Deleted',
};

export const USER_STATUS_TONE: Readonly<Record<UserStatus, PillTone>> = {
  ACTIVE: 'success',
  DEACTIVATED: 'warn',
  PENDING_DELETION: 'danger',
  DELETED: 'neutral',
};

export const ROLE_LABELS: Readonly<Record<Role, string>> = {
  USER: 'Customer',
  ADMIN: 'Admin',
  SUPER_ADMIN: 'Super Admin',
};

export const ROLE_TONE: Readonly<Record<Role, PillTone>> = {
  USER: 'neutral',
  ADMIN: 'info',
  SUPER_ADMIN: 'accent',
};
