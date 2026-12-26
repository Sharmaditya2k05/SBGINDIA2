import { Dialog } from 'radix-ui';
import { ArrowUpRight, LayoutDashboard, LogOut, MessageCircle, Phone, X } from 'lucide-react';
import type { CSSProperties, RefObject } from 'react';
import { whatsappLink } from '@sbg/shared/utils';
import { accountMenuContent } from '@/features/auth/content/menu';
import { AppLink, AppNavLink } from '@/components/ui/AppLink';
import { Button } from '@/components/ui/Button';
import { buttonClasses } from '@/components/ui/button-classes';
import { List } from '@/components/ui/List';
import { hasRoleAtLeast, useAuth, useSignOut } from '@/lib/auth';
import { useT } from '@/lib/i18n';
import { usePublicSettings } from '@/lib/site/public-settings';
import { useScrollLock } from '@/motion/scroll';
import { DocumentCard } from './DocumentCard';
import { ThemeToggle } from './ThemeToggle';
import { JUMP_LINKS } from './nav-items';
import { Wordmark } from './Wordmark';

const stagger = (index: number): CSSProperties => ({ '--i': index }) as CSSProperties;

export interface MobileMenuPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The hamburger button: focus goes back to it when the menu closes. */
  returnFocusRef: RefObject<HTMLElement | null>;
}

/**
 * The full-screen menu itself (lazy chunk — the Radix Dialog machinery stays out of the entry bundle).
 * Focus is trapped, Esc closes, the page behind is inert and scroll-locked, safe-area insets are
 * respected, and the links reveal with a 60 ms stagger (`--i` × `animation-delay`, pure CSS).
 * `Shop` is deliberately not in here: it stays in the header bar.
 */
export function MobileMenuPanel({ open, onOpenChange, returnFocusRef }: MobileMenuPanelProps) {
  const t = useT();
  const { user, isAuthenticated } = useAuth();
  const account = accountMenuContent;
  const { signOut, pending: signingOut } = useSignOut();
  const settings = usePublicSettings();
  // the three things a visitor on a phone most often wants, one tap away (D-329): ask, call, chat
  const phoneHref = settings.phone ? `tel:${settings.phone.replace(/[^\d+]/g, '')}` : null;
  const whatsapp = settings.whatsappNumber
    ? whatsappLink(settings.whatsappNumber, t('footer.whatsappGreeting'))
    : null;
  useScrollLock(open); // smooth scrolling (Lenis) would otherwise keep scrolling the page behind the menu

  const close = () => {
    onOpenChange(false);
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        {/* Radix attaches the page scroll lock to the overlay, so it must render even though the panel is opaque. */}
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content
          className="menu-panel"
          data-lenis-prevent=""
          onCloseAutoFocus={(event) => {
            event.preventDefault(); // there is no <Dialog.Trigger>: hand focus back to the hamburger ourselves
            returnFocusRef.current?.focus();
          }}
        >
          <div className="menu-panel__bar">
            <Wordmark onClick={close} />
            <Dialog.Close asChild>
              <Button variant="icon" aria-label={t('nav.closeMenu')}>
                <X size={22} aria-hidden="true" />
              </Button>
            </Dialog.Close>
          </div>

          <div className="menu-panel__body">
            <Dialog.Title className="sr-only">{t('nav.menu')}</Dialog.Title>
            <Dialog.Description className="sr-only">{t('nav.menuDescription')}</Dialog.Description>

            <nav aria-label={t('nav.mobile')}>
              <List>
                {JUMP_LINKS.map(({ to, labelKey }, index) => (
                  <li key={to} className="menu-reveal" style={stagger(index)}>
                    <AppNavLink to={to} className="menu-link" onClick={close}>
                      {t(labelKey)}
                      <ArrowUpRight size={22} aria-hidden="true" className="text-fg-muted" />
                    </AppNavLink>
                  </li>
                ))}
              </List>
            </nav>

            <div
              className="menu-reveal menu-quick"
              style={stagger(JUMP_LINKS.length)}
              role="group"
              aria-label={t('dock.label')}
            >
              <AppLink
                to="/contact-us#enquiry"
                className={buttonClasses({ variant: 'primary', size: 'lg' })}
                onClick={close}
              >
                {t('cta.enquiry')}
              </AppLink>
              {phoneHref || whatsapp ? (
                <div className="menu-quick__row">
                  {phoneHref ? (
                    <a href={phoneHref} className={buttonClasses({ variant: 'glass' })}>
                      <Phone size={18} aria-hidden="true" />
                      {t('dock.call')}
                    </a>
                  ) : null}
                  {whatsapp ? (
                    <a
                      href={whatsapp}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={buttonClasses({ variant: 'glass' })}
                    >
                      <MessageCircle size={18} aria-hidden="true" />
                      {t('footer.whatsapp')}
                    </a>
                  ) : null}
                </div>
              ) : null}
            </div>

            <div className="menu-reveal" style={stagger(JUMP_LINKS.length + 1)}>
              <DocumentCard onNavigate={close} />
            </div>

            <div className="menu-reveal mt-auto grid gap-6" style={stagger(JUMP_LINKS.length + 2)}>
              {/* signing in lives at /admin (D-391): a signed-out visitor sees no sign-in entry here */}
              {isAuthenticated && user ? (
                <nav aria-label={t('nav.account')}>
                  <List className="grid gap-1">
                    {hasRoleAtLeast(user.role, 'ADMIN') ? (
                      <li>
                        <AppLink to="/admin" className="footer-link gap-2 text-fg" onClick={close}>
                          <LayoutDashboard size={20} aria-hidden="true" />
                          {account.admin}
                        </AppLink>
                      </li>
                    ) : null}
                    <li>
                      <button
                        type="button"
                        className="footer-link gap-2 text-fg"
                        disabled={signingOut}
                        onClick={() => {
                          close();
                          void signOut();
                        }}
                      >
                        <LogOut size={20} aria-hidden="true" />
                        {signingOut ? account.signingOut : account.signOut}
                      </button>
                    </li>
                  </List>
                </nav>
              ) : null}
              <div>
                <ThemeToggle />
              </div>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
