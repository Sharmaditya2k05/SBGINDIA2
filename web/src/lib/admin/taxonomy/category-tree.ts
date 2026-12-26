import type { AdminCategory } from '@sbg/shared/schemas';
import type { CategoryOrderItem } from './api';

/** The API lists categories by `sortOrder`, ties by name — the screen follows the same rule. */
const byOrder = (a: AdminCategory, b: AdminCategory): number =>
  a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, 'en') || a.id.localeCompare(b.id);

/** A category as one row of the tree table. */
export interface CategoryRow {
  category: AdminCategory;
  /** 0 = top level, 1 = a sub-category (categories nest at most two levels deep). */
  depth: 0 | 1;
  parent: AdminCategory | null;
  /** Position among its siblings (0-based) and how many siblings there are — the move buttons' limits. */
  index: number;
  siblings: number;
}

/** The flat API list as rows in display order: every top-level category followed by its children. */
export function categoryRows(list: readonly AdminCategory[]): CategoryRow[] {
  const known = new Set(list.map((category) => category.id));
  // a child whose parent is missing from the list (should not happen) is shown at the top level
  const isRoot = (category: AdminCategory): boolean =>
    category.parentId === null || !known.has(category.parentId);
  const roots = list.filter(isRoot).sort(byOrder);
  const rows: CategoryRow[] = [];
  roots.forEach((root, rootIndex) => {
    rows.push({
      category: root,
      depth: 0,
      parent: null,
      index: rootIndex,
      siblings: roots.length,
    });
    const children = list.filter((category) => category.parentId === root.id).sort(byOrder);
    children.forEach((child, childIndex) => {
      rows.push({
        category: child,
        depth: 1,
        parent: root,
        index: childIndex,
        siblings: children.length,
      });
    });
  });
  return rows;
}

/**
 * The order request that moves a category one place up or down among its siblings, or `null` when
 * it is already at that end. Every sibling is sent with its new position (0…n-1), so the numbering
 * stays dense even if deletions left gaps or ties behind.
 */
export function moveCategory(
  list: readonly AdminCategory[],
  id: string,
  direction: 'up' | 'down',
): CategoryOrderItem[] | null {
  const row = categoryRows(list).find((candidate) => candidate.category.id === id);
  if (!row) return null;
  const parentId = row.parent?.id ?? null;
  const siblings = categoryRows(list)
    .filter((candidate) => (candidate.parent?.id ?? null) === parentId)
    .map((candidate) => candidate.category);
  const from = row.index;
  const to = direction === 'up' ? from - 1 : from + 1;
  const mover = siblings[from];
  const other = siblings[to];
  if (!mover || !other) return null;
  const next = [...siblings];
  next[from] = other;
  next[to] = mover;
  return next.map((category, position) => ({
    id: category.id,
    parentId: category.parentId,
    sortOrder: position,
  }));
}

/** The list as it will look once `items` are applied (the optimistic update). */
export function applyCategoryOrder(
  list: readonly AdminCategory[],
  items: readonly CategoryOrderItem[],
): AdminCategory[] {
  const byId = new Map(items.map((item) => [item.id, item]));
  return list.map((category) => {
    const item = byId.get(category.id);
    return item ? { ...category, parentId: item.parentId, sortOrder: item.sortOrder } : category;
  });
}

/** Categories a category can be placed under: top-level ones, other than itself. */
export function parentCandidates(
  list: readonly AdminCategory[],
  editingId: string | null,
): AdminCategory[] {
  return list
    .filter((category) => category.parentId === null && category.id !== editingId)
    .sort(byOrder);
}
