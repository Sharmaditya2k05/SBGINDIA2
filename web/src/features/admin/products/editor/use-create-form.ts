import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import type { UseFormReturn } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { adminProductCreateSchema } from '@sbg/shared/schemas';
import type { AdminProductCreateInput } from '@sbg/shared/schemas';
import { createAdminProduct } from '@/lib/admin/products/api';
import { errorText } from '@/lib/admin/products/errors';
import { adoptProduct } from '@/lib/admin/products/hooks';
import { newIdempotencyKey } from '@/lib/api/client';
import { toastSuccess } from '@/lib/toast';
import { quoted } from '../product-labels';
import { deepEqual } from './deep-equal';
import { EMPTY_CREATE, buildCreatePayload, detailsFieldFor } from './details-values';
import type { CreateValues } from './details-values';
import { applyApiErrors, payloadResolver } from './payload-resolver';

const createResolver = payloadResolver<CreateValues>({
  build: (values) => buildCreatePayload(values),
  schema: adminProductCreateSchema,
  fieldFor: detailsFieldFor,
});

export interface CreateForm {
  form: UseFormReturn<CreateValues>;
  /** Unsaved typing — and not yet created (the redirect after creating is not a "leave without saving"). */
  dirty: boolean;
  saving: boolean;
  onSubmit: (event?: React.BaseSyntheticEvent) => Promise<void>;
}

/**
 * The "new product" form: `POST /admin/products` with an `Idempotency-Key` (a double click or a
 * retry never creates two products), then straight on to the Images tab of the new draft. The key
 * stays the same for retries of the same request and changes when the person changes the content.
 */
export function useCreateForm(): CreateForm {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const form = useForm<CreateValues>({
    resolver: createResolver,
    defaultValues: EMPTY_CREATE,
    mode: 'onTouched',
  });
  const current = useWatch({ control: form.control }) as CreateValues;
  const [createdId, setCreatedId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [attempt, setAttempt] = useState<{ key: string; body: string } | null>(null);

  useEffect(() => {
    if (createdId !== null)
      void navigate(`/admin/products/${createdId}?tab=images`, { replace: true });
  }, [createdId, navigate]);

  const save = async (values: CreateValues): Promise<void> => {
    form.clearErrors('root');
    const { payload } = buildCreatePayload(values);
    const body = JSON.stringify(payload);
    // one key per intent: a retry of the same request reuses it, changed content gets a new one
    const key = attempt?.body === body ? attempt.key : newIdempotencyKey();
    setAttempt({ key, body });
    setSaving(true);
    try {
      const product = await createAdminProduct(payload as AdminProductCreateInput, key);
      adoptProduct(queryClient, product);
      toastSuccess(`${quoted(product.name)} created`, 'It is a draft. Add its images next.');
      setCreatedId(product.id);
    } catch (error) {
      const { form: message, hasFieldIssues } = applyApiErrors(
        error,
        form.setError,
        detailsFieldFor,
      );
      if (!hasFieldIssues) {
        form.setError('root.server', { type: 'server', message: message ?? errorText(error) });
      }
    } finally {
      setSaving(false);
    }
  };

  return {
    form,
    dirty: createdId === null && !deepEqual(current, EMPTY_CREATE),
    saving,
    onSubmit: form.handleSubmit(save),
  };
}
