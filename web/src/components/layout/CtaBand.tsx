import { Mail, Phone } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import picture from '@/assets/cta.avif';
import { SitePicture } from '@/components/media/SitePicture';
import { WhatsAppButton } from '@/components/product/WhatsAppButton';
import { AppLink } from '@/components/ui/AppLink';
import { buttonClasses } from '@/components/ui/button-classes';
import { Container } from '@/components/ui/Container';
import { useT } from '@/lib/i18n';
import { usePublicSettings } from '@/lib/site/public-settings';
import { Reveal } from '@/motion/Reveal';

export interface CtaBandProps {
  title: ReactNode;
  /** One or two short sentences. */
  body?: ReactNode;
  /** Label of the enquiry button. Default: the common "Send an enquiry". */
  enquiryLabel?: string;
  /** Pre-fill the contact form with this product (its slug). */
  product?: string;
}

/**
 * The last band of every page (D-396): polished stone in the dark, one headline, the enquiry button (→
 * `/contact-us#enquiry`, optionally with a product pre-filled), WhatsApp, the phone number and the e-mail address.
 */
export function CtaBand({ title, body, enquiryLabel, product }: CtaBandProps) {
  const t = useT();
  const headingId = useId();
  const { phone, email } = usePublicSettings();
  return (
    <section className="cta-band on-dark" aria-labelledby={headingId}>
      <SitePicture
        slot="cta"
        src={picture}
        width={1920}
        height={1080}
        alt=""
        sizes="100vw"
        className="cta-band__img"
      />
      <Container className="cta-band__content">
        <Reveal as="h2" id={headingId} className="cta-band__title t-h2">
          {title}
        </Reveal>
        {body ? (
          <Reveal as="p" className="cta-band__body t-lead">
            {body}
          </Reveal>
        ) : null}
        <Reveal delay={120} className="cta-band__actions">
          <AppLink
            to={{
              pathname: '/contact-us',
              ...(product ? { search: `?product=${product}` } : {}),
              hash: '#enquiry',
            }}
            className={buttonClasses({ variant: 'primary', size: 'lg' })}
          >
            {enquiryLabel ?? t('cta.enquiry')}
          </AppLink>
          <WhatsAppButton size="lg" />
        </Reveal>
        {phone || email ? (
          <ul className="cta-band__contact">
            {phone ? (
              <li>
                <a href={`tel:${phone.replace(/[^\d+]/g, '')}`}>
                  <Phone size={18} aria-hidden="true" />
                  {phone}
                </a>
              </li>
            ) : null}
            {email ? (
              <li>
                <a href={`mailto:${email}`}>
                  <Mail size={18} aria-hidden="true" />
                  {email}
                </a>
              </li>
            ) : null}
          </ul>
        ) : null}
      </Container>
    </section>
  );
}
