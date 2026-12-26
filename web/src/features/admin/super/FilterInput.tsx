import { useState } from 'react';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { useCommitAfterPause } from '@/lib/hooks/useCommitAfterPause';

export interface FilterInputProps {
  label: string;
  /** The committed value (from the URL). */
  value: string;
  onCommit: (value: string) => void;
  placeholder?: string;
  hint?: string;
  maxLength?: number;
}

/**
 * A text filter: typing commits after a short pause (so the list follows without an Apply button and
 * the back button is not flooded); a change made elsewhere ("Clear filters") flows back into the box
 * unless the person is typing in it right now.
 */
export function FilterInput({
  label,
  value,
  onCommit,
  placeholder,
  hint,
  maxLength,
}: FilterInputProps) {
  const [text, setText] = useState(value);
  const [seen, setSeen] = useState(value);
  const [focused, setFocused] = useState(false);

  // "Adjust state when a prop changes" — but never overwrite what is being typed.
  if (value !== seen) {
    setSeen(value);
    if (!focused) setText(value);
  }

  useCommitAfterPause(text, value, onCommit, 400);

  return (
    <Field label={label} hint={hint}>
      {(control) => (
        <Input
          {...control}
          value={text}
          placeholder={placeholder}
          maxLength={maxLength}
          autoComplete="off"
          spellCheck={false}
          onChange={(event) => {
            setText(event.target.value);
          }}
          onFocus={() => {
            setFocused(true);
          }}
          onBlur={() => {
            setFocused(false);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              onCommit(text.trim());
            }
          }}
        />
      )}
    </Field>
  );
}
