import { Check, Share2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import type { ProductDetail } from '@sbg/shared/schemas';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { CtaBand } from '@/components/layout/CtaBand';
import { ProductGrid } from '@/components/product/ProductGrid';
import { PriceBlock } from '@/components/product/PriceBlock';
import { WhatsAppButton } from '@/components/product/WhatsAppButton';
import { WishlistButton } from '@/components/product/WishlistButton';
import { badgesShown, pricesShown, saveShown } from '@/lib/catalog/storefront';
import { AppLink } from '@/components/ui/AppLink';
import { Button } from '@/components/ui/Button';
import { buttonClasses } from '@/components/ui/button-classes';
import { Container } from '@/components/ui/Container';
import { Section } from '@/components/ui/Section';
import { StoneSkeleton } from '@/components/media/StoneSkeleton';
import { track } from '@/lib/analytics';
import { isApiError } from '@/lib/api/client';
import { useProduct, useRelatedProducts } from '@/lib/catalog';
import { useT } from '@/lib/i18n';
import { Seo } from '@/lib/seo';
import { breadcrumbJsonLd, productJsonLd } from '@/lib/seo/jsonld';
import { Reveal } from '@/motion/Reveal';
import { content } from './content';
import { Gallery } from './Gallery';
import { ProductRichText } from './ProductRichText';
import { SpecsTable } from './SpecsTable';
import { VariantPicker } from './VariantPicker';
import './pdp.css';

/** A good Open Graph image: the widest source of the cover (JPEG preferred, it is what crawlers read). */
function shareImage(product: ProductDetail): string | undefined {
  const sources = product.cover?.sources ?? [];
  const best = (format: string) =>
    sources.filter((source) => source.format === format).sort((a, b) => b.w - a.w)[0];
  return (best('jpeg') ?? best('webp') ?? best('avif'))?.url;
}

function ShareButton({
  title,
  copy,
}: {
  title: string;
  copy: { share: string; copied: string; copyFailed: string; shareTitle: string };
}) {
  const [message, setMessage] = useState('');
  const share = async (): Promise<void> => {
    const url = window.location.href;
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setMessage(copy.copied);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return; // the visitor cancelled
      setMessage(copy.copyFailed);
    }
  };
  return (
    <>
      <Button
        variant="ghost"
        onClick={() => {
          void share();
        }}
      >
        <Share2 size={18} aria-hidden="true" />
        {copy.share}
      </Button>
      <span className="sr-only" role="status" aria-live="polite">
        {message}
      </span>
    </>
  );
}

function ProductSkeleton({ label }: { label: string }) {
  return (
    <Section tone="bg" divider={false} className="pdp">
      <div role="status" aria-label={label}>
        <div className="pdp__grid" aria-hidden="true">
          <StoneSkeleton className="pdp__skeleton-media" />
          <div className="pdp__info">
            <span className="skeleton-line" style={{ width: '30%' }} />
            <span
              className="skeleton-line skeleton-line--title"
              style={{ width: '70%', height: '2.5rem' }}
            />
            <span className="skeleton-line skeleton-line--price" style={{ width: '40%' }} />
            <span className="skeleton-line" style={{ width: '95%' }} />
            <span className="skeleton-line" style={{ width: '80%' }} />
          </div>
        </div>
      </div>
    </Section>
  );
}

function ProductMessage({
  title,
  body,
  action,
  noindex = true,
}: {
  title: string;
  body: string;
  action: React.ReactNode;
  noindex?: boolean;
}) {
  return (
    <>
      <Seo title={title} description={body} path="/shop" noindex={noindex} />
      <Section tone="bg" divider={false} className="pdp" headingLevel={1} title={title}>
        <p className="max-w-[40rem] t-lead text-fg-muted">{body}</p>
        <div className="pdp__message-actions">{action}</div>
      </Section>
    </>
  );
}

/** `/shop/:slug` — the product page. */
export function ProductPage() {
  const { slug } = useParams();
  const copy = content;
  const t = useT();
  const [params, setParams] = useSearchParams();

  const query = useProduct(slug);
  const related = useRelatedProducts(slug);
  const product = query.data;

  // analytics (consent-gated, closed list): one `product_view` per stone shown, with its public slug
  const viewedSlug = product?.slug;
  useEffect(() => {
    if (viewedSlug) track('product_view', { product: viewedSlug });
  }, [viewedSlug]);

  if (query.isPending) return <ProductSkeleton label={copy.loading} />;
  if (query.isError || !product) {
    if (isApiError(query.error) && query.error.status === 404) {
      return (
        <ProductMessage
          title={copy.notFound.title}
          body={copy.notFound.body}
          action={
            <AppLink to="/shop" className={buttonClasses({ variant: 'primary' })}>
              {copy.notFound.back}
            </AppLink>
          }
        />
      );
    }
    return (
      <ProductMessage
        title={copy.error.title}
        body={copy.error.body}
        action={
          <Button
            onClick={() => {
              void query.refetch();
            }}
          >
            {copy.error.retry}
          </Button>
        }
      />
    );
  }

  const name = product.name;
  const shortDescription = product.shortDescription ? product.shortDescription : null;
  const longDescription = product.descriptionHtml;
  const variants = product.variants;
  const variantId = params.get('variant');
  const variant =
    variants.find((candidate) => candidate.id === variantId) ??
    variants.find((candidate) => candidate.isDefault) ??
    variants[0];
  const price = variant?.price ?? product.price;
  const availability = variant?.availability ?? product.availability;
  const sku = variant?.sku ?? product.sku;
  const path = `/shop/${product.slug}`;
  const categoryName = product.category.name;
  const gallery =
    product.gallery.length > 0 ? product.gallery : product.cover ? [product.cover] : [];

  const enquiry = {
    pathname: '/contact-us',
    search: `?product=${product.slug}${variant ? `&variant=${variant.id}` : ''}`,
    hash: '#enquiry',
  };
  const image = shareImage(product);
  const seoTitle = product.seo.title;
  const seoDescription = product.seo.description ?? shortDescription ?? undefined;

  return (
    <>
      <Seo
        title={seoTitle}
        description={seoDescription}
        path={path}
        type="product"
        {...(image ? { image, imageAlt: name } : {})}
        jsonLd={[
          productJsonLd({
            name,
            description: seoDescription,
            sku: product.sku,
            path,
            images: [image, ...gallery.map((entry) => entry.sources[0]?.url)].filter(
              (url, index, all): url is string => Boolean(url) && all.indexOf(url) === index,
            ),
            category: categoryName,
            availability: product.availability,
            priceMinor: pricesShown() ? product.price.finalMinor : null, // D-363: no amount in the structured data while the page says "Ask for the price"
            currency: product.price.currency,
            unit: product.price.unit,
          }),
          breadcrumbJsonLd([
            { name: copy.home, path: '/' },
            { name: copy.shop, path: '/shop' },
            { name, path },
          ]),
        ]}
      />

      <section className="pdp section" data-tone="bg" aria-label={name}>
        <Container>
          <Breadcrumbs
            items={[
              { label: copy.home, to: '/' },
              { label: copy.shop, to: '/shop' },
              { label: categoryName, to: `/shop?category=${product.category.slug}` },
              { label: name },
            ]}
          />
          <div className="pdp__grid">
            <div className="pdp__gallery">
              <Gallery images={gallery} name={name} copy={copy.gallery} />
            </div>

            <div className="pdp__info">
              <h1 className="pdp__title" style={{ viewTransitionName: 'product-title' }}>
                {name}
              </h1>
              <p className="pdp__origin">
                {[categoryName, product.color?.label, product.origin?.label]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              {/* D-365: no New / Featured badges under the title; kept for when `badgesShown()` is on again */}
              {badgesShown() && (product.isNew || product.isFeatured) ? (
                <ul className="pdp__badges">
                  {product.isNew ? <li className="badge">{t('product.new')}</li> : null}
                  {product.isFeatured ? <li className="badge">{t('product.featured')}</li> : null}
                  {/* D-362: the availability is the first line of the panel on the right
                  {availability !== 'IN_STOCK' ? (
                    <li className="badge" data-tone="muted">
                      {t(`availability.${availability}`)}
                    </li>
                  ) : null}
                  */}
                </ul>
              ) : null}

              <PriceBlock price={price} size="detail" />
              {shortDescription ? <p className="pdp__lead">{shortDescription}</p> : null}

              {product.highlights.length > 0 ? (
                <ul className="pdp__highlights" aria-label={copy.sections.highlights}>
                  {product.highlights.map((highlight) => (
                    <li key={highlight}>
                      <Check size={16} aria-hidden="true" />
                      <span>{highlight}</span>
                    </li>
                  ))}
                </ul>
              ) : null}

              {variants.length > 1 && variant ? (
                <VariantPicker
                  variants={variants}
                  selectedId={variant.id}
                  onSelect={(id) => {
                    const next = new URLSearchParams(params);
                    next.set('variant', id);
                    setParams(next, { replace: true, preventScrollReset: true });
                  }}
                  copy={copy.variants}
                />
              ) : null}
            </div>
            <aside className="pdp__buybox" aria-label={copy.panel.title}>
              {/* D-365: no stock line ("In stock", "Made when you order" …) while the badges are off */}
              {badgesShown() ? (
                <p
                  className="pdp__stock"
                  data-tone={
                    availability === 'OUT_OF_STOCK'
                      ? 'bad'
                      : availability === 'IN_STOCK'
                        ? undefined
                        : 'warn'
                  }
                >
                  {t(`availability.${availability}`)}
                </p>
              ) : null}
              <p className="pdp__note">{copy.panel.note}</p>
              <div className="pdp__actions">
                <AppLink to={enquiry} className={buttonClasses({ variant: 'primary', size: 'lg' })}>
                  {copy.actions.enquire}
                </AppLink>
                <WhatsAppButton
                  size="lg"
                  labelled
                  product={{
                    name,
                    sku,
                    slug: product.slug,
                    ...(variant ? { variantId: variant.id } : {}),
                  }}
                />
                {/* D-363: no Save button for now; kept for when `saveShown()` is on again */}
                {saveShown() ? (
                  <WishlistButton productId={product.id} name={name} labelled />
                ) : null}
              </div>
              <div className="pdp__secondary">
                <AppLink
                  to={`/visualizer?product=${product.slug}`}
                  className={buttonClasses({ variant: 'glass' })}
                >
                  {copy.actions.visualizer}
                </AppLink>
                <ShareButton title={name} copy={copy.actions} />
              </div>

              {/* the variant picker already shows the item code when there is a choice of finishes */}
              {variants.length > 1 && variant ? null : (
                <dl className="pdp__facts">
                  <div>
                    <dt>{copy.panel.code}</dt>
                    <dd>{sku}</dd>
                  </div>
                </dl>
              )}
            </aside>
          </div>
        </Container>
      </section>

      {longDescription ||
      product.specs.length > 0 ||
      product.careNotesHtml ||
      product.applications.length > 0 ? (
        <Section tone="surface" divider={false} title={copy.sections.about}>
          <div className="pdp-details">
            {longDescription ? (
              <Reveal className="tile pdp-details__tile">
                <h3 className="pdp-details__heading">{copy.sections.story}</h3>
                <ProductRichText html={longDescription} />
              </Reveal>
            ) : null}
            {product.specs.length > 0 ? (
              <Reveal delay={80} className="tile pdp-details__tile">
                <h3 className="pdp-details__heading">{copy.sections.specs}</h3>
                <SpecsTable specs={product.specs} />
                <p className="pdp-details__note">{copy.sections.specsNote}</p>
              </Reveal>
            ) : null}
            {product.careNotesHtml ? (
              <Reveal className="tile pdp-details__tile">
                <h3 className="pdp-details__heading">{copy.sections.care}</h3>
                <ProductRichText html={product.careNotesHtml} />
              </Reveal>
            ) : null}
            {product.applications.length > 0 ? (
              <Reveal delay={80} className="tile pdp-details__tile">
                <h3 className="pdp-details__heading">{copy.sections.applications}</h3>
                <ul className="pdp-apps">
                  {product.applications.map((application) => (
                    <li key={application.slug}>
                      <AppLink
                        to={`/where-to-use/${application.slug}`}
                        className={buttonClasses({ variant: 'glass', size: 'sm' })}
                      >
                        {application.label}
                      </AppLink>
                    </li>
                  ))}
                </ul>
              </Reveal>
            ) : null}
          </div>
        </Section>
      ) : null}

      {related.data && related.data.length > 0 ? (
        <Section tone="bg" divider={false} title={copy.sections.related}>
          <ProductGrid products={related.data.slice(0, 4)} priorityCount={0} />
        </Section>
      ) : null}

      <CtaBand title={copy.cta.title} body={copy.cta.body} product={product.slug} />
    </>
  );
}
