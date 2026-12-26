/**
 * The update flow of the service worker: a new version is installed in the background, waits, and goes live only
 * when the visitor says so (docs/ARCHITECTURE.md §5.5). Nothing reloads the page by itself — a form that is half
 * filled, a lightbox that is open and an enquiry in the making are never thrown away.
 *
 *   `waiting`      a new worker finished installing while the old one still serves the page → announce it (once)
 *   Refresh        `messageSkipWaiting()` tells the waiting worker to take over now
 *   `controlling`  the new worker has taken over → reload, but ONLY in the tab where Refresh was chosen
 *                  (another tab keeps what is on screen; its next navigation is served by the new worker)
 *
 * The first install also fires `controlling` (the worker claims the page that registered it): that is not an
 * update and reloads nothing. Written against a small interface so it is tested without a browser.
 */

export interface WorkboxEventLike {
  /** True when the worker replaces an earlier one, false for the very first install. */
  isUpdate?: boolean | undefined;
}

/** The part of `workbox-window`'s `Workbox` the flow uses. */
export interface WorkboxLike {
  addEventListener(
    type: 'waiting' | 'controlling',
    listener: (event: WorkboxEventLike) => void,
  ): void;
  messageSkipWaiting(): void;
}

export interface UpdateFlowOptions {
  workbox: WorkboxLike;
  /** Tell the visitor a new version is ready; call `refresh` when they choose to load it. */
  announce: (refresh: () => void) => void;
  reload: () => void;
}

export function startUpdateFlow({ workbox, announce, reload }: UpdateFlowOptions): void {
  let announced = false;
  let requested = false;

  workbox.addEventListener('waiting', () => {
    // one notice per page load: Refresh always activates the newest waiting worker
    if (announced) return;
    announced = true;
    announce(() => {
      requested = true;
      workbox.messageSkipWaiting();
    });
  });

  workbox.addEventListener('controlling', () => {
    if (requested) reload();
  });
}
