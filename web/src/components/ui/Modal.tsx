import { clsx } from 'clsx';
import { X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import type { ReactNode } from 'react';
import { useReturnFocus } from '@/lib/hooks/useReturnFocus';
import { useT } from '@/lib/i18n';
import { useScrollLock } from '@/motion/scroll';
import { Button } from './Button';

export interface ModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string | undefined;
  children: ReactNode;
  /** Sticky action row under the content. */
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  className?: string | undefined;
  /**
   * Where focus goes when the dialog closes and the control that opened it is gone (a button that
   * the change itself removed). Without it focus falls to the page.
   */
  returnFocus?: (() => HTMLElement | null) | undefined;
}

/**
 * A centred dialog for forms and details (Radix Dialog): focus trapped and, on close, returned to
 * the control that opened it (`useReturnFocus` — there is no `Trigger` for Radix to use), Esc
 * closes, the page behind is inert and scroll-locked; long content scrolls inside the dialog. Use
 * `ConfirmDialog` for yes/no questions and `Drawer` for side/bottom sheets.
 */
export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  size = 'md',
  className,
  returnFocus,
}: ModalProps) {
  const t = useT();
  const focus = useReturnFocus(returnFocus);
  useScrollLock(open);
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="modal-overlay" />
        <Dialog.Content
          className={clsx('modal', `modal--${size}`, className)}
          data-lenis-prevent=""
          onOpenAutoFocus={focus.onOpenAutoFocus}
          onCloseAutoFocus={focus.onCloseAutoFocus}
          {...(description ? {} : { 'aria-describedby': undefined })}
        >
          <div className="modal__bar">
            <Dialog.Title className="modal__title">{title}</Dialog.Title>
            <Dialog.Close asChild>
              <Button variant="icon" size="sm" aria-label={t('common.close')}>
                <X size={20} aria-hidden="true" />
              </Button>
            </Dialog.Close>
          </div>
          {description ? (
            <Dialog.Description className="modal__description">{description}</Dialog.Description>
          ) : null}
          <div className="modal__body">{children}</div>
          {footer ? <div className="modal__actions">{footer}</div> : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
