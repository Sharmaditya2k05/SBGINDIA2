import { Search, X } from 'lucide-react';
import { useId, useState } from 'react';
import { LIMITS } from '@sbg/shared/constants';
import { useCommitAfterPause } from '@/lib/hooks/useCommitAfterPause';
import './admin-common.css';

export interface ProductSearchProps {
  /** The committed search text (from the URL). */
  value: string;
  onCommit: (value: string) => void;
  /** Accessible name of the box (it has no visible label). */
  label?: string;
  placeholder?: string;
}

/**
 * The search box above the list. Typing updates the URL after a short pause (so the results follow
 * without a Search button, and the back button is not flooded); a change made elsewhere — Clear
 * filters, the back button — flows back into the box unless the person is typing in it right now.
 */
export function ProductSearch({
  value,
  onCommit,
  label = 'Search products',
  placeholder = 'Type a stone name or item code',
}: ProductSearchProps) {
  const id = useId();
  const [text, setText] = useState(value);
  const [seen, setSeen] = useState(value);
  const [focused, setFocused] = useState(false);

  // "Adjust state when a prop changes" — but never overwrite what is being typed.
  if (value !== seen) {
    setSeen(value);
    if (!focused) setText(value);
  }

  useCommitAfterPause(text, value, onCommit, 350);

  return (
    <div className="adm-search" role="search">
      <label className="sr-only" htmlFor={id}>
        {label}
      </label>
      <Search className="adm-search__icon" size={18} aria-hidden="true" />
      <input
        id={id}
        className="field adm-search__input"
        type="search"
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="search"
        maxLength={LIMITS.search.max}
        placeholder={placeholder}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
        }}
        onFocus={() => {
          setFocused(true);
        }}
        onBlur={() => {
          setFocused(false);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            onCommit(text.trim());
          }
        }}
      />
      {text !== '' ? (
        <button
          type="button"
          className="adm-search__clear"
          aria-label="Clear the search"
          onClick={() => {
            setText('');
            onCommit('');
          }}
        >
          <X size={16} aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}
