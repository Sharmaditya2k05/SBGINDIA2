import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo, useState } from 'react';
import type { AdminProductDetail } from '@sbg/shared/schemas';
import { isStaleVersionError } from '@/lib/admin/products/errors';
import { adoptProduct } from '@/lib/admin/products/hooks';
import { queryKeys } from '@/lib/api/keys';
import type { EditorContext, SectionId } from './section';

export interface EditorShellState {
  ctx: EditorContext;
  /** Somebody else saved this product while it was open. */
  conflict: boolean;
  /** Fetch the latest version (the person's unsaved edits stay in the forms). */
  reload: () => Promise<void>;
  /** Raise the banner (a lifecycle command met a stale version). */
  raiseConflict: () => void;
}

/**
 * The editor's shared state: the product, the single save lock (two saves at once would race on the
 * `version`), the conflict flag raised by a stale-version `409`, and the reload that answers it.
 */
export function useEditorContext(product: AdminProductDetail): EditorShellState {
  const queryClient = useQueryClient();
  const [saving, setSaving] = useState<SectionId | null>(null);
  const [conflict, setConflict] = useState(false);
  const productId = product.id;

  const adopt = useCallback(
    (next: AdminProductDetail) => {
      adoptProduct(queryClient, next);
      setConflict(false);
    },
    [queryClient],
  );

  const write = useCallback(async <T>(section: SectionId, work: () => Promise<T>): Promise<T> => {
    setSaving(section);
    try {
      return await work();
    } catch (error) {
      if (isStaleVersionError(error)) setConflict(true);
      throw error;
    } finally {
      setSaving(null);
    }
  }, []);

  const reload = useCallback(async () => {
    await queryClient.refetchQueries({ queryKey: queryKeys.admin.product(productId), exact: true });
    setConflict(false);
  }, [queryClient, productId]);

  const ctx = useMemo<EditorContext>(
    () => ({
      product,
      readOnly: !product.allowedActions.includes('edit'),
      write,
      adopt,
      busy: saving !== null,
      savingSection: saving,
    }),
    [product, write, adopt, saving],
  );

  const raiseConflict = useCallback(() => {
    setConflict(true);
  }, []);

  return { ctx, conflict, reload, raiseConflict };
}
