import { GoogleGlyph } from '@/components/ui/glyphs';
import { useAuthProviders } from '@/lib/auth/api';
import { googleStartUrl } from './next';

export interface GoogleSignInProps {
  /** The page to land on afterwards (already validated — see `safeNext`). */
  next: string;
  /** The button's words ("Sign in with Google" / "Sign up with Google"). */
  label: string;
  /** Words between the Google button and the e-mail form ("or use your email"); nothing is drawn when `null`. */
  divider: string | null;
}

/**
 * "Sign in with Google" and the "or …" line under it — drawn only when the API says Google sign-in is on (`GET /auth/providers`: a
 * Super Admin switched it on and saved the client, or the server has one), so a site without it shows neither. It is a plain
 * link, because the flow is a full-page navigation to the API, which sends the browser to Google and brings it back. Google's mark
 * appears on this button and nowhere else; the label is one of the wordings its branding guidelines allow.
 */
export function GoogleSignIn({ next, label, divider }: GoogleSignInProps) {
  const { google } = useAuthProviders();
  if (!google) return null;
  return (
    <>
      <a className="staff-login__google" href={googleStartUrl(next)}>
        <GoogleGlyph size={20} />
        <span>{label}</span>
      </a>
      {divider ? <p className="auth-divider">{divider}</p> : null}
    </>
  );
}
