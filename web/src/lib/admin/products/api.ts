import type {
  AdminAttribute,
  AdminBulkResult,
  AdminCategory,
  AdminDiscount,
  AdminDiscountCreateInput,
  AdminDiscountUpdate,
  AdminProductAttributesPut,
  AdminProductBulkInput,
  AdminProductCreateInput,
  AdminProductDeleteResult,
  AdminProductDetail,
  AdminProductFeatureInput,
  AdminProductImagesPut,
  AdminProductListRow,
  AdminProductSpecsPut,
  AdminProductUndoResult,
  AdminProductUpdateInput,
  AdminProductVariantsPut,
} from '@sbg/shared/schemas';
import { apiFetch, apiRequest } from '@/lib/api/client';
import { toListQuery } from './list-state';
import type { ProductListFilters } from './list-state';

/** Rows per request — the API default, and a page that fills a desktop screen. */
export const PRODUCT_PAGE_SIZE = 24;

export interface AdminProductPage {
  items: AdminProductListRow[];
  /** Opaque keyset cursor for the next page, `null` on the last one. */
  nextCursor: string | null;
  /** Rows matching the filters across all pages. */
  total: number;
}

const productPath = (id: string): string => `/admin/products/${encodeURIComponent(id)}`;

// ── Reads ─────────────────────────────────────────────────────────────────────────────────────

export async function fetchAdminProductPage(
  filters: ProductListFilters,
  cursor: string | undefined,
  signal?: AbortSignal,
  limit: number = PRODUCT_PAGE_SIZE,
): Promise<AdminProductPage> {
  const { data, meta } = await apiRequest<AdminProductListRow[]>('/admin/products', {
    query: toListQuery(filters, { limit, cursor }),
    signal,
  });
  return { items: data, nextCursor: meta?.nextCursor ?? null, total: meta?.total ?? data.length };
}

/** The full editing view — also for products in the trash. */
export const fetchAdminProduct = (id: string, signal?: AbortSignal): Promise<AdminProductDetail> =>
  apiFetch<AdminProductDetail>(productPath(id), { signal });

export const fetchAdminCategories = (signal?: AbortSignal): Promise<AdminCategory[]> =>
  apiFetch<AdminCategory[]>('/admin/categories', { signal });

/** Every attribute with all its values (hidden ones too). */
export const fetchAdminAttributes = (signal?: AbortSignal): Promise<AdminAttribute[]> =>
  apiFetch<AdminAttribute[]>('/admin/attributes', { signal });

// ── Create, update, lifecycle ─────────────────────────────────────────────────────────────────

/** Always creates a draft. `idempotencyKey` makes a double click or a retry harmless. */
export const createAdminProduct = (
  body: AdminProductCreateInput,
  idempotencyKey: string,
): Promise<AdminProductDetail> =>
  apiFetch<AdminProductDetail>('/admin/products', { method: 'POST', body, idempotencyKey });

/** Send `version` and only the fields that changed. */
export const updateAdminProduct = (
  id: string,
  body: AdminProductUpdateInput,
): Promise<AdminProductDetail> =>
  apiFetch<AdminProductDetail>(productPath(id), { method: 'PATCH', body });

export type ProductLifecycleAction = 'publish' | 'unpublish' | 'archive' | 'restore';

export const runProductLifecycle = (
  id: string,
  action: ProductLifecycleAction,
  version: number,
): Promise<AdminProductDetail> =>
  apiFetch<AdminProductDetail>(`${productPath(id)}/${action}`, {
    method: 'POST',
    body: { version },
  });

export const featureAdminProduct = (
  id: string,
  body: AdminProductFeatureInput,
): Promise<AdminProductDetail> =>
  apiFetch<AdminProductDetail>(`${productPath(id)}/feature`, { method: 'POST', body });

export const duplicateAdminProduct = (id: string): Promise<AdminProductDetail> =>
  apiFetch<AdminProductDetail>(`${productPath(id)}/duplicate`, { method: 'POST' });

/** Soft delete: the product moves to the trash and the answer carries a 10-minute undo token. */
export const deleteAdminProduct = (
  id: string,
  version?: number,
): Promise<AdminProductDeleteResult> =>
  apiFetch<AdminProductDeleteResult>(productPath(id), {
    method: 'DELETE',
    ...(version !== undefined ? { query: { version } } : {}),
  });

export const undoAdminProductDelete = (token: string): Promise<AdminProductUndoResult> =>
  apiFetch<AdminProductUndoResult>('/admin/products/undo', { method: 'POST', body: { token } });

/** Up to 100 products, each processed on its own: partial success is normal. */
export const bulkAdminProducts = (body: AdminProductBulkInput): Promise<AdminBulkResult> =>
  apiFetch<AdminBulkResult>('/admin/products/bulk', { method: 'POST', body });

// ── Sub-resources (full-set replacements, each takes the version) ─────────────────────────────

export const putProductImages = (
  id: string,
  body: AdminProductImagesPut,
): Promise<AdminProductDetail> =>
  apiFetch<AdminProductDetail>(`${productPath(id)}/images`, { method: 'PUT', body });

export const putProductVariants = (
  id: string,
  body: AdminProductVariantsPut,
): Promise<AdminProductDetail> =>
  apiFetch<AdminProductDetail>(`${productPath(id)}/variants`, { method: 'PUT', body });

export const putProductSpecs = (
  id: string,
  body: AdminProductSpecsPut,
): Promise<AdminProductDetail> =>
  apiFetch<AdminProductDetail>(`${productPath(id)}/specs`, { method: 'PUT', body });

export const putProductAttributes = (
  id: string,
  body: AdminProductAttributesPut,
): Promise<AdminProductDetail> =>
  apiFetch<AdminProductDetail>(`${productPath(id)}/attributes`, { method: 'PUT', body });

// ── Discounts (no version: they have their own lifecycle) ─────────────────────────────────────

export const createProductDiscount = (
  productId: string,
  body: AdminDiscountCreateInput,
): Promise<AdminDiscount> =>
  apiFetch<AdminDiscount>(`${productPath(productId)}/discounts`, { method: 'POST', body });

export const updateDiscount = (id: string, body: AdminDiscountUpdate): Promise<AdminDiscount> =>
  apiFetch<AdminDiscount>(`/admin/discounts/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body,
  });

export const deleteDiscount = (id: string): Promise<void> =>
  apiFetch<void>(`/admin/discounts/${encodeURIComponent(id)}`, { method: 'DELETE' });
