import { lazy, Suspense, useState } from 'react';
import { useHydrated } from '@/lib/hooks/useHydrated';
import type { RichTextProps } from './RichText';

// DOMPurify (about 11 kB gzip) lives in this chunk and is fetched only when copy has to be sanitised in the
// browser — see `ProductRichText`.
const SanitizedRichText = lazy(() =>
  import('./RichText').then((module) => ({ default: module.RichText })),
);

/**
 * The long-form copy of the product page.
 *
 * The page is pre-rendered: the copy is already in the markup the browser received, written there at build time
 * from HTML the API stores sanitised. Hydrating that markup renders the very same string again, so there is
 * nothing new to sanitise and DOMPurify is not needed for it — the first paint and the first interaction do not
 * wait for it. Anything else (a page rendered in the browser, a product navigated to, copy that changed since the
 * page was built) goes through `RichText`, which sanitises with DOMPurify before the HTML reaches the page: the
 * chunk is fetched then, and until it arrives the copy is simply not shown.
 */
export function ProductRichText({ html, className }: RichTextProps) {
  const live = useHydrated();
  // the string this component adopted from the pre-rendered page: `null` when it was rendered in the browser
  const [adopted] = useState<string | null>(() => (live ? null : html));

  if (adopted === html) {
    return (
      <div
        className={`rich-text t-body ${className ?? ''}`.trim()}
        // the pre-rendered page's own copy (see above)
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }
  return (
    <Suspense fallback={null}>
      <SanitizedRichText html={html} {...(className === undefined ? {} : { className })} />
    </Suspense>
  );
}
