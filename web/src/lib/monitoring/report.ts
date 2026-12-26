import { CLIENT_ERROR_LIMITS as LIMIT, type ClientErrorSource } from '@sbg/shared/constants';
import type { ClientErrorReport } from '@sbg/shared/schemas';
import {
  componentNames,
  flatten,
  isExtensionStack,
  isNoise,
  normaliseRoute,
  parseFrames,
  scrubText,
  truncate,
} from './scrub';
import { sendToApi, sendToSentry } from './transport';

/**
 * Error reporting — the part that decides WHAT is reported, once, and without a person in it.
 *
 *  · The report holds the error's type, its message (scrubbed: e-mail addresses, long numbers, tokens
 *    and ids replaced, query strings cut, 300 characters at most), the stack as frames only, the
 *    route as a template (`/account/enquiries/:ref`), the release and the browser's user-agent text.
 *    No user id, no e-mail, no address with a query or hash, no free-form context.
 *  · The same error is reported once per page session; a session sends at most 20 reports (and
 *    stops looking after 200 calls, so a render loop costs nothing). Noise — a cross-origin
 *    "Script error.", `ResizeObserver` loops, aborted or offline requests, browser-extension code — is
 *    dropped.
 *  · Error telemetry is essential, not analytics: it needs no consent and is named in the privacy
 *    notice. It goes to our API (logged, never stored) and, when `VITE_SENTRY_DSN` is set, to that
 *    Sentry-compatible service.
 *
 * This module is a lazy chunk: the entry only holds `./index.ts`, which imports it on the first error.
 */

export interface ErrorContext {
  /** Where the error was caught. Default `manual`. */
  source?: ClientErrorSource;
  /** React's component stack from an error boundary (only component names are kept). */
  componentStack?: string | null | undefined;
}

/** Where a finished report is delivered. Replaced in tests. */
export type ReportSink = (report: ClientErrorReport, origin: string) => void;

const liveSink: ReportSink = (report, origin) => {
  sendToApi(report);
  sendToSentry(report, origin);
};
/** Tests never reach the network: the default sink does nothing under Vitest. */
const defaultSink: ReportSink = import.meta.env.MODE === 'test' ? () => undefined : liveSink;

export const MAX_REPORTS_PER_SESSION = 20;
const MAX_CALLS_PER_SESSION = 200;

const seen = new Set<string>();
let calls = 0;
let delivered = 0;
let sink: ReportSink = defaultSink;
let cachedRelease: string | undefined;

export type ReportOutcome = 'sent' | 'duplicate' | 'capped' | 'ignored';

interface Described {
  name: string;
  message: string;
  stack: string | undefined;
}

/** The three facts we keep of anything that was thrown — never `String(value)` of an unknown object. */
function describe(error: unknown): Described {
  if (error instanceof Error) {
    return { name: error.name || 'Error', message: error.message, stack: error.stack };
  }
  if (typeof error === 'string') return { name: 'Error', message: error, stack: undefined };
  if (typeof error === 'object' && error !== null) {
    const { name, message, stack } = error as {
      name?: unknown;
      message?: unknown;
      stack?: unknown;
    };
    return {
      name: typeof name === 'string' && name !== '' ? name : 'Error',
      message: typeof message === 'string' ? message : 'Non-Error object thrown',
      stack: typeof stack === 'string' ? stack : undefined,
    };
  }
  return { name: 'Error', message: `Non-Error value thrown (${typeof error})`, stack: undefined };
}

/** The build that is running: `VITE_RELEASE` (CI sets the git SHA) or the entry bundle's content hash. */
export function detectRelease(): string {
  if (cachedRelease !== undefined) return cachedRelease;
  let release = import.meta.env.VITE_RELEASE?.trim() ?? '';
  if (release === '' && typeof document !== 'undefined') {
    for (const script of document.querySelectorAll<HTMLScriptElement>(
      'script[type="module"][src]',
    )) {
      const match = /\/assets\/(index-[A-Za-z0-9_-]+)\.js(?:$|\?)/.exec(script.src);
      if (match?.[1]) {
        release = match[1];
        break;
      }
    }
  }
  cachedRelease = release.replace(/[^A-Za-z0-9._+-]+/g, '-').slice(0, LIMIT.release) || 'dev';
  return cachedRelease;
}

export interface PageInfo {
  href: string;
  userAgent: string;
  release: string;
}

const currentPage = (): PageInfo => ({
  href: window.location.href,
  userAgent: navigator.userAgent,
  release: detectRelease(),
});

function parseHref(href: string): URL | null {
  try {
    return new URL(href);
  } catch {
    return null;
  }
}

/** The report for `error`, or `null` when it is not worth reporting. Pure: nothing is sent. */
export function buildReport(
  error: unknown,
  context: ErrorContext,
  page: PageInfo,
): ClientErrorReport | null {
  const { name, message, stack } = describe(error);
  if (isExtensionStack(stack)) return null;
  const cleanName = scrubText(name, LIMIT.name) || 'Error';
  const cleanMessage = scrubText(message, LIMIT.message);
  if (isNoise(cleanName, cleanMessage)) return null;

  const url = parseHref(page.href);
  const components = componentNames(context.componentStack ?? undefined);
  return {
    message: cleanMessage || cleanName,
    name: cleanName,
    frames: parseFrames(stack, url?.origin ?? ''),
    route: normaliseRoute(url?.pathname ?? '/'),
    release: page.release,
    source: context.source ?? 'manual',
    userAgent: truncate(flatten(page.userAgent), LIMIT.userAgent),
    ...(components.length > 0 ? { components } : {}),
  };
}

/**
 * Report `error` now (once per distinct error, within the session cap). Never throws; the return value
 * says what happened so tests and callers can tell.
 */
export function reportErrorNow(
  error: unknown,
  context: ErrorContext = {},
  page?: PageInfo,
): ReportOutcome {
  calls += 1;
  if (calls > MAX_CALLS_PER_SESSION || delivered >= MAX_REPORTS_PER_SESSION) return 'capped';
  try {
    const info = page ?? currentPage();
    const report = buildReport(error, context, info);
    if (!report) return 'ignored';
    const key = JSON.stringify([report.name, report.message, report.frames[0] ?? '']);
    if (seen.has(key)) return 'duplicate';
    seen.add(key);
    delivered += 1;
    sink(report, parseHref(info.href)?.origin ?? '');
    return 'sent';
  } catch {
    return 'ignored'; // reporting must never become the next error
  }
}

/** `window` `error` event → report. Uses the event's file/line when the browser gives no Error object. */
export function reportWindowError(event: ErrorEvent): ReportOutcome {
  const error: unknown =
    event.error ??
    ({
      name: 'Error',
      message: event.message,
      stack: event.filename
        ? `    at <anonymous> (${event.filename}:${String(event.lineno)}:${String(event.colno)})`
        : undefined,
    } satisfies Described);
  return reportErrorNow(error, { source: 'window' });
}

/** `unhandledrejection` event → report (a non-Error reason is described by its type only). */
export function reportRejection(event: PromiseRejectionEvent): ReportOutcome {
  return reportErrorNow(event.reason, { source: 'unhandledrejection' });
}

/** Test seam: replace the sink (and forget what was reported). */
export function resetReporterForTests(replacement?: ReportSink): void {
  seen.clear();
  calls = 0;
  delivered = 0;
  cachedRelease = undefined;
  sink = replacement ?? defaultSink;
}
