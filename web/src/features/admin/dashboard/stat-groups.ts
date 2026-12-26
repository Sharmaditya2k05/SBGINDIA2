import type { AdminDashboard } from '@sbg/shared/schemas';

export type StatTone = 'neutral' | 'attention' | 'warn';

export interface StatDef {
  id: string;
  label: string;
  value: number;
  /** Where the number leads: the list it counts, already filtered. Omitted = a plain figure. */
  to?: string;
  tone: StatTone;
}

export interface StatGroupDef {
  id: string;
  title: string;
  stats: StatDef[];
}

const OPEN_ENQUIRY_STATUSES = ['NEW', 'IN_PROGRESS', 'QUOTED'] as const;

const query = (key: string, values: readonly string[]): string =>
  values.map((value) => `${key}=${value}`).join('&');

/**
 * The dashboard numbers, grouped as the sidebar groups the work. Every figure that counts a list
 * links to that list already filtered (the inbox "open" sets match the API's own definition).
 * Customers lead to the user list only for a Super Admin — that screen is theirs alone.
 */
export function statGroups(data: AdminDashboard, canSeeUsers: boolean): StatGroupDef[] {
  const { products, enquiries, customers } = data;
  const people = canSeeUsers ? { to: '/admin/super/users' } : {};
  return [
    {
      id: 'products',
      title: 'Stones',
      stats: [
        {
          id: 'published',
          label: 'Shown on the website',
          value: products.published,
          to: '/admin/products?status=PUBLISHED',
          tone: 'neutral',
        },
        {
          id: 'draft',
          label: 'Drafts (not shown)',
          value: products.draft,
          to: '/admin/products?status=DRAFT',
          tone: 'neutral',
        },
        {
          id: 'archived',
          label: 'Archived (not shown)',
          value: products.archived,
          to: '/admin/products?status=ARCHIVED',
          tone: 'neutral',
        },
        {
          id: 'low-stock',
          label: 'Running low',
          value: products.lowStock,
          to: '/admin/products?status=PUBLISHED&sort=stock',
          tone: products.lowStock > 0 ? 'warn' : 'neutral',
        },
      ],
    },
    {
      id: 'enquiries',
      title: 'Enquiries',
      stats: [
        {
          id: 'open',
          label: 'Still open',
          value: enquiries.open,
          to: `/admin/enquiries?${query('status', OPEN_ENQUIRY_STATUSES)}`,
          tone: 'neutral',
        },
        {
          id: 'unread',
          label: 'Not read yet',
          value: enquiries.unread,
          to: '/admin/enquiries?unread=true',
          tone: enquiries.unread > 0 ? 'attention' : 'neutral',
        },
      ],
    },
    {
      id: 'customers',
      title: 'Customers',
      stats: [
        {
          id: 'active',
          label: 'Customers with an account',
          value: customers.active,
          tone: 'neutral',
          ...people,
        },
        {
          id: 'new-7',
          label: 'New this week',
          value: customers.newLast7Days,
          tone: 'neutral',
          ...people,
        },
        {
          id: 'new-30',
          label: 'New this month',
          value: customers.newLast30Days,
          tone: 'neutral',
          ...people,
        },
      ],
    },
  ];
}

/** True for a brand-new site: nothing in the catalogue, nothing in the inbox. */
export function isBrandNew(data: AdminDashboard): boolean {
  return (
    data.products.total === 0 && data.recentEnquiries.length === 0 && data.enquiries.open === 0
  );
}

export interface Headline {
  id: string;
  label: string;
  value: number;
  to: string;
  /** Brass when there is something waiting. */
  attention: boolean;
}

/** The four numbers that matter, each a link to the list behind it (D-334). */
export function headlineNumbers(data: AdminDashboard): Headline[] {
  const hidden = data.products.draft + data.products.archived;
  return [
    {
      id: 'enquiries',
      label: 'New enquiries',
      value: data.enquiries.unread,
      to: '/admin/enquiries?unread=true',
      attention: data.enquiries.unread > 0,
    },
    {
      id: 'open',
      label: 'Enquiries still open',
      value: data.enquiries.open,
      to: `/admin/enquiries?${query('status', OPEN_ENQUIRY_STATUSES)}`,
      attention: false,
    },
    {
      id: 'shown',
      label: 'Stones shown on the website',
      value: data.products.published,
      to: '/admin/products?status=PUBLISHED',
      attention: false,
    },
    {
      id: 'hidden',
      label: 'Stones hidden from the website',
      value: hidden,
      to: '/admin/products?status=DRAFT&status=ARCHIVED',
      attention: false,
    },
  ];
}
