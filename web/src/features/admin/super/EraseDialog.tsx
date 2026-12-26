import { useId, useState } from 'react';
import { LIMITS } from '@sbg/shared/constants';
import type { AdminUserDetail } from '@sbg/shared/schemas';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Textarea } from '@/components/ui/Textarea';
import { errorText } from '@/lib/admin/taxonomy/errors';
import { useEraseUser } from '@/lib/admin/super/hooks';
import { toastSuccess } from '@/lib/toast';
import './super.css';

/** What erasure removes and what it leaves — from the API's own description of the anonymisation. */
const ERASED = [
  'Their name, e-mail address, phone numbers and addresses — on the account and on their enquiries and e-mail records.',
  'Free text they wrote, and their own words on enquiries.',
  'Their sign-in methods, sessions and tokens, their wishlist and their two-step verification secret.',
  'Their newsletter sign-up and every private file they attached.',
] as const;

const KEPT = [
  'The account record itself, so history stays consistent — it shows as “Deleted user” and nobody can sign in to it.',
  'Their enquiries, with the products and quantities they asked about.',
  'The audit log, which can never be changed.',
] as const;

export interface EraseDialogProps {
  user: AdminUserDetail;
  onClose: () => void;
}

/**
 * Erase an account by anonymisation. It cannot be undone, so the person has to type the account's
 * e-mail address; the dialog lists exactly what goes and what stays.
 */
export function EraseDialog({ user, onClose }: EraseDialogProps) {
  const erase = useEraseUser();
  const reasonId = useId();
  const [typed, setTyped] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  const matches = typed.trim().toLowerCase() === user.email.toLowerCase();
  const canErase = matches;

  const submit = async (): Promise<void> => {
    setError(null);
    try {
      const result = await erase.mutateAsync({
        id: user.id,
        body: {
          confirm: 'DELETE',
          ...(reason.trim() !== '' ? { reason: reason.trim() } : {}),
        },
      });
      toastSuccess(
        'Account erased',
        result.cancelledItems > 0
          ? `${String(result.cancelledItems)} open ${result.cancelledItems === 1 ? 'item was' : 'items were'} cancelled first.`
          : 'Their personal data has been removed.',
      );
      onClose();
    } catch (failure) {
      setError(errorText(failure));
    }
  };

  return (
    <Modal
      open
      onOpenChange={(open) => {
        if (!open && !erase.isPending) onClose();
      }}
      size="lg"
      title={`Erase ${user.name}’s account?`}
      description="This anonymises the account for good. It cannot be undone."
      footer={
        <>
          <Button variant="glass" disabled={erase.isPending} onClick={onClose}>
            Cancel
          </Button>
          <Button
            className="btn--danger"
            disabled={!canErase}
            loading={erase.isPending}
            onClick={() => {
              void submit();
            }}
          >
            Erase account
          </Button>
        </>
      }
    >
      <div className="sup-erase">
        <div className="sup-erase__lists">
          <div>
            <h3 className="sup-erase__heading">What is erased</h3>
            <ul>
              {ERASED.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="sup-erase__heading">What stays</h3>
            <ul>
              {KEPT.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
        <p className="sup-erase__before">
          First, their open enquiries are cancelled, silently. They get one last e-mail saying the
          account was deleted.
        </p>

        <div className="sup-erase__fields">
          <Field
            label={
              <>
                Type <span className="sup-erase__email">{user.email}</span> to confirm
              </>
            }
            required
          >
            {(control) => (
              <Input
                {...control}
                value={typed}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                aria-required="true"
                onChange={(event) => {
                  setTyped(event.target.value);
                }}
              />
            )}
          </Field>
          <div>
            <label className="label" htmlFor={reasonId}>
              Reason <span className="field-group__optional">(optional)</span>
            </label>
            <Textarea
              id={reasonId}
              rows={2}
              maxLength={LIMITS.reason.max}
              value={reason}
              aria-describedby={`${reasonId}-help`}
              onChange={(event) => {
                setReason(event.target.value);
              }}
            />
            <p id={`${reasonId}-help`} className="modal__help">
              Kept in the audit log. Please do not put personal data in it.
            </p>
          </div>
        </div>

        {error ? (
          <p className="modal__error" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </Modal>
  );
}
