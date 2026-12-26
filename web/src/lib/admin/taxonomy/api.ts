import type { AdminAttribute, AdminAttributeValue, AdminCategory } from '@sbg/shared/schemas';
import { apiFetch } from '@/lib/api/client';

/** What `POST /admin/categories` takes. Everything but the name is optional; blank text clears. */
export interface CategoryInput {
  name: string;
  /** Generated from the name (and made unique) when left out. */
  slug?: string;
  description?: string | null;
  /** Top-level categories only: categories nest at most two levels deep. */
  parentId?: string | null;
  imageAssetId?: string | null;
  sortOrder?: number;
  isActive?: boolean;
}

/** `PATCH /admin/categories/:id` — only the fields that change. */
export type CategoryPatch = Partial<CategoryInput>;

/** One entry of `PUT /admin/categories/order`. */
export interface CategoryOrderItem {
  id: string;
  parentId: string | null;
  sortOrder: number;
}

export interface AttributeInput {
  name: string;
  /** Lowercase kebab-case; generated from the name when left out. */
  key?: string;
  isFilterable?: boolean;
  isMulti?: boolean;
}

export type AttributePatch = Partial<AttributeInput>;

export interface ValueInput {
  label: string;
  /** Generated from the label when left out (unique within the attribute). */
  slug?: string;
  /** `#RRGGBB`; only colour attributes accept it. */
  swatchHex?: string | null;
  isActive?: boolean;
}

export type ValuePatch = Partial<ValueInput>;

export interface ValueOrderItem {
  id: string;
  sortOrder: number;
}

const categoryPath = (id: string): string => `/admin/categories/${encodeURIComponent(id)}`;
const attributePath = (id: string): string => `/admin/attributes/${encodeURIComponent(id)}`;
const valuePath = (attributeId: string, valueId: string): string =>
  `${attributePath(attributeId)}/values/${encodeURIComponent(valueId)}`;

// ── Categories ────────────────────────────────────────────────────────────────────────────────

/** A flat list ordered by `sortOrder` (ties by name); `parentId` makes the tree. */
export const fetchCategories = (signal?: AbortSignal): Promise<AdminCategory[]> =>
  apiFetch<AdminCategory[]>('/admin/categories', { signal });

export const createCategory = (
  body: CategoryInput,
  idempotencyKey: string,
): Promise<AdminCategory> =>
  apiFetch<AdminCategory>('/admin/categories', { method: 'POST', body, idempotencyKey });

export const updateCategory = (id: string, body: CategoryPatch): Promise<AdminCategory> =>
  apiFetch<AdminCategory>(categoryPath(id), { method: 'PATCH', body });

/** `409` (with counts) while live products, products in the trash or sub-categories still use it. */
export const deleteCategory = (id: string): Promise<void> =>
  apiFetch<void>(categoryPath(id), { method: 'DELETE' });

/** Re-parents / re-orders the listed categories and answers the whole list. */
export const putCategoryOrder = (items: readonly CategoryOrderItem[]): Promise<AdminCategory[]> =>
  apiFetch<AdminCategory[]>('/admin/categories/order', { method: 'PUT', body: { items } });

// ── Attributes and their values ───────────────────────────────────────────────────────────────

/** Every attribute with **all** its values (hidden ones too) and where they are used. */
export const fetchAttributes = (signal?: AbortSignal): Promise<AdminAttribute[]> =>
  apiFetch<AdminAttribute[]>('/admin/attributes', { signal });

export const createAttribute = (
  body: AttributeInput,
  idempotencyKey: string,
): Promise<AdminAttribute> =>
  apiFetch<AdminAttribute>('/admin/attributes', { method: 'POST', body, idempotencyKey });

export const updateAttribute = (id: string, body: AttributePatch): Promise<AdminAttribute> =>
  apiFetch<AdminAttribute>(attributePath(id), { method: 'PATCH', body });

/** Custom attributes only; `409` while any of its values is in use. */
export const deleteAttribute = (id: string): Promise<void> =>
  apiFetch<void>(attributePath(id), { method: 'DELETE' });

export const createAttributeValue = (
  attributeId: string,
  body: ValueInput,
  idempotencyKey: string,
): Promise<AdminAttributeValue> =>
  apiFetch<AdminAttributeValue>(`${attributePath(attributeId)}/values`, {
    method: 'POST',
    body,
    idempotencyKey,
  });

export const updateAttributeValue = (
  attributeId: string,
  valueId: string,
  body: ValuePatch,
): Promise<AdminAttributeValue> =>
  apiFetch<AdminAttributeValue>(valuePath(attributeId, valueId), { method: 'PATCH', body });

/** `409` (with `{ products, variants }`) while the value is in use — hide it instead. */
export const deleteAttributeValue = (attributeId: string, valueId: string): Promise<void> =>
  apiFetch<void>(valuePath(attributeId, valueId), { method: 'DELETE' });

/** Positions for (some of) the attribute's values; answers the whole attribute. */
export const putAttributeValueOrder = (
  attributeId: string,
  items: readonly ValueOrderItem[],
): Promise<AdminAttribute> =>
  apiFetch<AdminAttribute>(`${attributePath(attributeId)}/values/order`, {
    method: 'PUT',
    body: { items },
  });
