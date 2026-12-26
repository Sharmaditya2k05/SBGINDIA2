import { ArrowRight, MessageSquareQuote } from 'lucide-react';
import type { AdminHistoryEvent } from '@sbg/shared/schemas';
import { StatusPill } from '@/components/ui/StatusPill';
import type { PillTone } from '@/components/ui/StatusPill';
import { useFormatters } from '@/lib/i18n';
import './inbox.css';
import './inbox-detail.css';

export interface TimelineProps {
  events: readonly AdminHistoryEvent[];
  statusLabels: Readonly<Record<string, string>>;
  statusTones: Readonly<Record<string, PillTone>>;
  /** What the first event (it has no "from") is called: "Enquiry received". */
  startLabel: string;
  /** Names the list for assistive technology ("Status history"). */
  label: string;
}

function who(event: AdminHistoryEvent): string {
  if (event.actorType === 'CUSTOMER') {
    return event.actor?.name ? `${event.actor.name} (customer)` : 'The customer';
  }
  if (event.actorType === 'SYSTEM') return 'The system';
  return event.actor?.name ?? 'A staff member';
}

/**
 * What happened, when and who did it — oldest first. The only words in it are the ones a customer wrote
 * when they withdrew the enquiry (and a few old staff reasons from before D-349); a staff status change
 * is just the change, who made it and when.
 */
export function Timeline({ events, statusLabels, statusTones, startLabel, label }: TimelineProps) {
  const { formatDate } = useFormatters();
  const wording = (status: string): string => statusLabels[status] ?? status;

  return (
    <ol className="ibx-timeline" aria-label={label}>
      {events.map((event, index) => {
        const customerCancelled = event.actorType === 'CUSTOMER' && event.to === 'CANCELLED';
        return (
          <li
            key={event.id}
            className="ibx-timeline__item"
            data-current={index === events.length - 1 || undefined}
            data-alert={customerCancelled || undefined}
          >
            <span className="ibx-timeline__dot" aria-hidden="true" />
            <div className="ibx-timeline__body">
              <p className="ibx-timeline__move">
                {event.from === null ? (
                  <>
                    <strong>{startLabel}</strong>
                    <StatusPill tone={statusTones[event.to] ?? 'neutral'}>
                      {wording(event.to)}
                    </StatusPill>
                  </>
                ) : (
                  <>
                    <span className="ibx-muted">{wording(event.from)}</span>
                    <ArrowRight size={14} aria-label="to" role="img" />
                    <StatusPill tone={statusTones[event.to] ?? 'neutral'}>
                      {wording(event.to)}
                    </StatusPill>
                  </>
                )}
              </p>
              {customerCancelled ? (
                <p className="ibx-timeline__flag">Cancelled by the customer</p>
              ) : null}
              <p className="ibx-timeline__who">
                {who(event)} ·{' '}
                <time dateTime={event.at}>
                  {formatDate(event.at, { dateStyle: 'medium', timeStyle: 'short' })}
                </time>
              </p>
              {event.reason ? (
                <div className="ibx-reason">
                  {event.actorType === 'CUSTOMER' ? (
                    <p className="ibx-reason__tag">
                      <MessageSquareQuote size={14} aria-hidden="true" />
                      The customer’s own words
                    </p>
                  ) : null}
                  <p className="ibx-reason__text">{event.reason}</p>
                </div>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
