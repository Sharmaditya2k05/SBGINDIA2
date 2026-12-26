import { CircleCheck, CircleX } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { List } from '@/components/ui/List';
import { plainWords } from '@/lib/admin/plain-words';
import type { ReadinessItem } from './readiness';
import { SECTION_LABELS } from './section';
import type { SectionId } from './section';

export interface ReadinessChecklistProps {
  items: readonly ReadinessItem[];
  onFix: (tab: SectionId) => void;
}

/**
 * What a product needs before it can go live: each requirement ticked or crossed — in words as well
 * as colour — with what is missing in the API's own sentences and a button to the tab that fixes it.
 */
export function ReadinessChecklist({ items, onFix }: ReadinessChecklistProps) {
  return (
    <List className="adm-checklist">
      {items.map((item) => (
        <li key={item.id} className="adm-checklist__item" data-ok={item.ok || undefined}>
          {item.ok ? (
            <CircleCheck className="adm-checklist__icon" size={20} aria-hidden="true" />
          ) : (
            <CircleX className="adm-checklist__icon" size={20} aria-hidden="true" />
          )}
          <div className="adm-checklist__body">
            <p className="adm-checklist__label">
              {item.label}
              <span className="sr-only">{item.ok ? ' — done' : ' — needs attention'}</span>
            </p>
            {item.messages.map((message) => (
              <p key={message} className="adm-checklist__message">
                {plainWords(message)}
              </p>
            ))}
          </div>
          {item.ok ? null : (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                onFix(item.tab);
              }}
            >
              Fix in {SECTION_LABELS[item.tab]}
              <span className="sr-only"> — {item.label}</span>
            </Button>
          )}
        </li>
      ))}
    </List>
  );
}
