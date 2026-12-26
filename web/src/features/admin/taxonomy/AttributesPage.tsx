import { Plus } from 'lucide-react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import type { AdminAttribute } from '@sbg/shared/schemas';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { useAttributes } from '@/lib/admin/taxonomy/hooks';
import { AttributeDialog } from './AttributeDialog';
import { AttributePanel } from './AttributePanel';
import { DeleteAttribute } from './DeleteAttribute';
import { LoadErrorState } from './ui/LoadErrorState';
import './taxonomy.css';

type DialogState = { mode: 'create' } | { mode: 'edit'; attributeId: string };

function AttributesSkeleton() {
  return (
    <div className="tax-attr" aria-busy="true" aria-label="Loading the groups" role="status">
      <div className="tax-tabs-skeleton">
        {Array.from({ length: 4 }, (_, index) => (
          <span key={index} className="skeleton-pill tax-skeleton-tab" />
        ))}
      </div>
      <span className="skeleton-line skeleton-line--title tax-skeleton-w-lg" />
      <span className="skeleton-line tax-skeleton-block" />
    </div>
  );
}

/**
 * `/admin/attributes` — colour family, finish, origin, application and any custom attribute, one tab
 * each (the open tab is in the URL: `?attribute=finish`). Values are added in a row, switched in or
 * out of the shop, re-ordered, edited and — when nothing uses them — deleted.
 */
export function AttributesPage() {
  const query = useAttributes();
  const [params, setParams] = useSearchParams();
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [deleting, setDeleting] = useState<AdminAttribute | null>(null);

  const attributes = query.data;
  const wanted = params.get('attribute');
  const current = attributes?.find((attribute) => attribute.key === wanted) ?? attributes?.[0];

  const open = (key: string): void => {
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        next.set('attribute', key);
        return next;
      },
      { preventScrollReset: true },
    );
  };

  let body: ReactNode;
  if (query.isPending) {
    body = <AttributesSkeleton />;
  } else if (query.isError && !attributes) {
    body = (
      <LoadErrorState
        error={query.error}
        subject="colours and details"
        retrying={query.isFetching}
        onRetry={() => {
          void query.refetch();
        }}
      />
    );
  } else if (!current) {
    body = (
      <EmptyState
        title="No groups yet"
        description="A group is one way of describing a stone, like colour or finish. Add one to get started."
        actions={
          <Button
            onClick={() => {
              setDialog({ mode: 'create' });
            }}
          >
            <Plus size={18} aria-hidden="true" />
            Add a group
          </Button>
        }
      />
    );
  } else {
    body = (
      <Tabs value={current.key} onValueChange={open}>
        <TabsList aria-label="Groups">
          {attributes?.map((attribute) => (
            <TabsTrigger key={attribute.id} value={attribute.key}>
              {attribute.name}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value={current.key}>
          <AttributePanel
            attribute={current}
            onEdit={() => {
              setDialog({ mode: 'edit', attributeId: current.id });
            }}
            onDelete={() => {
              setDeleting(current);
            }}
          />
        </TabsContent>
      </Tabs>
    );
  }

  const editing =
    dialog?.mode === 'edit'
      ? (attributes?.find((attribute) => attribute.id === dialog.attributeId) ?? null)
      : null;

  return (
    <>
      <PageHeader
        title="Colours and details"
        description="The ways a stone is described, like colour, finish and where it comes from. Customers use these to filter the shop. A change shows on the website as soon as you save it."
        actions={
          <Button
            onClick={() => {
              setDialog({ mode: 'create' });
            }}
          >
            <Plus size={18} aria-hidden="true" />
            Add group
          </Button>
        }
      />
      {body}
      {dialog?.mode === 'create' || (dialog?.mode === 'edit' && editing) ? (
        <AttributeDialog
          key={editing?.id ?? 'new'}
          attribute={editing}
          onClose={(saved) => {
            setDialog(null);
            // a new attribute is the one to look at next
            if (saved && dialog?.mode === 'create') open(saved.key);
          }}
        />
      ) : null}
      <DeleteAttribute
        attribute={deleting}
        onClose={() => {
          setDeleting(null);
        }}
      />
    </>
  );
}
