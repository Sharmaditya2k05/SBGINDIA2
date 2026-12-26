import { NavLink } from 'react-router';
import { useAuth } from '@/lib/auth';
import { ADMIN_NAV, SUPER_ADMIN_NAV } from './nav-items';
import type { AdminBadge, AdminNavGroup } from './nav-items';
import { useAdminDashboard } from './use-admin-dashboard';

function NavGroup({
  group,
  onNavigate,
  counts,
}: {
  group: AdminNavGroup;
  onNavigate?: (() => void) | undefined;
  counts: Partial<Record<AdminBadge, number>>;
}) {
  return (
    <div className="adm-nav__group">
      {group.label ? <p className="adm-nav__label">{group.label}</p> : null}
      <ul className="adm-nav__list">
        {group.items.map((item) => {
          const Icon = item.icon;
          const count = item.badge ? (counts[item.badge] ?? 0) : 0;
          return (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.end ?? false}
                className="adm-nav__link"
                {...(onNavigate ? { onClick: onNavigate } : {})}
              >
                <Icon size={18} aria-hidden="true" />
                <span className="adm-nav__text">{item.label}</span>
                {count > 0 ? (
                  <span className="adm-nav__badge">
                    {count > 99 ? '99+' : count}
                    <span className="sr-only"> new</span>
                  </span>
                ) : null}
              </NavLink>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * The back-office navigation: two landmarks — "Admin" for everyone on staff and "Super admin" for
 * Super Admins only — with unread counters on the inbox sections. Used by the desktop sidebar and
 * the phone drawer.
 */
export function AdminNav({ onNavigate }: { onNavigate?: () => void }) {
  const { isSuperAdmin } = useAuth();
  const { data } = useAdminDashboard();
  const counts: Partial<Record<AdminBadge, number>> = {
    enquiries: data?.enquiries.unread ?? 0,
  };
  return (
    <>
      <nav aria-label="Admin" className="adm-nav">
        {ADMIN_NAV.map((group) => (
          <NavGroup key={group.id} group={group} onNavigate={onNavigate} counts={counts} />
        ))}
      </nav>
      {isSuperAdmin ? (
        <nav aria-label="Super admin" className="adm-nav">
          <NavGroup group={SUPER_ADMIN_NAV} onNavigate={onNavigate} counts={counts} />
        </nav>
      ) : null}
    </>
  );
}
