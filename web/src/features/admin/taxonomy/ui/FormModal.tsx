import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Modal } from '@/components/ui/Modal';
import './ui.css';

export interface FormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  /** The id of the `<form>` inside: the footer's submit button points at it. */
  formId: string;
  /** Edits not saved yet: closing then asks first. */
  dirty: boolean;
  /** A save is running: the dialog stays until it is done. */
  busy: boolean;
  submitLabel: string;
  size?: 'sm' | 'md' | 'lg';
  children: ReactNode;
}

const FIELD = 'input:not([type="hidden"]):not([disabled]), textarea:not([disabled])';

/**
 * A dialog around one `<form>`: Cancel and the submit button in the footer, focus on the first field
 * (not the close button), and a "Discard your changes?" question when it is closed with edits in it.
 */
export function FormModal({
  open,
  onOpenChange,
  title,
  description,
  formId,
  dirty,
  busy,
  submitLabel,
  size = 'md',
  children,
}: FormModalProps) {
  const [discarding, setDiscarding] = useState(false);
  const body = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return undefined;
    // after Radix has placed its own initial focus
    const timer = window.setTimeout(() => {
      body.current?.querySelector<HTMLElement>(FIELD)?.focus();
    }, 0);
    return () => {
      window.clearTimeout(timer);
    };
  }, [open]);

  const requestClose = (next: boolean): void => {
    if (next) return onOpenChange(true);
    if (busy) return undefined; // never walk away from a save that is running
    if (dirty) {
      setDiscarding(true);
      return undefined;
    }
    return onOpenChange(false);
  };

  return (
    <>
      <Modal
        open={open}
        onOpenChange={requestClose}
        title={title}
        description={description}
        size={size}
        footer={
          <>
            <Button
              variant="glass"
              disabled={busy}
              onClick={() => {
                requestClose(false);
              }}
            >
              Cancel
            </Button>
            <Button type="submit" form={formId} loading={busy}>
              {submitLabel}
            </Button>
          </>
        }
      >
        <div ref={body}>{children}</div>
      </Modal>
      <ConfirmDialog
        open={discarding}
        onOpenChange={setDiscarding}
        title="Discard your changes?"
        description="What you typed has not been saved."
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        tone="danger"
        onConfirm={() => {
          onOpenChange(false);
        }}
      />
    </>
  );
}
