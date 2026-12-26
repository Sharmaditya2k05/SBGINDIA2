import { useRef } from 'react';
import type { KeyboardEvent } from 'react';
import type { ProductDetail } from '@sbg/shared/schemas';
import { badgesShown } from '@/lib/catalog/storefront';
import { useT } from '@/lib/i18n';
import type { ProductCopy } from './content';
import { useVariantLabel } from './variant-label';

type Variant = ProductDetail['variants'][number];

export interface VariantPickerProps {
  variants: readonly Variant[];
  selectedId: string;
  onSelect: (id: string) => void;
  copy: ProductCopy['variants'];
}

/**
 * Finish × thickness choices as a radio group: arrow keys move the choice, the selected one is
 * outlined in brass and summarised below it (slab size, SKU, availability). Changing it changes the
 * price, the SKU in the enquiry and the WhatsApp message.
 */
export function VariantPicker({ variants, selectedId, onSelect, copy }: VariantPickerProps) {
  const t = useT();
  const label = useVariantLabel();
  const refs = useRef(new Map<string, HTMLButtonElement>());
  const selected = variants.find((variant) => variant.id === selectedId) ?? variants[0];

  const move = (event: KeyboardEvent, from: number): void => {
    const step =
      event.key === 'ArrowRight' || event.key === 'ArrowDown'
        ? 1
        : event.key === 'ArrowLeft' || event.key === 'ArrowUp'
          ? -1
          : 0;
    if (step === 0) return;
    event.preventDefault();
    const next = variants[(from + step + variants.length) % variants.length];
    if (!next) return;
    onSelect(next.id);
    refs.current.get(next.id)?.focus();
  };

  return (
    <div className="variants">
      <p className="variants__title" id="variants-title">
        {copy.title}
      </p>
      <div className="variants__options" role="radiogroup" aria-labelledby="variants-title">
        {variants.map((variant, index) => {
          const checked = variant.id === selected?.id;
          return (
            <button
              key={variant.id}
              ref={(element) => {
                if (element) refs.current.set(variant.id, element);
                else refs.current.delete(variant.id);
              }}
              type="button"
              role="radio"
              aria-checked={checked}
              tabIndex={checked ? 0 : -1}
              className="variant"
              disabled={variant.availability === 'OUT_OF_STOCK'}
              onClick={() => {
                onSelect(variant.id);
              }}
              onKeyDown={(event) => {
                move(event, index);
              }}
            >
              {label(variant)}
            </button>
          );
        })}
      </div>
      {selected ? (
        <dl className="variants__summary">
          {selected.sizeLabel ? (
            <div>
              <dt>{copy.size}</dt>
              <dd>{selected.sizeLabel}</dd>
            </div>
          ) : null}
          <div>
            <dt>{copy.sku}</dt>
            <dd>{selected.sku}</dd>
          </div>
          {/* D-365: no stock line while the badges are off */}
          {badgesShown() ? (
            <div>
              <dt>{copy.availability}</dt>
              <dd>{t(`availability.${selected.availability}`)}</dd>
            </div>
          ) : null}
        </dl>
      ) : null}
    </div>
  );
}
