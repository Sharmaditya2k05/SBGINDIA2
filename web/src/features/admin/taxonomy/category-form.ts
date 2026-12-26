import { adminCategoryCreateSchema, adminCategoryUpdateSchema } from '@sbg/shared/schemas';
import type { AdminCategory, FieldIssue } from '@sbg/shared/schemas';
import type { CategoryInput, CategoryPatch } from '@/lib/admin/taxonomy/api';
import { blankToNull, payloadResolver } from '@/lib/admin/taxonomy/forms';
import type { BuiltPayload } from '@/lib/admin/taxonomy/forms';

/** Radix Select items need a non-empty value: this stands for "no parent". */
export const TOP_LEVEL = '__top';

export const DESCRIPTION_MAX = 500;

/** What the category dialog edits: text as typed, nothing parsed yet. */
export interface CategoryFormValues {
  name: string;
  /** The web address as typed. On a new category it only counts once `slugTouched` is set. */
  slug: string;
  /** The person has typed in the address field: from then on it no longer follows the name. */
  slugTouched: boolean;
  description: string;
  /** A category id, or `TOP_LEVEL`. */
  parentId: string;
  imageAssetId: string | null;
  /** Blank = leave the position alone (new categories go to the end of their level). */
  sortOrder: string;
  isActive: boolean;
}

export function categoryDefaults(
  category: AdminCategory | null,
  parentId: string | null = null,
): CategoryFormValues {
  return {
    name: category?.name ?? '',
    slug: category?.slug ?? '',
    slugTouched: category !== null,
    description: category?.description ?? '',
    parentId: category ? (category.parentId ?? TOP_LEVEL) : (parentId ?? TOP_LEVEL),
    imageAssetId: category?.image?.id ?? null,
    sortOrder: '',
    isActive: category?.isActive ?? true,
  };
}

type SortOrder = { ok: true; value: number | undefined } | { ok: false };

function readSortOrder(text: string): SortOrder {
  const trimmed = text.trim();
  if (trimmed === '') return { ok: true, value: undefined };
  return /^\d+$/.test(trimmed) ? { ok: true, value: Number(trimmed) } : { ok: false };
}

const SORT_HINT = 'The position must be a whole number, 0 or more.';

/** The request body for a new category (blank optional fields are left out). */
export function buildCreate(values: CategoryFormValues): {
  body: CategoryInput;
  issues: FieldIssue[];
} {
  const issues: FieldIssue[] = [];
  const sort = readSortOrder(values.sortOrder);
  if (!sort.ok) issues.push({ path: 'sortOrder', message: SORT_HINT });
  const description = blankToNull(values.description);
  const slug = values.slug.trim();
  const body: CategoryInput = {
    name: values.name.trim(),
    ...(values.slugTouched && slug !== '' ? { slug } : {}),
    ...(description !== null ? { description } : {}),
    ...(values.parentId !== TOP_LEVEL ? { parentId: values.parentId } : {}),
    ...(values.imageAssetId !== null ? { imageAssetId: values.imageAssetId } : {}),
    ...(sort.ok && sort.value !== undefined ? { sortOrder: sort.value } : {}),
    isActive: values.isActive,
  };
  return { body, issues };
}

/** Only what differs from the saved category — `PATCH` takes exactly that. */
export function buildPatch(
  values: CategoryFormValues,
  category: AdminCategory,
): { patch: CategoryPatch; issues: FieldIssue[] } {
  const issues: FieldIssue[] = [];
  const patch: CategoryPatch = {};
  const name = values.name.trim();
  if (name !== category.name) patch.name = name;
  const slug = values.slug.trim();
  if (slug !== '' && slug !== category.slug) patch.slug = slug;
  const description = blankToNull(values.description);
  if (description !== category.description) patch.description = description;
  const parentId = values.parentId === TOP_LEVEL ? null : values.parentId;
  if (parentId !== category.parentId) patch.parentId = parentId;
  if (values.imageAssetId !== (category.image?.id ?? null)) {
    patch.imageAssetId = values.imageAssetId;
  }
  const sort = readSortOrder(values.sortOrder);
  if (!sort.ok) issues.push({ path: 'sortOrder', message: SORT_HINT });
  else if (sort.value !== undefined && sort.value !== category.sortOrder) {
    patch.sortOrder = sort.value;
  }
  if (values.isActive !== category.isActive) patch.isActive = values.isActive;
  return { patch, issues };
}

export const isEmptyPatch = (patch: CategoryPatch): boolean => Object.keys(patch).length === 0;

/** Validation by the API's own schemas: create for a new category, update for an edit. */
export function categoryResolver(category: AdminCategory | null) {
  return payloadResolver<CategoryFormValues>({
    build: (values): BuiltPayload => {
      if (category === null) {
        const { body, issues } = buildCreate(values);
        return { payload: body, issues };
      }
      const { patch, issues } = buildPatch(values, category);
      return { payload: isEmptyPatch(patch) ? null : patch, issues };
    },
    schema: category === null ? adminCategoryCreateSchema : adminCategoryUpdateSchema,
  });
}
