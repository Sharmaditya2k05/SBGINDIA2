import { AppLink } from '@/components/ui/AppLink';
import { useFormatters } from '@/lib/i18n';
import type { StatDef, StatGroupDef } from './stat-groups';

function Stat({ stat }: { stat: StatDef }) {
  const { formatNumber } = useFormatters();
  const body = (
    <>
      <span className="adm-stat__value">{formatNumber(stat.value)}</span>{' '}
      <span className="adm-stat__label">{stat.label}</span>
    </>
  );
  return stat.to ? (
    <AppLink to={stat.to} className="adm-stat" data-tone={stat.tone}>
      {body}
    </AppLink>
  ) : (
    <div className="adm-stat" data-tone={stat.tone}>
      {body}
    </div>
  );
}

/**
 * The headline numbers in labelled groups. A figure that counts a list is a link to that list,
 * already filtered; the group heading gives each card its context ("Products — Draft").
 */
export function StatGroups({ groups }: { groups: readonly StatGroupDef[] }) {
  return (
    <div className="adm-stat-groups">
      {groups.map((group) => (
        <section key={group.id} className="adm-dash__section" aria-labelledby={`stats-${group.id}`}>
          <h2 id={`stats-${group.id}`} className="adm-dash__heading">
            {group.title}
          </h2>
          <div className="adm-stats" data-count={group.stats.length}>
            {group.stats.map((stat) => (
              <Stat key={stat.id} stat={stat} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
