import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router';
import { twoFactorCodeSchema } from '@sbg/shared/schemas';
import { AppLink } from '@/components/ui/AppLink';
import { Button } from '@/components/ui/Button';
import { buttonClasses } from '@/components/ui/button-classes';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/lib/auth';
import { verifyTwoFactor } from '@/lib/auth/api';
import { interpolate } from '@/lib/i18n';
import { AuthNotice } from './AuthNotice';
import { AuthPanel } from './AuthPanel';
import { AuthShell } from './AuthShell';
import { commonContent } from './content/common';
import { twoFactorContent } from './content/two-factor';
import { landingPath, loginHref, safeNext } from './next';
import { applyServerErrors, describeProblem, useProblemContext } from './problems';
import type { Problem } from './problems';
import { normalizeCode } from './two-factor-code';
import type { CodeMode } from './two-factor-code';
import { formatCountdown, useCooldown } from './use-cooldown';

/** The challenge is a signed token well over 20 characters (the API's own lower bound). */
const asChallenge = (value: unknown): string | null =>
  typeof value === 'string' && value.length >= 20 && value.length <= 1024 ? value : null;

function challengeFromState(state: unknown): string | null {
  if (typeof state !== 'object' || state === null) return null;
  return asChallenge((state as { challenge?: unknown }).challenge);
}

/** `#challenge=…` — how the Google callback hands over the challenge (a fragment never reaches a server log). */
function challengeFromHash(hash: string): string | null {
  return asChallenge(new URLSearchParams(hash.replace(/^#/, '')).get('challenge'));
}

interface CodeForm {
  code: string;
}

/**
 * `/login/two-factor` — the second step after a password (or Google) sign-in on an account with
 * two-step verification: an authenticator code or a recovery code. The challenge arrives in router
 * state (password flow) or in the address fragment (Google flow); the fragment is read once and
 * replaced by router state, so it is gone from the address bar and the history entry.
 */
export function TwoFactorPage() {
  const copy = twoFactorContent;
  const common = commonContent;
  const problemContext = useProblemContext();
  const location = useLocation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { user, isAuthenticated } = useAuth();
  const cooldown = useCooldown();
  const next = safeNext(params.get('next'));

  const fromState = challengeFromState(location.state);
  const fromHash = challengeFromHash(location.hash);
  const challenge = fromState ?? fromHash;

  const [mode, setMode] = useState<CodeMode>('app');
  const [expired, setExpired] = useState(false);
  const [wrongCodes, setWrongCodes] = useState(0);
  const [problem, setProblem] = useState<Problem | null>(null);
  const noticeRef = useRef<HTMLDivElement | null>(null);

  const { register, handleSubmit, setError, setFocus, reset, formState } = useForm<CodeForm>({
    defaultValues: { code: '' },
  });
  const { errors, isSubmitting } = formState;

  // Read the fragment once, then keep the challenge in router state and drop the fragment.
  useEffect(() => {
    if (fromHash !== null) {
      void navigate(
        { pathname: location.pathname, search: location.search },
        { replace: true, state: { challenge: fromState ?? fromHash } },
      );
    }
  }, [fromState, fromHash, location.pathname, location.search, navigate]);

  const showForm = challenge !== null && !expired;
  // Put the cursor in the code box. One animation frame late on purpose: after a route change the
  // route announcer moves focus to <main> in a frame of its own, and this must come after it.
  useEffect(() => {
    if (!showForm) return undefined;
    const frame = window.requestAnimationFrame(() => {
      setFocus('code');
    });
    return () => {
      window.cancelAnimationFrame(frame);
    };
  }, [showForm, mode, setFocus]);

  useEffect(() => {
    if (problem) noticeRef.current?.focus();
  }, [problem]);

  if (isAuthenticated && user) return <Navigate to={landingPath(user.role, next)} replace />;

  const onSubmit = handleSubmit(async ({ code: raw }) => {
    if (challenge === null) return;
    setProblem(null);
    const code = normalizeCode(mode, raw);
    const parsed = twoFactorCodeSchema.safeParse(code);
    if (!parsed.success) {
      setError('code', { type: 'validation', message: parsed.error.issues[0]?.message ?? '' });
      setFocus('code');
      return;
    }
    try {
      await verifyTwoFactor(challenge, parsed.data);
      // Signed in: the session store now holds the person and this page redirects.
    } catch (error) {
      const found = describeProblem(error, problemContext);
      if (found.code === 'INVALID_TOKEN') {
        setExpired(true);
        return;
      }
      if (found.retryAfter) cooldown.start(found.retryAfter);
      const applied = applyServerErrors(setError, error, ['code'], found);
      if (applied.focus === 'code') {
        setWrongCodes((count) => count + 1);
        setFocus('code', { shouldSelect: true });
      }
      setProblem(applied.form === null ? null : { ...found, message: applied.form });
    }
  });

  const switchMode = (nextMode: CodeMode): void => {
    setMode(nextMode);
    setProblem(null);
    reset({ code: '' });
  };

  const shown = problem && (problem.retryAfter === undefined || cooldown.active) ? problem : null;
  const stuck = challenge === null ? copy.missing : expired ? copy.expired : null;

  return (
    <AuthShell
      seoTitle={copy.seoTitle}
      path="/login/two-factor"
      title={copy.title}
      {...(showForm ? { lead: mode === 'app' ? copy.leadApp : copy.leadRecovery } : {})}
      footer={
        showForm ? (
          <AppLink to={loginHref(next)} className="auth-link">
            {copy.cancel}
          </AppLink>
        ) : undefined
      }
    >
      {stuck ? (
        <AuthPanel
          tone="error"
          title={stuck.title}
          actions={
            <AppLink to={loginHref(next)} className={buttonClasses({ variant: 'primary' })}>
              {common.backToSignIn}
            </AppLink>
          }
        >
          <p>{stuck.body}</p>
        </AuthPanel>
      ) : (
        <form className="auth-form" noValidate onSubmit={onSubmit}>
          {shown ? (
            <AuthNotice ref={noticeRef} tone="error">
              {shown.message}
            </AuthNotice>
          ) : null}

          <Field
            label={mode === 'app' ? copy.codeLabel : copy.recoveryLabel}
            required
            error={errors.code?.message}
            hint={mode === 'app' ? copy.codeHint : copy.recoveryHint}
          >
            {(c) => (
              <Input
                {...c}
                className="auth-code"
                data-mode={mode}
                aria-required="true"
                autoComplete={mode === 'app' ? 'one-time-code' : 'off'}
                inputMode={mode === 'app' ? 'numeric' : 'text'}
                autoCapitalize={mode === 'app' ? 'none' : 'characters'}
                spellCheck={false}
                placeholder={mode === 'app' ? '123 456' : 'XXXXX-XXXXX'}
                {...register('code')}
              />
            )}
          </Field>

          {wrongCodes > 0 ? <p className="auth-form__hint">{copy.lockNote}</p> : null}

          <div className="auth-form__actions">
            <Button type="submit" size="lg" loading={isSubmitting} disabled={cooldown.active}>
              {isSubmitting ? copy.verifying : copy.submit}
            </Button>
            {cooldown.active ? (
              <p className="auth-form__hint">
                {interpolate(common.retryIn, { time: formatCountdown(cooldown.remaining) })}
              </p>
            ) : null}
            <Button
              variant="ghost"
              onClick={() => {
                switchMode(mode === 'app' ? 'recovery' : 'app');
              }}
            >
              {mode === 'app' ? copy.useRecovery : copy.useApp}
            </Button>
          </div>
        </form>
      )}
    </AuthShell>
  );
}
