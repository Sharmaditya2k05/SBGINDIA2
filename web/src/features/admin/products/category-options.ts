import type { AdminCategory } from '@sbg/shared/schemas';
import type { SelectOption } from '@/components/ui/Select';

const byOrder = (a: AdminCategory, b: AdminCategory): number =>
  a.sortOrder - b.sortOrder || a.name.localeCompare(b.name);

/**
 * The flat category list as indented choices: each top-level category, then its children as
 * "Parent › Child". Hidden categories stay listed (an existing product may use one) but say so.
 * `valueOf` picks what the option stands for — the id for the editor, the slug for URL filters.
 */
export function categoryOptions(
  categories: readonly AdminCategory[],
  valueOf: (category: AdminCategory) => string = (category) => category.id,
): SelectOption[] {
  const children = new Map<string, AdminCategory[]>();
  const roots: AdminCategory[] = [];
  const known = new Set(categories.map((category) => category.id));
  for (const category of categories) {
    // a child whose parent is missing from the list is shown at the top level rather than lost
    if (category.parentId !== null && known.has(category.parentId)) {
      children.set(category.parentId, [...(children.get(category.parentId) ?? []), category]);
    } else {
      roots.push(category);
    }
  }
  const label = (category: AdminCategory, parent?: AdminCategory): string =>
    `${parent ? `${parent.name} › ` : ''}${category.name}${category.isActive ? '' : ' (hidden)'}`;

  return [...roots]
    .sort(byOrder)
    .flatMap((root) => [
      { value: valueOf(root), label: label(root) },
      ...[...(children.get(root.id) ?? [])]
        .sort(byOrder)
        .map((child) => ({ value: valueOf(child), label: label(child, root) })),
    ]);
}
