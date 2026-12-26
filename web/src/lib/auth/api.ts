/**
 * API wrappers for signing in, registering and spending the links the site e-mails
 * (docs/API.md → Authentication, Google sign-in, Two-step verification, Account).
 *
 * Import this module by path. It is deliberately NOT re-exported from `./index`: that barrel is in the
 * entry graph, and these wrappers are only needed by the (lazy) auth screens. The shared schemas are
 * used for *types* only — no zod at runtime here.
 */
import { useQuery } from '@tanstack/react-query';
import type { LoginInput, RegisterInput, ResetPasswordInput, UserDto } from '@sbg/shared/schemas';
import { ApiError, apiFetch, isApiError, setCsrfToken } from '@/lib/api/client';
import { queryKeys } from '@/lib/api/keys';
import { extractUser, loadSession, setSessionUser } from './session';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Take a `{ user, csrfToken }` answer (sign-in, registration, second step): remember the CSRF token
 * the body hands out, and make the user the signed-in one everywhere (store + "a session exists" hint).
 */
function adoptSession(payload: unknown): UserDto {
  const user = extractUser(payload);
  if (!user) {
    throw new ApiError({
      status: 502,
      code: 'INTERNAL',
      message: 'The server sent an answer we could not read. Please try again.',
    });
  }
  if (isRecord(payload) && typeof payload.csrfToken === 'string') setCsrfToken(payload.csrfToken);
  setSessionUser(user);
  return user;
}

// ── Sign in ───────────────────────────────────────────────────────────────────────────────────

export type SignInOutcome =
  | { kind: 'signed-in'; user: UserDto }
  /** The password was right and the account has two-step verification: finish with `verifyTwoFactor`. */
  | { kind: 'two-factor'; challenge: string };

/** `POST /auth/login`. Nothing is stored when a second step is still required. */
export async function signIn(input: LoginInput): Promise<SignInOutcome> {
  const payload = await apiFetch<unknown>('/auth/login', {
    method: 'POST',
    body: {
      email: input.email,
      password: input.password,
      remember: input.remember ?? false,
      ...(input.captchaToken ? { captchaToken: input.captchaToken } : {}),
    },
  });
  if (
    isRecord(payload) &&
    payload.twoFactorRequired === true &&
    typeof payload.challenge === 'string'
  ) {
    return { kind: 'two-factor', challenge: payload.challenge };
  }
  return { kind: 'signed-in', user: adoptSession(payload) };
}

/** `POST /auth/2fa/verify`: the 5-minute challenge plus an authenticator or recovery code. */
export async function verifyTwoFactor(challenge: string, code: string): Promise<UserDto> {
  return adoptSession(
    await apiFetch<unknown>('/auth/2fa/verify', { method: 'POST', body: { challenge, code } }),
  );
}

// ── Registration and passwords ────────────────────────────────────────────────────────────────

export type RegisterOutcome =
  /** Sign-up is open to everybody: the API made the (unverified) account and signed the person in. */
  | { kind: 'signed-in'; user: UserDto }
  /**
   * Only staff may come in (D-392): nobody is signed in and the answer is the same whoever typed the address. An admin's
   * address gets an e-mail with a link; the password is stored when the link is opened.
   */
  | { kind: 'verification-sent' };

/** `POST /auth/register` — `202` (a link was sent, if the address is an admin's) or `201` (the person is signed in). */
export async function registerAccount(input: RegisterInput): Promise<RegisterOutcome> {
  const payload = await apiFetch<unknown>('/auth/register', {
    method: 'POST',
    body: {
      name: input.name,
      email: input.email,
      password: input.password,
      confirmPassword: input.confirmPassword,
      acceptTerms: input.acceptTerms,
      ...(input.captchaToken ? { captchaToken: input.captchaToken } : {}),
    },
  });
  if (isRecord(payload) && payload.verificationSent === true) return { kind: 'verification-sent' };
  return { kind: 'signed-in', user: adoptSession(payload) };
}

/** `POST /auth/forgot-password` — always answers `202`, whether or not the address has an account. */
export async function requestPasswordReset(email: string, captchaToken?: string): Promise<void> {
  await apiFetch<unknown>('/auth/forgot-password', {
    method: 'POST',
    body: { email, ...(captchaToken ? { captchaToken } : {}) },
  });
}

/** `POST /auth/reset-password` — ends every session. A too-weak password does not spend the link. */
export async function resetPassword(input: ResetPasswordInput): Promise<void> {
  await apiFetch<unknown>('/auth/reset-password', {
    method: 'POST',
    body: {
      token: input.token,
      password: input.password,
      confirmPassword: input.confirmPassword,
    },
  });
}

/** `POST /auth/resend-verification` (signed in). `429` carries the seconds left of the 60 s cooldown. */
export async function resendVerification(): Promise<void> {
  await apiFetch<unknown>('/auth/resend-verification', { method: 'POST', refreshOn401: true });
}

// ── Links from e-mails (each token works once) ────────────────────────────────────────────────

/**
 * Spend an e-mail confirmation link. A **sign-up** link (D-392) stores the password chosen at sign-up and ends the account's
 * sessions — the person signs in next (`signedUp: true`). A plain link confirms the address, and the signed-in user is
 * refreshed so a "verify your e-mail" banner goes away.
 */
export async function verifyEmailLink(token: string): Promise<{ signedUp: boolean }> {
  const payload = await apiFetch<unknown>('/auth/verify-email', {
    method: 'POST',
    body: { token },
  });
  const signedUp = isRecord(payload) && payload.signedUp === true;
  if (!signedUp) await loadSession();
  return { signedUp };
}

/** Confirm a new e-mail address (the link went to the *new* address), then refresh the user. */
export async function confirmEmailChangeLink(token: string): Promise<void> {
  await apiFetch<unknown>('/auth/confirm-email-change', { method: 'POST', body: { token } });
  await loadSession();
}

/** Cancel a pending account deletion. The person still has to sign in afterwards. */
export async function restoreAccountLink(token: string): Promise<void> {
  await apiFetch<unknown>('/auth/restore-account', { method: 'POST', body: { token } });
}

/** Confirm the e-mail address of a guest enquiry; answers the enquiry's reference. */
export async function confirmEnquiryLink(token: string): Promise<{ ref: string | null }> {
  const payload = await apiFetch<unknown>('/enquiries/confirm-email', {
    method: 'POST',
    body: { token },
  });
  return { ref: isRecord(payload) && typeof payload.ref === 'string' ? payload.ref : null };
}

// ── Providers ─────────────────────────────────────────────────────────────────────────────────

/**
 * Which ways in the API offers right now (`GET /auth/providers`, D-392): Google, an e-mail address and password, and the
 * sign-up page. A Super Admin switches them under Sign-in & e-mail. Until the answer is in — or when it fails — the e-mail form
 * is offered (it is on by default and the server refuses it anyway when it is off) and sign-up is not. Google is offered when the
 * answer failed, so a short hiccup never leaves the sign-in page without its button (D-399).
 */
export function useAuthProviders(): {
  google: boolean;
  emailPassword: boolean;
  signUp: boolean;
  ready: boolean;
  /** The API answered: the three flags are what it said, not guesses. */
  known: boolean;
} {
  const query = useQuery({
    queryKey: queryKeys.auth.providers(),
    queryFn: ({ signal }) =>
      apiFetch<{ google?: boolean; emailPassword?: boolean; signUp?: boolean }>('/auth/providers', {
        signal,
      }),
    staleTime: 60_000,
    retry: false,
  });
  const data = query.data;
  return {
    google: data === undefined ? query.isError : data.google === true,
    emailPassword: data === undefined ? true : data.emailPassword !== false,
    signUp: data?.signUp === true,
    ready: !query.isPending,
    known: query.isSuccess,
  };
}

// ── Reading errors ────────────────────────────────────────────────────────────────────────────

/**
 * Seconds until a rate-limited or locked-out request may be repeated. The API puts it in the error
 * body (`details.retryAfterSeconds`, the same number as the `Retry-After` header) for every `429`.
 */
export function retryAfterSeconds(error: unknown): number | undefined {
  if (!isApiError(error)) return undefined;
  if (error.status !== 429 && error.code !== 'RATE_LIMITED' && error.code !== 'ACCOUNT_LOCKED') {
    return undefined;
  }
  const { details } = error;
  if (!isRecord(details)) return undefined;
  const seconds = details.retryAfterSeconds;
  return typeof seconds === 'number' && Number.isFinite(seconds) && seconds > 0
    ? Math.ceil(seconds)
    : undefined;
}

/** The API wants a Turnstile token (`CAPTCHA_FAILED`): never given, or failed verification. */
export const isCaptchaProblem = (error: unknown): boolean =>
  isApiError(error) && error.code === 'CAPTCHA_FAILED';
