/**
 * `POST /admin/media` with real upload progress. `fetch` cannot report how many bytes have left the
 * browser, so this one request uses `XMLHttpRequest`; everything else about it matches the shared API
 * client: cookies, the CSRF header, one silent session refresh on a 401, and failures as `ApiError`.
 */
import { CSRF_HEADER, ERROR_CODES } from '@sbg/shared/constants';
import type { ErrorCode } from '@sbg/shared/constants';
import type { AdminMediaUploadResult, FieldIssue } from '@sbg/shared/schemas';
import { ApiError, apiFetch, getCsrfToken, refreshSession, setCsrfToken } from '@/lib/api/client';
import { getApiBase } from '@/lib/config';

export interface UploadOptions {
  signal?: AbortSignal | undefined;
  /** Share of the request body sent so far, 0 … 1. */
  onProgress?: ((fraction: number) => void) | undefined;
  /** The whole file has left the browser; the server is now building the derivatives. */
  onProcessing?: (() => void) | undefined;
}

interface Answer {
  status: number;
  body: unknown;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const KNOWN_CODES: ReadonlySet<string> = new Set(Object.values(ERROR_CODES));

const CODE_FOR_STATUS: Readonly<Record<number, ErrorCode>> = {
  401: ERROR_CODES.UNAUTHENTICATED,
  403: ERROR_CODES.FORBIDDEN,
  404: ERROR_CODES.NOT_FOUND,
  409: ERROR_CODES.CONFLICT,
  413: ERROR_CODES.PAYLOAD_TOO_LARGE,
  415: ERROR_CODES.UNSUPPORTED_MEDIA,
  422: ERROR_CODES.VALIDATION_FAILED,
  429: ERROR_CODES.RATE_LIMITED,
};

function toIssues(details: unknown): FieldIssue[] {
  if (!Array.isArray(details)) return [];
  return (details as unknown[]).flatMap((item) =>
    isRecord(item) && typeof item['message'] === 'string'
      ? [{ path: typeof item['path'] === 'string' ? item['path'] : '', message: item['message'] }]
      : [],
  );
}

function toApiError({ status, body }: Answer): ApiError {
  const error = isRecord(body) && isRecord(body['error']) ? body['error'] : null;
  const code = typeof error?.['code'] === 'string' ? error['code'] : '';
  const message =
    typeof error?.['message'] === 'string' && error['message'] !== ''
      ? error['message']
      : `The upload failed (HTTP ${String(status)}).`;
  const requestId = typeof error?.['requestId'] === 'string' ? error['requestId'] : undefined;
  return new ApiError({
    status,
    code: KNOWN_CODES.has(code)
      ? (code as ErrorCode)
      : (CODE_FOR_STATUS[status] ?? ERROR_CODES.INTERNAL),
    message,
    details: error?.['details'],
    issues: toIssues(error?.['details']),
    requestId,
  });
}

const abortError = (): DOMException => new DOMException('The upload was cancelled.', 'AbortError');

function parseBody(text: string): unknown {
  if (text === '') return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

/** Where a file goes: the API path and the name of the multipart field. */
export interface UploadTarget {
  path: string;
  field: string;
}

const MEDIA_TARGET: UploadTarget = { path: '/admin/media', field: 'file' };

function sendOnce(
  file: File,
  token: string | null,
  options: UploadOptions,
  target: UploadTarget,
): Promise<Answer> {
  return new Promise<Answer>((resolve, reject) => {
    if (options.signal?.aborted) {
      reject(abortError());
      return;
    }
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${getApiBase()}${target.path}`);
    xhr.withCredentials = true;
    xhr.setRequestHeader('accept', 'application/json');
    if (token) xhr.setRequestHeader(CSRF_HEADER, token);

    const cancel = (): void => {
      xhr.abort();
    };
    options.signal?.addEventListener('abort', cancel, { once: true });
    const done = (): void => {
      options.signal?.removeEventListener('abort', cancel);
    };

    xhr.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable && event.total > 0)
        options.onProgress?.(event.loaded / event.total);
    });
    xhr.upload.addEventListener('load', () => {
      options.onProgress?.(1);
      options.onProcessing?.();
    });
    xhr.addEventListener('load', () => {
      done();
      resolve({ status: xhr.status, body: parseBody(xhr.responseText) });
    });
    xhr.addEventListener('error', () => {
      done();
      reject(
        new ApiError({
          status: 0,
          code: 'NETWORK_ERROR',
          message: 'The upload did not go through. Check your connection and try again.',
        }),
      );
    });
    xhr.addEventListener('abort', () => {
      done();
      reject(abortError());
    });

    const form = new FormData();
    form.set(target.field, file, file.name);
    xhr.send(form);
  });
}

async function csrfToken(): Promise<string | null> {
  const known = getCsrfToken();
  if (known) return known;
  try {
    const fresh = await apiFetch<{ csrfToken?: string }>('/auth/csrf');
    if (typeof fresh.csrfToken === 'string') setCsrfToken(fresh.csrfToken);
  } catch {
    /* send without a token — the server decides */
  }
  return getCsrfToken();
}

/**
 * Sends one image as multipart to `target` (with progress, one silent session refresh on a 401) and gives back the
 * `data` of the answer. Rejects with an `ApiError` or an `AbortError` when cancelled. The media library and the
 * gallery both use it.
 */
export async function uploadImage<T>(
  target: UploadTarget,
  file: File,
  options: UploadOptions = {},
): Promise<T> {
  let answer = await sendOnce(file, await csrfToken(), options, target);
  if (answer.status === 401 && (await refreshSession())) {
    answer = await sendOnce(file, await csrfToken(), options, target);
  }
  if (answer.status < 200 || answer.status >= 300) throw toApiError(answer);
  const data = isRecord(answer.body) ? answer.body['data'] : undefined;
  if (!isRecord(data)) throw toApiError({ status: 500, body: null });
  return data as unknown as T;
}

/**
 * Uploads one image to the library. Resolves with the asset (`duplicate: true` when the same file
 * was already there); rejects with an `ApiError` (413 too large, 415 not an image, 422 damaged,
 * 429 more than 60 uploads an hour …) or an `AbortError` when cancelled.
 */
export function uploadMedia(
  file: File,
  options: UploadOptions = {},
): Promise<AdminMediaUploadResult> {
  return uploadImage<AdminMediaUploadResult>(MEDIA_TARGET, file, options);
}
