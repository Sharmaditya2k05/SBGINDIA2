import { Suspense, lazy } from 'react';
import type { ComponentType } from 'react';
import { hasSessionHint } from '@/lib/auth/session';
import { AuthPending } from './guards';

interface RouteModule {
  Component: ComponentType;
}

/**
 * A back-office page as a lazy route. `/admin/…` is also the sign-in address (D-391), and the router loads every matched
 * route before it renders the guard above them: a signed-out visitor would download the back-office just to see the sign-in
 * form. Without a session on this device the page's code therefore waits until the guard lets it render.
 */
export function staffRoute(load: () => Promise<RouteModule>): () => Promise<RouteModule> {
  return async () => {
    if (hasSessionHint()) return load();
    const Page = lazy(async () => ({ default: (await load()).Component }));
    return {
      Component: () => (
        <Suspense fallback={<AuthPending />}>
          <Page />
        </Suspense>
      ),
    };
  };
}
