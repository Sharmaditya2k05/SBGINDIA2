import { LayoutDashboard, LogOut } from 'lucide-react';
import { DropdownMenu } from 'radix-ui';
import { useCallback, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { useLocation } from 'react-router';
import type { UserDto } from '@sbg/shared/schemas';
import { AppLink } from '@/components/ui/AppLink';
import { hasRoleAtLeast, useSignOut } from '@/lib/auth';
import { accountMenuContent } from './content/menu';
import './account-menu.css';

export interface AccountMenuProps {
  user: Pick<UserDto, 'name' | 'email' | 'role'>;
  /** The round account button (the header builds it, so it looks the same before and after this chunk loads). */
  trigger: ReactElement;
  /** Open at once: the person pressed the button before this chunk had arrived. */
  defaultOpen?: boolean;
  /**
   * …and did it from the keyboard. Radix only focuses the first entry when it saw the key press itself,
   * which a menu that mounts afterwards could not — so that is done here.
   */
  focusFirst?: boolean;
}

/**
 * The signed-in header menu (a lazy chunk — Radix's dropdown stays out of the entry bundle until the
 * first interaction): who is signed in, the back-office, and Sign out. Arrow keys, type-ahead, Esc and focus return come from Radix.
 */
export function AccountMenu({
  user,
  trigger,
  defaultOpen = false,
  focusFirst = false,
}: AccountMenuProps) {
  const copy = accountMenuContent;
  // Open state is tied to the router location, like the phone menu: any navigation — a link, the
  // browser's Back button — closes it, with no effect needed.
  const location = useLocation();
  const [openKey, setOpenKey] = useState<string | null>(defaultOpen ? location.key : null);
  // only the very first open can need this (later ones are Radix's own, and see the key press)
  const focusFirstOnOpen = useRef(focusFirst);
  const enterMenu = useCallback((node: HTMLDivElement | null): void => {
    if (!node || !focusFirstOnOpen.current) return;
    focusFirstOnOpen.current = false;
    // Radix focuses the menu itself right after mounting; step into it once that has happened
    window.setTimeout(() => {
      node.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    }, 0);
  }, []);
  const { signOut, pending } = useSignOut();

  // signing in is for staff (D-375): the one place to go is the back-office
  const entries = hasRoleAtLeast(user.role, 'ADMIN')
    ? [{ to: '/admin', label: copy.admin, icon: LayoutDashboard }]
    : [];

  return (
    <DropdownMenu.Root
      open={openKey === location.key}
      onOpenChange={(next) => {
        setOpenKey(next ? location.key : null);
      }}
      modal={false}
    >
      <DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          ref={enterMenu}
          className="menu"
          align="end"
          sideOffset={8}
          data-lenis-prevent=""
        >
          <DropdownMenu.Label className="account-menu__who">
            <span className="sr-only">{copy.signedInAs} </span>
            <span className="account-menu__name">{user.name}</span>
            <span className="account-menu__email">{user.email}</span>
          </DropdownMenu.Label>
          <DropdownMenu.Separator className="menu__separator" />
          {entries.map(({ to, label, icon: Icon }) => (
            <DropdownMenu.Item key={to} asChild className="menu__item account-menu__item">
              <AppLink to={to}>
                <Icon size={18} aria-hidden="true" />
                {label}
              </AppLink>
            </DropdownMenu.Item>
          ))}
          <DropdownMenu.Separator className="menu__separator" />
          <DropdownMenu.Item
            className="menu__item account-menu__item"
            disabled={pending}
            onSelect={(event) => {
              event.preventDefault(); // stay open and say "Signing out…" until the page changes
              void signOut();
            }}
          >
            <LogOut size={18} aria-hidden="true" />
            {pending ? copy.signingOut : copy.signOut}
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
