import { ERROR_CODES } from '@sbg/shared/constants';
import type { ErrorCode } from '@sbg/shared/constants';
import { ApiError, refreshSession } from '@/lib/api/client';
import type { ApiErrorCode, QueryParams, QueryValue } from '@/lib/api/client';
import { getApiBase } from '@/lib/config';

/**
 * Authorised file downloads (the CSV exports and a customer's attachments). The files are streamed
 * by the API with the session cookie, so a plain link would work — but a failure (an export limit,
 * an infected file, a vanished file) would then replace the page with a JSON error. Fetching the
 * file as a Blob keeps the person where they are, lets the error be explained, and still saves it
 * under the server's own file name.
 */

export interface DownloadedFile {
  /** The name the file was saved under (the server's, or the fallback). */
  filename: string;
  /** `X-Export-Rows` of a CSV export. */
  rows: number | null;
  /** `X-Export-Truncated`: the 10 000-row cap cut the export short. */
  truncated: boolean;
}

const KNOWN_CODES: ReadonlySet<string> = new Set(Object.values(ERROR_CODES));

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isQueryList = (value: QueryValue | readonly QueryValue[]): value is readonly QueryValue[] =>
  Array.isArray(value);

/** `a=1&b=2` for a query object: lists repeat the key, empty values are left out. */
export function toQueryString(query: QueryParams | undefined): string {
  if (!query) return '';
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    for (const item of isQueryList(value) ? value : [value]) {
      if (item === undefined || item === null || item === '') continue;
      params.append(key, String(item));
    }
  }
  return params.toString();
}

/** The file name in a `Content-Disposition` header (`filename*=UTF-8''…` wins over `filename="…"`). */
export function filenameFromDisposition(header: string | null, fallback: string): string {
  if (header === null) return fallback;
  let name: string | undefined;
  const extended = /filename\*\s*=\s*(?:UTF-8|utf-8)''([^;]+)/.exec(header);
  if (extended?.[1] !== undefined) {
    try {
      name = decodeURIComponent(extended[1].trim());
    } catch {
      name = undefined;
    }
  }
  name ??=
    /filename\s*=\s*"([^"]*)"/.exec(header)?.[1] ?? /filename\s*=\s*([^;]+)/.exec(header)?.[1];
  // never let a header choose a path, and never save a nameless file
  const clean = (name ?? '')
    .trim()
    // eslint-disable-next-line no-control-regex -- control characters are exactly what is removed
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '_')
    .replace(/^\.+/, '');
  return clean === '' ? fallback : clean;
}

async function errorFrom(response: Response): Promise<ApiError> {
  let body: unknown;
  try {
    body = JSON.parse(await response.text());
  } catch {
    body = undefined;
  }
  const error = isRecord(body) && isRecord(body['error']) ? body['error'] : null;
  const rawCode = typeof error?.['code'] === 'string' ? error['code'] : '';
  const code: ApiErrorCode = KNOWN_CODES.has(rawCode)
    ? (rawCode as ErrorCode)
    : response.status === 429
      ? ERROR_CODES.RATE_LIMITED
      : ERROR_CODES.INTERNAL;
  return new ApiError({
    status: response.status,
    code,
    message:
      typeof error?.['message'] === 'string'
        ? error['message']
        : 'The file could not be downloaded. Please try again.',
    details: error?.['details'],
    requestId: typeof error?.['requestId'] === 'string' ? error['requestId'] : undefined,
  });
}

async function fetchFile(url: string, signal: AbortSignal | undefined): Promise<Response> {
  const get = (): Promise<Response> =>
    fetch(url, { credentials: 'include', ...(signal ? { signal } : {}) });
  try {
    const first = await get();
    if (first.status === 401 && (await refreshSession())) return await get();
    return first;
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError({
      status: 0,
      code: 'NETWORK_ERROR',
      message: 'The network request failed.',
    });
  }
}

/** Hands a Blob to the browser's "save" machinery under `filename`. */
export function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.append(link);
  link.click();
  link.remove();
  // the download has started by the next task; keep the URL alive until then
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}

/**
 * Downloads `GET {api}{path}?{query}` and saves it. Throws an `ApiError` (status, code, message,
 * details — a `429` carries `retryAfterSeconds`) when the API refuses.
 */
export async function downloadFile(
  path: string,
  options: { query?: QueryParams; fallbackName: string; signal?: AbortSignal },
): Promise<DownloadedFile> {
  const queryString = toQueryString(options.query);
  const url = `${getApiBase()}${path}${queryString === '' ? '' : `?${queryString}`}`;
  const response = await fetchFile(url, options.signal);
  if (!response.ok) throw await errorFrom(response);

  const filename = filenameFromDisposition(
    response.headers.get('content-disposition'),
    options.fallbackName,
  );
  const blob = await response.blob();
  saveBlob(blob, filename);

  const rows = Number(response.headers.get('x-export-rows'));
  return {
    filename,
    rows: response.headers.has('x-export-rows') && Number.isFinite(rows) ? rows : null,
    truncated: response.headers.get('x-export-truncated') === 'true',
  };
}

/** `enquiries-2026-10-03.csv` — the name used when the server's cannot be read (e.g. a cross-origin API). */
export function exportFallbackName(kind: 'enquiries', now: Date = new Date()): string {
  const pad = (value: number): string => String(value).padStart(2, '0');
  return `${kind}-${String(now.getFullYear())}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.csv`;
}
