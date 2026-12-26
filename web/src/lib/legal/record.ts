import { LEGAL_DISCLAIMER_VERSION } from '@sbg/shared/constants';
import { apiFetch } from '@/lib/api/client';
import { readStorage, writeStorage } from '@/lib/storage';

/**
 * Saving the visitor's acceptance of the Legal Disclaimer in the database (D-372). A lazy chunk: the consent store loads it
 * when "I accept" is pressed (and once more on a later visit if the first attempt could not reach the server), so the
 * first page load never carries the API client for it.
 */

export const VISITOR_STORAGE_KEY = 'sbg.visitor';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The random id this browser made for itself (kept on the device, sent with every acceptance). */
export function visitorId(): string {
  const stored = readStorage(VISITOR_STORAGE_KEY);
  if (stored !== null && UUID.test(stored)) return stored;
  const id = crypto.randomUUID();
  writeStorage(VISITOR_STORAGE_KEY, id);
  return id;
}

/** `true` once the server has saved it; `false` if it could not be reached (the caller tries again on a later visit). */
export async function recordAcceptance(decision: 'accepted' | 'rejected'): Promise<boolean> {
  try {
    await apiFetch('/legal/acceptances', {
      method: 'POST',
      body: {
        version: LEGAL_DISCLAIMER_VERSION,
        cookies: decision === 'accepted' ? 'all' : 'essential',
        visitorId: visitorId(),
        path: window.location.pathname.slice(0, 300),
      },
    });
    return true;
  } catch {
    return false;
  }
}
