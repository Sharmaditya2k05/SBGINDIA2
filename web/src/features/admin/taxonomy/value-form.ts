import {
  adminAttributeValueCreateSchema,
  adminAttributeValueUpdateSchema,
} from '@sbg/shared/schemas';
import type { AdminAttributeValue, FieldIssue } from '@sbg/shared/schemas';
import type { ValueInput, ValuePatch } from '@/lib/admin/taxonomy/api';
import { payloadResolver } from '@/lib/admin/taxonomy/forms';
import type { BuiltPayload } from '@/lib/admin/taxonomy/forms';
import { parseSwatch } from '@/lib/admin/taxonomy/values';

/** What the value dialog (and the inline "add a value" row) edit: text as typed. */
export interface ValueFormValues {
  label: string;
  /** Blank = the API makes one from the label (unique within the attribute). */
  slug: string;
  /** `#RRGGBB`, colour attributes only; blank = no swatch. */
  swatch: string;
  isActive: boolean;
}

export function valueDefaults(value: AdminAttributeValue | null = null): ValueFormValues {
  return {
    label: value?.label ?? '',
    slug: value?.slug ?? '',
    swatch: value?.swatchHex ?? '',
    isActive: value?.isActive ?? true,
  };
}

/** The API's error paths → the form field that shows them (`swatchHex` is the field called `swatch`). */
export const valueFieldFor = (path: string): string => (path === 'swatchHex' ? 'swatch' : path);

const swatchIssue = (message: string): FieldIssue => ({ path: 'swatchHex', message });

export function buildValueCreate(
  values: ValueFormValues,
  withSwatch: boolean,
): { body: ValueInput; issues: FieldIssue[] } {
  const issues: FieldIssue[] = [];
  let hex: string | null = null;
  if (withSwatch) {
    const parsed = parseSwatch(values.swatch);
    if (parsed.ok) hex = parsed.hex;
    else issues.push(swatchIssue(parsed.message));
  }
  const slug = values.slug.trim();
  const body: ValueInput = {
    label: values.label.trim(),
    ...(slug !== '' ? { slug } : {}),
    ...(hex !== null ? { swatchHex: hex } : {}),
    isActive: values.isActive,
  };
  return { body, issues };
}

/** Only what differs from the saved value. */
export function buildValuePatch(
  values: ValueFormValues,
  value: AdminAttributeValue,
  withSwatch: boolean,
): { patch: ValuePatch; issues: FieldIssue[] } {
  const issues: FieldIssue[] = [];
  const patch: ValuePatch = {};
  const label = values.label.trim();
  if (label !== value.label) patch.label = label;
  const slug = values.slug.trim();
  if (slug !== '' && slug !== value.slug) patch.slug = slug;
  if (withSwatch) {
    const parsed = parseSwatch(values.swatch);
    if (!parsed.ok) issues.push(swatchIssue(parsed.message));
    else if (parsed.hex !== value.swatchHex) patch.swatchHex = parsed.hex;
  }
  if (values.isActive !== value.isActive) patch.isActive = values.isActive;
  return { patch, issues };
}

export const isEmptyValuePatch = (patch: ValuePatch): boolean => Object.keys(patch).length === 0;

/** Validation by the API's own schemas: create for a new value, update for an edit. */
export function valueResolver(value: AdminAttributeValue | null, withSwatch: boolean) {
  return payloadResolver<ValueFormValues>({
    build: (values): BuiltPayload => {
      if (value === null) {
        const { body, issues } = buildValueCreate(values, withSwatch);
        return { payload: body, issues };
      }
      const { patch, issues } = buildValuePatch(values, value, withSwatch);
      return { payload: isEmptyValuePatch(patch) ? null : patch, issues };
    },
    schema: value === null ? adminAttributeValueCreateSchema : adminAttributeValueUpdateSchema,
    fieldFor: valueFieldFor,
  });
}
