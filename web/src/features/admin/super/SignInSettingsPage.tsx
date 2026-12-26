import { CircleAlert, Copy, Mail, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import type { IntegrationsUpdateInput, IntegrationsView } from '@sbg/shared/schemas';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Panel, PageHeader } from '@/components/ui/PageHeader';
import { StatusPill } from '@/components/ui/StatusPill';
import { SwitchField } from '@/components/ui/Switch';
import { UnsavedChangesGuard } from '@/components/ui/UnsavedChangesGuard';
import { PasswordInput } from '@/features/auth/PasswordInput';
import { Banner } from '@/features/admin/taxonomy/ui/Banner';
import { LoadErrorState } from '@/features/admin/taxonomy/ui/LoadErrorState';
import {
  useIntegrations,
  useSaveIntegrations,
  useSendTestMail,
} from '@/lib/admin/super/integrations';
import { errorText } from '@/lib/admin/taxonomy/errors';
import { toFormErrors } from '@/lib/api/form-errors';
import { toastError, toastSuccess } from '@/lib/toast';
import '@/features/auth/auth.css';
import './super.css';

/** What the form holds while it is being edited. Secrets are only ever *typed* here: an empty box means "keep the saved one". */
interface FormState {
  emailPassword: boolean;
  signUp: boolean;
  openAccess: boolean;
  googleEnabled: boolean;
  clientId: string;
  clientSecret: string;
  host: string;
  port: string;
  secure: boolean;
  user: string;
  password: string;
  from: string;
}

const toState = (view: IntegrationsView): FormState => ({
  emailPassword: view.signIn.emailPassword,
  signUp: view.signIn.signUp,
  openAccess: view.signIn.access === 'open',
  googleEnabled: view.google.enabled,
  clientId: view.google.clientId ?? '',
  clientSecret: '',
  host: view.mail.host ?? '',
  port: String(view.mail.port),
  secure: view.mail.secure,
  user: view.mail.user ?? '',
  password: '',
  from: view.mail.from,
});

const blankToNull = (value: string): string | null => (value.trim() === '' ? null : value.trim());

/**
 * The update that turns what was saved into what the form holds — only what changed. The mail server is the one exception: while
 * the server's own settings are in use, the first change saves the whole set shown (host, port, encryption, user, sender), so what is
 * saved is exactly what was on the screen.
 */
function buildUpdate(
  now: FormState,
  view: IntegrationsView,
): { body: IntegrationsUpdateInput; keys: string[] } {
  const before = toState(view);
  const body: IntegrationsUpdateInput = {};
  const keys: string[] = [];

  const signIn: NonNullable<IntegrationsUpdateInput['signIn']> = {};
  if (now.emailPassword !== before.emailPassword) signIn.emailPassword = now.emailPassword;
  if (now.signUp !== before.signUp) signIn.signUp = now.signUp;
  if (now.openAccess !== before.openAccess) signIn.access = now.openAccess ? 'open' : 'staff';
  if (Object.keys(signIn).length > 0) {
    body.signIn = signIn;
    keys.push('who can sign in');
  }

  const google: NonNullable<IntegrationsUpdateInput['google']> = {};
  if (now.googleEnabled !== before.googleEnabled) google.enabled = now.googleEnabled;
  if (now.clientId.trim() !== before.clientId) google.clientId = blankToNull(now.clientId);
  if (now.clientSecret !== '') google.clientSecret = now.clientSecret;
  if (Object.keys(google).length > 0) {
    body.google = google;
    keys.push('Google sign-in');
  }

  const mailFields =
    now.host.trim() !== before.host ||
    now.port !== before.port ||
    now.secure !== before.secure ||
    now.user.trim() !== before.user ||
    now.from.trim() !== before.from;
  if (mailFields || now.password !== '') {
    const whole = view.mail.source === 'environment';
    const mail: NonNullable<IntegrationsUpdateInput['mail']> = {};
    if (whole || now.host.trim() !== before.host) mail.host = blankToNull(now.host);
    if (whole || now.port !== before.port) mail.port = Number(now.port);
    if (whole || now.secure !== before.secure) mail.secure = now.secure;
    if (whole || now.user.trim() !== before.user) mail.user = blankToNull(now.user);
    if (whole || now.from.trim() !== before.from) mail.from = blankToNull(now.from);
    if (now.password !== '') mail.password = now.password;
    body.mail = mail;
    keys.push('email server');
  }
  return { body, keys };
}

const SOURCE_WORDS = {
  database: 'the ones saved here',
  environment: 'the ones in the server’s settings',
  none: 'none yet',
} as const;

function CopyLine({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="sup-copy">
      <div className="sup-copy__text">
        <span className="sup-copy__label">{label}</span>
        <code className="sup-mono sup-break">{value}</code>
      </div>
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          void navigator.clipboard
            .writeText(value)
            .then(() => {
              setCopied(true);
            })
            .catch(() => {
              setCopied(false);
            });
        }}
        aria-label={`Copy ${label}`}
      >
        <Copy size={16} aria-hidden="true" />
        {copied ? 'Copied' : 'Copy'}
      </Button>
    </div>
  );
}

/** `/admin/super/sign-in` — who may sign in and how, the Google client and the mail server. Secrets go in and never come out. */
export function SignInSettingsPage() {
  const query = useIntegrations();
  return (
    <>
      <PageHeader
        title="Sign-in and email"
        description="Choose how admins sign in, save the Google sign-in keys, and set the email server that sends sign-up and password emails. Changes work at once. Secrets are saved scrambled and are never shown again."
      />
      {query.isPending ? (
        <div className="sup-settings" aria-busy="true" role="status" aria-label="Loading">
          {Array.from({ length: 3 }, (_, index) => (
            <div key={index} className="sup-skeleton">
              <span className="skeleton-line skeleton-line--title sup-skel-lg" />
              <span className="skeleton-line sup-skeleton__line" />
              <span className="skeleton-line sup-skeleton__block" />
            </div>
          ))}
        </div>
      ) : query.data ? (
        <SignInSettingsForm key={JSON.stringify(query.data.updatedAt)} view={query.data} />
      ) : (
        <LoadErrorState
          error={query.error}
          subject="the sign-in settings"
          retrying={query.isFetching}
          onRetry={() => {
            void query.refetch();
          }}
        />
      )}
    </>
  );
}

function SignInSettingsForm({ view }: { view: IntegrationsView }) {
  const save = useSaveIntegrations();
  const testMail = useSendTestMail();
  const initial = toState(view);
  const [state, setState] = useState<FormState>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<string | undefined>(undefined);
  const [testTo, setTestTo] = useState('');
  const [testResult, setTestResult] = useState<{
    sent: boolean;
    to: string;
    error: string | null;
  } | null>(null);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]): void => {
    setState((current) => ({ ...current, [key]: value }));
  };
  const { body, keys } = buildUpdate(state, view);
  const dirty = keys.length > 0;
  const mailDirty = body.mail !== undefined;

  const submit = async (replacement?: IntegrationsUpdateInput): Promise<void> => {
    setFailure(undefined);
    setErrors({});
    try {
      const answer = await save.mutateAsync(replacement ?? body);
      setState(toState(answer));
      toastSuccess('Saved', `Changed: ${(replacement ? ['email server'] : keys).join(', ')}.`);
    } catch (error) {
      const mapped = toFormErrors(error);
      setErrors(mapped.fields);
      if (Object.keys(mapped.fields).length === 0) setFailure(mapped.form ?? errorText(error));
    }
  };

  const runTest = async (): Promise<void> => {
    setTestResult(null);
    try {
      setTestResult(await testMail.mutateAsync(testTo.trim() === '' ? undefined : testTo.trim()));
    } catch (error) {
      toastError('The test could not run', errorText(error));
    }
  };

  const googleWords = SOURCE_WORDS[view.google.source];

  return (
    <form
      className="sup-settings"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (dirty) void submit();
      }}
    >
      <UnsavedChangesGuard when={dirty} />

      <Panel
        title="Who can sign in"
        description="The sign-in page shows only “Sign in with Google” right now. The email and password form is hidden in the website’s code, so the first two switches change nothing on the page."
      >
        <div className="sup-switches">
          <div>
            <SwitchField
              label="Sign in with email and password"
              checked={state.emailPassword}
              onCheckedChange={(value) => {
                set('emailPassword', value);
              }}
            />
            {errors['signIn.emailPassword'] ? (
              <p className="tax-inline-error" role="alert">
                {errors['signIn.emailPassword']}
              </p>
            ) : null}
          </div>
          <div>
            <SwitchField
              label="Show the sign-up page"
              checked={state.signUp}
              disabled={!state.emailPassword}
              onCheckedChange={(value) => {
                set('signUp', value);
              }}
            />
            <p className="sup-note">
              An admin you added can make a password on the sign-up page. A link is sent to their
              email first, so nobody can take an address that is not theirs.
            </p>
          </div>
          <div>
            <SwitchField
              label="Let anyone sign in, not only admins"
              checked={state.openAccess}
              onCheckedChange={(value) => {
                set('openAccess', value);
              }}
            />
            <p className="sup-note sup-note--warn">
              Keep this off. The website has no area for customers, so an account made by a stranger
              can do nothing — it only adds clutter. Admins you add under People can always sign in.
            </p>
          </div>
        </div>
      </Panel>

      <Panel
        title="Sign in with Google"
        description="Paste the keys from your Google Cloud client. The website uses them from the next sign-in."
        actions={
          <StatusPill tone={view.google.source === 'none' ? 'warn' : 'success'}>
            Using {googleWords}
          </StatusPill>
        }
      >
        <div className="sup-switches">
          <SwitchField
            label="Show “Sign in with Google”"
            checked={state.googleEnabled}
            // D-399: Google is the only way in while the email form is commented out, so it cannot be switched off
            disabled={state.googleEnabled}
            onCheckedChange={(value) => {
              set('googleEnabled', value);
            }}
          />
          <p className="sup-note">This is the only way to sign in right now, so it stays on.</p>
          {errors['google.enabled'] ? (
            <p className="tax-inline-error" role="alert">
              {errors['google.enabled']}
            </p>
          ) : null}
        </div>

        <div className="sup-fields sup-fields--spaced">
          <Field
            label="Client ID"
            error={errors['google.clientId']}
            hint="It ends with .apps.googleusercontent.com. Leave it empty to use the server’s own."
          >
            {(c) => (
              <Input
                {...c}
                value={state.clientId}
                autoComplete="off"
                spellCheck={false}
                onChange={(event) => {
                  set('clientId', event.target.value);
                }}
              />
            )}
          </Field>
          <Field
            label="Client secret"
            error={errors['google.clientSecret']}
            hint={
              view.google.hasSecret
                ? 'A secret is saved. Leave this empty to keep it, or paste a new one to replace it.'
                : 'Paste the client secret. It is saved scrambled and never shown again.'
            }
          >
            {(c) => (
              <PasswordInput
                {...c}
                value={state.clientSecret}
                autoComplete="off"
                placeholder={view.google.hasSecret ? '•••••••• (saved)' : ''}
                showLabel="Show the secret"
                hideLabel="Hide the secret"
                onChange={(event) => {
                  set('clientSecret', event.target.value);
                }}
              />
            )}
          </Field>
        </div>

        <div className="sup-steps">
          <p className="sup-steps__title">
            <ShieldCheck size={18} aria-hidden="true" /> Where to get the keys
          </p>
          <ol>
            <li>Open Google Cloud Console → Google Auth Platform → Clients.</li>
            <li>Make a client of type “Web application”.</li>
            <li>Add these two addresses to it exactly as written, then save there.</li>
            <li>Copy its client ID and client secret into the boxes above.</li>
          </ol>
          <CopyLine label="Authorised redirect URI" value={view.google.redirectUri} />
          <CopyLine label="Authorised JavaScript origin" value={view.google.origin} />
          <p className="sup-note">
            If the Google screen says “Testing”, only the test users you list there can sign in. Add
            each admin, or publish the app.
          </p>
        </div>
      </Panel>

      <Panel
        title="Email server"
        description="Sends the sign-up link, password reset links and new-enquiry emails."
        actions={
          <StatusPill tone={view.mail.provider === 'console' ? 'warn' : 'success'}>
            {view.mail.source === 'database'
              ? 'Using the server saved here'
              : view.mail.provider === 'console'
                ? 'No email server yet'
                : 'Using the server’s own settings'}
          </StatusPill>
        }
      >
        {view.mail.provider === 'console' && view.mail.source === 'environment' ? (
          <Banner tone="warn" title="Emails are not being sent">
            No email server is set. Fill in the boxes below and save, then send a test email.
          </Banner>
        ) : null}
        <div className="sup-fields">
          <Field
            label="Server name"
            error={errors['mail.host']}
            hint="For Gmail use smtp.gmail.com."
          >
            {(c) => (
              <Input
                {...c}
                value={state.host}
                autoComplete="off"
                spellCheck={false}
                placeholder="smtp.gmail.com"
                onChange={(event) => {
                  set('host', event.target.value);
                }}
              />
            )}
          </Field>
          <Field
            label="Port"
            error={errors['mail.port']}
            hint="465 with the switch below on, or 587 with it off."
          >
            {(c) => (
              <Input
                {...c}
                type="number"
                inputMode="numeric"
                className="sup-narrow"
                value={state.port}
                onChange={(event) => {
                  set('port', event.target.value);
                }}
              />
            )}
          </Field>
          <SwitchField
            label="Encrypted from the start (port 465)"
            checked={state.secure}
            onCheckedChange={(value) => {
              set('secure', value);
            }}
          />
          <Field label="User name" optional="if the server needs one" error={errors['mail.user']}>
            {(c) => (
              <Input
                {...c}
                value={state.user}
                autoComplete="off"
                spellCheck={false}
                onChange={(event) => {
                  set('user', event.target.value);
                }}
              />
            )}
          </Field>
          <Field
            label="Password"
            error={errors['mail.password']}
            hint={
              view.mail.hasPassword
                ? 'A password is saved. Leave this empty to keep it, or type a new one to replace it.'
                : 'For Gmail this is an app password (Google Account → Security → App passwords), not your normal password.'
            }
          >
            {(c) => (
              <PasswordInput
                {...c}
                value={state.password}
                autoComplete="off"
                placeholder={view.mail.hasPassword ? '•••••••• (saved)' : ''}
                showLabel="Show the password"
                hideLabel="Hide the password"
                onChange={(event) => {
                  set('password', event.target.value);
                }}
              />
            )}
          </Field>
          <Field
            label="Sender"
            error={errors['mail.from']}
            hint="Like Shree Balaji Granites <name@gmail.com>. With Gmail it must be your Gmail address."
          >
            {(c) => (
              <Input
                {...c}
                value={state.from}
                autoComplete="off"
                spellCheck={false}
                onChange={(event) => {
                  set('from', event.target.value);
                }}
              />
            )}
          </Field>
        </div>

        <div className="sup-test">
          <p className="sup-steps__title">
            <Mail size={18} aria-hidden="true" /> Send a test email
          </p>
          <div className="sup-test__row">
            <Field label="Send it to" optional="empty means your own email">
              {(c) => (
                <Input
                  {...c}
                  type="email"
                  autoComplete="off"
                  value={testTo}
                  onChange={(event) => {
                    setTestTo(event.target.value);
                  }}
                />
              )}
            </Field>
            <Button
              variant="outline"
              loading={testMail.isPending}
              disabled={mailDirty}
              onClick={() => {
                void runTest();
              }}
            >
              Send test email
            </Button>
          </div>
          {mailDirty ? (
            <p className="sup-note">The test uses the saved settings. Save your changes first.</p>
          ) : null}
          {testResult ? (
            testResult.sent ? (
              <Banner tone="info" title="The email was sent">
                It went to {testResult.to}. Look in that inbox (and the spam folder).
              </Banner>
            ) : (
              <Banner tone="danger" title="The email was not sent">
                The email server said: {testResult.error ?? 'no reason given'}
              </Banner>
            )
          ) : null}
        </div>

        {view.mail.source === 'database' ? (
          <div className="sup-reset">
            <Button
              variant="ghost"
              disabled={save.isPending}
              onClick={() => {
                void submit({ mail: { host: null } });
              }}
            >
              Use the server’s own email settings instead
            </Button>
            <p className="sup-note">
              Forgets the server saved here. The settings the website was started with are used
              again.
            </p>
          </div>
        ) : null}
      </Panel>

      <div
        className="sup-savebar"
        data-dirty={dirty || undefined}
        role="region"
        aria-label="Save sign-in settings"
      >
        {failure ? (
          <p className="tax-form-error sup-savebar__error" role="alert">
            <CircleAlert size={18} aria-hidden="true" />
            <span>{failure}</span>
          </p>
        ) : null}
        <div className="sup-savebar__row">
          <p className="sup-savebar__state" role="status">
            {dirty ? `Unsaved: ${keys.join(', ')}.` : 'Everything is saved.'}
          </p>
          <div className="sup-savebar__actions">
            <Button
              variant="ghost"
              disabled={!dirty || save.isPending}
              onClick={() => {
                setState(initial);
                setErrors({});
                setFailure(undefined);
              }}
            >
              Discard changes
            </Button>
            <Button type="submit" disabled={!dirty} loading={save.isPending}>
              Save
            </Button>
          </div>
        </div>
      </div>
    </form>
  );
}
