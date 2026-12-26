import type { DiscountType } from '@sbg/shared/constants';
import { applyDiscount, isDiscountActive, percentOff } from '@sbg/shared/pricing';
import type { AdminDiscount, AdminDiscountCreateInput, FieldIssue } from '@sbg/shared/schemas';
import {
  formatPercentInput,
  formatRupeesInput,
  parsePercent,
  parseRupees,
} from '@/lib/admin/products/money';

/** A discount as the dialog holds it: percent or rupees as typed, dates as `datetime-local` text. */
export interface DiscountFormValues {
  type: DiscountType;
  /** Percent for a percentage discount, rupees for a flat one. */
  value: string;
  label: string;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
}

export const EMPTY_DISCOUNT: DiscountFormValues = {
  type: 'PERCENTAGE',
  value: '',
  label: '',
  startsAt: '',
  endsAt: '',
  isActive: true,
};

const pad = (n: number): string => String(n).padStart(2, '0');

/** An ISO moment as the local `YYYY-MM-DDTHH:mm` a `datetime-local` input shows. */
export function toLocalInput(iso: string | null): string {
  if (iso === null) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** A `datetime-local` value (local time) → an ISO moment with its offset, or `null` when empty/unreadable. */
export function fromLocalInput(text: string): string | null {
  if (text.trim() === '') return null;
  const date = new Date(text);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function toDiscountValues(discount: AdminDiscount): DiscountFormValues {
  return {
    type: discount.type,
    value:
      discount.type === 'PERCENTAGE'
        ? formatPercentInput(discount.value)
        : formatRupeesInput(discount.value),
    label: discount.label ?? '',
    startsAt: toLocalInput(discount.startsAt),
    endsAt: toLocalInput(discount.endsAt),
    isActive: discount.isActive,
  };
}

export interface DiscountPayload {
  type: DiscountType;
  value: number;
  label: string | null;
  startsAt: string | null;
  endsAt: string | null;
  isActive: boolean;
}

/** A discount body whose amount may be missing (it could not be read): what the preview can still use. */
export type DiscountDraft = Omit<DiscountPayload, 'value'> & { value?: number };

/** The API's body for a discount (basis points or paise, ISO dates), and what could not be read. */
export function buildDiscount(values: DiscountFormValues): {
  payload: DiscountDraft;
  issues: FieldIssue[];
} {
  const issues: FieldIssue[] = [];
  const payload: DiscountDraft = {
    type: values.type,
    label: values.label.trim() === '' ? null : values.label,
    isActive: values.isActive,
    startsAt: fromLocalInput(values.startsAt),
    endsAt: fromLocalInput(values.endsAt),
  };
  if (values.type === 'PERCENTAGE') {
    const parsed = parsePercent(values.value);
    if (parsed.ok) payload.value = parsed.basisPoints;
    else issues.push({ path: 'value', message: parsed.message });
  } else {
    const parsed = parseRupees(values.value);
    if (parsed.ok && parsed.minor > 0) payload.value = parsed.minor;
    else {
      issues.push({
        path: 'value',
        message: parsed.ok ? 'The discount must be above ₹0.' : parsed.message,
      });
    }
  }
  if (values.startsAt.trim() !== '' && payload.startsAt === null) {
    issues.push({ path: 'startsAt', message: 'Enter a valid start date and time.' });
  }
  if (values.endsAt.trim() !== '' && payload.endsAt === null) {
    issues.push({ path: 'endsAt', message: 'Enter a valid end date and time.' });
  }
  return { payload, issues };
}

/** The body for `POST …/discounts` (the fields the create schema takes). */
export const toCreateInput = (payload: DiscountPayload): AdminDiscountCreateInput => ({
  type: payload.type,
  value: payload.value,
  label: payload.label,
  startsAt: payload.startsAt,
  endsAt: payload.endsAt,
  isActive: payload.isActive,
});

/** Only what differs from the saved discount (what the PATCH request carries). */
export function discountPatch(
  values: DiscountFormValues,
  saved: DiscountFormValues,
): Partial<DiscountPayload> {
  const next = buildDiscount(values).payload;
  const before = buildDiscount(saved).payload;
  const patch: Partial<DiscountPayload> = {};
  if (next.type !== before.type) patch.type = next.type;
  if (next.value !== undefined && next.value !== before.value) patch.value = next.value;
  if (next.label !== before.label) patch.label = next.label;
  if (next.startsAt !== before.startsAt) patch.startsAt = next.startsAt;
  if (next.endsAt !== before.endsAt) patch.endsAt = next.endsAt;
  if (next.isActive !== before.isActive) patch.isActive = next.isActive;
  return patch;
}

export interface DiscountPreview {
  baseMinor: number;
  finalMinor: number;
  percentOff: number;
}

/** What the product's own price becomes under this discount (null for price on request). */
export function previewDiscount(
  product: { priceUnit: string; basePriceMinor: number | null },
  payload: Pick<DiscountDraft, 'type' | 'value'>,
): DiscountPreview | null {
  if (product.priceUnit === 'ON_REQUEST' || product.basePriceMinor === null) return null;
  if (payload.value === undefined) return null;
  const finalMinor = applyDiscount(product.basePriceMinor, {
    type: payload.type,
    value: payload.value,
  });
  return {
    baseMinor: product.basePriceMinor,
    finalMinor,
    percentOff: percentOff(product.basePriceMinor, finalMinor),
  };
}

export type DiscountWindow = 'live' | 'scheduled' | 'ended' | 'off';

/** Is a discount running now, still to start, over, or switched off? (the browser's clock, as a hint) */
export function discountWindow(
  discount: { isActive: boolean; startsAt: string | null; endsAt: string | null },
  now: Date = new Date(),
): DiscountWindow {
  if (!discount.isActive) return 'off';
  // only the window matters here: the amount is irrelevant to whether it runs
  if (isDiscountActive({ type: 'FLAT', value: 1, ...discount }, now)) return 'live';
  if (discount.startsAt !== null && now.getTime() < new Date(discount.startsAt).getTime()) {
    return 'scheduled';
  }
  return 'ended';
}
