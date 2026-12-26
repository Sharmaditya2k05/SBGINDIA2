import type { AdminEnquiryDetail } from '@sbg/shared/schemas';
import { formatQuantity, formatThickness } from '@sbg/shared/utils';
import { Panel } from '@/components/ui/PageHeader';
import { Facts } from '../inbox/Facts';
import { ENQUIRY_TYPE_LABELS } from '../inbox/filter-options';
import '../inbox/inbox.css';
import '../inbox/inbox-detail.css';

/**
 * What the customer asked for on the contact form (D-327): the thickness, the quantity and the size. Each is optional
 * and an enquiry may have none, which the panel says in a line. An enquiry sent before D-327 also shows the "what is
 * it for?" answer the old form asked.
 */
export function RequirementPanel({ enquiry }: { enquiry: AdminEnquiryDetail }) {
  const thickness = formatThickness(enquiry);
  const quantity = formatQuantity(enquiry);
  const size = enquiry.size?.trim() || null;
  const kind = enquiry.type ? ENQUIRY_TYPE_LABELS[enquiry.type] : null;
  const nothing = !thickness && !quantity && !size && !kind;

  return (
    <Panel title="What the customer needs">
      {nothing ? (
        <p className="ibx-muted">No thickness, quantity or size was given — see the message.</p>
      ) : (
        <Facts
          items={[
            { label: 'Thickness', value: thickness },
            { label: 'Quantity', value: quantity },
            { label: 'Size', value: size },
            { label: 'Project type (old form)', value: kind },
          ]}
        />
      )}
    </Panel>
  );
}
