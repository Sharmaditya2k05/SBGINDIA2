/**
 * `zod`, as the browser build gets it: the same library with its code-generation switched off.
 *
 * Zod 4 decides how to run a schema by asking the engine whether it may build functions from strings
 * (`new Function('')` in a `try`). Under the site's Content-Security-Policy — no `'unsafe-eval'`, on purpose — that
 * question is itself a violation: the browser blocks the call, writes a console error, and sends a report to the API,
 * once per page that parses a form. The answer was always "no, parse the ordinary way", so say so up front:
 * `jitless: true` skips the question. Parsing is only the generated fast path's loss, which a form of a dozen fields
 * never notices.
 *
 * `vite.config.ts` aliases the bare `zod` import to this module, so EVERY importer in the bundle — the form code, the shared
 * schemas (`@sbg/shared`), the admin screens — goes through it, and the setting is made before the first schema is built
 * (a module is evaluated before the modules that import it). Type imports (`import type { z } from 'zod'`) are erased
 * and never reach it; Vitest does not alias, so tests run the stock library.
 *
 * The API (Node) is not under this policy and keeps Zod's fast path.
 */
import { config } from 'zod/v4';

config({ jitless: true });

export * from 'zod/v4';
