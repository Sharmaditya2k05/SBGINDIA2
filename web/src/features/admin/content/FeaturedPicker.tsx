import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { AdminProductListRow } from '@sbg/shared/schemas';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { Modal } from '@/components/ui/Modal';
import { StatusPill } from '@/components/ui/StatusPill';
import { LoadErrorState } from '@/features/admin/taxonomy/ui/LoadErrorState';
import { LoadMore } from '@/features/admin/taxonomy/ui/LoadMore';
import { SearchField } from '@/features/admin/taxonomy/ui/SearchField';
import { Thumb } from '@/features/admin/taxonomy/ui/Thumb';
import { useFeaturedCandidates } from '@/lib/admin/content/hooks';
import { errorText } from '@/lib/admin/taxonomy/errors';
import './content.css';

export interface FeaturedPickerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Products that are featured already (shown ticked and locked). */
  featuredIds: ReadonlySet<string>;
  /** How many more can be featured before the limit. */
  slots: number;
  /** Called once with what was ticked, in the order it was ticked; the picker closes itself. */
  onAdd: (products: AdminProductListRow[]) => void;
}

function Candidate({
  product,
  featured,
  checked,
  locked,
  onToggle,
}: {
  product: AdminProductListRow;
  featured: boolean;
  checked: boolean;
  /** No room left for another stone. */
  locked: boolean;
  onToggle: () => void;
}) {
  return (
    <li>
      <label className="cnt-pick__row" data-disabled={featured || locked || undefined}>
        <Checkbox
          checked={featured || checked}
          disabled={featured || locked}
          onCheckedChange={onToggle}
        />
        <Thumb url={product.coverThumb?.url} color={product.coverThumb?.dominantColor} size={48} />
        <span className="cnt-pick__text">
          <span className="cnt-pick__name">{product.name}</span>
          <span className="tax-sub">
            {product.sku} · {product.category.name}
          </span>
        </span>
        {featured ? <StatusPill tone="accent">Already featured</StatusPill> : null}
      </label>
    </li>
  );
}

function PickerDialog({
  onOpenChange,
  featuredIds,
  slots,
  onAdd,
}: Omit<FeaturedPickerProps, 'open'>) {
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState<ReadonlyMap<string, AdminProductListRow>>(new Map());
  const query = useFeaturedCandidates(q, true);
  const items = useMemo(() => query.data?.pages.flatMap((page) => page.items) ?? [], [query.data]);
  const full = selected.size >= slots;

  const toggle = (product: AdminProductListRow): void => {
    setSelected((current) => {
      const next = new Map(current);
      if (next.has(product.id)) next.delete(product.id);
      else if (next.size < slots) next.set(product.id, product);
      return next;
    });
  };

  let body: ReactNode;
  if (query.isPending) {
    body = (
      <ul className="cnt-pick" aria-busy="true" aria-label="Loading products">
        {Array.from({ length: 5 }, (_, index) => (
          <li key={index} className="cnt-pick__row">
            <span className="skeleton-line cnt-pick__skeleton" />
          </li>
        ))}
      </ul>
    );
  } else if (query.isError && items.length === 0) {
    body = (
      <LoadErrorState
        error={query.error}
        subject="the products"
        retrying={query.isFetching}
        onRetry={() => {
          void query.refetch();
        }}
      />
    );
  } else if (items.length === 0) {
    body = (
      <p className="cnt-empty">
        {q === ''
          ? 'There are no published products yet. Publish a product first, then feature it here.'
          : 'No published product matches that search.'}
      </p>
    );
  } else {
    body = (
      <>
        <ul className="cnt-pick" aria-label="Published products">
          {items.map((product) => (
            <Candidate
              key={product.id}
              product={product}
              featured={featuredIds.has(product.id)}
              checked={selected.has(product.id)}
              locked={full && !selected.has(product.id)}
              onToggle={() => {
                toggle(product);
              }}
            />
          ))}
        </ul>
        <LoadMore
          hasMore={Boolean(query.hasNextPage)}
          loading={query.isFetchingNextPage}
          error={query.isFetchNextPageError ? errorText(query.error, '') : undefined}
          onLoad={() => {
            void query.fetchNextPage();
          }}
        />
      </>
    );
  }

  const count = selected.size;
  return (
    <Modal
      open
      onOpenChange={onOpenChange}
      size="lg"
      title="Add featured stones"
      description="Only published products can be featured. They are added at the end of the list; arrange them afterwards."
      footer={
        <>
          <p className="cnt-pick__count" role="status">
            {count === 0
              ? `Nothing chosen yet — room for ${String(slots)}`
              : `${String(count)} chosen — room for ${String(slots - count)} more`}
          </p>
          <Button
            variant="glass"
            onClick={() => {
              onOpenChange(false);
            }}
          >
            Cancel
          </Button>
          <Button
            disabled={count === 0}
            onClick={() => {
              onAdd([...selected.values()]);
              onOpenChange(false);
            }}
          >
            {count === 1 ? 'Add 1 stone' : `Add ${String(count)} stones`}
          </Button>
        </>
      }
    >
      <div className="cnt-pick__tools">
        <SearchField
          value={q}
          onCommit={setQ}
          label="Search published products"
          placeholder="Search by name or SKU"
        />
      </div>
      {body}
    </Modal>
  );
}

/**
 * Pick published products to feature on the home page. Renders nothing while closed, so each opening
 * starts fresh (nothing ticked, no search); stones that are featured already are shown ticked and
 * locked, and the limit is enforced by locking the rest.
 */
export function FeaturedPicker({ open, ...rest }: FeaturedPickerProps) {
  return open ? <PickerDialog {...rest} /> : null;
}
