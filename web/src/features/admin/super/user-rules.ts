import { isSuperAdminEmail } from '@sbg/shared/constants';
import type { Role } from '@sbg/shared/constants';
import type { AdminUserRow } from '@sbg/shared/schemas';

/** Whether an action is available, and when it is not, why — shown next to the disabled button. */
export interface ActionRule {
  allowed: boolean;
  reason: string | null;
}

export interface UserActionRules {
  changeRole: ActionRule;
  deactivate: ActionRule;
  reactivate: ActionRule;
  erase: ActionRule;
}

export interface UserRuleContext {
  /** The signed-in Super Admin's own id. */
  selfId: string | null;
  /**
   * The person is the only active Super Admin. `undefined` while that is not known yet (the count is
   * still loading): the API makes the final decision either way.
   */
  lastSuperAdmin: boolean | undefined;
}

const allow: ActionRule = { allowed: true, reason: null };
const refuse = (reason: string): ActionRule => ({ allowed: false, reason });

const LAST_SUPER_ADMIN =
  'They are the last active Super Admin. Make someone else a Super Admin first.';

/**
 * What a Super Admin may do to this account. These mirror the API's safeguards (it enforces them
 * again, whatever this says): nobody changes, deactivates or erases themselves, the last active Super
 * Admin is protected, roles change only on active accounts, and an erased account is final.
 */
export function userActionRules(
  user: Pick<AdminUserRow, 'id' | 'role' | 'status'> & { email?: string },
  context: UserRuleContext,
): UserActionRules {
  // the owner account is made in code and never changed from here (D-375)
  if (user.email !== undefined && isSuperAdminEmail(user.email)) {
    const owner = refuse(
      'This is the owner account. It is always the Super Admin and cannot be changed.',
    );
    return { changeRole: owner, deactivate: owner, reactivate: owner, erase: owner };
  }
  const self = context.selfId !== null && user.id === context.selfId;
  const protectedAdmin =
    user.role === 'SUPER_ADMIN' && user.status === 'ACTIVE' && context.lastSuperAdmin === true;

  let changeRole = allow;
  if (self) changeRole = refuse('You can’t change your own role.');
  else if (user.status !== 'ACTIVE') {
    changeRole = refuse('A role can only be changed on an active account.');
  } else if (protectedAdmin) changeRole = refuse(LAST_SUPER_ADMIN);

  let deactivate = allow;
  if (self) deactivate = refuse('You can’t deactivate your own account.');
  else if (user.status === 'DEACTIVATED')
    deactivate = refuse('This account is already deactivated.');
  else if (user.status === 'PENDING_DELETION') {
    deactivate = refuse(
      'This person has asked to delete their account, and that takes precedence over deactivating it.',
    );
  } else if (user.status === 'DELETED') deactivate = refuse('This account has been erased.');
  else if (protectedAdmin) deactivate = refuse(LAST_SUPER_ADMIN);

  const reactivate =
    user.status === 'DEACTIVATED'
      ? allow
      : refuse(
          user.status === 'ACTIVE'
            ? 'This account is already active.'
            : user.status === 'DELETED'
              ? 'This account has been erased.'
              : 'This person has asked to delete their account; they can restore it themselves from the e-mail link.',
        );

  let erase = allow;
  if (self) erase = refuse('You can’t erase your own account.');
  else if (user.status === 'DELETED') erase = refuse('This account has already been erased.');
  else if (protectedAdmin) erase = refuse(LAST_SUPER_ADMIN);

  return { changeRole, deactivate, reactivate, erase };
}

/** The roles in the order the role picker lists them. */
export const ROLE_CHOICES: readonly Role[] = ['USER', 'ADMIN', 'SUPER_ADMIN'];

/** What changes for the person when their role does — said in the confirmation. */
export function roleChangeConsequence(from: Role, to: Role): string {
  const parts = [
    'Their sessions end, so they sign in again with the new permissions, and they get an e-mail about the change.',
  ];
  if (to === 'SUPER_ADMIN') {
    parts.push('A Super Admin can manage users, the audit log and the site settings.');
  } else if (from === 'SUPER_ADMIN') {
    parts.push('They lose access to users, the audit log and the site settings.');
  } else if (to === 'USER') {
    parts.push('They can no longer sign in: login is for Admin users only.');
  } else if (from === 'USER') {
    parts.push(
      'They can then sign in with their Google account and work in the back-office: the catalogue and enquiries.',
    );
  }
  return parts.join(' ');
}
