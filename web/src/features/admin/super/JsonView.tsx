import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { toastError } from '@/lib/toast';
import './super.css';

/** JSON for people: two-space indented, `undefined` as nothing. Always text — never markup. */
function jsonText(value: unknown): string {
  return JSON.stringify(value, null, 2) ?? '';
}

export interface JsonViewProps {
  value: unknown;
  /** Names the scrollable block for assistive technology. */
  label: string;
}

/**
 * A formatted, scrollable, copyable block of JSON. The value is rendered as plain text (React escapes
 * it), so nothing in a recorded value can ever become markup; the block is keyboard-focusable so it
 * can be scrolled without a mouse.
 */
export function JsonView({ value, label }: JsonViewProps) {
  const text = jsonText(value);
  const [copied, setCopied] = useState(false);

  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch {
      toastError('Could not copy', 'Select the text and copy it by hand instead.');
    }
  };

  return (
    <div className="sup-json">
      <div className="sup-json__bar">
        <Button
          variant="glass"
          size="sm"
          onClick={() => {
            void copy();
          }}
        >
          {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
          {copied ? 'Copied' : 'Copy JSON'}
        </Button>
        <span role="status" className="sr-only">
          {copied ? 'Copied to the clipboard' : ''}
        </span>
      </div>
      {/* eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex -- a scrollable block must be keyboard-focusable (axe: scrollable-region-focusable) */}
      <pre className="sup-json__pre" role="region" tabIndex={0} aria-label={label}>
        <code>{text}</code>
      </pre>
    </div>
  );
}
