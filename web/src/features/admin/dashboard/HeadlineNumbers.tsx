import { ArrowUpRight, EyeOff, Gem, Inbox, Mail } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { AppLink } from '@/components/ui/AppLink';
import { useFormatters } from '@/lib/i18n';
import { headlineNumbers } from './stat-groups';
import type { AdminDashboard } from '@sbg/shared/schemas';

/** One small picture per headline number, so the four cards are told apart at a glance. */
const ICONS: Readonly<Record<string, LucideIcon>> = {
  enquiries: Mail,
  open: Inbox,
  shown: Gem,
  hidden: EyeOff,
};

export function HeadlineNumbers({ data }: { data: AdminDashboard }) {
  const { formatNumber } = useFormatters();
  return (
    <section className="adm-dash__section" aria-labelledby="numbers-heading">
      <h2 id="numbers-heading" className="adm-dash__title">
        How things are today
      </h2>
      <div className="adm-stats adm-stats--big" data-count="4">
        {headlineNumbers(data).map((item) => {
          const Icon = ICONS[item.id] ?? Inbox;
          return (
            <AppLink
              key={item.id}
              to={item.to}
              className="adm-stat adm-stat--kpi"
              data-tone={item.attention ? 'attention' : 'neutral'}
            >
              <span className="adm-stat__top">
                <span className="adm-stat__icon" aria-hidden="true">
                  <Icon size={20} />
                </span>
                <ArrowUpRight className="adm-stat__go" size={18} aria-hidden="true" />
              </span>
              <span className="adm-stat__value">{formatNumber(item.value)}</span>{' '}
              <span className="adm-stat__label">{item.label}</span>
            </AppLink>
          );
        })}
      </div>
    </section>
  );
}
