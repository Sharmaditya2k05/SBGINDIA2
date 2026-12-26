import { useMemo } from 'react';
import { sanitizeRichText } from './sanitize';

export interface RichTextProps {
  html: string;
  className?: string;
}

/** Long-form product copy from the admin's editor, sanitised, typeset with the page's body style. */
export function RichText({ html, className }: RichTextProps) {
  const safe = useMemo(() => sanitizeRichText(html), [html]);
  return (
    <div
      className={`rich-text t-body ${className ?? ''}`.trim()}
      // sanitised above: server-side by the API, client-side by DOMPurify
      dangerouslySetInnerHTML={{ __html: safe }}
    />
  );
}
