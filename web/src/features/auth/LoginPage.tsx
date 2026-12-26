import { Info } from 'lucide-react';
import { Navigate, useSearchParams } from 'react-router';
import { AppLink } from '@/components/ui/AppLink';
import { Button } from '@/components/ui/Button';
import { useAuth, useSignOut } from '@/lib/auth';
import { useAuthProviders } from '@/lib/auth/api';
import { loginContent } from './content/login';
import { GoogleSignIn } from './GoogleSignIn';
// Email sign-in is commented out (D-399). To bring it back, uncomment the parts marked D-399 in this file and in app/route-config.tsx.
// import { LoginForm } from './LoginForm';
import { googleProblemOf, landingPath, /* registerHref, */ safeNext } from './next';
import { StaffShell } from './StaffShell';

/**
 * The back-office sign-in (D-375, D-392), shown by the `/admin` frame to a signed-out visitor (D-391; the old `/login` address leads
 * there). One way in: **Sign in with Google** (D-399). The **email and password** form (with an eye to show the password, "Forgot
 * your password?" and "Create an account") is commented out, not deleted. One line says who may use it
 * ("Login is for Admin users only."), and calm banners say what the Google callback reports (`?error=…`, among them
 * `not_authorised`: an email nobody added). A staff member who is already signed in goes straight on (the page they wanted, else
 * the back-office); coming back from Google (`?via=google`) shows "signing you in" while the new session is read, never a flash
 * of the form.
 *
 * `nextPage`: the page the visitor asked for, when the frame knows it (the address they are on); otherwise `?next=`.
 */
export function LoginPage({ next: nextPage }: { next?: string } = {}) {
  const copy = loginContent;
  const [params] = useSearchParams();
  const { user, status, isAuthenticated } = useAuth();
  const { google, /* emailPassword, signUp, */ ready } = useAuthProviders(); // D-399
  const { signOut, pending } = useSignOut();
  const next = nextPage ? safeNext(nextPage) : safeNext(params.get('next'));
  const viaGoogle = params.get('via') === 'google';
  const problem =
    googleProblemOf(params.get('error')) ??
    (viaGoogle && status === 'anonymous' ? 'google_failed' : undefined);

  const staff = isAuthenticated && user && (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN');
  if (staff && user) return <Navigate to={landingPath(user.role, next)} replace />;

  const finishing = viaGoogle && (status === 'idle' || status === 'loading');
  const banner = problem ? copy.googleProblems[problem] : null;

  return (
    <StaffShell
      seoTitle={copy.seoTitle}
      seoDescription={copy.seoDescription}
      path="/admin"
      title={copy.title}
      busy={finishing}
      waiting={!ready}
    >
      <p className="staff-login__admin-only">
        <Info size={18} aria-hidden="true" />
        <span>{copy.adminOnly}</span>
      </p>

      {finishing ? (
        <p className="staff-login__working" role="status">
          {copy.googleFinishing}
        </p>
      ) : (
        <>
          {banner ? (
            <div
              className="staff-login__banner"
              role="alert"
              data-tone={problem === 'google_denied' ? 'warn' : 'error'}
            >
              <p className="staff-login__banner-title">{banner.title}</p>
              <p>{banner.body}</p>
              {problem === 'deactivated' ? (
                <AppLink to="/contact-us" className="staff-login__link">
                  {copy.contactUs}
                </AppLink>
              ) : null}
            </div>
          ) : null}

          {isAuthenticated && user ? (
            <div className="staff-login__banner" role="status" data-tone="warn">
              <p className="staff-login__banner-title">{copy.notStaff.title}</p>
              <p>{copy.notStaff.body}</p>
              <Button
                variant="outline"
                onClick={() => {
                  void signOut();
                }}
                disabled={pending}
              >
                {pending ? copy.notStaff.signingOut : copy.notStaff.signOut}
              </Button>
            </div>
          ) : (
            <>
              <p className="staff-login__lead">{copy.lead}</p>
              <GoogleSignIn
                next={next}
                label={copy.google}
                divider={null /* D-399: emailPassword ? copy.divider : null */}
              />
              {/* D-399: email sign-in is commented out; only Google is offered.
              {emailPassword ? <LoginForm next={next} signUp={signUp} google={google} /> : null}
              {signUp ? (
                <p className="staff-login__footer">
                  {copy.newHere.text}{' '}
                  <AppLink to={registerHref(next)} className="auth-link">
                    {copy.newHere.link}
                  </AppLink>
                </p>
              ) : null}
              */}
              {ready && !google /* D-399: && !emailPassword */ ? (
                <p className="staff-login__banner" data-tone="warn">
                  {copy.nothingOn}
                </p>
              ) : null}
            </>
          )}
        </>
      )}
    </StaffShell>
  );
}
