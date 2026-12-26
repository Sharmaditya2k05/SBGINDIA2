/**
 * The invitation to add the site to the home screen / install it as an app — polite by construction.
 *
 * The browser's own install affordances (the address-bar icon, the menu entry) are always there. This adds ONE
 * quiet toast, and only when every rule below holds; it never repeats within 90 days and it never nags:
 *
 *   · the browser offered an install (`beforeinstallprompt`; Chromium only — everything else has no event and
 *     therefore never sees this) and the site is not already running as an installed app;
 *   · the visitor is engaged: they have viewed at least three pages AND spent a minute and a half with the tab in
 *     front (counted in memory for this visit only — nothing about a visit is stored);
 *   · the privacy bar has been answered (one question at a time), the page is a public one, nothing was shown or
 *     answered in the last 90 days;
 *   · it is a toast: dismissible, never modal, never repeated in the same visit. Showing it is stored under
 *     `sbg.install` (the day, and the answer if there was one) — named in the privacy notice.
 *
 * The decision is a pure function (`shouldInvite`); `startInstallInvitation` only gathers the facts.
 */
import { useConsentStore } from '@/lib/consent/store';
import { readJson, writeJson } from '@/lib/storage';
import { toast } from '@/lib/toast';
import { isCacheablePage } from './seed';
import { content } from './content';

export const INSTALL_STORAGE_KEY = 'sbg.install';
/** The window of silence after the invitation was shown. */
export const INSTALL_COOLDOWN_MS = 90 * 24 * 60 * 60 * 1000;
/** Pages viewed (the first one counts) before the invitation may appear. */
export const MIN_PAGES = 3;
/** Time with the tab in front before the invitation may appear. */
export const MIN_ENGAGED_MS = 90_000;
const CHECK_EVERY_MS = 10_000;
/** A toast that is neither used nor closed leaves after this long (it never comes back this visit). */
const TOAST_MS = 20_000;

export type InstallOutcome = 'accepted' | 'dismissed';

interface InstallRecord {
  v: 1;
  /** When the invitation was shown (epoch ms). */
  shownAt: number;
  outcome?: InstallOutcome;
}

/** The stored record, or `null` when there is none (or it is not ours). */
export function parseRecord(value: unknown): InstallRecord | null {
  if (typeof value !== 'object' || value === null) return null;
  const { v, shownAt, outcome } = value as Partial<InstallRecord>;
  if (v !== 1 || typeof shownAt !== 'number' || !Number.isFinite(shownAt)) return null;
  return {
    v: 1,
    shownAt,
    ...(outcome === 'accepted' || outcome === 'dismissed' ? { outcome } : {}),
  };
}

export interface InviteFacts {
  now: number;
  record: InstallRecord | null;
  /** The browser has offered the install and the event is in hand. */
  offered: boolean;
  /** Running as an installed app already (`display-mode: standalone`, iOS `navigator.standalone`). */
  standalone: boolean;
  /** The privacy bar has been answered. */
  consentAnswered: boolean;
  /** The page on screen is a public one (never an account, sign-in or back-office page). */
  publicPage: boolean;
  pages: number;
  engagedMs: number;
  /** Something else is on screen that must not be stacked on: a modal dialog. */
  dialogOpen: boolean;
}

/** The whole policy in one place. */
export function shouldInvite(facts: InviteFacts): boolean {
  if (!facts.offered || facts.standalone || !facts.consentAnswered) return false;
  if (!facts.publicPage || facts.dialogOpen) return false;
  if (facts.record !== null && facts.now - facts.record.shownAt < INSTALL_COOLDOWN_MS) return false;
  return facts.pages >= MIN_PAGES && facts.engagedMs >= MIN_ENGAGED_MS;
}

/** Chromium's install event (not in the DOM typings). */
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/**
 * `main.tsx` keeps the event under this key (a global-registry symbol, so entry and lazy code need no shared
 * module): it fires early, usually before this code has loaded.
 */
const EVENT_KEY = Symbol.for('sbg.install-prompt');

const isInstallEvent = (value: unknown): value is BeforeInstallPromptEvent =>
  typeof value === 'object' &&
  value !== null &&
  'prompt' in value &&
  typeof value.prompt === 'function';

/** The Navigation API (Chromium): fires once per completed navigation, in-app ones included. */
interface NavigationLike {
  addEventListener(type: 'navigatesuccess', listener: () => void): void;
}

/** Watch the visit and, when the policy says so, show the invitation once. Returns a function that stops it. */
export function startInstallInvitation(): () => void {
  if (typeof window === 'undefined') return () => undefined;
  const record = parseRecord(readJson(INSTALL_STORAGE_KEY));
  if (record !== null && Date.now() - record.shownAt < INSTALL_COOLDOWN_MS) return () => undefined;

  let event: BeforeInstallPromptEvent | null = null;
  const early = Reflect.get(window, EVENT_KEY) as unknown;
  if (isInstallEvent(early)) event = early;
  const onPrompt = (next: Event): void => {
    next.preventDefault();
    if (isInstallEvent(next)) event = next;
  };
  window.addEventListener('beforeinstallprompt', onPrompt);

  let pages = 1; // the page the visit started on
  const navigation = Reflect.get(window, 'navigation') as NavigationLike | undefined;
  navigation?.addEventListener('navigatesuccess', () => {
    pages += 1;
  });

  // time with the tab in front, counted in whole check intervals (a hidden tab is not engaged)
  let engagedMs = 0;
  let shown = false;
  const stop = (): void => {
    window.clearInterval(timer);
    window.removeEventListener('beforeinstallprompt', onPrompt);
  };

  const show = (prompt: BeforeInstallPromptEvent): void => {
    shown = true;
    stop();
    const save = (outcome?: InstallOutcome): void => {
      writeJson(INSTALL_STORAGE_KEY, {
        v: 1,
        shownAt: Date.now(),
        ...(outcome ? { outcome } : {}),
      } satisfies InstallRecord);
    };
    save();
    const copy = content.install;
    toast({
      title: copy.title,
      description: copy.description,
      tone: 'info',
      durationMs: TOAST_MS,
      action: {
        label: copy.action,
        onClick: () => {
          void prompt
            .prompt()
            .then(() => prompt.userChoice)
            .then((choice) => {
              save(choice.outcome);
            })
            .catch(() => undefined);
        },
      },
    });
  };

  const timer = window.setInterval(() => {
    if (shown) return;
    if (document.visibilityState === 'visible') engagedMs += CHECK_EVERY_MS;
    const facts: InviteFacts = {
      now: Date.now(),
      record,
      offered: event !== null,
      standalone:
        window.matchMedia('(display-mode: standalone)').matches ||
        Reflect.get(window.navigator, 'standalone') === true,
      consentAnswered: useConsentStore.getState().decision !== 'unset',
      publicPage: isCacheablePage(new URL(window.location.href), window.location.origin),
      pages,
      engagedMs,
      dialogOpen: document.querySelector('[role="dialog"][data-state="open"]') !== null,
    };
    if (event !== null && shouldInvite(facts)) show(event);
  }, CHECK_EVERY_MS);

  window.addEventListener('appinstalled', stop, { once: true });
  return stop;
}
