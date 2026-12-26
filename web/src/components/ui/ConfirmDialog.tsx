import { clsx } from 'clsx';
import { AlertDialog } from 'radix-ui';
import { useId, useState } from 'react';
import type { ReactNode } from 'react';
import { isApiError } from '@/lib/api/client';
import { useReturnFocus } from '@/lib/hooks/useReturnFocus';
import { useT } from '@/lib/i18n';
import { Button } from './Button';
import { FieldError } from './FieldError';
import { Label } from './Label';
import { Textarea } from './Textarea';

export interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  /** `danger` styles the confirm button as destructive and focuses *Cancel* first. */
  tone?: 'default' | 'danger';
  /** Ask for a reason (rejecting, cancelling, erasing). */
  reason?: {
    label: string;
    placeholder?: string;
    help?: string;
    required?: boolean;
    maxLength?: number;
  };
  /**
   * Called with the reason (when asked for). Resolve to close the dialog; throw to keep it open and
   * show the error — an `ApiError`'s message is shown as sent.
   */
  onConfirm: (reason: string | undefined) => unknown;
  /**
   * Where focus goes when the dialog closes and the control that opened it is gone or cannot take
   * focus any more (a status change removes the very button that was pressed; a rate limit
   * disables Send). Without it focus falls to the page.
   */
  returnFocus?: (() => HTMLElement | null) | undefined;
  children?: ReactNode;
}

/**
 * "Are you sure?" for anything that cannot be taken back or that tells a customer something. Radix
 * AlertDialog underneath: focus is trapped, Esc cancels, the page behind is inert, and focus goes
 * back to the control that opened it (`useReturnFocus` — there is no `Trigger` for Radix to use).
 * The confirm button shows a spinner while the request runs and the dialog stays open on failure,
 * with the server's message, so nothing is lost.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel,
  tone = 'default',
  reason: reasonConfig,
  onConfirm,
  returnFocus,
  children,
}: ConfirmDialogProps) {
  const t = useT();
  const focus = useReturnFocus(returnFocus);
  const reasonId = useId();
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);

  const missingReason = Boolean(reasonConfig?.required) && reason.trim() === '';

  const reset = (): void => {
    setReason('');
    setError(null);
    setTouched(false);
  };

  const confirm = async (): Promise<void> => {
    setTouched(true);
    if (missingReason) return;
    setBusy(true);
    setError(null);
    try {
      await onConfirm(reasonConfig ? reason.trim() || undefined : undefined);
      onOpenChange(false);
      reset();
    } catch (failure) {
      setError(isApiError(failure) ? failure.message : t('errors.generic'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AlertDialog.Root
      open={open}
      onOpenChange={(next) => {
        if (busy) return; // never abandon a request that is in flight
        if (!next) reset();
        onOpenChange(next);
      }}
    >
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="modal-overlay" />
        <AlertDialog.Content
          className="modal modal--confirm"
          data-lenis-prevent=""
          data-tone={tone}
          onOpenAutoFocus={focus.onOpenAutoFocus}
          onCloseAutoFocus={focus.onCloseAutoFocus}
        >
          <AlertDialog.Title className="modal__title">{title}</AlertDialog.Title>
          {description ? (
            <AlertDialog.Description className="modal__description">
              {description}
            </AlertDialog.Description>
          ) : (
            <AlertDialog.Description className="sr-only">{title}</AlertDialog.Description>
          )}
          {children}
          {reasonConfig ? (
            <div className="modal__field">
              <Label htmlFor={reasonId} required={reasonConfig.required}>
                {reasonConfig.label}
              </Label>
              <Textarea
                id={reasonId}
                rows={4}
                maxLength={reasonConfig.maxLength ?? 500}
                placeholder={reasonConfig.placeholder}
                value={reason}
                invalid={touched && missingReason}
                aria-describedby={reasonConfig.help ? `${reasonId}-help` : undefined}
                onChange={(event) => {
                  setReason(event.target.value);
                }}
              />
              {reasonConfig.help ? (
                <p id={`${reasonId}-help`} className="modal__help">
                  {reasonConfig.help}
                </p>
              ) : null}
              <FieldError
                message={touched && missingReason ? t('confirm.reasonRequired') : undefined}
              />
            </div>
          ) : null}
          {error ? (
            <p className="modal__error" role="alert">
              {error}
            </p>
          ) : null}
          <div className="modal__actions">
            <AlertDialog.Cancel asChild>
              <Button variant="glass" disabled={busy}>
                {cancelLabel ?? t('common.cancel')}
              </Button>
            </AlertDialog.Cancel>
            <Button
              className={clsx(tone === 'danger' && 'btn--danger')}
              loading={busy}
              onClick={() => {
                void confirm();
              }}
            >
              {confirmLabel}
            </Button>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
