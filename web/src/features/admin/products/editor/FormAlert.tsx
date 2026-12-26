import { CircleAlert } from 'lucide-react';

/** A problem with the form as a whole (a failed save, a lost connection) — announced when it appears. */
export function FormAlert({ message }: { message: string | undefined }) {
  if (!message) return null;
  return (
    <div role="alert" className="adm-alert">
      <CircleAlert size={18} aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}
