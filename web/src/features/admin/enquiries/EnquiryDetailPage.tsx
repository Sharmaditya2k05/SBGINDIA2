import { useRef, useState } from 'react';
import { useParams } from 'react-router';
import type { EnquiryStatus } from '@sbg/shared/constants';
import type { AdminEnquiryDetail } from '@sbg/shared/schemas';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { PageHeader, Panel } from '@/components/ui/PageHeader';
import { StatusPill } from '@/components/ui/StatusPill';
import { errorText } from '@/lib/admin/inbox/errors';
import { useEnquiry, useEnquiryTransition } from '@/lib/admin/inbox/hooks';
import {
  NEXT_ENQUIRY_STEP,
  enquiryChoices,
  isEnquiryTerminal,
  isNegativeMove,
  needsConfirmation,
} from '@/lib/admin/inbox/transitions';
import type { TransitionChoice } from '@/lib/admin/inbox/transitions';
import { queryKeys } from '@/lib/api/keys';
import { Seo } from '@/lib/seo';
import { ENQUIRY_STATUS_LABELS, ENQUIRY_STATUS_TONE } from '@/lib/status';
import { toastError, toastSuccess } from '@/lib/toast';
import { ActionBar, TerminalNotice } from '../inbox/ActionBar';
import { useBackToList } from '../inbox/back-link';
import { ConflictBanner } from '../inbox/ConflictBanner';
import { DetailError, DetailSkeleton } from '../inbox/DetailStates';
import { MetaLine, Stamp } from '../inbox/MetaLine';
import { Timeline } from '../inbox/Timeline';
import { actionCopy } from '../inbox/transition-copy';
import { useConflict } from '../inbox/use-conflict';
import { ContactPanel } from './ContactPanel';
import { MessagePanel } from './MessagePanel';
import { RequestedProducts } from './RequestedProducts';
import { RequirementPanel } from './RequirementPanel';
import '../inbox/inbox.css';
import '../inbox/inbox-detail.css';

const statusLabels: Readonly<Record<string, string>> = ENQUIRY_STATUS_LABELS;
/** A status from the API as a word (`null` when it did not say). */
const statusWord = (status: string | null): string | null =>
  status === null ? null : (statusLabels[status] ?? status);

const TERMINAL_NOTE: Readonly<Partial<Record<EnquiryStatus, string>>> = {
  CANCELLED: 'This enquiry was cancelled, so its status can no longer change.',
  CLOSED: 'This enquiry is closed, so its status can no longer change.',
};

function EnquiryDetail({ enquiry }: { enquiry: AdminEnquiryDetail }) {
  const conflict = useConflict(queryKeys.admin.enquiry(enquiry.id));
  const transition = useEnquiryTransition(enquiry.id);

  const actionsRef = useRef<HTMLDivElement>(null);
  /**
   * The version a change was already sent for: a fast second click on a page that has not yet shown the new
   * version can never send a second request (it would only meet a "changed by someone else").
   */
  const sentForVersion = useRef<number | null>(null);
  /** The move that is waiting for "yes" (only reject, cancel and close ask). */
  const [asking, setAsking] = useState<EnquiryStatus | null>(null);

  const choices = enquiryChoices(enquiry.status);
  // derived: if a reload made the asked move impossible, the question simply goes away
  const question = choices.find((choice) => choice.to === asking) ?? null;
  const backTo = useBackToList('/admin/enquiries');
  const customerCancelled = enquiry.history.some(
    (event) => event.actorType === 'CUSTOMER' && event.to === 'CANCELLED',
  );

  /**
   * Change the status now: one request with the new status and the version that was loaded. Nothing is
   * written to the customer — the people in the office phone them (D-349). Never throws: a conflict
   * raises the banner, anything else a toast.
   */
  const change = async (choice: TransitionChoice<EnquiryStatus>): Promise<void> => {
    if (sentForVersion.current === enquiry.version) return;
    sentForVersion.current = enquiry.version;
    try {
      await transition.mutateAsync({ to: choice.to, version: enquiry.version });
    } catch (error) {
      sentForVersion.current = null; // nothing was applied: the person may try again
      if (!conflict.handle(error, { invalidMove: true })) {
        toastError('The status was not changed', errorText(error));
      }
      return;
    }
    toastSuccess('Status updated', `${enquiry.ref} is now ${choice.statusLabel.toLowerCase()}.`);
    // the button that was pressed is gone: keep the keyboard where the status buttons are
    window.setTimeout(() => {
      (actionsRef.current ?? document.getElementById('main'))?.focus();
    }, 0);
  };

  const choose = (choice: TransitionChoice<EnquiryStatus>): void => {
    if (needsConfirmation(choice.to)) setAsking(choice.to);
    else void change(choice);
  };

  const copy = question ? actionCopy(question.to, question.statusLabel) : null;

  return (
    <>
      <PageHeader
        title={
          <>
            Enquiry <span className="ibx-ref-title">{enquiry.ref}</span>
          </>
        }
        breadcrumbs={[{ label: 'Enquiries', to: backTo }, { label: enquiry.ref }]}
        description={
          <MetaLine
            items={[
              <StatusPill key="status" tone={ENQUIRY_STATUS_TONE[enquiry.status]}>
                {ENQUIRY_STATUS_LABELS[enquiry.status]}
              </StatusPill>,
              <Stamp key="received" label="Received" value={enquiry.createdAt} />,
            ]}
          />
        }
        actions={
          choices.length > 0 ? (
            <ActionBar
              choices={choices}
              next={NEXT_ENQUIRY_STEP[enquiry.status]}
              disabled={transition.isPending}
              groupRef={actionsRef}
              onChoose={choose}
            />
          ) : undefined
        }
      />
      {conflict.current ? (
        <ConflictBanner
          what="enquiry"
          currentStatus={statusWord(conflict.current.status)}
          onReload={conflict.reload}
        />
      ) : null}
      {customerCancelled ? (
        <p className="ibx-callout" role="note">
          The customer withdrew this enquiry themselves; see the history for what they wrote.
        </p>
      ) : null}
      {isEnquiryTerminal(enquiry.status) ? (
        <TerminalNotice>
          {TERMINAL_NOTE[enquiry.status] ?? 'This enquiry can no longer change status.'}
        </TerminalNotice>
      ) : null}

      <div className="ibx-detail">
        <ContactPanel enquiry={enquiry} />
        <RequirementPanel enquiry={enquiry} />
        <MessagePanel enquiry={enquiry} />
        <Panel title="Status history">
          <Timeline
            events={enquiry.history}
            statusLabels={ENQUIRY_STATUS_LABELS}
            statusTones={ENQUIRY_STATUS_TONE}
            startLabel="Received"
            label="Status history"
          />
        </Panel>
        <RequestedProducts products={enquiry.products} />
      </div>

      <ConfirmDialog
        open={question !== null}
        onOpenChange={(open) => {
          if (!open) setAsking(null);
        }}
        title={copy?.confirm?.title(enquiry.ref) ?? ''}
        confirmLabel={copy?.confirm?.button ?? 'Yes'}
        cancelLabel="Go back"
        tone={question && isNegativeMove(question.to) ? 'danger' : 'default'}
        returnFocus={() => actionsRef.current ?? document.getElementById('main')}
        onConfirm={() => (question ? change(question) : undefined)}
      />
    </>
  );
}

/**
 * `/admin/enquiries/:id` — one enquiry, in plain words: who sent it, what they need, their message,
 * what happened to it so far and which stones they asked about. Opening it marks it read (the request
 * does that; the lists and the unread badges refresh once). The status buttons change the status at
 * once; nothing is sent to the customer (D-349).
 */
export function EnquiryDetailPage() {
  const { id = '' } = useParams();
  const query = useEnquiry(id);

  if (query.isPending || query.isError) {
    return (
      <>
        <Seo title="Enquiry" noindex path="/admin/enquiries" />
        <PageHeader
          title="Enquiry"
          breadcrumbs={[{ label: 'Enquiries', to: '/admin/enquiries' }, { label: '…' }]}
        />
        {query.isPending ? (
          <DetailSkeleton label="Loading the enquiry…" />
        ) : (
          <DetailError
            error={query.error}
            what="enquiry"
            listPath="/admin/enquiries"
            listLabel="Back to enquiries"
            retrying={query.isFetching}
            onRetry={() => {
              void query.refetch();
            }}
          />
        )}
      </>
    );
  }
  return (
    <>
      <Seo
        title={`${query.data.ref} · Enquiries`}
        noindex
        path={`/admin/enquiries/${query.data.id}`}
      />
      <EnquiryDetail key={query.data.id} enquiry={query.data} />
    </>
  );
}
