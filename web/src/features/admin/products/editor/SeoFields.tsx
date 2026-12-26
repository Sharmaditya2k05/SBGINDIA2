import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import { truncate } from '@sbg/shared/utils';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { absoluteUrl } from '@/lib/config';
import { CharCounter } from './Counters';
import type { CreateValues } from './details-values';
import { SEO_DESCRIPTION_GOAL, SEO_DESCRIPTION_MAX, SEO_TITLE_GOAL, SEO_TITLE_MAX } from './limits';

export interface SeoFieldsProps {
  register: UseFormRegister<CreateValues>;
  errors: FieldErrors<CreateValues>;
  seoTitle: string;
  seoDescription: string;
  /** What the shop uses when the SEO fields are empty. */
  name: string;
  shortDescription: string;
  slug: string;
}

/**
 * The page title and description search engines show, with live length counters and a preview of the
 * result as it will look. Left empty, the shop falls back to "<name> — Shree Balaji Granites" and the
 * short description (what the preview then shows).
 */
export function SeoFields({
  register,
  errors,
  seoTitle,
  seoDescription,
  name,
  shortDescription,
  slug,
}: SeoFieldsProps) {
  const shownTitle =
    seoTitle.trim() || (name.trim() ? `${name.trim()} — Shree Balaji Granites` : 'Product name');
  const shownDescription = seoDescription.trim() || shortDescription.trim();
  const address = (() => {
    try {
      const url = new URL(absoluteUrl(`/shop/${slug || 'product-name'}`));
      return `${url.host} › shop › ${slug || 'product-name'}`;
    } catch {
      return `shop › ${slug || 'product-name'}`;
    }
  })();

  return (
    <div className="adm-seo">
      <div className="adm-grid">
        <Field
          label="Page title"
          optional="optional"
          error={errors.seoTitle?.message}
          hint={<CharCounter length={seoTitle.length} goal={SEO_TITLE_GOAL} max={SEO_TITLE_MAX} />}
        >
          {(control) => <Input {...control} {...register('seoTitle')} />}
        </Field>
        <Field
          label="Page description"
          optional="optional"
          error={errors.seoDescription?.message}
          hint={
            <CharCounter
              length={seoDescription.length}
              goal={SEO_DESCRIPTION_GOAL}
              max={SEO_DESCRIPTION_MAX}
            />
          }
          className="adm-grid__wide"
        >
          {(control) => <Textarea {...control} rows={3} {...register('seoDescription')} />}
        </Field>
      </div>
      <figure className="adm-serp" aria-label="Search result preview">
        <figcaption className="adm-serp__caption">How it may look in search results</figcaption>
        <p className="adm-serp__url">{address}</p>
        <p className="adm-serp__title">{truncate(shownTitle, SEO_TITLE_GOAL + 10)}</p>
        <p className="adm-serp__description">
          {shownDescription ? (
            truncate(shownDescription, SEO_DESCRIPTION_GOAL)
          ) : (
            <span className="adm-muted">
              No description yet — search engines will pick some text.
            </span>
          )}
        </p>
      </figure>
    </div>
  );
}
