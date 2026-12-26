import type { ProductDetail } from '@sbg/shared/schemas';
import { useFormatters } from '@/lib/i18n';

/** Numeric spec values are shown in the reader's number format (`2,720`); text is left as written. */
const NUMERIC = /^-?\d+(?:\.\d+)?$/;

/**
 * The technical specifications as a definition list: label, value and unit, localised. A `<dl>`
 * (not a `<table>`) because each row is one term and one description, and it reflows on phones.
 */
export function SpecsTable({ specs }: { specs: ProductDetail['specs'] }) {
  const { formatNumber } = useFormatters();
  return (
    <dl className="specs">
      {specs.map((spec) => (
        <div key={spec.key} className="specs__row">
          <dt>{spec.label}</dt>
          <dd>
            {NUMERIC.test(spec.value)
              ? formatNumber(Number(spec.value), { maximumFractionDigits: 3 })
              : spec.value}
            {spec.unit ? <span className="specs__unit"> {spec.unit}</span> : null}
          </dd>
        </div>
      ))}
    </dl>
  );
}
