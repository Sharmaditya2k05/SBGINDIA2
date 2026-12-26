import { slugify } from '@sbg/shared/utils';
import type { AdminProductDetail, AdminProductSpecsPut } from '@sbg/shared/schemas';

/** A specification row as `PUT …/specs` takes it. */
export type SpecPayload = AdminProductSpecsPut['specs'][number];

/** One row of the specification table as the form holds it. */
export interface SpecRow {
  /** The saved row's id; empty for a new one (only a new row's key follows its label). */
  specId: string;
  /** Machine key, unique within the product: `water-absorption`. */
  key: string;
  label: string;
  value: string;
  unit: string;
}

export interface SpecsValues {
  specs: SpecRow[];
}

export function toSpecsValues(product: AdminProductDetail): SpecsValues {
  return {
    specs: [...product.specs]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((spec) => ({
        specId: spec.id,
        key: spec.key,
        label: spec.label,
        value: spec.value,
        unit: spec.unit ?? '',
      })),
  };
}

export const newSpecRow = (): SpecRow => ({
  specId: '',
  key: '',
  label: '',
  value: '',
  unit: '',
});

/** `"Water absorption"` → `"water-absorption"`. */
export const specKeyFor = (label: string): string => slugify(label, 60);

const blankToNull = (text: string): string | null => (text.trim() === '' ? null : text);

/** The complete, ordered table the API wants (array order = display order). */
export function buildSpecs(rows: readonly SpecRow[]): SpecPayload[] {
  return rows.map((row) => ({
    key: row.key,
    label: row.label,
    value: row.value,
    unit: blankToNull(row.unit),
  }));
}

/** Where an API error path is shown on the Specs form (`specs` itself → the table's own message). */
export function specsFieldFor(path: string): string {
  const parts = path.split('.');
  if (parts[0] !== 'specs') return '';
  if (parts.length === 1) return 'specs.root';
  return parts.length === 2 ? `specs.${parts[1] ?? '0'}.label` : path;
}
