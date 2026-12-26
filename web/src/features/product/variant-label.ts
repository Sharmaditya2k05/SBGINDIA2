import type { ProductDetail } from '@sbg/shared/schemas';
import { useFormatters, useT } from '@/lib/i18n';

type Variant = ProductDetail['variants'][number];

/** A variant's short name: "Polished · 20 mm" (the SKU when it has neither finish nor thickness). */
export function useVariantLabel(): (variant: Variant) => string {
  const t = useT();
  const { formatNumber } = useFormatters();
  return (variant) =>
    [
      variant.finish ? variant.finish.label : null,
      variant.thicknessMm !== null
        ? t('product.thickness', { mm: formatNumber(variant.thicknessMm) })
        : null,
    ]
      .filter((part): part is string => part !== null)
      .join(' · ') || variant.sku;
}
