import type { AdminProductDetail } from '@sbg/shared/schemas';

export type SectionId = 'details' | 'pricing' | 'images' | 'specs';

/** What the editor shell needs to know about one tab's form. */
export interface SectionState {
  id: SectionId;
  label: string;
  /** Unsaved edits: the current values differ from the snapshot loaded from the server. */
  dirty: boolean;
  saving: boolean;
  /** The `<form>`'s id, so a Save button anywhere on the page can submit it (`<button form=…>`). */
  formId: string;
  /** Throw the edits away: back to what is saved. */
  discard: () => void;
}

/** What every section's hook is given by the editor shell. */
export interface EditorContext {
  /** The latest editing view (it carries the `version` every write must send). */
  product: AdminProductDetail;
  /** In the trash nothing can be edited until the product is restored. */
  readOnly: boolean;
  /**
   * Runs a write under the editor's single save lock. A stale `version` (somebody else saved first)
   * raises the conflict banner; the error still reaches the caller.
   */
  write: <T>(section: SectionId, work: () => Promise<T>) => Promise<T>;
  /** Puts a returned editing view in the cache and refreshes everything that shows the product. */
  adopt: (product: AdminProductDetail) => void;
  /** A save is running (in any tab): the other Save buttons wait, so versions cannot race. */
  busy: boolean;
  savingSection: SectionId | null;
}

export const SECTION_LABELS: Readonly<Record<SectionId, string>> = {
  details: 'Basics',
  pricing: 'Sizes and prices',
  images: 'Photos',
  specs: 'Facts',
};
