import { Container } from '@/components/ui/Container';
import { breadcrumbJsonLd } from '@/content/jsonld';
import { useT } from '@/lib/i18n';
import { useConsent } from '@/lib/consent/store';
import { Seo } from '@/lib/seo';
import { DisclaimerText } from './DisclaimerText';
import './disclaimer.css';

const TITLE = 'Legal Disclaimer';
const PATH = '/legal-disclaimer';

/**
 * `/legal-disclaimer` — the owner's Legal Disclaimer, word for word (`disclaimer.ts`), the one document that replaced the
 * privacy policy, the terms of use and the cookie page (D-372). Nothing is added to the text; below it there is one button
 * with which a visitor can answer the acceptance box again (to change the cookie choice).
 */
export function DisclaimerPage() {
  const t = useT();
  const { reset } = useConsent();

  return (
    <>
      <Seo
        title={TITLE}
        description="The Legal Disclaimer of M/s Shree Balaji Granites: website information, natural stone variations, prices, liability, intellectual property and contact details."
        path={PATH}
        jsonLd={[
          breadcrumbJsonLd([
            { name: t('nav.home'), path: '/' },
            { name: TITLE, path: PATH },
          ]),
        ]}
      />
      <section className="disclaimer-band" aria-label={TITLE}>
        <Container>
          <article className="disclaimer-page">
            <DisclaimerText />
            <div className="disclaimer-page__again">
              <button type="button" className="disclaimer-page__again-button" onClick={reset}>
                {t('disclaimer.changeChoice')}
              </button>
            </div>
          </article>
        </Container>
      </section>
    </>
  );
}
