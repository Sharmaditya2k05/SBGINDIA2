import { CLIENT_ERROR_LIMITS as LIMIT } from '@sbg/shared/constants';

/**
 * Making an error report safe to leave the browser. Pure functions, no DOM: everything an error
 * carries — its message, its stack, the address of the page — is treated as untrusted text that may
 * hold a person's data, because an error message is whatever the code that threw it happened to
 * interpolate. What survives is the SHAPE of the failure (type, truncated message, stack frames,
 * route), never a value.
 */

const ELLIPSIS = '…';

/**
 * The most text any scrubbing step reads. An error message or a stack can be arbitrarily large (a
 * serialised object, a minified bundle quoted in a message); the patterns below are linear on normal
 * input but can be quadratic on a megabyte of one repeated character, and the reporter must never be
 * what freezes the page. Everything is cut to these sizes BEFORE any pattern runs.
 */
const MAX_TEXT_SCAN = 4_000;
const MAX_STACK_SCAN = 40_000;
const MAX_LINE_SCAN = 1_000;
const MAX_STACK_LINES = 300;

/** Cut to `max` characters (counting code points, so an emoji is never split), marking the cut. */
export function truncate(text: string, max: number): string {
  const chars = Array.from(text);
  return chars.length <= max ? text : `${chars.slice(0, max - 1).join('')}${ELLIPSIS}`;
}

/** `https://x.test/a/b?token=1#h` → `https://x.test/a/b`. */
export function stripUrlQuery(url: string): string {
  const cut = url.search(/[?#]/);
  return cut === -1 ? url : url.slice(0, cut);
}

/** An address inside a sentence. The capture group keeps the URLs when the text is split on it. */
const URL_SPLIT = /(\b(?:https?|wss?):\/\/[^\s)"'<>]+)/gi;
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g;
const UUID = /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi;
const REFERENCE = /\bENQ-\d{4}-\d{4,}\b/gi;
const BEARER = /\bBearer\s+[A-Za-z0-9._~+/=-]+/gi;
/** 24+ characters of base64url / hex containing a digit: a token, a hash, a session id — not a word. */
const LONG_TOKEN = /\b(?=[A-Za-z0-9_-]*\d)[A-Za-z0-9_-]{24,}\b/g;
/** 6+ digits in a row: a phone number, a reference number, a one-time code. */
const LONG_NUMBER = /\b\d{6,}\b/g;

function scrubPlain(text: string): string {
  return text
    .replace(BEARER, 'Bearer [token]')
    .replace(EMAIL, '[email]')
    .replace(UUID, '[id]')
    .replace(REFERENCE, '[ref]')
    .replace(LONG_TOKEN, '[token]')
    .replace(LONG_NUMBER, '[number]');
}

/** One line of printable text: line breaks, other whitespace runs and control characters become one space. */
export function flatten(text: string): string {
  return (
    text
      .replace(/\s+/g, ' ')
      // eslint-disable-next-line no-control-regex -- removing control characters is the purpose
      .replace(/[\x00-\x1f\x7f]/g, ' ')
      .trim()
  );
}

/**
 * Replace every personal-looking value with a fixed placeholder, flatten line breaks and control
 * characters (a message can never forge a log line), then truncate. Addresses keep their host and
 * path (a failed chunk's file name is exactly what is needed) but lose their query string and hash.
 */
export function scrubText(text: string, max: number): string {
  const flat = flatten(text.slice(0, MAX_TEXT_SCAN));
  const scrubbed = flat
    .split(URL_SPLIT)
    .map((part, index) => (index % 2 === 1 ? stripUrlQuery(part) : scrubPlain(part)))
    .join('');
  return truncate(scrubbed, max);
}

/** Browser-extension code is not ours and says nothing about the site: such errors are dropped. */
const EXTENSION_SCHEME = /\b(?:chrome|moz|safari|safari-web)-extension:\/\//i;
export const isExtensionStack = (stack: string | undefined): boolean =>
  stack !== undefined && EXTENSION_SCHEME.test(stack.slice(0, MAX_STACK_SCAN));

/** `at fn (https://x/a.js:1:2)` · `at https://x/a.js:1:2` · `at async fn (…)` — Chromium. */
const V8_LINE = /^\s+at\s/;
const V8_FRAME = /^\s+at\s+(?:async\s+)?(?:(.*?)\s+\()?(.*?):(\d+):(\d+)\)?\s*$/;
/** `fn@https://x/a.js:1:2` · `@https://x/a.js:1:2` — Firefox and Safari (no message line in `stack`). */
const GECKO_FRAME = /^\s*(.*?)@(.*?):(\d+):(\d+)\s*$/;

function frameOf(match: RegExpExecArray | null, ownOrigin: string): string | null {
  if (!match) return null;
  const [, rawFn, rawFile, lineNo, colNo] = match;
  if (!rawFile) return null;
  const file = stripUrlQuery(rawFile);
  // a same-site file is shown by its path; anything else (a CDN, an injected script) keeps its origin
  const shown = file.startsWith(`${ownOrigin}/`) ? file.slice(ownOrigin.length) : file;
  const fn = truncate((rawFn ?? '').replace(/\s+/g, ' ').trim() || '<anonymous>', 60);
  return truncate(`${fn} (${shown}:${lineNo ?? '0'}:${colNo ?? '0'})`, LIMIT.frame);
}

/**
 * The stack frames of `stack`, top first, in the compact `function (path:line:column)` form. Only
 * frames are kept: the header line of a Chromium stack repeats the message and is never copied.
 */
export function parseFrames(stack: string | undefined, ownOrigin: string): string[] {
  if (!stack) return [];
  const lines = stack
    .slice(0, MAX_STACK_SCAN)
    .split('\n')
    .slice(0, MAX_STACK_LINES)
    .map((line) => line.slice(0, MAX_LINE_SCAN));
  const chromium = lines.some((line) => V8_LINE.test(line));
  const frames: string[] = [];
  for (const line of lines) {
    const frame = frameOf(chromium ? V8_FRAME.exec(line) : GECKO_FRAME.exec(line), ownOrigin);
    if (frame) frames.push(frame);
    if (frames.length >= LIMIT.frames) break;
  }
  return frames;
}

const ID_SEGMENT = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const REFERENCE_SEGMENT = /^ENQ-\d{4}-\d{4,}$/i;
/** A plain catalogue slug (`black-markino-polished`) is a word, not a secret. */
const SLUG_SEGMENT = /^[a-z0-9]+(?:-[a-z0-9]+)+$/;

/**
 * The route of an address as a template: ids become `:id`, enquiry references `:ref`, anything
 * that looks like a token `:token`. A `pathname` has no query or hash, and none is ever added.
 */
export function normaliseRoute(pathname: string): string {
  const route = pathname
    .slice(0, MAX_TEXT_SCAN)
    .split('/')
    .map((segment) => {
      if (ID_SEGMENT.test(segment)) return ':id';
      if (REFERENCE_SEGMENT.test(segment)) return ':ref';
      if (segment.length >= 24 && /^[A-Za-z0-9_-]+$/.test(segment) && !SLUG_SEGMENT.test(segment)) {
        return ':token';
      }
      return segment;
    })
    .join('/');
  return truncate(route.startsWith('/') ? route : `/${route}`, LIMIT.route);
}

/** The React component names in a component stack (`at Foo (…)` / `in Foo (created by Bar)`). */
export function componentNames(componentStack: string | undefined): string[] {
  if (!componentStack) return [];
  const names: string[] = [];
  const lines = componentStack.slice(0, MAX_STACK_SCAN).split('\n').slice(0, MAX_STACK_LINES);
  for (const line of lines) {
    const name = /^\s*(?:at|in)\s+([A-Za-z_$][\w$.]*)/.exec(line)?.[1];
    if (name) names.push(truncate(name, LIMIT.component));
    if (names.length >= LIMIT.components) break;
  }
  return names;
}

/** Messages that say nothing actionable or are not about this site: never reported. */
const NOISE_MESSAGES: readonly RegExp[] = [
  /^Script error\.?$/i, // a cross-origin script error, stripped of everything useful by the browser
  /^ResizeObserver loop (?:limit exceeded|completed with undelivered notifications)/i,
  /^(?:Failed to fetch|Load failed|NetworkError when attempting to fetch resource\.?|Network request failed)$/i,
  /^(?:The (?:user aborted a request|operation was aborted)|signal is aborted without reason)\.?$/i,
  /^(?:cancelled|canceled)$/i,
];
const NOISE_NAMES: readonly string[] = ['AbortError'];

export const isNoise = (name: string, message: string): boolean =>
  NOISE_NAMES.includes(name) || NOISE_MESSAGES.some((pattern) => pattern.test(message));
