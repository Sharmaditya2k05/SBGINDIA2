import { clsx } from 'clsx';
import { DropdownMenu } from 'radix-ui';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';

export interface MenuProps {
  /** The element that opens the menu — usually an icon `<Button aria-label="Actions">`. */
  trigger: ReactNode;
  children: ReactNode;
  align?: 'start' | 'center' | 'end';
}

/**
 * A dropdown of actions (Radix DropdownMenu): arrow keys, type-ahead, Esc, focus return. It is
 * deliberately non-modal: a menu is not a dialog, and the modal variant hides the rest of the page
 * from assistive technology (`aria-hidden` on the skip link and the landmarks), which axe reports.
 */
export function Menu({ trigger, children, align = 'end' }: MenuProps) {
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content className="menu" align={align} sideOffset={6} data-lenis-prevent="">
          {children}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

export function MenuItem({
  className,
  tone,
  ...props
}: ComponentPropsWithoutRef<typeof DropdownMenu.Item> & { tone?: 'danger' }) {
  return (
    <DropdownMenu.Item className={clsx('menu__item', className)} data-tone={tone} {...props} />
  );
}

export function MenuSeparator() {
  return <DropdownMenu.Separator className="menu__separator" />;
}

export function MenuLabel({ children }: { children: ReactNode }) {
  return <DropdownMenu.Label className="menu__label">{children}</DropdownMenu.Label>;
}
