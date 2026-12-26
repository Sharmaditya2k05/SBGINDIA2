import type { AdminEnquiryDetail } from '@sbg/shared/schemas';
import { formatPhoneDisplay } from '@sbg/shared/utils';
import { Panel } from '@/components/ui/PageHeader';
import { Facts } from '../inbox/Facts';
import { ENQUIRY_SOURCE_LABELS } from '../inbox/filter-options';
import { isErasedContact } from './contact';
import '../inbox/inbox.css';
import '../inbox/inbox-detail.css';

/**
 * Who sent it: name, phone as a `tel:` link (tap to call — staff phone the customer), e-mail as a
 * `mailto:` link, city, whether it came from a signed-in customer or a guest, and where on the
 * website it came from. An erased contact says so instead of showing the placeholder details.
 */
export function ContactPanel({ enquiry }: { enquiry: AdminEnquiryDetail }) {
  const erased = isErasedContact(enquiry.email);
  return (
    <Panel title="Customer">
      {erased ? (
        <p className="ibx-notice" role="note">
          This customer asked to be forgotten, so their details were erased. You can still read the
          message and the history, but there is nobody to contact.
        </p>
      ) : null}
      <Facts
        items={[
          { label: 'Name', value: enquiry.name },
          {
            label: 'Phone',
            value: erased ? null : (
              <a className="ibx-link" href={`tel:${enquiry.phone}`}>
                {formatPhoneDisplay(enquiry.phone)}
              </a>
            ),
          },
          {
            label: 'E-mail',
            value: erased ? null : (
              <a className="ibx-link" href={`mailto:${encodeURI(enquiry.email)}`}>
                {enquiry.email}
              </a>
            ),
          },
          { label: 'City', value: enquiry.city },
          {
            label: 'Account',
            value: enquiry.customerId ? 'Signed-in customer' : 'Guest, sent without an account',
          },
          { label: 'Came from', value: ENQUIRY_SOURCE_LABELS[enquiry.source] },
        ]}
      />
    </Panel>
  );
}
