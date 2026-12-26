import { adminAttributeCreateSchema, adminAttributeUpdateSchema } from '@sbg/shared/schemas';
import type { AdminAttribute } from '@sbg/shared/schemas';
import type { AttributeInput, AttributePatch } from '@/lib/admin/taxonomy/api';
import { payloadResolver } from '@/lib/admin/taxonomy/forms';
import type { BuiltPayload } from '@/lib/admin/taxonomy/forms';

/** What the attribute dialog edits. */
export interface AttributeFormValues {
  name: string;
  /** Blank on a new attribute = made from the name. Built-in attributes keep theirs. */
  key: string;
  isFilterable: boolean;
  isMulti: boolean;
}

export function attributeDefaults(attribute: AdminAttribute | null): AttributeFormValues {
  return {
    name: attribute?.name ?? '',
    key: attribute?.key ?? '',
    isFilterable: attribute?.isFilterable ?? true,
    isMulti: attribute?.isMulti ?? false,
  };
}

export function buildAttributeCreate(values: AttributeFormValues): AttributeInput {
  const key = values.key.trim();
  return {
    name: values.name.trim(),
    ...(key !== '' ? { key } : {}),
    isFilterable: values.isFilterable,
    isMulti: values.isMulti,
  };
}

/** Only what differs. A built-in attribute's key and choice mode are never sent (the API refuses them). */
export function buildAttributePatch(
  values: AttributeFormValues,
  attribute: AdminAttribute,
): AttributePatch {
  const patch: AttributePatch = {};
  const name = values.name.trim();
  if (name !== attribute.name) patch.name = name;
  const key = values.key.trim();
  if (!attribute.isSystem && key !== '' && key !== attribute.key) patch.key = key;
  if (values.isFilterable !== attribute.isFilterable) patch.isFilterable = values.isFilterable;
  if (!attribute.isSystem && values.isMulti !== attribute.isMulti) patch.isMulti = values.isMulti;
  return patch;
}

export const isEmptyAttributePatch = (patch: AttributePatch): boolean =>
  Object.keys(patch).length === 0;

/** Validation by the API's own schemas: create for a new attribute, update for an edit. */
export function attributeResolver(attribute: AdminAttribute | null) {
  return payloadResolver<AttributeFormValues>({
    build: (values): BuiltPayload => {
      if (attribute === null) return { payload: buildAttributeCreate(values), issues: [] };
      const patch = buildAttributePatch(values, attribute);
      return { payload: isEmptyAttributePatch(patch) ? null : patch, issues: [] };
    },
    schema: attribute === null ? adminAttributeCreateSchema : adminAttributeUpdateSchema,
  });
}
