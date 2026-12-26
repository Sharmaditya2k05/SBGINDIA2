import {
  Camera,
  Clock,
  FileText,
  Home,
  ImagePlay,
  Images,
  KeyRound,
  Layers,
  Mail,
  Package,
  Palette,
  Settings,
  Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export type AdminBadge = 'enquiries';

export interface AdminNavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Match the path exactly (the home page would otherwise light up on every admin URL). */
  end?: boolean;
  /** An unread counter from the dashboard numbers. */
  badge?: AdminBadge;
}

export interface AdminNavGroup {
  id: string;
  label: string;
  items: readonly AdminNavItem[];
}

/**
 * Sections every staff member sees (ADMIN and SUPER_ADMIN), in plain words (D-334). The routes are
 * unchanged; only the names are: "Stones" are the products, "Stone types" the categories, "Colours
 * and details" the attributes, "Photo library" the media library.
 */
export const ADMIN_NAV: readonly AdminNavGroup[] = [
  {
    id: 'home',
    label: '',
    items: [{ to: '/admin', label: 'Admin home', icon: Home, end: true }],
  },
  {
    id: 'stones',
    label: 'Stones',
    items: [
      { to: '/admin/products', label: 'Stones', icon: Package },
      { to: '/admin/categories', label: 'Stone types', icon: Layers },
      { to: '/admin/attributes', label: 'Colours and details', icon: Palette },
    ],
  },
  {
    id: 'customers',
    label: 'Customers',
    items: [{ to: '/admin/enquiries', label: 'Enquiries', icon: Mail, badge: 'enquiries' }],
  },
  {
    id: 'website',
    label: 'Website',
    items: [
      { to: '/admin/content', label: 'Home page', icon: FileText },
      { to: '/admin/media', label: 'Photo library', icon: Images },
      { to: '/admin/gallery', label: 'Gallery', icon: Camera },
    ],
  },
];

/** Sections only a SUPER_ADMIN sees (the routes are guarded again, and the API a third time). */
export const SUPER_ADMIN_NAV: AdminNavGroup = {
  id: 'super',
  label: 'Owner only',
  items: [
    { to: '/admin/super/media', label: 'Logo and media', icon: ImagePlay },
    { to: '/admin/super/users', label: 'People', icon: Users },
    { to: '/admin/super/audit', label: 'Activity history', icon: Clock },
    { to: '/admin/super/sign-in', label: 'Sign-in and email', icon: KeyRound },
    { to: '/admin/super/settings', label: 'Settings', icon: Settings },
  ],
};

/** True when a section with this address is in the navigation (used to show shortcuts only for pages that exist). */
export const hasAdminRoute = (to: string): boolean =>
  [...ADMIN_NAV, SUPER_ADMIN_NAV].some((group) => group.items.some((item) => item.to === to));
