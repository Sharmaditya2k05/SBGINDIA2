import { clsx } from 'clsx';
import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { Input } from '@/components/ui/Input';
import type { InputProps } from '@/components/ui/Input';

export interface PasswordInputProps extends Omit<InputProps, 'type'> {
  /** Accessible names of the toggle ("Show password" / "Hide password"). */
  showLabel: string;
  hideLabel: string;
}

/**
 * A password field with an eye to show or hide what was typed (a real, labelled toggle button — an open eye while the text is
 * hidden, a crossed one while it shows), kept password-manager friendly: pass `autoComplete="current-password"` or
 * `"new-password"` and a `name`. The text is never shown unless the person asks for it, and it is hidden again on every new page.
 */
export function PasswordInput({ showLabel, hideLabel, className, ...props }: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="auth-password">
      <Input
        {...props}
        type={visible ? 'text' : 'password'}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        className={clsx('auth-password__input', className)}
      />
      <button
        type="button"
        className="auth-password__toggle"
        aria-label={visible ? hideLabel : showLabel}
        aria-pressed={visible}
        title={visible ? hideLabel : showLabel}
        onClick={() => {
          setVisible((current) => !current);
        }}
      >
        {visible ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
      </button>
    </div>
  );
}
