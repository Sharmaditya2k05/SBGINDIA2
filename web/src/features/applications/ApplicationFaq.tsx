import { Plus } from 'lucide-react';
import { Accordion } from 'radix-ui';
import type { FaqEntry } from '@/content/applications';
import { Rich } from '@/content/Rich';
import './applications.css';

/**
 * The questions as a Radix accordion (one open at a time, all closable): the trigger is a real button
 * inside an `<h3>`, ↑/↓/Home/End move between questions, Enter/Space toggle. The answer fades and rises
 * 4 px as it opens — no height animation, so nothing ever animates layout.
 */
export function ApplicationFaq({ items }: { items: readonly FaqEntry[] }) {
  return (
    <Accordion.Root type="single" collapsible className="apps-faq">
      {items.map((item, index) => (
        <Accordion.Item key={item.q} value={`faq-${String(index)}`} className="apps-faq__item">
          <Accordion.Header className="apps-faq__header">
            <Accordion.Trigger className="apps-faq__trigger">
              <span>{item.q}</span>
              <Plus size={20} aria-hidden="true" className="apps-faq__icon" />
            </Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Content className="apps-faq__content">
            <p>
              <Rich text={item.a} />
            </p>
          </Accordion.Content>
        </Accordion.Item>
      ))}
    </Accordion.Root>
  );
}
