export interface TwoFactorCopy {
  seoTitle: string;
  title: string;
  leadApp: string;
  leadRecovery: string;
  codeLabel: string;
  recoveryLabel: string;
  codeHint: string;
  recoveryHint: string;
  submit: string;
  verifying: string;
  useRecovery: string;
  useApp: string;
  lockNote: string;
  cancel: string;
  expired: { title: string; body: string };
  missing: { title: string; body: string };
}

export const twoFactorContent = {
  seoTitle: 'Two-step verification',
  title: 'Two-step verification',
  leadApp: 'Type the 6-digit code from your authenticator app to finish signing in.',
  leadRecovery: 'Type one of your recovery codes. Each code works only one time.',
  codeLabel: 'Code from the app',
  recoveryLabel: 'Recovery code',
  codeHint: 'The code changes every 30 seconds. Each code works one time.',
  recoveryHint: 'It looks like XXXXX-XXXXX. Capital letters and the dash are not needed.',
  submit: 'Check and sign in',
  verifying: 'Checking…',
  useRecovery: 'Use a recovery code instead',
  useApp: 'Use my authenticator app instead',
  lockNote: 'If you type the wrong code many times, sign in stops for a while.',
  cancel: 'Back to sign in',
  expired: {
    title: 'Time is up for this sign-in',
    body: 'You must finish this step within 5 minutes of typing your password. Please sign in again.',
  },
  missing: {
    title: 'No sign-in to finish',
    body: 'Type your email and password first. We will bring you back here for the code.',
  },
} satisfies TwoFactorCopy;
