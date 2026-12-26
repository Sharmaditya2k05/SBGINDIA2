/**
 * "Simple text" ⇄ the product HTML the API stores.
 *
 * The API keeps descriptions as sanitised HTML with a tiny vocabulary (p, br, strong, em, ul, ol, li,
 * h2, h3, blockquote, a). People should not type HTML, so the editor offers a plain-text view with
 * four conventions: a blank line starts a new paragraph, `**bold**`, `*italic*`, `[words](https://…)`
 * for a link, and `- ` / `1. ` / `## ` / `> ` at the start of a line for lists, headings and quotes.
 * A backslash makes the next character literal (`\*`).
 *
 * `canEditSimply` is the safety net: text that would not survive the round trip unchanged (nested
 * lists, a link with odd characters, …) is edited as raw HTML instead, so opening and saving a
 * product can never silently rewrite its copy.
 */

const ESCAPABLE = /[\\*[\]()\-#>.!_`+]/;
const SAFE_LINK = /^(?:https:\/\/|mailto:|tel:)/i;
const BLOCKS = new Set(['p', 'h2', 'h3', 'ul', 'ol', 'blockquote']);
const KEEP = new Set(['p', 'br', 'strong', 'em', 'ul', 'ol', 'li', 'h2', 'h3', 'blockquote', 'a']);

const parse = (html: string): HTMLElement =>
  new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html').body;

const escapeHtml = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ── HTML → simple text ────────────────────────────────────────────────────────────────────────

const escapeSimple = (text: string): string => text.replace(/([\\*[\]])/g, '\\$1');

function wrapMarks(inner: string, mark: string): string {
  if (inner.trim() === '') return inner;
  const lead = /^\s*/.exec(inner)?.[0] ?? '';
  const tail = /\s*$/.exec(inner)?.[0] ?? '';
  return `${lead}${mark}${inner.trim()}${mark}${tail}`;
}

function inlineToSimple(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return escapeSimple((node.textContent ?? '').replace(/\s+/g, ' '));
  }
  if (!(node instanceof HTMLElement)) return '';
  const inner = Array.from(node.childNodes).map(inlineToSimple).join('');
  switch (node.tagName.toLowerCase()) {
    case 'strong':
    case 'b':
      return wrapMarks(inner, '**');
    case 'em':
    case 'i':
      return wrapMarks(inner, '*');
    case 'a': {
      const href = node.getAttribute('href');
      return href ? `[${inner}](${href})` : inner;
    }
    case 'br':
      return '\n';
    default:
      return inner;
  }
}

/** A paragraph line that starts like a list/heading/quote must not become one when read back. */
const guardLineStart = (line: string): string =>
  line.replace(/^(\s*)([-*#>])/, '$1\\$2').replace(/^(\s*\d+)([.)])/, '$1\\$2');

function blockToSimple(element: HTMLElement): string {
  const tag = element.tagName.toLowerCase();
  const inline = (): string => Array.from(element.childNodes).map(inlineToSimple).join('').trim();
  switch (tag) {
    case 'h2':
      return `## ${inline()}`;
    case 'h3':
      return `### ${inline()}`;
    case 'ul':
    case 'ol':
      return Array.from(element.children)
        .filter((child) => child.tagName.toLowerCase() === 'li')
        .map((item, index) => {
          const text = Array.from(item.childNodes).map(inlineToSimple).join('').trim();
          return `${tag === 'ul' ? '-' : `${String(index + 1)}.`} ${text.replace(/\n/g, ' ')}`;
        })
        .join('\n');
    case 'blockquote':
      return inline()
        .split('\n')
        .map((line) => `> ${line}`)
        .join('\n');
    default:
      return inline().split('\n').map(guardLineStart).join('\n');
  }
}

export function htmlToSimple(html: string): string {
  if (html.trim() === '') return '';
  const out: string[] = [];
  let loose = '';
  const flush = (): void => {
    const text = loose.trim();
    if (text !== '') out.push(text.split('\n').map(guardLineStart).join('\n'));
    loose = '';
  };
  for (const node of Array.from(parse(html).childNodes)) {
    if (node instanceof HTMLElement && BLOCKS.has(node.tagName.toLowerCase())) {
      flush();
      out.push(blockToSimple(node));
    } else {
      loose += inlineToSimple(node);
    }
  }
  flush();
  return out.filter((block) => block !== '').join('\n\n');
}

// ── Simple text → HTML ────────────────────────────────────────────────────────────────────────

/** Index of the next `token` that is not preceded by a backslash. */
function indexOfUnescaped(text: string, token: string, from: number): number {
  for (let index = from; index < text.length; index += 1) {
    if (text[index] === '\\') {
      index += 1;
      continue;
    }
    if (text.startsWith(token, index)) return index;
  }
  return -1;
}

function inlineToHtml(text: string): string {
  let out = '';
  let index = 0;
  while (index < text.length) {
    const char = text[index] ?? '';
    if (char === '\\' && index + 1 < text.length && ESCAPABLE.test(text[index + 1] ?? '')) {
      out += escapeHtml(text[index + 1] ?? '');
      index += 2;
      continue;
    }
    if (text.startsWith('**', index)) {
      const end = indexOfUnescaped(text, '**', index + 2);
      const inner = end > index + 2 ? text.slice(index + 2, end) : '';
      if (inner !== '' && inner.trim() === inner) {
        out += `<strong>${inlineToHtml(inner)}</strong>`;
        index = end + 2;
        continue;
      }
    } else if (char === '*') {
      const end = indexOfUnescaped(text, '*', index + 1);
      const inner = end > index + 1 ? text.slice(index + 1, end) : '';
      if (inner !== '' && inner.trim() === inner && !inner.includes('**')) {
        out += `<em>${inlineToHtml(inner)}</em>`;
        index = end + 1;
        continue;
      }
    } else if (char === '[') {
      const close = indexOfUnescaped(text, '](', index + 1);
      const end = close > -1 ? text.indexOf(')', close + 2) : -1;
      if (close > -1 && end > -1) {
        const label = text.slice(index + 1, close);
        const href = text.slice(close + 2, end).trim();
        out += SAFE_LINK.test(href)
          ? `<a href="${escapeHtml(href)}">${inlineToHtml(label)}</a>`
          : inlineToHtml(label);
        index = end + 1;
        continue;
      }
    }
    out += escapeHtml(char);
    index += 1;
  }
  return out;
}

type Block = { kind: 'p' | 'ul' | 'ol' | 'quote'; lines: string[] };

function renderBlock(block: Block): string {
  const inline = block.lines.map(inlineToHtml);
  switch (block.kind) {
    case 'ul':
      return `<ul>${inline.map((line) => `<li>${line}</li>`).join('')}</ul>`;
    case 'ol':
      return `<ol>${inline.map((line) => `<li>${line}</li>`).join('')}</ol>`;
    case 'quote':
      return `<blockquote>${inline.join('<br>')}</blockquote>`;
    default:
      return `<p>${inline.join('<br>')}</p>`;
  }
}

export function simpleToHtml(text: string): string {
  const html: string[] = [];
  let block: Block | null = null;
  const close = (): void => {
    if (block) html.push(renderBlock(block));
    block = null;
  };
  const add = (kind: Block['kind'], line: string): void => {
    if (block?.kind !== kind) {
      close();
      block = { kind, lines: [] };
    }
    block.lines.push(line);
  };

  for (const raw of text.replace(/\r\n?/g, '\n').split('\n')) {
    const line = raw.trimEnd();
    if (line.trim() === '') {
      close();
      continue;
    }
    const heading = /^(#{2,3})\s+(.+)$/.exec(line);
    const bullet = /^\s*[-*]\s+(.+)$/.exec(line);
    const numbered = /^\s*\d+[.)]\s+(.+)$/.exec(line);
    const quote = /^>\s?(.*)$/.exec(line);
    if (heading) {
      close();
      const level = heading[1]?.length ?? 2;
      html.push(
        `<h${String(level)}>${inlineToHtml((heading[2] ?? '').trim())}</h${String(level)}>`,
      );
    } else if (bullet) add('ul', bullet[1] ?? '');
    else if (numbered) add('ol', numbered[1] ?? '');
    else if (quote) add('quote', quote[1] ?? '');
    else add('p', line.trim());
  }
  close();
  return html.join('');
}

// ── The safety net ────────────────────────────────────────────────────────────────────────────

function serialize(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return escapeHtml((node.textContent ?? '').replace(/\s+/g, ' '));
  }
  if (!(node instanceof HTMLElement)) return '';
  const inner = Array.from(node.childNodes).map(serialize).join('');
  const raw = node.tagName.toLowerCase();
  const tag = raw === 'b' ? 'strong' : raw === 'i' ? 'em' : raw;
  if (!KEEP.has(tag)) return inner;
  if (tag === 'br') return '<br>';
  if (tag === 'a') {
    const href = node.getAttribute('href');
    return href ? `<a href="${escapeHtml(href)}">${inner}</a>` : inner;
  }
  return `<${tag}>${inner}</${tag}>`;
}

/** The HTML with whitespace, attributes and `<b>`/`<i>` spellings smoothed out — only for comparing. */
export function normalizeHtml(html: string): string {
  return serialize(parse(html))
    .replace(/>\s+</g, '><')
    .replace(/<(p|li|h2|h3|blockquote)>\s+/g, '<$1>')
    .replace(/\s+<\/(p|li|h2|h3|blockquote)>/g, '</$1>')
    .trim();
}

/** Can this HTML be shown as simple text and written back unchanged? */
export function canEditSimply(html: string): boolean {
  if (html.trim() === '') return true;
  return normalizeHtml(simpleToHtml(htmlToSimple(html))) === normalizeHtml(html);
}
