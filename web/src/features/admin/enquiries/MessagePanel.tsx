import type { AdminEnquiryDetail } from '@sbg/shared/schemas';
import { Panel } from '@/components/ui/PageHeader';
import { AttachmentList } from './AttachmentList';
import '../inbox/inbox.css';
import '../inbox/inbox-detail.css';

/**
 * What the customer wrote, exactly as they wrote it (shown as text, never as markup), and the file they sent with it
 * if there is one.
 */
export function MessagePanel({ enquiry }: { enquiry: AdminEnquiryDetail }) {
  return (
    <Panel title="Message">
      <p className="ibx-prose">{enquiry.message}</p>
      <AttachmentList enquiryId={enquiry.id} attachments={enquiry.attachments} />
    </Panel>
  );
}
