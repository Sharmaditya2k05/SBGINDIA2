import { ArrowRight } from 'lucide-react';
import type { ReactElement } from 'react';
import { SitePicture } from '@/components/media/SitePicture';
import { AppLink } from '@/components/ui/AppLink';
import { APPLICATION_SLUGS, type ApplicationSlug, USES } from '@/content/uses';
import { StackReveal } from '@/motion/Reveal';
import { USE_PICTURES } from './images';
import './use-cards.css';

export interface UseCardsProps {
  /** Which places, in this order. Default: all five (two large, three smaller). */
  slugs?: readonly ApplicationSlug[];
}

/**
 * The places granite is used, as picture cards: the words sit on the picture (over a shade that keeps them readable on
 * any photograph) and the whole card opens the guide. Used on the home page, the hub and under each guide.
 */
export function UseCards({ slugs = APPLICATION_SLUGS }: UseCardsProps): ReactElement {
  return (
    <StackReveal as="ul" className="use-cards">
      {slugs.map((slug) => (
        <li key={slug} className="use-card on-dark">
          <SitePicture
            slot={`use.${slug}`}
            src={USE_PICTURES[slug]}
            width={1200}
            height={900}
            alt=""
            sizes="(min-width: 1280px) 620px, (min-width: 640px) 50vw, 100vw"
            className="use-card__img"
          />
          <div className="use-card__words">
            <h3 className="use-card__title">
              <AppLink to={`/where-to-use/${slug}`} className="use-card__link">
                {USES[slug].title}
              </AppLink>
            </h3>
            <p className="use-card__line">{USES[slug].summary}</p>
          </div>
          <span className="use-card__go" aria-hidden="true">
            <ArrowRight size={20} />
          </span>
        </li>
      ))}
    </StackReveal>
  );
}
