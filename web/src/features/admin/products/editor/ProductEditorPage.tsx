import { useParams } from 'react-router';
import { StoneSkeleton } from '@/components/media';
import { Button } from '@/components/ui/Button';
import { buttonClasses } from '@/components/ui/button-classes';
import { AppLink } from '@/components/ui/AppLink';
import { EmptyState, ErrorState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { VisuallyHidden } from '@/components/ui/VisuallyHidden';
import { errorText, isForbiddenError, isNotFoundError } from '@/lib/admin/products/errors';
import { useAdminProduct } from '@/lib/admin/products/hooks';
import { ProductEditor } from './ProductEditor';
import '../admin-common.css';
import './product-editor.css';

function EditorSkeleton() {
  return (
    <div role="status" className="adm-stack">
      <VisuallyHidden>Loading the product…</VisuallyHidden>
      <StoneSkeleton className="adm-skel-title" />
      <StoneSkeleton className="adm-skel-tabs" />
      <StoneSkeleton className="adm-skel-panel" />
      <StoneSkeleton className="adm-skel-panel" />
    </div>
  );
}

/**
 * `/admin/products/:id` — loads the product's editing view and hands it to the editor. A product
 * that does not exist, a permission problem and a failed load each get their own explanation.
 */
export function ProductEditorPage() {
  const { id = '' } = useParams();
  const query = useAdminProduct(id);

  if (query.isPending) {
    return (
      <>
        <PageHeader title="Stone" />
        <EditorSkeleton />
      </>
    );
  }
  if (query.isError) {
    const back = (
      <AppLink to="/admin/products" className={buttonClasses({ variant: 'primary' })}>
        Back to the stones
      </AppLink>
    );
    return (
      <>
        <PageHeader title="Stone" />
        {isNotFoundError(query.error) ? (
          <EmptyState
            title="That stone does not exist"
            description="It may have been removed, or the address is wrong."
            actions={back}
          />
        ) : isForbiddenError(query.error) ? (
          <ErrorState
            title="You don’t have permission to change stones"
            description="If your role has just changed, sign out and in again."
            actions={back}
          />
        ) : (
          <ErrorState
            title="The stone could not be loaded"
            description={errorText(query.error)}
            actions={
              <>
                <Button
                  variant="glass"
                  loading={query.isFetching}
                  onClick={() => {
                    void query.refetch();
                  }}
                >
                  Try again
                </Button>
                {back}
              </>
            }
          />
        )}
      </>
    );
  }
  return <ProductEditor key={query.data.id} product={query.data} />;
}
