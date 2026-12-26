import type { ClientErrorReport } from '@sbg/shared/schemas';
import { parseSentryDsn } from '@/lib/analytics/hosts';
import { getApiBase } from '@/lib/config';

/**
 * Where an error report goes. Two destinations, both fire-and-forget (a failing report must never be
 * able to break the page it is reporting on):
 *
 *   1. `POST /api/v1/client-errors` on our own API — always. The body goes as `text/plain`, a
 *      CORS-safelisted type, so `sendBeacon` needs no preflight and survives a page unload; the
 *      route accepts it. Nothing is stored; the API logs a line.
 *   2. a Sentry-compatible service (Sentry, GlitchTip, Bugsink …) — only when `VITE_SENTRY_DSN` is set.
 *      No SDK: the same few fields are sent as a Sentry *envelope* with `fetch`, the way the SDK's own
 *      transport does. The DSN's host must be in the CSP's `connect-src` (see `lib/analytics/hosts`).
 */

type BeaconFn = (url: string, data?: BodyInit | null) => boolean;

/** Everything the transports read from the outside world, replaceable in tests. */
export interface TransportDeps {
  sendBeacon?: BeaconFn | undefined;
  fetch?: typeof fetch;
  /** The Sentry-compatible DSN; defaults to `VITE_SENTRY_DSN`. */
  dsn?: string | undefined;
  environment?: string;
}

interface Resolved {
  sendBeacon: BeaconFn | undefined;
  fetch: typeof fetch;
  dsn: string | undefined;
  environment: string;
}

function resolve(deps: TransportDeps): Resolved {
  const beacon =
    typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function'
      ? navigator.sendBeacon.bind(navigator)
      : undefined;
  return {
    sendBeacon: 'sendBeacon' in deps ? deps.sendBeacon : beacon,
    fetch: deps.fetch ?? globalThis.fetch.bind(globalThis),
    dsn: 'dsn' in deps ? deps.dsn : import.meta.env.VITE_SENTRY_DSN,
    environment: deps.environment ?? import.meta.env.MODE,
  };
}

/** The first-party beacon. `sendBeacon` queues the request even while the page unloads; `fetch` is the fallback. */
export function sendToApi(report: ClientErrorReport, deps: TransportDeps = {}): void {
  const { sendBeacon, fetch: send } = resolve(deps);
  const url = `${getApiBase()}/client-errors`;
  const body = JSON.stringify(report);
  try {
    if (sendBeacon?.(url, new Blob([body], { type: 'text/plain;charset=UTF-8' }))) return;
  } catch {
    /* fall through to fetch */
  }
  try {
    send(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body,
      keepalive: true,
      credentials: 'omit',
    }).catch(() => undefined);
  } catch {
    /* nothing more can be done */
  }
}

/** `fn (path:line:column)` back into a Sentry frame. */
const FRAME = /^(.*) \((.*):(\d+):(\d+)\)$/;

function newEventId(): string {
  try {
    return globalThis.crypto.randomUUID().replace(/-/g, '');
  } catch {
    return Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
  }
}

/** The report as a Sentry event. Frames are oldest-first in Sentry; ours are top-first. */
export function toSentryEvent(
  report: ClientErrorReport,
  environment: string,
  origin: string,
): Record<string, unknown> {
  const frames = report.frames
    .map((frame) => FRAME.exec(frame))
    .flatMap((match) =>
      match
        ? [
            {
              function: match[1],
              filename: match[2],
              lineno: Number(match[3]),
              colno: Number(match[4]),
              in_app: true,
            },
          ]
        : [],
    )
    .reverse();
  return {
    event_id: newEventId(),
    timestamp: Date.now() / 1000,
    platform: 'javascript',
    level: 'error',
    logger: 'sbg-web',
    release: report.release,
    environment,
    exception: {
      values: [
        {
          type: report.name,
          value: report.message,
          ...(frames.length > 0 ? { stacktrace: { frames } } : {}),
        },
      ],
    },
    request: { url: `${origin}${report.route}`, headers: { 'User-Agent': report.userAgent } },
    tags: {
      source: report.source,
      ...(report.components ? { components: report.components.join(' > ') } : {}),
    },
    sdk: { name: 'sbg-web.minimal', version: '1' },
  };
}

/** One event as a Sentry envelope: header line, item header line, payload line. */
export function toSentryEnvelope(event: Record<string, unknown>, dsn: string): string {
  return [
    JSON.stringify({ event_id: event['event_id'], sent_at: new Date().toISOString(), dsn }),
    JSON.stringify({ type: 'event' }),
    JSON.stringify(event),
  ].join('\n');
}

/** Sentry-compatible destination: a no-op unless `VITE_SENTRY_DSN` is a valid https DSN. */
export function sendToSentry(
  report: ClientErrorReport,
  origin: string,
  deps: TransportDeps = {},
): void {
  const { dsn, fetch: send, environment } = resolve(deps);
  const parsed = parseSentryDsn(dsn);
  if (!parsed || !dsn) return;
  const endpoint =
    `${parsed.origin}${parsed.pathPrefix}/api/${parsed.projectId}/envelope/` +
    `?sentry_version=7&sentry_client=sbg-web.minimal%2F1&sentry_key=${encodeURIComponent(parsed.publicKey)}`;
  try {
    send(endpoint, {
      method: 'POST',
      body: toSentryEnvelope(toSentryEvent(report, environment, origin), dsn),
      keepalive: true,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    }).catch(() => undefined);
  } catch {
    /* nothing more can be done */
  }
}
