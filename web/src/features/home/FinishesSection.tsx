import type { ReactElement } from 'react';
import { Section } from '@/components/ui/Section';
import { StackReveal } from '@/motion/Reveal';
import { content } from './content';

/** The five finishes, each beside a drawing (CSS) of how its surface catches the light. Dark in both themes. */
export function FinishesSection(): ReactElement {
  const copy = content.finishes;
  return (
    <Section
      className="home-finishes on-dark"
      divider={false}
      align="center"
      title={copy.title}
      lead={copy.lead}
    >
      <StackReveal as="ul" className="home-finishes__grid">
        {copy.items.map((item) => (
          <li key={item.name} className="home-finish" data-surface={item.name.toLowerCase()}>
            <span className="home-finish__swatch" aria-hidden="true" />
            <h3 className="home-finish__name">{item.name}</h3>
            <p className="home-finish__text">{item.text}</p>
          </li>
        ))}
      </StackReveal>
    </Section>
  );
}
