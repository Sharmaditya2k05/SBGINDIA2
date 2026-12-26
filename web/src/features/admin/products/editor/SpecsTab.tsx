import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { FormProvider, useFieldArray, useFormContext, useWatch } from 'react-hook-form';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { FieldError } from '@/components/ui/FieldError';
import { Input } from '@/components/ui/Input';
import { List } from '@/components/ui/List';
import { Panel } from '@/components/ui/PageHeader';
import { FormAlert } from './FormAlert';
import { SectionFooter } from './SectionFooter';
import type { EditorContext } from './section';
import { newSpecRow, specKeyFor } from './specs-values';
import type { SpecsValues } from './specs-values';
import type { SpecsSection } from './use-specs-section';

interface SpecRowProps {
  index: number;
  count: number;
  onMove: (direction: -1 | 1) => void;
  onRemove: () => void;
}

function SpecRowFields({ index, count, onMove, onRemove }: SpecRowProps) {
  const {
    control,
    register,
    setValue,
    getValues,
    formState: { errors },
  } = useFormContext<SpecsValues>();
  const row = errors.specs?.[index];
  const specId = useWatch({
    control,
    name: `specs.${String(index)}.specId` as `specs.${number}.specId`,
  });
  // the key this row's label produced last time: while the key still equals it, it keeps following
  const followed = useRef('');
  const at = <F extends keyof SpecsValues['specs'][number]>(field: F) =>
    `specs.${String(index)}.${field}` as `specs.${number}.${F}`;

  return (
    <li className="adm-spec">
      <div className="adm-grid adm-grid--3">
        <Field label="Label" required error={row?.label?.message}>
          {(c) => (
            <Input
              {...c}
              autoComplete="off"
              placeholder="Density"
              {...register(at('label'), {
                // a new row's key follows its label until the key is typed by hand
                onChange: (event: { target: { value: string } }) => {
                  const key = getValues(at('key'));
                  if (!specId && (key === '' || key === followed.current)) {
                    followed.current = specKeyFor(event.target.value);
                    setValue(at('key'), followed.current);
                  }
                },
              })}
            />
          )}
        </Field>
        <Field label="Value" required error={row?.value?.message}>
          {(c) => <Input {...c} autoComplete="off" placeholder="2730" {...register(at('value'))} />}
        </Field>
        <Field label="Unit" optional="optional" error={row?.unit?.message}>
          {(c) => <Input {...c} autoComplete="off" placeholder="kg/m³" {...register(at('unit'))} />}
        </Field>
        <Field
          label="Short name"
          required
          error={row?.key?.message}
          hint="Small letters, numbers and hyphens, like “water-absorption”. No two facts can share it."
          className="adm-grid__wide"
        >
          {(c) => <Input {...c} autoComplete="off" spellCheck={false} {...register(at('key'))} />}
        </Field>
      </div>
      <div className="adm-spec__tools">
        <Button
          variant="ghost"
          size="sm"
          round
          aria-label={`Move row ${String(index + 1)} up`}
          disabled={index === 0}
          onClick={() => {
            onMove(-1);
          }}
        >
          <ArrowUp size={16} aria-hidden="true" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          round
          aria-label={`Move row ${String(index + 1)} down`}
          disabled={index === count - 1}
          onClick={() => {
            onMove(1);
          }}
        >
          <ArrowDown size={16} aria-hidden="true" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          round
          aria-label={`Remove row ${String(index + 1)}`}
          onClick={onRemove}
        >
          <Trash2 size={16} aria-hidden="true" />
        </Button>
      </div>
    </li>
  );
}

export interface SpecsTabProps {
  specs: SpecsSection;
  ctx: EditorContext;
}

/**
 * Specs: the technical table shown on the product page (density, water absorption, hardness …) as
 * label · value · unit rows, in the order they should appear. Saved as one list.
 */
export function SpecsTab({ specs, ctx }: SpecsTabProps) {
  const { form, section, onSubmit } = specs;
  const { fields, append, remove, move } = useFieldArray({ control: form.control, name: 'specs' });
  const [said, setSaid] = useState('');

  return (
    <FormProvider {...form}>
      <form
        id={section.formId}
        className="adm-form"
        noValidate
        onSubmit={(event) => void onSubmit(event)}
      >
        <fieldset className="adm-fieldset" disabled={ctx.readOnly}>
          <legend className="sr-only">Facts about the stone</legend>
          <FormAlert message={form.formState.errors.root?.['server']?.message} />
          <Panel
            title="Facts about the stone"
            description="Shown as a table on the stone’s page. For example: density, water absorption, strength."
            actions={
              <Button
                variant="glass"
                size="sm"
                onClick={() => {
                  append(newSpecRow());
                  setSaid(`Row ${String(fields.length + 1)} added.`);
                }}
              >
                <Plus size={16} aria-hidden="true" />
                Add row
              </Button>
            }
          >
            {fields.length === 0 ? (
              <p className="adm-muted">No specifications yet. Use Add row to start the table.</p>
            ) : (
              <List className="adm-specs">
                {fields.map((field, index) => (
                  <SpecRowFields
                    key={field.id}
                    index={index}
                    count={fields.length}
                    onMove={(direction) => {
                      move(index, index + direction);
                      setSaid(
                        `Row moved to position ${String(index + direction + 1)} of ${String(fields.length)}.`,
                      );
                    }}
                    onRemove={() => {
                      remove(index);
                      setSaid(`Row ${String(index + 1)} removed.`);
                    }}
                  />
                ))}
              </List>
            )}
            <FieldError message={form.formState.errors.specs?.root?.message} />
            <p className="sr-only" role="status">
              {said}
            </p>
          </Panel>
        </fieldset>
        <SectionFooter
          section={section}
          busy={ctx.busy}
          readOnly={ctx.readOnly}
          saveLabel="Save facts"
        />
      </form>
    </FormProvider>
  );
}
