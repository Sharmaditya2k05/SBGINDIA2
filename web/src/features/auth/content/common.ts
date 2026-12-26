/** Words and messages the sign-in, registration and e-mailed-link screens share. */
export interface CommonCopy {
  email: string;
  password: string;
  showPassword: string;
  hidePassword: string;
  confirmPassword: string;
  fullName: string;
  newTab: string;
  /** Google button label — "Continue with Google" is one of the wordings Google's branding rules allow. */
  google: string;
  backToSignIn: string;
  securityCheck: string;
  /** The Turnstile challenge could not be shown. */
  captchaUnavailable: string;
  /** "You can try again in 0:45." */
  retryIn: string;
  rules: {
    title: string;
    length: string;
    personal: string;
    match: string;
    met: string;
    notYet: string;
    hint: string;
  };
  errors: {
    /** The safety check was not finished. */
    captcha: string;
  };
}

export const commonContent = {
  email: 'Email',
  password: 'Password',
  showPassword: 'Show password',
  hidePassword: 'Hide password',
  confirmPassword: 'Type the password again',
  fullName: 'Full name',
  newTab: '(opens in a new tab)',
  google: 'Continue with Google',
  backToSignIn: 'Back to sign in',
  securityCheck: 'Safety check',
  captchaUnavailable:
    'The safety check did not load. Check your internet, turn off any ad blocker for this site, and reload the page.',
  retryIn: 'Try again in {time}.',
  rules: {
    title: 'Your password must have',
    length: '{min} to {max} characters',
    personal: 'No part of your name or email',
    match: 'Both passwords are the same',
    met: 'done',
    notYet: 'not yet',
    hint: 'Easy passwords, like 123456, are not allowed.',
  },
  errors: {
    captcha: 'Please finish the safety check.',
  },
} satisfies CommonCopy;
