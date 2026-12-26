import type { ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { SwitchField } from '@/components/ui/Switch';
import { InboxSearch } from './InboxSearch';
import './inbox.css';

export interface InboxToolbarProps {
  /** What the search box is called ("Search enquiries"). */
  searchLabel: string;
  searchPlaceholder: string;
  search: string;
  onSearch: (value: string) => void;
  /** The status chips. */
  chips: ReactNode;
  /** "Show only the ones nobody has opened yet". */
  unreadOnly: boolean;
  onUnreadOnly: (on: boolean) => void;
  /** Anything at all narrows the list (search, chips and unread included). */
  filtered: boolean;
  onClear: () => void;
}

/**
 * Everything that narrows the list, and nothing more (D-349): a search box, the status chips and one
 * switch, "Only unread". The list is always newest first.
 */
export function InboxToolbar({
  searchLabel,
  searchPlaceholder,
  search,
  onSearch,
  chips,
  unreadOnly,
  onUnreadOnly,
  filtered,
  onClear,
}: InboxToolbarProps) {
  return (
    <div className="ibx-toolbar">
      <div className="ibx-toolbar__row">
        <InboxSearch
          value={search}
          onCommit={onSearch}
          label={searchLabel}
          placeholder={searchPlaceholder}
        />
        <SwitchField
          className="ibx-toolbar__unread"
          label="Only unread"
          checked={unreadOnly}
          onCheckedChange={onUnreadOnly}
        />
      </div>

      {chips}

      {filtered ? (
        <div className="ibx-toolbar__inline">
          <Button variant="ghost" size="sm" onClick={onClear}>
            Clear search and filters
          </Button>
        </div>
      ) : null}
    </div>
  );
}
