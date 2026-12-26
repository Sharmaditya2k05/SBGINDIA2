import { Plus, X } from 'lucide-react';
import { useRef } from 'react';
import { useFieldArray } from 'react-hook-form';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Panel } from '@/components/ui/PageHeader';
import { useRemoveFocus } from '@/features/admin/taxonomy/ui/use-remove-focus';
import { SETTING_LIMITS } from '@/lib/admin/super/settings-form';
import { LastChanged } from './ContactPanel';
import type { SettingsPanelProps } from './ContactPanel';
import './super.css';

/** The form path of one field of one link row: `social.links.2.name`. */
const rowPath = <K extends 'name' | 'url'>(index: number, key: K) =>
  `social.links.${String(index)}.${key}` as `social.links.${number}.${K}`;

/**
 * The firm's social links: a short lowercase name (`instagram`) and an https address each, up to twelve.
 * The list is saved as a whole — removing every row clears them all.
 */
export function SocialPanel({ form, saved }: SettingsPanelProps) {
  const { register, formState, control } = form;
  const array = useFieldArray({ control, name: 'social.links' });
  const list = useRef<HTMLUListElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  // removing a row takes the pressed button with it: focus goes to the row that took its place
  const removed = useRemoveFocus(list, addButton, '[data-remove]', array.fields.length);
  const groupError = formState.errors.root?.['links']?.message;
  const rowErrors = formState.errors.social?.links;

  return (
    <Panel
      title="Social links"
      description="Shown as logos in the footer and on the contact page — Instagram, Facebook and YouTube only, named exactly instagram, facebook and youtube; the address must start with https://. Until the firm’s own pages exist each one points to the network’s home page."
    >
      <LastChanged saved={saved} prefix="social." />
      {array.fields.length === 0 ? (
        <p className="sup-empty">No social links. Add one below.</p>
      ) : (
        <ul ref={list} className="sup-social" aria-label="Social links">
          {array.fields.map((field, index) => (
            <li key={field.id} className="sup-social__row">
              <Field label="Name" error={rowErrors?.[index]?.name?.message}>
                {(c) => (
                  <Input
                    {...c}
                    autoComplete="off"
                    spellCheck={false}
                    autoCapitalize="none"
                    placeholder="instagram"
                    {...register(rowPath(index, 'name'))}
                  />
                )}
              </Field>
              <Field label="Address" error={rowErrors?.[index]?.url?.message}>
                {(c) => (
                  <Input
                    {...c}
                    type="url"
                    inputMode="url"
                    autoComplete="off"
                    spellCheck={false}
                    placeholder="https://"
                    {...register(rowPath(index, 'url'))}
                  />
                )}
              </Field>
              <Button
                variant="icon"
                size="sm"
                className="sup-social__remove"
                aria-label={`Remove link ${String(index + 1)}`}
                data-remove=""
                onClick={() => {
                  removed(index);
                  array.remove(index);
                }}
              >
                <X size={18} aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}
      {groupError ? (
        <p className="tax-inline-error" role="alert">
          {groupError}
        </p>
      ) : null}
      <div className="sup-social__add">
        <Button
          ref={addButton}
          variant="glass"
          disabled={array.fields.length >= SETTING_LIMITS.socialLinks}
          onClick={() => {
            array.append({ name: '', url: '' });
          }}
        >
          <Plus size={18} aria-hidden="true" />
          Add a link
        </Button>
        <span className="sup-muted" role="status">
          {array.fields.length} of {SETTING_LIMITS.socialLinks}
        </span>
      </div>
    </Panel>
  );
}
