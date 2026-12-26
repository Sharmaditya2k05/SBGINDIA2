import { useId } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { LIMITS } from '@sbg/shared/constants';
import { PageHero } from '@/components/layout/PageHero';
import { AppLink } from '@/components/ui/AppLink';
import { buttonClasses } from '@/components/ui/button-classes';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { List } from '@/components/ui/List';
import { useT } from '@/lib/i18n';
import { Seo } from '@/lib/seo';
import { SpecularSurface } from '@/motion/SpecularSurface';
import { content } from './content';
import './notfound.css';

export interface NotFoundContentProps {
  /** The path that was not found (only used for the `og:url` of this `noindex` page). */
  path?: string;
}

/**
 * The 404 page: a slab split by a hairline of brass, a friendly line, a search box that opens the
 * shop with the query (`/shop?q=…`) and links to the places that do exist. `noindex`, and light on
 * purpose (no WebGL, no images). Rendered by the catch-all route and by `/where-to-use/:slug` when the
 * slug is not one of the guides.
 */
export function NotFoundContent({ path = '/404' }: NotFoundContentProps) {
  const t = useT();
  const copy = content;
  const navigate = useNavigate();
  const searchId = useId();

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const raw = new FormData(event.currentTarget).get('q');
    const query = (typeof raw === 'string' ? raw : '').trim();
    void navigate(query ? `/shop?q=${encodeURIComponent(query)}` : '/shop', {
      viewTransition: true,
    });
  };

  return (
    <>
      <Seo
        title={t('errors.notFound.title')}
        description={copy.seoDescription}
        path={path}
        noindex
      />
      <PageHero
        title={t('errors.notFound.title')}
        lead={copy.line}
        className="nf-hero"
        aside={
          <div className="nf-slab on-dark" aria-hidden="true">
            <SpecularSurface className="nf-slab__surface">
              <span className="nf-slab__numeral">404</span>
              <svg
                className="nf-slab__crack"
                viewBox="0 0 400 300"
                preserveAspectRatio="none"
                focusable="false"
              >
                <path
                  d="M214 0 L206 46 L226 82 L198 128 L216 170 L190 214 L204 252 L186 300"
                  vectorEffect="non-scaling-stroke"
                />
                <path
                  d="M198 128 L158 146 L142 188 M216 170 L262 186 L284 222"
                  vectorEffect="non-scaling-stroke"
                  className="nf-slab__crack-branch"
                />
              </svg>
            </SpecularSurface>
          </div>
        }
        actions={
          <div className="nf-actions">
            <form role="search" className="nf-search" onSubmit={onSubmit}>
              <Label htmlFor={searchId} className="sr-only">
                {copy.searchLabel}
              </Label>
              <Input
                id={searchId}
                name="q"
                type="search"
                autoComplete="off"
                enterKeyHint="search"
                maxLength={LIMITS.search.max}
                placeholder={copy.searchPlaceholder}
                className="nf-search__input"
              />
              <Button type="submit">{copy.searchSubmit}</Button>
            </form>
            <nav aria-label={copy.linksLabel}>
              <List className="nf-links">
                <li>
                  <AppLink to="/shop" className={buttonClasses({ variant: 'outline' })}>
                    {t('nav.shop')}
                  </AppLink>
                </li>
                <li>
                  <AppLink to="/" className={buttonClasses({ variant: 'glass' })}>
                    {t('common.backHome')}
                  </AppLink>
                </li>
                <li>
                  <AppLink to="/contact-us" className={buttonClasses({ variant: 'glass' })}>
                    {t('nav.contact')}
                  </AppLink>
                </li>
              </List>
            </nav>
          </div>
        }
      />
    </>
  );
}
