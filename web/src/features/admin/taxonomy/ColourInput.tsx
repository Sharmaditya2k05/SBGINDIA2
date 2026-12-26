import type { Ref } from 'react';
import { Input } from '@/components/ui/Input';
import { parseSwatch } from '@/lib/admin/taxonomy/values';
import type { FieldControlProps } from '@/components/ui/Field';
import './taxonomy.css';

export interface ColourInputProps extends FieldControlProps {
  value: string;
  onChange: (next: string) => void;
  onBlur?: () => void;
  name?: string;
  inputRef?: Ref<HTMLInputElement>;
}

/**
 * A swatch colour: the `#RRGGBB` text (what the API stores) with a live swatch beside it and the
 * browser's own colour picker as a shortcut. The swatch only shows a colour once the text is valid.
 */
export function ColourInput({
  value,
  onChange,
  onBlur,
  name,
  inputRef,
  ...control
}: ColourInputProps) {
  const parsed = parseSwatch(value);
  const hex = parsed.ok ? parsed.hex : null;
  return (
    <div className="tax-colour">
      <span
        className="tax-swatch"
        data-empty={hex === null || undefined}
        style={hex ? { backgroundColor: hex } : undefined}
        aria-hidden="true"
      />
      <Input
        {...control}
        {...(name ? { name } : {})}
        ref={inputRef}
        value={value}
        placeholder="#8A8D92"
        spellCheck={false}
        autoComplete="off"
        maxLength={7}
        onBlur={onBlur}
        onChange={(event) => {
          onChange(event.target.value);
        }}
      />
      <input
        type="color"
        className="tax-colour__picker"
        aria-label="Pick a swatch colour"
        value={hex ? hex.toLowerCase() : '#000000'}
        onChange={(event) => {
          onChange(event.target.value.toUpperCase());
        }}
      />
    </div>
  );
}
