import type { AdminAttribute, AdminAttributeValue } from '@sbg/shared/schemas';
import type { ValueOrderItem } from './api';

const SWATCH = /^#[0-9a-fA-F]{6}$/;

/** `#rrggbb` (either case) — what the API accepts for a swatch. */
export const isHexColour = (value: string): boolean => SWATCH.test(value.trim());

/** Colour attributes carry swatches: the built-in colour family, or a custom key containing colo(u)r. */
export const isColourAttribute = (attribute: Pick<AdminAttribute, 'key'>): boolean =>
  attribute.key === 'color-family' || /colou?r/.test(attribute.key);

/** The swatch text typed by a person → what to send: `#RRGGBB` upper-cased, or `null` for none. */
export function parseSwatch(
  input: string,
): { ok: true; hex: string | null } | { ok: false; message: string } {
  const text = input.trim();
  if (text === '') return { ok: true, hex: null };
  // forgive a missing "#": "8a8d92" is clearly meant as a colour
  const withHash = /^[0-9a-fA-F]{6}$/.test(text) ? `#${text}` : text;
  if (!SWATCH.test(withHash)) {
    return { ok: false, message: 'Enter a colour as #RRGGBB, like #8A8D92.' };
  }
  return { ok: true, hex: withHash.toUpperCase() };
}

const byOrder = (a: AdminAttributeValue, b: AdminAttributeValue): number =>
  a.sortOrder - b.sortOrder || a.label.localeCompare(b.label, 'en') || a.id.localeCompare(b.id);

/** An attribute's values in the order the shop shows them. */
export const sortedValues = (attribute: AdminAttribute): AdminAttributeValue[] =>
  [...attribute.values].sort(byOrder);

/**
 * The order request that moves a value one place up or down, or `null` at that end. All values are
 * sent with their new position (0…n-1), so the numbering stays dense.
 */
export function moveValue(
  attribute: AdminAttribute,
  valueId: string,
  direction: 'up' | 'down',
): ValueOrderItem[] | null {
  const values = sortedValues(attribute);
  const from = values.findIndex((value) => value.id === valueId);
  const to = direction === 'up' ? from - 1 : from + 1;
  const mover = values[from];
  const other = values[to];
  if (from < 0 || !mover || !other) return null;
  const next = [...values];
  next[from] = other;
  next[to] = mover;
  return next.map((value, position) => ({ id: value.id, sortOrder: position }));
}

/** The attribute as it will look once `items` are applied (the optimistic update). */
export function applyValueOrder(
  attribute: AdminAttribute,
  items: readonly ValueOrderItem[],
): AdminAttribute {
  const positions = new Map(items.map((item) => [item.id, item.sortOrder]));
  return {
    ...attribute,
    values: attribute.values.map((value) => {
      const sortOrder = positions.get(value.id);
      return sortOrder === undefined ? value : { ...value, sortOrder };
    }),
  };
}

/** Whether anything still uses the value (products or variants): it cannot be deleted, only hidden. */
export const valueInUse = (value: Pick<AdminAttributeValue, 'usage'>): boolean =>
  value.usage.products + value.usage.variants > 0;

/** Whether anything uses any value of the attribute. */
export const attributeInUse = (attribute: Pick<AdminAttribute, 'values'>): boolean =>
  attribute.values.some(valueInUse);
