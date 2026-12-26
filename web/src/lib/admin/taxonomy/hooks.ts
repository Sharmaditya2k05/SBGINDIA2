import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';
import type { AdminAttribute, AdminAttributeValue, AdminCategory } from '@sbg/shared/schemas';
import { queryKeys } from '@/lib/api/keys';
import {
  createAttribute,
  createAttributeValue,
  createCategory,
  deleteAttribute,
  deleteAttributeValue,
  deleteCategory,
  fetchAttributes,
  fetchCategories,
  putAttributeValueOrder,
  putCategoryOrder,
  updateAttribute,
  updateAttributeValue,
  updateCategory,
} from './api';
import type {
  AttributeInput,
  AttributePatch,
  CategoryInput,
  CategoryOrderItem,
  CategoryPatch,
  ValueInput,
  ValueOrderItem,
  ValuePatch,
} from './api';
import { applyCategoryOrder } from './category-tree';
import { applyValueOrder } from './values';

const STALE_MS = 30_000;

// ── Cache housekeeping ────────────────────────────────────────────────────────────────────────

/**
 * Everything that shows a category or an attribute value: the two lists here (the product editor's
 * pickers and the product list's filters read the same keys), the product list (its rows carry the
 * category name), the open product editors (their attribute labels) and the public catalogue.
 */
export function invalidateTaxonomyViews(
  queryClient: QueryClient,
  options: { except?: 'categories' | 'attributes' } = {},
): void {
  if (options.except !== 'categories') {
    void queryClient.invalidateQueries({ queryKey: queryKeys.admin.categories() });
  }
  if (options.except !== 'attributes') {
    void queryClient.invalidateQueries({ queryKey: queryKeys.admin.attributes() });
  }
  void queryClient.invalidateQueries({ queryKey: queryKeys.admin.products() });
  void queryClient.invalidateQueries({
    predicate: (query) => query.queryKey[0] === 'admin' && query.queryKey[1] === 'product',
  });
  void queryClient.invalidateQueries({ queryKey: queryKeys.catalog.all });
}

function editCategories(
  queryClient: QueryClient,
  edit: (list: AdminCategory[]) => AdminCategory[],
): void {
  queryClient.setQueryData<AdminCategory[]>(queryKeys.admin.categories(), (list) =>
    list ? edit(list) : list,
  );
}

function editAttributes(
  queryClient: QueryClient,
  edit: (list: AdminAttribute[]) => AdminAttribute[],
): void {
  queryClient.setQueryData<AdminAttribute[]>(queryKeys.admin.attributes(), (list) =>
    list ? edit(list) : list,
  );
}

const withValueCount = (attribute: AdminAttribute): AdminAttribute => ({
  ...attribute,
  valueCount: attribute.values.length,
});

// ── Categories ────────────────────────────────────────────────────────────────────────────────

export function useCategories() {
  return useQuery({
    queryKey: queryKeys.admin.categories(),
    queryFn: ({ signal }) => fetchCategories(signal),
    staleTime: STALE_MS,
  });
}

export function useCreateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vars: { body: CategoryInput; idempotencyKey: string }) =>
      createCategory(vars.body, vars.idempotencyKey),
    onSuccess: (created) => {
      editCategories(queryClient, (list) => [...list.filter((c) => c.id !== created.id), created]);
      invalidateTaxonomyViews(queryClient);
    },
  });
}

export function useUpdateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string; body: CategoryPatch }) => updateCategory(vars.id, vars.body),
    onSuccess: (updated) => {
      editCategories(queryClient, (list) => list.map((c) => (c.id === updated.id ? updated : c)));
      invalidateTaxonomyViews(queryClient);
    },
  });
}

export function useDeleteCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteCategory(id),
    onSuccess: (_result, id) => {
      editCategories(queryClient, (list) => list.filter((c) => c.id !== id));
      invalidateTaxonomyViews(queryClient);
    },
    // the answer to a refused delete is also news (someone moved the products meanwhile)
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.categories() });
    },
  });
}

/**
 * Moves categories around. The list is re-ordered at once (a move is trivially reversible) and put
 * back if the server refuses; the server's answer — the whole list — replaces our guess.
 */
export function useReorderCategories() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (items: readonly CategoryOrderItem[]) => putCategoryOrder(items),
    onMutate: async (items) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.admin.categories() });
      const previous = queryClient.getQueryData<AdminCategory[]>(queryKeys.admin.categories());
      editCategories(queryClient, (list) => applyCategoryOrder(list, items));
      return { previous };
    },
    onError: (_error, _items, context) => {
      if (context?.previous) {
        queryClient.setQueryData(queryKeys.admin.categories(), context.previous);
      }
    },
    onSuccess: (list) => {
      queryClient.setQueryData(queryKeys.admin.categories(), list);
      invalidateTaxonomyViews(queryClient, { except: 'categories' });
    },
  });
}

// ── Attributes and values ─────────────────────────────────────────────────────────────────────

export function useAttributes() {
  return useQuery({
    queryKey: queryKeys.admin.attributes(),
    queryFn: ({ signal }) => fetchAttributes(signal),
    staleTime: STALE_MS,
  });
}

export function useCreateAttribute() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vars: { body: AttributeInput; idempotencyKey: string }) =>
      createAttribute(vars.body, vars.idempotencyKey),
    onSuccess: (created) => {
      editAttributes(queryClient, (list) => [...list.filter((a) => a.id !== created.id), created]);
      invalidateTaxonomyViews(queryClient);
    },
  });
}

export function useUpdateAttribute() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vars: { id: string; body: AttributePatch }) => updateAttribute(vars.id, vars.body),
    onSuccess: (updated) => {
      editAttributes(queryClient, (list) => list.map((a) => (a.id === updated.id ? updated : a)));
      invalidateTaxonomyViews(queryClient);
    },
  });
}

export function useDeleteAttribute() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteAttribute(id),
    onSuccess: (_result, id) => {
      editAttributes(queryClient, (list) => list.filter((a) => a.id !== id));
      invalidateTaxonomyViews(queryClient);
    },
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.attributes() });
    },
  });
}

/** Puts a changed value into its attribute in the cached list (and keeps the counts honest). */
function upsertValue(queryClient: QueryClient, value: AdminAttributeValue): void {
  editAttributes(queryClient, (list) =>
    list.map((attribute) =>
      attribute.id !== value.attributeId
        ? attribute
        : withValueCount({
            ...attribute,
            values: attribute.values.some((v) => v.id === value.id)
              ? attribute.values.map((v) => (v.id === value.id ? value : v))
              : [...attribute.values, value],
          }),
    ),
  );
}

export function useCreateValue() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vars: { attributeId: string; body: ValueInput; idempotencyKey: string }) =>
      createAttributeValue(vars.attributeId, vars.body, vars.idempotencyKey),
    onSuccess: (value) => {
      upsertValue(queryClient, value);
      invalidateTaxonomyViews(queryClient);
    },
  });
}

export function useUpdateValue() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vars: { attributeId: string; valueId: string; body: ValuePatch }) =>
      updateAttributeValue(vars.attributeId, vars.valueId, vars.body),
    onSuccess: (value) => {
      upsertValue(queryClient, value);
      invalidateTaxonomyViews(queryClient);
    },
  });
}

export function useDeleteValue() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vars: { attributeId: string; valueId: string }) =>
      deleteAttributeValue(vars.attributeId, vars.valueId),
    onSuccess: (_result, vars) => {
      editAttributes(queryClient, (list) =>
        list.map((attribute) =>
          attribute.id !== vars.attributeId
            ? attribute
            : withValueCount({
                ...attribute,
                values: attribute.values.filter((v) => v.id !== vars.valueId),
              }),
        ),
      );
      invalidateTaxonomyViews(queryClient);
    },
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.attributes() });
    },
  });
}

/** Re-orders one attribute's values: optimistic, put back on failure, replaced by the server's answer. */
export function useReorderValues(attributeId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (items: readonly ValueOrderItem[]) => putAttributeValueOrder(attributeId, items),
    onMutate: async (items) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.admin.attributes() });
      const previous = queryClient.getQueryData<AdminAttribute[]>(queryKeys.admin.attributes());
      editAttributes(queryClient, (list) =>
        list.map((attribute) =>
          attribute.id === attributeId ? applyValueOrder(attribute, items) : attribute,
        ),
      );
      return { previous };
    },
    onError: (_error, _items, context) => {
      if (context?.previous) {
        queryClient.setQueryData(queryKeys.admin.attributes(), context.previous);
      }
    },
    onSuccess: (attribute) => {
      editAttributes(queryClient, (list) =>
        list.map((candidate) => (candidate.id === attribute.id ? attribute : candidate)),
      );
      invalidateTaxonomyViews(queryClient, { except: 'attributes' });
    },
  });
}
