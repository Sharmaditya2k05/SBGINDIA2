import { clsx } from 'clsx';
import { useId } from 'react';
import type { ReactNode } from 'react';
import { FieldError } from './FieldError';
import { Label } from './Label';

export interface FieldControlProps {
  id: string;
  invalid: boolean;
  'aria-describedby': string | undefined;
}

export interface FieldProps {
  label: ReactNode;
  required?: boolean;
  /** Shown as "(optional)" after the label. */
  optional?: string;
  /** Help text under the control. */
  hint?: ReactNode;
  /** The error message (e.g. `errors.email?.message`). */
  error?: string | undefined;
  className?: string | undefined;
  /** Render the control with the ids and ARIA wiring it needs: `{(field) => <Input {...field} />}`. */
  children: (control: FieldControlProps) => ReactNode;
}

/**
 * Label + control + hint + error, wired together: the label is `for` the control, the hint and the
 * error are in its `aria-describedby`, and an error sets `aria-invalid`. One place to get the
 * accessibility of a form field right.
 */
export function Field({ label, required, optional, hint, error, className, children }: FieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ');
  return (
    <div className={clsx('field-group', className)}>
      <Label htmlFor={id} required={required}>
        {label}
        {optional ? <span className="field-group__optional"> ({optional})</span> : null}
      </Label>
      {children({
        id,
        invalid: Boolean(error),
        'aria-describedby': describedBy === '' ? undefined : describedBy,
      })}
      {hint ? (
        <p id={hintId} className="field-group__hint">
          {hint}
        </p>
      ) : null}
      <FieldError id={errorId} message={error} />
    </div>
  );
}
