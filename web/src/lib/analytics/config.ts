import {
  httpsOrigin,
  isGa4MeasurementId,
  isPlausibleDomain,
  PLAUSIBLE_DEFAULT_HOST,
} from './hosts';

/** A validated analytics configuration. `null` everywhere else in the code means "analytics is off". */
export type AnalyticsConfig =
  /** Plausible Analytics through its Events API: no script, no cookies, no storage. */
  | { provider: 'plausible'; domain: string; host: string }
  /** Google Analytics 4 through `gtag.js`, with Consent Mode, no ad signals and first-party cookies only. */
  | { provider: 'ga4'; measurementId: string };

export interface AnalyticsEnv {
  provider?: string | undefined;
  id?: string | undefined;
  host?: string | undefined;
}

/** The build-time settings (`VITE_ANALYTICS_*`), read when asked so tests can stub the environment. */
export function analyticsEnv(): AnalyticsEnv {
  return {
    provider: import.meta.env.VITE_ANALYTICS_PROVIDER,
    id: import.meta.env.VITE_ANALYTICS_ID,
    host: import.meta.env.VITE_ANALYTICS_HOST,
  };
}

function warn(message: string): void {
  if (import.meta.env.DEV) console.warn(`[analytics] ${message}`);
}

/**
 * `VITE_ANALYTICS_PROVIDER` (`plausible` | `ga4` | empty = off) + `VITE_ANALYTICS_ID` (the site domain /
 * the measurement ID) [+ `VITE_ANALYTICS_HOST` for a self-hosted Plausible]. Anything unknown or
 * malformed means OFF — a typo must never turn a vendor on, or send to a host nobody chose.
 */
export function resolveAnalyticsConfig(env: AnalyticsEnv = analyticsEnv()): AnalyticsConfig | null {
  const provider = env.provider?.trim().toLowerCase();
  const id = env.id?.trim();
  if (!provider) return null;

  if (provider === 'plausible') {
    if (!isPlausibleDomain(id)) {
      warn(
        'VITE_ANALYTICS_ID must be the site domain (for example www.example.com) — analytics stays off.',
      );
      return null;
    }
    const customHost = env.host?.trim();
    const host = customHost ? httpsOrigin(customHost) : PLAUSIBLE_DEFAULT_HOST;
    if (!host) {
      warn('VITE_ANALYTICS_HOST must be an https:// origin — analytics stays off.');
      return null;
    }
    return { provider: 'plausible', domain: id.toLowerCase(), host };
  }

  if (provider === 'ga4') {
    if (!isGa4MeasurementId(id)) {
      warn(
        'VITE_ANALYTICS_ID must be a GA4 measurement ID such as G-ABCDE12345 — analytics stays off.',
      );
      return null;
    }
    return { provider: 'ga4', measurementId: id };
  }

  warn(
    `Unknown VITE_ANALYTICS_PROVIDER "${provider}" (use plausible, ga4 or leave it empty) — analytics stays off.`,
  );
  return null;
}
