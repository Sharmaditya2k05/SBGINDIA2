export type GoogleProblem =
  | 'google_failed'
  | 'google_setup'
  | 'google_denied'
  | 'google_unverified'
  | 'deactivated'
  | 'not_authorised';

interface Banner {
  title: string;
  body: string;
}

export interface LoginCopy {
  seoTitle: string;
  seoDescription: string;
  eyebrow: string;
  title: string;
  /** The one line the owner asked for: who may sign in. */
  adminOnly: string;
  lead: string;
  google: string;
  /** The words between the Google button and the e-mail form. */
  divider: string;
  googleFinishing: string;
  /** Neither Google nor the e-mail form is on (the Super Admin switched both off, or Google has no credentials). */
  nothingOn: string;
  back: string;
  contactUs: string;
  /** What the panel beside the card says. */
  panel: { title: string; lines: readonly string[] };
  /** The e-mail and password form. */
  form: {
    submit: string;
    submitting: string;
    remember: string;
    forgot: string;
    captchaNeeded: string;
    pendingDeletionHint: string;
  };
  /** After a wrong e-mail or password: say what to do next, with the way to reset it and the way to sign up. */
  wrong: { title: string; body: string; googleHint: string; forgot: string; signUp: string };
  /** The line under the form that leads to the sign-up page. */
  newHere: { text: string; link: string };
  /** Somebody is signed in with an account that is not an admin (an old customer account). */
  notStaff: { title: string; body: string; signOut: string; signingOut: string };
  /** What the Google callback's `?error=` values say. */
  googleProblems: Record<GoogleProblem, Banner>;
}

export const loginContent = {
  seoTitle: 'Admin sign in',
  seoDescription:
    'Sign in to the Shree Balaji Granites back-office. Login is for Admin users only.',
  eyebrow: 'Back-office',
  title: 'Admin sign in',
  adminOnly: 'Login is for Admin users only.',
  lead: 'Use the email your Super Admin added.',
  google: 'Sign in with Google',
  divider: 'or sign in with your email',
  googleFinishing: 'Signing you in with Google…',
  nothingOn: 'Signing in is switched off right now. Please tell the Super Admin.',
  back: 'Back to the website',
  contactUs: 'Contact us',
  panel: {
    title: 'Shree Balaji Granites',
    lines: ['Products and stones', 'Enquiries and replies', 'Photos and website content'],
  },
  form: {
    submit: 'Sign in',
    submitting: 'Signing in…',
    remember: 'Keep me signed in',
    forgot: 'Forgot your password?',
    captchaNeeded: 'Please finish the safety check, then sign in again.',
    pendingDeletionHint: 'You can still undo it. Use the reset link to get back in.',
  },
  wrong: {
    title: 'That email or password is not right',
    body: 'Check both and try again. Capital letters count in a password.',
    googleHint: 'Do you usually sign in with Google? Use the Google button above.',
    forgot: 'Forgot your password?',
    signUp: 'Create an account',
  },
  newHere: { text: 'New here?', link: 'Create an account' },
  notStaff: {
    title: 'This account is not an admin',
    body: 'You are signed in, but login is for Admin users only. Sign out and use an email that the Super Admin has added.',
    signOut: 'Sign out',
    signingOut: 'Signing out…',
  },
  googleProblems: {
    google_failed: {
      title: 'Google sign-in did not work',
      body: 'Something went wrong with Google. Please try again.',
    },
    google_setup: {
      title: 'The Google key on the server is wrong',
      body: 'Your Google account is fine. The website has a wrong Google key, so nobody can sign in right now. Please tell the person who looks after the server.',
    },
    google_denied: {
      title: 'You stopped Google sign-in',
      body: 'No problem. Nothing was changed. Try again any time.',
    },
    google_unverified: {
      title: 'Google could not check your email',
      body: 'Your Google email is not verified, so we cannot sign you in with it. Verify it with Google and try again.',
    },
    deactivated: {
      title: 'This account is turned off',
      body: 'This admin account is turned off. Ask the Super Admin to turn it on again.',
    },
    not_authorised: {
      title: 'This Google account is not an admin',
      body: 'Login is for Admin users only. Ask the Super Admin to add this email address, then try again.',
    },
  },
} satisfies LoginCopy;

export const GOOGLE_PROBLEMS: readonly GoogleProblem[] = [
  'google_failed',
  'google_setup',
  'google_denied',
  'google_unverified',
  'deactivated',
  'not_authorised',
];
