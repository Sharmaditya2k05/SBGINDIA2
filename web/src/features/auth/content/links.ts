/** Words the "link from an e-mail" page shares with its result card. */
export interface LinkCommonCopy {
  signIn: string;
  account: string;
  createAccount: string;
  networkTitle: string;
  networkBody: string;
  tryAgain: string;
}

export interface VerifyEmailCopy {
  seoTitle: string;
  title: string;
  working: string;
  /** A sign-up link: the password chosen at sign-up is saved now. */
  signedUp: { title: string; body: string; signIn: string };
  /** A plain confirmation link. */
  done: { title: string; body: string; signIn: string };
  invalid: { title: string; body: string; signUp: string; signIn: string };
  /** The page was opened without a link. */
  none: { title: string; body: string };
}

export interface ContactConfirmCopy {
  seoTitle: string;
  title: string;
  working: string;
  done: { title: string; body: string; bodyNoRef: string; browse: string; again: string };
  invalid: { title: string; body: string; contact: string };
}

export const linkCommonContent = {
  signIn: 'Sign in',
  account: 'Go to my account',
  createAccount: 'Create an account',
  networkTitle: 'We could not check the link',
  networkBody: 'We could not reach the server. Check your internet and try again.',
  tryAgain: 'Try again',
} satisfies LinkCommonCopy;

export const verifyEmailContent = {
  seoTitle: 'Confirm your email',
  title: 'Confirm your email',
  working: 'Checking your link…',
  signedUp: {
    title: 'Your account is ready',
    body: 'Your email is confirmed and your password is saved. Sign in with your email and that password.',
    signIn: 'Sign in',
  },
  done: {
    title: 'Your email is confirmed',
    body: 'Thank you. Your email address is confirmed.',
    signIn: 'Go to the back-office',
  },
  invalid: {
    title: 'This link does not work',
    body: 'A link works one time. It stops working after {hours} hours. Sign up again to get a new link, or sign in if you already finished.',
    signUp: 'Sign up again',
    signIn: 'Sign in',
  },
  none: {
    title: 'Open the link in your email',
    body: 'We sent you an email with a link. Tap the link to finish. This page needs that link.',
  },
} satisfies VerifyEmailCopy;

export const contactConfirmContent = {
  seoTitle: 'Confirm your enquiry',
  title: 'Confirm your enquiry',
  working: 'Checking your email…',
  done: {
    title: 'Thank you. Your enquiry is confirmed.',
    body: 'Your email for enquiry {ref} is confirmed. We will reply using the details you gave us.',
    bodyNoRef: 'Your email is confirmed. We will reply using the details you gave us.',
    browse: 'See the stones',
    again: 'Send another enquiry',
  },
  invalid: {
    title: 'This link does not work',
    body: 'A link works one time. If you used it already, your enquiry is confirmed. If not, send us a message and we will help.',
    contact: 'Contact us',
  },
} satisfies ContactConfirmCopy;
