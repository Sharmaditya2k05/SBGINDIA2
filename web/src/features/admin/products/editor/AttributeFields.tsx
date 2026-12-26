import { useId } from 'react';
import type { AdminAttribute } from '@sbg/shared/schemas';
import { FieldError } from '@/components/ui/FieldError';

export interface AttributeFieldsProps {
  attributes: readonly AdminAttribute[];
  /** Flat list of the chosen value ids, across every attribute. */
  value: readonly string[];
  onChange: (ids: string[]) => void;
  error?: string | undefined;
  disabled?: boolean;
}

/**
 * Colour, origin, finishes, applications … one group per attribute. A single-choice attribute (colour
 * family, origin) is a set of radio chips with a "None"; a multi-choice one (finishes, applications)
 * is checkbox chips. They are real radios and checkboxes — arrow keys, Space and screen readers just
 * work — dressed as chips, with the colour swatch where there is one. Hidden values are only shown
 * while the product already has them: they cannot be newly chosen.
 */
export function AttributeFields({
  attributes,
  value,
  onChange,
  error,
  disabled,
}: AttributeFieldsProps) {
  const prefix = useId();
  const chosen = new Set(value);

  const toggle = (attribute: AdminAttribute, id: string): void => {
    const own = new Set(attribute.values.map((entry) => entry.id));
    if (attribute.isMulti) {
      onChange(chosen.has(id) ? value.filter((entry) => entry !== id) : [...value, id]);
    } else {
      onChange([...value.filter((entry) => !own.has(entry)), id]);
    }
  };
  const clear = (attribute: AdminAttribute): void => {
    const own = new Set(attribute.values.map((entry) => entry.id));
    onChange(value.filter((entry) => !own.has(entry)));
  };

  const ordered = [...attributes].sort((a, b) => a.sortOrder - b.sortOrder);
  return (
    <div className="adm-attrs">
      {ordered.map((attribute) => {
        const visible = attribute.values.filter((entry) => entry.isActive || chosen.has(entry.id));
        const none = attribute.values.every((entry) => !chosen.has(entry.id));
        const name = `${prefix}-${attribute.id}`;
        return (
          <fieldset key={attribute.id} className="adm-attr" disabled={disabled}>
            <legend className="label">
              {attribute.name}
              <span className="field-group__optional">
                {' '}
                ({attribute.isMulti ? 'choose any' : 'choose one'})
              </span>
            </legend>
            <div className="adm-opts">
              {attribute.isMulti ? null : (
                <label className="adm-opt">
                  <input
                    type="radio"
                    name={name}
                    className="adm-opt__input"
                    checked={none}
                    onChange={() => {
                      clear(attribute);
                    }}
                  />
                  <span className="adm-opt__box">None</span>
                </label>
              )}
              {visible.map((entry) => (
                <label key={entry.id} className="adm-opt">
                  <input
                    type={attribute.isMulti ? 'checkbox' : 'radio'}
                    {...(attribute.isMulti ? {} : { name })}
                    className="adm-opt__input"
                    checked={chosen.has(entry.id)}
                    onChange={() => {
                      toggle(attribute, entry.id);
                    }}
                  />
                  <span className="adm-opt__box">
                    {entry.swatchHex ? (
                      <span
                        className="adm-swatch"
                        style={{ backgroundColor: entry.swatchHex }}
                        aria-hidden="true"
                      />
                    ) : null}
                    {entry.label}
                    {entry.isActive ? '' : ' (hidden)'}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        );
      })}
      <FieldError message={error} />
    </div>
  );
}
