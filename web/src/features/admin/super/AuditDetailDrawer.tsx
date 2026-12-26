import type { ReactNode } from 'react';
import type { AdminAuditRow } from '@sbg/shared/schemas';
import { AppLink } from '@/components/ui/AppLink';
import { Drawer } from '@/components/ui/Drawer';
import { StatusPill } from '@/components/ui/StatusPill';
import { ROLE_LABELS, ROLE_TONE } from '@/lib/status';
import { JsonView } from './JsonView';
import { When } from './When';
import './super.css';

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="sup-fact">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export interface AuditDetailDrawerProps {
  /** The entry to show; `null` = closed. */
  entry: AdminAuditRow | null;
  onClose: () => void;
}

/**
 * One audit entry in full: who, what, about what, when, from where — and what was recorded
 * (`diff`) as formatted, scrollable, copyable JSON. The recorded values are ids, field names and short
 * non-personal values, but they are shown as text all the same.
 */
export function AuditDetailDrawer({ entry, onClose }: AuditDetailDrawerProps) {
  return (
    <Drawer
      open={entry !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      side="end"
      className="sup-drawer sup-drawer--wide"
      title="Audit entry"
      description={entry ? entry.action : undefined}
    >
      {entry ? (
        <div className="sup-detail">
          <dl className="sup-facts">
            <Fact label="When">
              <When value={entry.createdAt} />
              <span className="sup-sub sup-mono">{entry.createdAt}</span>
            </Fact>
            <Fact label="Who">
              {entry.actor ? (
                <>
                  {entry.actor.name}
                  {entry.actor.role ? (
                    <>
                      {' '}
                      <StatusPill tone={ROLE_TONE[entry.actor.role]}>
                        {ROLE_LABELS[entry.actor.role]}
                      </StatusPill>
                      <span className="sup-sub">The role they had at the time.</span>
                    </>
                  ) : null}
                  <span className="sup-sub sup-mono">{entry.actor.id}</span>
                </>
              ) : (
                <span>The system (a scheduled job or someone not signed in)</span>
              )}
            </Fact>
            <Fact label="Action">
              <code className="sup-code">{entry.action}</code>
            </Fact>
            <Fact label="About">
              {entry.entityType}
              {entry.entityId ? (
                <span className="sup-sub sup-mono sup-break">{entry.entityId}</span>
              ) : null}
              {entry.entityType === 'user' && entry.entityId ? (
                <AppLink
                  className="sup-textlink"
                  to={{ pathname: '/admin/super/users', search: `?user=${entry.entityId}` }}
                >
                  Open this account
                </AppLink>
              ) : null}
            </Fact>
            <Fact label="What happened">
              {entry.summary ?? <span className="sup-muted">No summary was recorded.</span>}
            </Fact>
            <Fact label="IP address">
              {entry.ip ? (
                <>
                  <span className="sup-mono">{entry.ip}</span>
                  <span className="sup-sub">Shortened to the network when it was recorded.</span>
                </>
              ) : (
                <span className="sup-muted">Not recorded</span>
              )}
            </Fact>
            <Fact label="Request id">
              {entry.requestId ? (
                <span className="sup-mono sup-break">{entry.requestId}</span>
              ) : (
                <span className="sup-muted">Not recorded</span>
              )}
            </Fact>
          </dl>
          <section className="sup-section" aria-labelledby="sup-diff-title">
            <h3 id="sup-diff-title" className="sup-section__title">
              What was recorded
            </h3>
            {entry.diff === null || entry.diff === undefined ? (
              <p className="sup-muted">Nothing more was recorded for this entry.</p>
            ) : (
              <JsonView value={entry.diff} label="Recorded changes, as JSON" />
            )}
          </section>
          <p className="sup-muted sup-readonly">
            The audit log is read-only: entries cannot be edited or deleted by anyone.
          </p>
        </div>
      ) : null}
    </Drawer>
  );
}
