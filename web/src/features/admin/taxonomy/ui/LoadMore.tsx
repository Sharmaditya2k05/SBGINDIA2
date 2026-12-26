import { Button } from '@/components/ui/Button';
import './ui.css';

export interface LoadMoreProps {
  hasMore: boolean;
  loading: boolean;
  /** Why the next page could not be loaded, if it could not. */
  error?: string | undefined;
  onLoad: () => void;
  label?: string;
}

/** The cursor-pagination footer of a list: "Load more", and the reason when a page failed. */
export function LoadMore({ hasMore, loading, error, onLoad, label = 'Load more' }: LoadMoreProps) {
  if (!hasMore && !error) return null;
  return (
    <div className="tax-loadmore">
      {error ? (
        <p className="tax-inline-error" role="alert">
          {error}
        </p>
      ) : null}
      {hasMore ? (
        <Button variant="glass" loading={loading} onClick={onLoad}>
          {label}
        </Button>
      ) : null}
    </div>
  );
}
