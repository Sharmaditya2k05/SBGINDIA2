import { ChevronDown, ExternalLink, LogOut, UserRound } from 'lucide-react';
import { AppLink } from '@/components/ui/AppLink';
import { Button } from '@/components/ui/Button';
import { Menu, MenuItem, MenuLabel, MenuSeparator } from '@/components/ui/Menu';
import { StatusPill } from '@/components/ui/StatusPill';
import { useAuth, useSignOut } from '@/lib/auth';
import { ROLE_LABELS, ROLE_TONE } from '@/lib/status';
import { initialsOf } from './initials';

/** Who is signed in, a way to their own account, the public site, and sign-out. */
export function AdminUserMenu() {
  const { user } = useAuth();
  const { signOut, pending } = useSignOut();
  if (!user) return null;

  return (
    <Menu
      trigger={
        <Button variant="ghost" className="adm-user" aria-label={`Account menu for ${user.name}`}>
          <span className="adm-user__initials" aria-hidden="true">
            {initialsOf(user.name)}
          </span>
          <span className="adm-user__name">{user.name}</span>
          <ChevronDown size={16} aria-hidden="true" />
        </Button>
      }
    >
      <MenuLabel>{user.email}</MenuLabel>
      <div className="adm-user__role">
        <StatusPill tone={ROLE_TONE[user.role]}>{ROLE_LABELS[user.role]}</StatusPill>
      </div>
      <MenuSeparator />
      <MenuItem asChild>
        <AppLink to="/account/profile">
          <UserRound size={16} aria-hidden="true" />
          My account
        </AppLink>
      </MenuItem>
      <MenuItem asChild>
        <AppLink to="/">
          <ExternalLink size={16} aria-hidden="true" />
          View the public site
        </AppLink>
      </MenuItem>
      <MenuSeparator />
      <MenuItem
        disabled={pending}
        onSelect={() => {
          void signOut();
        }}
      >
        <LogOut size={16} aria-hidden="true" />
        Sign out
      </MenuItem>
    </Menu>
  );
}
