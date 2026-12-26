/**
 * The back-office speaks plain English (D-334): a message written for the API ("This SKU is already used…",
 * "Add a SKU.", "Choose a category.") is shown with the words the screens use — "item code" for SKU,
 * "web address" for slug, "stone" for product, "stone type" for category. Only the display changes; the API
 * and the shared schemas keep their exact wording.
 */
export function plainWords(message: string): string {
  return message
    .replace(/\ba SKU\b/g, 'an item code')
    .replace(/\bA SKU\b/g, 'An item code')
    .replace(/\bSKUs\b/g, 'item codes')
    .replace(/\bSKU\b/g, 'item code')
    .replace(/\ba slug\b/g, 'a web address')
    .replace(/\bslug\b/g, 'web address')
    .replace(/\bproducts\b/g, 'stones')
    .replace(/\bproduct\b/g, 'stone')
    .replace(/\bProducts\b/g, 'Stones')
    .replace(/\bProduct\b/g, 'Stone')
    .replace(/\bvariants\b/g, 'sizes')
    .replace(/\bvariant\b/g, 'size')
    .replace(/\bVariants\b/g, 'Sizes')
    .replace(/\bVariant\b/g, 'Size')
    .replace(/\bcategory\b/g, 'stone type')
    .replace(/\bCategory\b/g, 'Stone type');
}
