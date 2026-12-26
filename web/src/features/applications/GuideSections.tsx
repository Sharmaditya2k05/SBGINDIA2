import { Lightbulb } from 'lucide-react';
import { List } from '@/components/ui/List';
import type { GuideSection } from '@/content/applications';
import { Rich } from '@/content/Rich';
import './applications.css';

export interface GuideSectionsProps {
  sections: readonly GuideSection[];
  /** "Tip" */
  tipLabel: string;
  /** The "general guidance" footnote under the last section. */
  disclaimer: string;
}

/**
 * The guide: five tiles (why · finishes and thickness · details · care · mistakes), each an `<h2>` with prose, a
 * bulleted list of specifics and an optional tip. The ids are the same on every guide, so links to a part keep working.
 */
export function GuideSections({ sections, tipLabel, disclaimer }: GuideSectionsProps) {
  return (
    <div className="apps-guide">
      {sections.map((section) => (
        <section
          key={section.id}
          id={section.id}
          aria-labelledby={`${section.id}-title`}
          className="tile apps-section"
        >
          <h2 id={`${section.id}-title`} className="apps-section__title">
            {section.title}
          </h2>
          {section.paragraphs.map((paragraph) => (
            <p key={paragraph.slice(0, 40)} className="apps-section__text">
              <Rich text={paragraph} />
            </p>
          ))}
          {section.points && section.points.length > 0 ? (
            <List className="apps-list">
              {section.points.map((point) => (
                <li key={point.slice(0, 40)}>
                  <Rich text={point} />
                </li>
              ))}
            </List>
          ) : null}
          {section.tip ? (
            <div role="note" className="apps-tip">
              <Lightbulb size={20} aria-hidden="true" className="apps-tip__icon" />
              <p>
                <strong>{tipLabel}.</strong> <Rich text={section.tip} />
              </p>
            </div>
          ) : null}
        </section>
      ))}
      <p className="apps-guide__disclaimer">{disclaimer}</p>
    </div>
  );
}
