import { isEnquiryFiltered } from '@/lib/admin/inbox/enquiry-filters';
import type { EnquiryFilters } from '@/lib/admin/inbox/enquiry-filters';

/** What an empty enquiry list says: calm and specific to the filter that produced it. */
export function enquiryEmptyCopy(filters: EnquiryFilters): { title: string; description: string } {
  const bare = filters.q.trim() === '';

  if (
    bare &&
    filters.statuses.length === 1 &&
    filters.statuses[0] === 'NEW' &&
    filters.unread === null
  ) {
    return {
      title: 'No new enquiries — nice.',
      description: 'Everything that has come in has been picked up.',
    };
  }
  if (bare && filters.statuses.length === 0 && filters.unread === true) {
    return {
      title: 'Nothing unread — you are all caught up.',
      description: 'New enquiries will show up here as soon as they arrive.',
    };
  }
  if (isEnquiryFiltered(filters)) {
    return {
      title: 'No enquiries match',
      description: 'Try a different search, or clear the filters.',
    };
  }
  return {
    title: 'No enquiries yet',
    description: 'Enquiries sent from the website will appear here.',
  };
}
