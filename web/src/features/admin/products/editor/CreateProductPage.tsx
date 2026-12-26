import { useId } from 'react';
import { FormProvider } from 'react-hook-form';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/PageHeader';
import { UnsavedChangesGuard } from '@/components/ui/UnsavedChangesGuard';
import { DetailsFields } from './DetailsFields';
import { FormAlert } from './FormAlert';
import { useCreateForm } from './use-create-form';
import '../admin-common.css';
import './product-editor.css';

/**
 * `/admin/products/new` — the basics of a new stone: name, address, SKU, category, descriptions,
 * attributes, sizes and a price. It is created as a **draft** (nothing appears in the shop), and the
 * person lands on the Images tab of the new product to continue. A double click or a retry cannot
 * create two products (idempotency key).
 */
export function CreateProductPage() {
  const formId = useId();
  const create = useCreateForm();
  const { form } = create;

  return (
    <>
      <UnsavedChangesGuard when={create.dirty} />
      <PageHeader
        breadcrumbs={[{ label: 'Stones', to: '/admin/products' }, { label: 'Add a stone' }]}
        title="Add a stone"
        description="Fill in the basics first. The stone is saved as a draft, so nobody sees it on the website until you publish it. You add photos, sizes and facts on the next screen."
        actions={
          <Button type="submit" form={formId} loading={create.saving}>
            Create stone
          </Button>
        }
      />
      <FormProvider {...form}>
        <form
          id={formId}
          className="adm-form"
          noValidate
          onSubmit={(event) => void create.onSubmit(event)}
        >
          <FormAlert message={form.formState.errors.root?.['server']?.message} />
          <DetailsFields mode="create" />
          <div className="adm-footer" data-dirty={create.dirty || undefined}>
            <p className="adm-footer__status" role="status">
              {create.saving
                ? 'Saving…'
                : 'It is saved as a draft. Nothing shows on the website yet.'}
            </p>
            <Button type="submit" loading={create.saving}>
              Create stone
            </Button>
          </div>
        </form>
      </FormProvider>
    </>
  );
}
