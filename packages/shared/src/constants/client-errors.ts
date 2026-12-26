/**
 * The browser's error-report beacon (`POST /api/v1/client-errors`). The reporter in the web app trims
 * everything to these limits before sending, and the route refuses anything beyond them — one table,
 * so the two sides cannot disagree. Values only (no zod): the web entry may import this file.
 */
export const CLIENT_ERROR_LIMITS = {
  message: 300,
  name: 80,
  /** Stack frames kept (the top of the stack is what matters). */
  frames: 30,
  /** One frame as `function (path:line:column)`. */
  frame: 240,
  route: 200,
  release: 64,
  userAgent: 300,
  /** React component names of an error boundary's component stack. */
  components: 12,
  component: 60,
  /** The whole request body. A report is about 2–6 kB; this leaves room and still bounds abuse. */
  bodyBytes: 16 * 1024,
} as const;

/** Where in the app the error was caught. */
export const CLIENT_ERROR_SOURCES = [
  'window',
  'unhandledrejection',
  'router',
  'boundary',
  'manual',
] as const;
export type ClientErrorSource = (typeof CLIENT_ERROR_SOURCES)[number];
