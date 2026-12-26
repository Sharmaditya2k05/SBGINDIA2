import { Bold, Eye, Heading2, Italic, Link2, List, ListOrdered, Pencil } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Textarea } from '@/components/ui/Textarea';
import { RichText } from '@/features/product/RichText';
import { canEditSimply, htmlToSimple, simpleToHtml } from './rich-text';

export interface RichTextFieldProps {
  label: string;
  /** The HTML as stored (and as it will be sent). */
  value: string;
  onChange: (html: string) => void;
  onBlur?: () => void;
  error?: string | undefined;
  /** "optional" … shown after the label. */
  optional?: string;
  rows?: number;
}

type Edit = (
  text: string,
  start: number,
  end: number,
) => { text: string; start: number; end: number };

/** Wrap the selection in a marker pair (`**`), or insert the pair around a placeholder word. */
const wrap =
  (mark: string, placeholder: string): Edit =>
  (text, start, end) => {
    const chosen = text.slice(start, end) || placeholder;
    const next = `${text.slice(0, start)}${mark}${chosen}${mark}${text.slice(end)}`;
    return { text: next, start: start + mark.length, end: start + mark.length + chosen.length };
  };

/** Put `prefix(i)` at the start of every selected line. */
const prefixLines =
  (prefix: (index: number) => string): Edit =>
  (text, start, end) => {
    const from = text.lastIndexOf('\n', start - 1) + 1;
    const toIndex = text.indexOf('\n', end);
    const to = toIndex === -1 ? text.length : toIndex;
    const lines = text.slice(from, to).split('\n');
    const changed = lines.map((line, index) => `${prefix(index)}${line}`).join('\n');
    return {
      text: `${text.slice(0, from)}${changed}${text.slice(to)}`,
      start: from,
      end: from + changed.length,
    };
  };

const link: Edit = (text, start, end) => {
  const label = text.slice(start, end) || 'link text';
  const inserted = `[${label}](https://)`;
  const urlStart = start + label.length + 3;
  return {
    text: `${text.slice(0, start)}${inserted}${text.slice(end)}`,
    start: urlStart,
    end: urlStart + 'https://'.length,
  };
};

const TOOLS: readonly { label: string; icon: typeof Bold; edit: Edit }[] = [
  { label: 'Bold', icon: Bold, edit: wrap('**', 'bold text') },
  { label: 'Italic', icon: Italic, edit: wrap('*', 'italic text') },
  { label: 'Heading', icon: Heading2, edit: prefixLines(() => '## ') },
  { label: 'Bulleted list', icon: List, edit: prefixLines(() => '- ') },
  {
    label: 'Numbered list',
    icon: ListOrdered,
    edit: prefixLines((index) => `${String(index + 1)}. `),
  },
  { label: 'Link', icon: Link2, edit: link },
];

/**
 * Long text with light formatting, for people who do not write HTML: a plain box with a small
 * toolbar (bold, italic, heading, lists, link), a preview of what visitors will see, and the
 * conventions spelled out under it. The stored value is sanitised HTML; text the plain view could
 * not hold without changing it (see `canEditSimply`) is edited as HTML instead, with a note.
 */
export function RichTextField({
  label,
  value,
  onChange,
  onBlur,
  error,
  optional,
  rows = 7,
}: RichTextFieldProps) {
  const helpId = useId();
  const area = useRef<HTMLTextAreaElement | null>(null);
  const [simple, setSimple] = useState(() => canEditSimply(value));
  const [draft, setDraft] = useState(() => (canEditSimply(value) ? htmlToSimple(value) : value));
  // the HTML last given to / received from the form: anything else is a change from outside
  const [known, setKnown] = useState(value);
  const [preview, setPreview] = useState(false);

  if (value !== known) {
    const fits = canEditSimply(value);
    setKnown(value);
    setSimple(fits);
    setDraft(fits ? htmlToSimple(value) : value);
  }

  const edit = (text: string): void => {
    const html = simple ? simpleToHtml(text) : text;
    setDraft(text);
    setKnown(html);
    onChange(html);
  };

  const format = (tool: Edit): void => {
    const element = area.current;
    if (!element) return;
    const result = tool(draft, element.selectionStart, element.selectionEnd);
    edit(result.text);
    window.setTimeout(() => {
      element.focus();
      element.setSelectionRange(result.start, result.end);
    }, 0);
  };

  return (
    <Field label={label} optional={optional} error={error}>
      {(control) => (
        <div className="adm-rte">
          <div className="adm-rte__bar">
            {simple ? (
              <div role="group" aria-label={`Formatting for ${label}`} className="adm-rte__tools">
                {TOOLS.map(({ label: name, icon: Icon, edit: tool }) => (
                  <Button
                    key={name}
                    variant="ghost"
                    size="sm"
                    round
                    aria-label={name}
                    disabled={preview}
                    onClick={() => {
                      format(tool);
                    }}
                  >
                    <Icon size={16} aria-hidden="true" />
                  </Button>
                ))}
              </div>
            ) : (
              <span className="adm-rte__mode">HTML</span>
            )}
            <Button
              variant="ghost"
              size="sm"
              aria-pressed={preview}
              onClick={() => {
                setPreview((on) => !on);
              }}
            >
              {preview ? (
                <Pencil size={16} aria-hidden="true" />
              ) : (
                <Eye size={16} aria-hidden="true" />
              )}
              {preview ? 'Keep editing' : 'Preview'}
            </Button>
          </div>
          {preview ? (
            <div className="adm-rte__preview" aria-label={`Preview of ${label}`} role="region">
              {value.trim() === '' ? (
                <p className="adm-muted">Nothing written yet.</p>
              ) : (
                <RichText html={value} />
              )}
            </div>
          ) : (
            <Textarea
              {...control}
              ref={area}
              rows={rows}
              value={draft}
              spellCheck
              aria-describedby={[control['aria-describedby'], helpId].filter(Boolean).join(' ')}
              onChange={(event) => {
                edit(event.target.value);
              }}
              {...(onBlur ? { onBlur } : {})}
            />
          )}
          <p id={helpId} className="field-group__hint">
            {simple
              ? 'A blank line starts a new paragraph. **bold**, *italic*, [link text](https://…); start a line with - for bullets, 1. for numbers, ## for a heading.'
              : 'This text uses formatting the simple view cannot show, so it is edited as HTML (p, br, strong, em, ul, ol, li, h2, h3, blockquote, a).'}
          </p>
        </div>
      )}
    </Field>
  );
}
