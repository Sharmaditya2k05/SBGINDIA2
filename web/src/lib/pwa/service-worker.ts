/**
 * Registering the service worker — a lazy chunk the entry fetches only after the app has started, the page has
 * loaded and the browser is idle (`main.tsx`), so the install never competes with the first paint or the hydration.
 *
 *   · production only, in a secure context (https or localhost) that has service workers;
 *   · `VITE_PWA_DISABLED=true` (the kill switch) unregisters instead and clears the caches;
 *   · an update never reloads by itself: a toast offers it (`update.ts`);
 *   · the first install hands the page it was installed from to the caches (`seed.ts`);
 *   · the install invitation is a separate, polite toast (`install.ts`).
 *
 * Everything here is best effort: a failure to register leaves the site working exactly as it did without a worker.
 */
import { Workbox } from 'workbox-window';
import { toast } from '@/lib/toast';
import { content } from './content';
import { startInstallInvitation } from './install';
import { removeServiceWorkers } from './kill';
import { seedCaches } from './seed';
import { startUpdateFlow } from './update';

/** The worker script: generated at the site root by the build, so its scope is the whole site. */
export const SERVICE_WORKER_URL = '/sw.js';

/** How long the "new version" notice stays: until the visitor deals with it, for all practical purposes. */
const UPDATE_TOAST_MS = 10 * 60 * 1000;

function announceUpdate(refresh: () => void): void {
  const copy = content.update;
  toast({
    title: copy.title,
    description: copy.description,
    tone: 'info',
    durationMs: UPDATE_TOAST_MS,
    action: { label: copy.action, onClick: refresh },
  });
}

const resourceNames = (): string[] =>
  performance.getEntriesByType('resource').map((entry) => entry.name);

/**
 * Earlier workers switched navigation preload on, and the browser remembers that for the registration even after the worker is
 * replaced: switch it off (D-401: it made the browser ask for Google's sign-in return address twice).
 */
async function stopNavigationPreload(serviceWorker: ServiceWorkerContainer): Promise<void> {
  try {
    const registration = await serviceWorker.ready;
    await registration.navigationPreload.disable();
  } catch {
    /* a browser without it has nothing to switch off */
  }
}

/** Register the worker (or, with the kill switch on, remove it). Safe to call in any environment. */
export async function registerServiceWorker(): Promise<void> {
  if (!import.meta.env.PROD) return;
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  if (!window.isSecureContext) return;

  if (import.meta.env.VITE_PWA_DISABLED === 'true') {
    await removeServiceWorkers({
      serviceWorker: navigator.serviceWorker,
      caches: 'caches' in window ? window.caches : undefined,
    });
    return;
  }

  const workbox = new Workbox(SERVICE_WORKER_URL, { scope: '/' });
  startUpdateFlow({
    workbox,
    announce: announceUpdate,
    reload: () => {
      window.location.reload();
    },
  });
  // The first install takes control of the page that registered it: what that page already loaded is handed over.
  workbox.addEventListener('controlling', (event) => {
    if (event.isUpdate) return;
    void seedCaches(workbox, {
      location: window.location,
      resourceNames,
      caches: 'caches' in window ? window.caches : undefined,
    }).catch(() => undefined);
  });
  startInstallInvitation();

  try {
    await workbox.register();
    void stopNavigationPreload(navigator.serviceWorker);
  } catch {
    /* no network for the script, a blocked scope, a private window: the site simply stays as it was */
  }
}
