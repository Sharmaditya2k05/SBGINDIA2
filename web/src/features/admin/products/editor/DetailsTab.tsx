import { FormProvider } from 'react-hook-form';
import type { EditorContext } from './section';
import { DetailsFields } from './DetailsFields';
import { FormAlert } from './FormAlert';
import { SectionFooter } from './SectionFooter';
import type { DetailsSection } from './use-details-section';

export interface DetailsTabProps {
  details: DetailsSection;
  ctx: EditorContext;
  featuring: boolean;
  onFeature: (featured: boolean) => void;
}

/** The Details tab of an existing product: the shared fields, plus its own save bar. */
export function DetailsTab({ details, ctx, featuring, onFeature }: DetailsTabProps) {
  const { form, section, onSubmit } = details;
  return (
    <FormProvider {...form}>
      <form
        id={section.formId}
        className="adm-form"
        noValidate
        onSubmit={(event) => void onSubmit(event)}
      >
        <fieldset className="adm-fieldset" disabled={ctx.readOnly}>
          <legend className="sr-only">Product details</legend>
          <FormAlert message={form.formState.errors.root?.['server']?.message} />
          <DetailsFields
            mode="edit"
            product={ctx.product}
            featuring={featuring}
            onFeature={onFeature}
          />
        </fieldset>
        <SectionFooter
          section={section}
          busy={ctx.busy}
          readOnly={ctx.readOnly}
          saveLabel="Save basics"
        />
      </form>
    </FormProvider>
  );
}
