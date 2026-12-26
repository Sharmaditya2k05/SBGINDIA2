import DOMPurify from 'dompurify';

/** The tags rich product copy may use — everything else, and every attribute but `href`/`target`/`rel`, is dropped. */
const ALLOWED_TAGS = [
  'p',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'u',
  'ul',
  'ol',
  'li',
  'h3',
  'h4',
  'a',
  'blockquote',
];
const ALLOWED_ATTR = ['href', 'target', 'rel'];

// Links that open a new tab must not hand the new page a handle back to this one.
if (typeof window !== 'undefined') {
  DOMPurify.removeHook('afterSanitizeAttributes'); // (module re-evaluation under HMR)
  DOMPurify.addHook('afterSanitizeAttributes', (node) => {
    if (node instanceof HTMLAnchorElement) {
      if (node.getAttribute('target') === '_blank') node.setAttribute('rel', 'noopener noreferrer');
      else node.removeAttribute('target');
    }
  });
}

/**
 * Sanitise admin-written HTML for display. On the server (pre-render) there is no DOM to sanitise
 * with: the API already stores sanitised HTML, and the browser sanitises it again before it ever
 * reaches the page (defence in depth).
 */
export function sanitizeRichText(html: string): string {
  if (typeof window === 'undefined') return html;
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    ALLOW_DATA_ATTR: false,
    ADD_ATTR: ['target'],
  });
}
