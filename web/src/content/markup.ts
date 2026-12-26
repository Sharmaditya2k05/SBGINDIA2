/**
 * A tiny inline markup for page copy, so long texts (legal pages, guides) stay plain strings that a
 * translator or the owner can edit without touching JSX:
 *
 *   {{TOKEN}}        a fact only the owner can supply → rendered as a visibly marked <Placeholder>
 *   **bold**         <strong>
 *   `sbg.wishlist`   <code>
 *   [label](/path)   internal link (router) · [label](mailto:…) · [label](https://…) external
 *
 * Nothing here ever produces HTML strings — `<Rich>` builds React elements from the parts, so copy can
 * never inject markup.
 */
export type RichPart =
  | { kind: 'text'; text: string }
  | { kind: 'token'; token: string }
  | { kind: 'strong'; text: string }
  | { kind: 'code'; text: string }
  | { kind: 'link'; text: string; href: string };

const PATTERN = /\{\{([A-Z0-9_]+)\}\}|\*\*([^*]+)\*\*|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)/g;

export function parseRich(input: string): RichPart[] {
  const parts: RichPart[] = [];
  let last = 0;
  for (const match of input.matchAll(PATTERN)) {
    const start = match.index;
    if (start > last) parts.push({ kind: 'text', text: input.slice(last, start) });
    const [, token, strong, code, linkText, href] = match;
    if (token) parts.push({ kind: 'token', token });
    else if (strong) parts.push({ kind: 'strong', text: strong });
    else if (code) parts.push({ kind: 'code', text: code });
    else if (linkText && href) parts.push({ kind: 'link', text: linkText, href });
    last = start + match[0].length;
  }
  if (last < input.length) parts.push({ kind: 'text', text: input.slice(last) });
  return parts;
}

/** Every `{{TOKEN}}` that appears in a string (for tests and the content audit). */
export function richTokens(input: string): string[] {
  return parseRich(input).flatMap((part) => (part.kind === 'token' ? [part.token] : []));
}

/** The same text with the markup removed (meta descriptions, JSON-LD, `aria-label`s). */
export function richToPlain(input: string): string {
  return parseRich(input)
    .map((part) => {
      switch (part.kind) {
        case 'token':
          return `{{${part.token}}}`;
        case 'link':
        case 'text':
        case 'strong':
        case 'code':
          return part.text;
      }
    })
    .join('');
}
