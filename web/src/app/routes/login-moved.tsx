import { Navigate } from 'react-router';

/**
 * Registration, "forgot password", e-mail verification and the other pages of the customer sign-in are gone (D-375): signing
 * in is for staff and only with Google, and it lives at `/admin` (D-391). An old link to one of them — a bookmark, an e-mail
 * sent long ago — opens that page, which says who may sign in. A lazy route module of its own, out of the first load.
 */
export function Component() {
  return <Navigate to="/admin" replace />;
}
