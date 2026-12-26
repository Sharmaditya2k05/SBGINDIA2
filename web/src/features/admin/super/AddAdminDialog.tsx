import { useId, useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { errorText } from '@/lib/admin/taxonomy/errors';
import { useProvisionAdmin } from '@/lib/admin/super/hooks';
import { toastSuccess } from '@/lib/toast';
import './super.css';

export interface AddAdminDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The new admin's account id (so the page can open it). */
  onAdded: (id: string) => void;
}

/**
 * "Add an admin" (D-375): the Google e-mail address of the person to let in (and, if wanted, a name). It takes effect at once —
 * their next "Sign in with Google" is accepted. The API's refusals (already an admin, the owner address, a switched-off
 * account) are shown as sent.
 */
export function AddAdminDialog({ open, onOpenChange, onAdded }: AddAdminDialogProps) {
  const add = useProvisionAdmin();
  const formId = useId();
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);

  const close = (next: boolean): void => {
    if (!next) {
      setEmail('');
      setName('');
      setError(null);
      add.reset();
    }
    onOpenChange(next);
  };

  const submit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    setError(null);
    try {
      const created = await add.mutateAsync({
        email: email.trim(),
        ...(name.trim() ? { name: name.trim() } : {}),
      });
      toastSuccess('Admin added', `${created.email} can now sign in with Google.`);
      close(false);
      onAdded(created.id);
    } catch (problem) {
      setError(errorText(problem, 'The admin could not be added. Please try again.'));
    }
  };

  return (
    <Modal
      open={open}
      onOpenChange={close}
      title="Add an admin"
      description="Type the Google email address the person will sign in with. They can sign in as soon as you add them."
      size="sm"
      footer={
        <>
          <Button
            variant="glass"
            onClick={() => {
              close(false);
            }}
          >
            Cancel
          </Button>
          <Button type="submit" form={formId} disabled={add.isPending || email.trim() === ''}>
            {add.isPending ? 'Adding…' : 'Add admin'}
          </Button>
        </>
      }
    >
      <form
        id={formId}
        className="sup-add-admin"
        onSubmit={(event) => void submit(event)}
        noValidate
      >
        <Field label="Google email address" {...(error ? { error } : {})}>
          {(control) => (
            <Input
              {...control}
              type="email"
              name="email"
              autoComplete="off"
              inputMode="email"
              placeholder="name@gmail.com"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
              }}
            />
          )}
        </Field>
        <Field
          label="Name (optional)"
          hint="Google’s own name replaces it the first time they sign in."
        >
          {(control) => (
            <Input
              {...control}
              name="name"
              autoComplete="off"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
              }}
            />
          )}
        </Field>
      </form>
    </Modal>
  );
}
