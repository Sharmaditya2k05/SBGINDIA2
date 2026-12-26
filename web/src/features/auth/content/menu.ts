/** The account menu (lazy chunk) and the account entries of the phone menu. */
export interface AccountMenuCopy {
  signedInAs: string;
  admin: string;
  signOut: string;
  signingOut: string;
  signIn: string;
}

export const accountMenuContent = {
  signedInAs: 'Signed in as',
  admin: 'Admin dashboard',
  signOut: 'Sign out',
  signingOut: 'Signing out…',
  signIn: 'Sign in',
} satisfies AccountMenuCopy;
