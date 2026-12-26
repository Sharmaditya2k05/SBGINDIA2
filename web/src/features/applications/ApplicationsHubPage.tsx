import { HERO_ART } from '@/assets/heroes';
import { CtaBand } from '@/components/layout/CtaBand';
import { PageHero } from '@/components/layout/PageHero';
import { HeroArt } from '@/components/media/HeroArt';
import { AppLink } from '@/components/ui/AppLink';
import { buttonClasses } from '@/components/ui/button-classes';
import { Section } from '@/components/ui/Section';
import { breadcrumbJsonLd } from '@/content/jsonld';
import { useT } from '@/lib/i18n';
import { Seo } from '@/lib/seo';
import { StackReveal } from '@/motion/Reveal';
import { content } from './content';
import './applications.css';
import { UseCards } from './UseCards';

/** `/where-to-use` — the five places granite is used, then six short tips for choosing and checking a slab. */
export function ApplicationsHubPage() {
  const t = useT();
  const copy = content.hub;

  return (
    <div className="apps-page">
      <Seo
        title={copy.seoTitle}
        description={copy.seoDescription}
        path="/where-to-use"
        jsonLd={[
          breadcrumbJsonLd([
            { name: t('nav.home'), path: '/' },
            { name: copy.title, path: '/where-to-use' },
          ]),
        ]}
      />
      <PageHero
        title={copy.title}
        lead={copy.lead}
        breadcrumbs={[{ label: t('nav.home'), to: '/' }, { label: copy.title }]}
        className="film-hero on-dark"
        media={<HeroArt slot="hero.uses" art={HERO_ART.uses} focusY={50} />}
        actions={
          <AppLink to="/shop" className={buttonClasses({ variant: 'primary', size: 'lg' })}>
            {copy.browseShop}
          </AppLink>
        }
      />

      <Section tone="bg" divider={false} title={copy.cardsTitle}>
        <UseCards />
      </Section>

      <Section tone="surface" divider={false} title={copy.tipsTitle} lead={copy.tipsLead}>
        <StackReveal as="ul" className="apps-tips">
          {copy.tips.map((tip) => (
            <li key={tip.title} className="tile apps-tip-tile">
              <h3 className="apps-tip-tile__title">{tip.title}</h3>
              <p className="apps-tip-tile__body">{tip.body}</p>
            </li>
          ))}
        </StackReveal>
      </Section>

      <CtaBand title={copy.ctaTitle} body={copy.ctaBody} />
    </div>
  );
}
