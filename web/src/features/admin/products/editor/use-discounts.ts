import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { AdminDiscountCreateInput, AdminDiscountUpdate } from '@sbg/shared/schemas';
import { createProductDiscount, deleteDiscount, updateDiscount } from '@/lib/admin/products/api';
import { invalidateProductViews } from '@/lib/admin/products/hooks';
import { queryKeys } from '@/lib/api/keys';

/**
 * Create, change and remove a product's discounts. They have no `version` of their own and answer
 * with the discount, not the product — so after each one the product's editing view is fetched again
 * (its list of discounts, its final price and its `updatedAt` have moved) along with the lists.
 */
export function useDiscountMutations(productId: string) {
  const queryClient = useQueryClient();
  const refresh = (): void => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.admin.product(productId) });
    invalidateProductViews(queryClient);
  };
  const create = useMutation({
    mutationFn: (body: AdminDiscountCreateInput) => createProductDiscount(productId, body),
    onSuccess: refresh,
  });
  const update = useMutation({
    mutationFn: (vars: { id: string; body: AdminDiscountUpdate }) =>
      updateDiscount(vars.id, vars.body),
    onSuccess: refresh,
  });
  const remove = useMutation({
    mutationFn: (id: string) => deleteDiscount(id),
    onSuccess: refresh,
  });
  return { create, update, remove };
}
