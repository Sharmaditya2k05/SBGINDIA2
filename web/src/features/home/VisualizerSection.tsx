import { ArrowRight } from 'lucide-react';
import type { ReactElement } from 'react';
import counterFillUrl from '@/assets/uses/counter-fill.avif';
import { AppLink } from '@/components/ui/AppLink';
import { buttonClasses } from '@/components/ui/button-classes';
import { Section } from '@/components/ui/Section';
import { useProductPages } from '@/lib/catalog';
import { Reveal } from '@/motion/Reveal';
import { BeforeAfterSlider } from './BeforeAfterSlider';
import { content } from './content';
import { singleImageUrl } from './explore-utils';
import { POOL_FILTERS, POOL_SIZE } from './stone-pool';

/** A taste of the visualizer: a kitchen top, plain on one side of a line you drag and in one of our stones on the other. */
export function VisualizerSection(): ReactElement {
  const copy = content.visualizer;
  const stones = useProductPages(POOL_FILTERS, { limit: POOL_SIZE });
  const stone = stones.data?.pages[0]?.items.find((item) => item.cover);
  const stoneUrl = stone?.cover ? singleImageUrl(stone.cover, 960) : undefined;
  return (
    <Section tone="surface" divider={false} align="center" title={copy.title} lead={copy.lead}>
      <div className="home-viz">
        <BeforeAfterSlider
          stoneUrl={stoneUrl ?? counterFillUrl}
          label={copy.compare.label}
          plainLabel={copy.compare.plain}
          stoneLabel={stoneUrl && stone ? stone.name : copy.compare.stone}
          hint={copy.compare.hint}
          valueText={copy.compare.valueText}
        />
        <Reveal className="section__more">
          <AppLink
            to={
              stone
                ? { pathname: '/visualizer', search: `?product=${stone.slug}` }
                : { pathname: '/visualizer' }
            }
            className={buttonClasses({ variant: 'primary', size: 'lg' })}
          >
            {copy.cta}
            <ArrowRight size={18} aria-hidden="true" />
          </AppLink>
        </Reveal>
      </div>
    </Section>
  );
}
