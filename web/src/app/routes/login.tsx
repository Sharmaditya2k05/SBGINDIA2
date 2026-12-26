import { Navigate, useLocation } from 'react-router';

/**
 * `/login` is retired (D-391): signing in lives at `/admin`. The old address — a bookmark, an e-mail, and the Google round trip
 * (`/login?via=google…`, `/login?error=…`) — leads there with its query kept, so the sign-in page still reads what it needs.
 * A lazy route module of its own, out of the first load.
 */
export function Component() {
  const { search } = useLocation();
  return <Navigate to={`/admin${search}`} replace />;
}
