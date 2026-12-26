import { useSyncExternalStore } from 'react';

const subscribe = (): (() => void) => () => undefined;

/**
 * `false` on the server and during hydration, `true` from the first render after it — in the browser, never
 * again `false`. For things that must be absent from the pre-rendered markup and appear (or change) once the
 * page is alive, without a hydration mismatch.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
