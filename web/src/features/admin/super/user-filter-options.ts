import type { Role, UserStatus } from '@sbg/shared/constants';
import type { AdminUserSort } from '@sbg/shared/schemas';
import type { SelectOption } from '@/components/ui/Select';
import { ROLE_LABELS, USER_STATUS_LABELS } from '@/lib/status';

/** Radix Select items need a non-empty value: this stands for "no filter". */
export const ANY = '__any';

export const ROLE_FILTER: readonly SelectOption[] = [
  { value: ANY, label: 'Any role' },
  ...(['USER', 'ADMIN', 'SUPER_ADMIN'] as Role[]).map((role) => ({
    value: role,
    label: ROLE_LABELS[role],
  })),
];

export const STATUS_FILTER: readonly SelectOption[] = [
  { value: ANY, label: 'Any status (erased hidden)' },
  ...(['ACTIVE', 'DEACTIVATED', 'PENDING_DELETION', 'DELETED'] as UserStatus[]).map((status) => ({
    value: status,
    label: status === 'DELETED' ? 'Erased' : USER_STATUS_LABELS[status],
  })),
];

export const VERIFIED_FILTER: readonly SelectOption[] = [
  { value: ANY, label: 'Verified or not' },
  { value: 'true', label: 'E-mail verified' },
  { value: 'false', label: 'E-mail not verified' },
];

export const TWO_FACTOR_FILTER: readonly SelectOption[] = [
  { value: ANY, label: 'Two-step on or off' },
  { value: 'true', label: 'Two-step on' },
  { value: 'false', label: 'Two-step off' },
];

export const USER_SORTS: readonly { value: AdminUserSort; label: string }[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'name', label: 'Name (A–Z)' },
  { value: 'lastLogin', label: 'Last sign-in' },
];

export const triState = (value: boolean | null): string => (value === null ? ANY : String(value));
