import type { ReactElement } from 'react';
import { Section } from '@/components/ui/Section';
import { UseCards } from '@/features/applications/UseCards';
import { content } from './content';

/** The five places granite is used, as pictures; each opens its guide. */
export function UsesSection(): ReactElement {
  return (
    <Section tone="bg" align="center" title={content.uses.title} lead={content.uses.lead}>
      <UseCards />
    </Section>
  );
}
