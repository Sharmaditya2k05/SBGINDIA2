import { clsx } from 'clsx';
import { X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import type { ReactNode } from 'react';
import { useReturnFocus } from '@/lib/hooks/useReturnFocus';
import { useT } from '@/lib/i18n';
import { useScrollLock } from '@/motion/scroll';
import { Button } from './Button';

export interface DrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Visible heading — also the dialog's accessible name. */
  title: string;
  description?: string | undefined;
  /**
   * Which edge the panel slides in from. Default `bottom` (phones); `end` for a side sheet,
   * `start` for a navigation menu.
   */
  side?: 'bottom' | 'start' | 'end';
  children: ReactNode;
  /** Sticky area under the content (primary action, "Clear all"). */
  footer?: ReactNode;
  className?: string | undefined;
  /**
   * Where focus goes when the drawer closes and the control that opened it is gone (a row that
   * has left the list). Without it focus falls to the page.
   */
  returnFocus?: (() => HTMLElement | null) | undefined;
}

/**
 * A sheet that slides in from the bottom or the side — the mobile filter panel, pickers, small
 * forms. Radix Dialog underneath: focus is trapped and, on close, returned to the control that
 * opened it (`useReturnFocus` — there is no `Trigger` for Radix to use), Esc closes, the page
 * behind is inert; smooth scrolling is frozen while open and the panel scrolls on its own
 * (`data-lenis-prevent`).
 */
export function Drawer({
  open,
  onOpenChange,
  title,
  description,
  side = 'bottom',
  children,
  footer,
  className,
  returnFocus,
}: DrawerProps) {
  const t = useT();
  const focus = useReturnFocus(returnFocus);
  useScrollLock(open);
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="drawer-overlay" />
        <Dialog.Content
          className={clsx('drawer', className)}
          data-side={side}
          data-lenis-prevent=""
          onOpenAutoFocus={focus.onOpenAutoFocus}
          onCloseAutoFocus={focus.onCloseAutoFocus}
          {...(description ? {} : { 'aria-describedby': undefined })}
        >
          <div className="drawer__bar">
            <Dialog.Title className="drawer__title">{title}</Dialog.Title>
            <Dialog.Close asChild>
              <Button variant="icon" size="sm" aria-label={t('common.close')}>
                <X size={20} aria-hidden="true" />
              </Button>
            </Dialog.Close>
          </div>
          {description ? (
            <Dialog.Description className="drawer__description">{description}</Dialog.Description>
          ) : null}
          <div className="drawer__body">{children}</div>
          {footer ? <div className="drawer__footer">{footer}</div> : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
