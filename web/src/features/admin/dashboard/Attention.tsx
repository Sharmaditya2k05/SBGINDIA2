import { ArrowRight, CircleAlert, CircleCheck } from 'lucide-react';
import type { AdminDashboard } from '@sbg/shared/schemas';
import { AppLink } from '@/components/ui/AppLink';
import { List } from '@/components/ui/List';
import { useFormatters } from '@/lib/i18n';

type Suggestion = AdminDashboard['quickActions'][number];

/**
 * "Needs your attention": the API's suggested next steps that are urgent or useful, most urgent first.
 * Plain shortcuts (`neutral`, like "Add a product") are left out — the big buttons above already offer them.
 */
export function Attention({ actions }: { actions: readonly Suggestion[] }) {
  const { formatNumber } = useFormatters();
  const items = actions.filter((action) => action.tone !== 'neutral');
  return (
    <section className="adm-dash__section" aria-labelledby="attention-heading">
      <h2 id="attention-heading" className="adm-dash__title">
        Needs your attention
      </h2>
      {items.length === 0 ? (
        <p className="adm-allclear">
          <CircleCheck size={22} aria-hidden="true" />
          <span>Nothing is waiting for you. Well done.</span>
        </p>
      ) : (
        <List className="adm-attention">
          {items.map((action) => (
            <li key={action.id}>
              <AppLink to={action.href} className="adm-action" data-tone={action.tone}>
                <CircleAlert size={22} aria-hidden="true" />
                <span className="adm-action__label">{action.label}</span>
                {action.count !== null ? (
                  <span className="adm-action__count">{formatNumber(action.count)}</span>
                ) : null}
                <ArrowRight size={18} aria-hidden="true" />
              </AppLink>
            </li>
          ))}
        </List>
      )}
    </section>
  );
}
