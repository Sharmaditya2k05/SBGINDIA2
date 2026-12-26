import { useMemo } from 'react';
import { CtaBand } from '@/components/layout/CtaBand';
import { PageHero } from '@/components/layout/PageHero';
import { HeroArt } from '@/components/media/HeroArt';
import { AppLink } from '@/components/ui/AppLink';
import { buttonClasses } from '@/components/ui/button-classes';
import { Section } from '@/components/ui/Section';
import { APPLICATIONS } from '@/content/applications';
import type { ApplicationSlug } from '@/content/applications';
import { FadeIn } from '@/content/FadeIn';
import { breadcrumbJsonLd, faqJsonLd } from '@/content/jsonld';
import { useT } from '@/lib/i18n';
import { Seo } from '@/lib/seo';
import { ApplicationFaq } from './ApplicationFaq';
import { ApplicationProducts } from './ApplicationProducts';
import { content } from './content';
import { GuideSections } from './GuideSections';
import { USE_PICTURES } from './images';
import { relatedApplications } from './related';
import './applications.css';
import { UseCards } from './UseCards';

/**
 * `/where-to-use/:slug` — one place: its picture, four facts, the guide in five tiles, the real stones that suit it, the
 * questions people ask (with `FAQPage` structured data) and other places. Everything it says is general expertise.
 */
export function ApplicationPage({ slug }: { slug: ApplicationSlug }) {
  const t = useT();
  const ui = content.detail;
  const copy = APPLICATIONS[slug];
  const path = `/where-to-use/${slug}`;

  const related = useMemo(() => relatedApplications(slug), [slug]);

  return (
    <>
      <Seo
        title={copy.title}
        description={copy.seoDescription}
        path={path}
        jsonLd={[
          breadcrumbJsonLd([
            { name: t('nav.home'), path: '/' },
            { name: t('nav.applications'), path: '/where-to-use' },
            { name: copy.name, path },
          ]),
          faqJsonLd(copy.faq.map((item) => ({ question: item.q, answer: item.a }))),
        ]}
      />

      <PageHero
        title={copy.title}
        lead={copy.punch}
        breadcrumbs={[
          { label: t('nav.home'), to: '/' },
          { label: t('nav.applications'), to: '/where-to-use' },
          { label: copy.name },
        ]}
        actions={
          <>
            <AppLink
              to={`/shop?application=${slug}`}
              className={buttonClasses({ variant: 'primary', size: 'lg' })}
            >
              {ui.shopStones}
            </AppLink>
            <AppLink
              to="/contact-us?topic=quote#enquiry"
              className={buttonClasses({ variant: 'glass', size: 'lg' })}
            >
              {t('cta.enquiry')}
            </AppLink>
          </>
        }
        className="film-hero on-dark"
        media={<HeroArt slot={`use.${slug}`} art={USE_PICTURES[slug]} focusY={60} />}
      />

      <Section tone="bg" divider={false} title={ui.glanceTitle} lead={copy.lead}>
        <FadeIn>
          <dl className="apps-glance">
            {copy.glance.map((item) => (
              <div key={item.label} className="tile apps-glance__item">
                <dt>{item.label}</dt>
                <dd>{item.value}</dd>
              </div>
            ))}
          </dl>
        </FadeIn>
      </Section>

      <Section tone="surface" divider={false} aria-label={copy.title}>
        <GuideSections sections={copy.sections} tipLabel={ui.tip} disclaimer={ui.disclaimer} />
      </Section>

      <Section
        className="retail"
        tone="bg"
        divider={false}
        title={ui.productsTitle}
        lead={ui.productsLead}
      >
        <ApplicationProducts
          slug={slug}
          emptyText={ui.productsEmpty}
          browseLabel={ui.browseShop}
          viewAllLabel={ui.viewAll}
        />
      </Section>

      <Section tone="surface" divider={false} title={ui.faqTitle}>
        <ApplicationFaq items={copy.faq} />
      </Section>

      <Section tone="bg" divider={false} title={ui.relatedTitle}>
        <UseCards slugs={related} />
      </Section>

      <CtaBand title={ui.ctaTitle} body={ui.ctaBody} />
    </>
  );
}
