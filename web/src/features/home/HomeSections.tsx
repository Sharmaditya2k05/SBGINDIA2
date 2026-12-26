import type { ReactElement } from 'react';
import { CtaBand } from '@/components/layout/CtaBand';
import { ColourFamiliesSection } from './ColourFamiliesSection';
import { content } from './content';
import './deferred.css';
import { FinishesSection } from './FinishesSection';
import './home.css';
import { HomeVideo } from './HomeVideo';
import { useDeferredSection } from './useDeferredSection';
import { UsesSection } from './UsesSection';
import { VisualizerSection } from './VisualizerSection';

/**
 * The home page under the hero (D-396): six bands, one idea each.
 *
 *   pick a colour · where to use it · the finishes (dark) · the visualizer · the firm's video (only when an admin has set one, D-333) · ask for a price
 *
 * This module is the home route's lazy chunk; `Hero` stays in the route module itself because it is the LCP. The route
 * fetches and hydrates it late (`lib/hydration-gate.ts`): the sections are in the pre-rendered HTML, so nothing is
 * missing in the meantime.
 */
export default function HomeSections(): ReactElement {
  useDeferredSection();
  return (
    <>
      <ColourFamiliesSection tone="surface" />
      <UsesSection />
      <FinishesSection />
      <VisualizerSection />
      <HomeVideo tone="bg" />
      <CtaBand title={content.cta.title} body={content.cta.lead} />
    </>
  );
}
