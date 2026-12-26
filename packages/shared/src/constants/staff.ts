/**
 * Who may sign in (D-375). Signing in is for staff only, and only with Google. The Super Admin is named here, in code: this
 * address is always the Super Admin — it is created on the first start of the API and on its first Google sign-in, and no
 * one (not even another Super Admin) can demote, deactivate or erase it. Every other staff member is an Admin whom a Super Admin
 * added by e-mail address (Super Admin → Users → Add an admin).
 */
export const SUPER_ADMIN_EMAIL = 'sbgindiarj@gmail.com';

/** Is this the address the code makes Super Admin? (E-mail addresses compare in lower case.) */
export const isSuperAdminEmail = (email: string): boolean =>
  email.trim().toLowerCase() === SUPER_ADMIN_EMAIL;
