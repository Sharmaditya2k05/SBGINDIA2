import { z } from 'zod';
import type { ErrorCode } from '../constants/limits';

export interface ApiMeta {
  nextCursor?: string | null;
  total?: number;
  [key: string]: unknown;
}

/** `{ data, meta? }` */
export interface ApiSuccess<T> {
  data: T;
  meta?: ApiMeta;
}

export interface FieldIssue {
  /** Dot path of the offending field (`items.0.quantity`); empty for form-level problems. */
  path: string;
  message: string;
}

/** `{ error: { code, message, details?, requestId } }` */
export interface ApiErrorBody {
  error: {
    code: ErrorCode;
    message: string;
    details?: unknown;
    requestId?: string;
  };
}

export const apiErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.unknown().optional(),
    requestId: z.string().optional(),
  }),
});

/** Flatten a ZodError into the `details` shape returned by VALIDATION_FAILED. */
export function toFieldIssues(error: z.ZodError): FieldIssue[] {
  return error.issues.map((issue) => ({
    path: issue.path.map(String).join('.'),
    message: issue.message,
  }));
}
