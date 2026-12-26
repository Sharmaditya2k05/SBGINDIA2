import { Navigate } from 'react-router';

/**
 * There is no customer account area any more (D-375). `/account` and everything under it lead to the back-office: staff go
 * in, anyone else is asked to sign in (and told that signing in is for admins). A lazy route module of its own.
 */
export function Component() {
  return <Navigate to="/admin" replace />;
}
