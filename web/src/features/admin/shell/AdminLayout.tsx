import { Menu as MenuIcon } from 'lucide-react';
import { useState } from 'react';
import { Outlet, useLocation } from 'react-router';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { BrandLogo } from '@/components/layout/Wordmark';
import { AppLink } from '@/components/ui/AppLink';
import { Button } from '@/components/ui/Button';
import { Drawer } from '@/components/ui/Drawer';
import { isApiError } from '@/lib/api/client';
import { SITE_NAME } from '@/lib/config';
import { AdminNav } from './AdminNav';
import { AdminUserMenu } from './AdminUserMenu';
import { TwoFactorGate } from './TwoFactorGate';
import { useAdminDashboard } from './use-admin-dashboard';
import './admin-shell.css';

/**
 * The logo and the firm's name lead to the public Home page (the owner asked for it, D-334): clicking it
 * leaves the back-office. The way back inside is "Admin home", the first item of the navigation.
 */
function Brand() {
  return (
    <AppLink to="/" className="adm-brand" aria-label={`${SITE_NAME} — go to the website`}>
      <BrandLogo className="adm-brand__mark" sizes="104px" />
      <span className="adm-brand__text" aria-hidden="true">
        <span className="adm-brand__name">{SITE_NAME}</span>
        <span className="adm-brand__sub">Go to the website</span>
      </span>
    </AppLink>
  );
}

/**
 * The back-office frame: a sidebar on wide screens, a top bar with a menu drawer on phones, the
 * page in `<main id="main">`. When the API says two-step verification is required, the page is
 * replaced by the gate (nothing under /admin would load anyway).
 */
export function AdminLayout() {
  const { pathname } = useLocation();
  // The phone menu remembers the page it was opened on, so it counts as closed as soon as the route
  // changes (Back/Forward included) without an effect that sets state.
  const [menu, setMenu] = useState({ open: false, path: pathname });
  const navOpen = menu.open && menu.path === pathname;
  const setNavOpen = (open: boolean): void => {
    setMenu({ open, path: pathname });
  };
  const dashboard = useAdminDashboard();

  const twoFactorRequired =
    isApiError(dashboard.error) && dashboard.error.code === 'TWO_FACTOR_REQUIRED';

  return (
    <div className="adm-shell">
      <aside className="adm-sidebar">
        <Brand />
        <p className="adm-sidebar__tag">Admin panel</p>
        <div className="adm-sidebar__nav" data-lenis-prevent="">
          <AdminNav />
        </div>
      </aside>
      <div className="adm-col">
        <header className="adm-topbar">
          <Button
            variant="icon"
            className="adm-topbar__menu"
            aria-label="Open the menu"
            onClick={() => {
              setNavOpen(true);
            }}
          >
            <MenuIcon size={22} aria-hidden="true" />
          </Button>
          <div className="adm-topbar__brand">
            <Brand />
          </div>
          <div className="adm-topbar__end">
            <ThemeToggle />
            <AdminUserMenu />
          </div>
        </header>
        <main id="main" tabIndex={-1} className="adm-main">
          {twoFactorRequired ? <TwoFactorGate /> : <Outlet />}
        </main>
      </div>
      <Drawer side="start" open={navOpen} onOpenChange={setNavOpen} title="Menu">
        <AdminNav
          onNavigate={() => {
            setNavOpen(false);
          }}
        />
      </Drawer>
    </div>
  );
}
