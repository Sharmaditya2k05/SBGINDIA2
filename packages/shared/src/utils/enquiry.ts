import type { QuantityUnit } from '../constants/enums';

/**
 * What a customer asked for in the contact form (D-327): the thickness they want, how much, and the size. All three
 * are optional; an enquiry with none of them is just a message.
 */
export interface EnquiryRequirement {
  thicknessMm: number | null;
  quantity: number | null;
  quantityUnit: QuantityUnit | null;
  size: string | null;
}

/** "sq ft" / "slabs" (or the singular for one slab). */
export function quantityUnitLabel(unit: QuantityUnit, quantity: number): string {
  if (unit === 'SQ_FT') return 'sq ft';
  return quantity === 1 ? 'slab' : 'slabs';
}

/** `18 mm`, or `null` when no thickness was given. */
export function formatThickness(
  requirement: Pick<EnquiryRequirement, 'thicknessMm'>,
): string | null {
  return requirement.thicknessMm ? `${String(requirement.thicknessMm)} mm` : null;
}

/** `250 sq ft` / `12 slabs`, or `null` when no quantity was given. */
export function formatQuantity(
  requirement: Pick<EnquiryRequirement, 'quantity' | 'quantityUnit'>,
): string | null {
  if (!requirement.quantity) return null;
  const unit = quantityUnitLabel(requirement.quantityUnit ?? 'SQ_FT', requirement.quantity);
  return `${new Intl.NumberFormat('en-IN').format(requirement.quantity)} ${unit}`;
}

/** The parts that were given, in reading order: `['18 mm', '250 sq ft', '8 × 4 ft']`. */
export function enquiryRequirementParts(requirement: EnquiryRequirement): string[] {
  return [
    formatThickness(requirement),
    formatQuantity(requirement),
    requirement.size?.trim() || null,
  ].filter((part): part is string => part !== null && part !== '');
}

/** One line for lists and e-mails: `18 mm · 250 sq ft · 8 × 4 ft`, or `null` when nothing was given. */
export function formatEnquiryRequirement(requirement: EnquiryRequirement): string | null {
  const parts = enquiryRequirementParts(requirement);
  return parts.length > 0 ? parts.join(' · ') : null;
}
