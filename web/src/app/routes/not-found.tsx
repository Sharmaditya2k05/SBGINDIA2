import { Navigate, useLocation } from 'react-router';
import { movedTo } from '@/app/legacy-paths';
import { NotFoundContent } from '@/features/notfound/NotFoundContent';

/** "Not found" — unless the address is an old one that has moved (`legacy-paths.ts`): then on to the new one. */
export function Component() {
  const { pathname, search, hash } = useLocation();
  const moved = movedTo(pathname);
  if (moved) return <Navigate to={{ pathname: moved, search, hash }} replace />;
  return <NotFoundContent />;
}
