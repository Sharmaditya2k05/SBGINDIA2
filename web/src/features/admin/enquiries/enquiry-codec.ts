import {
  clearedEnquiryFilters,
  parseEnquirySearch,
  toEnquirySearch,
} from '@/lib/admin/inbox/enquiry-filters';
import type { EnquiryFilters } from '@/lib/admin/inbox/enquiry-filters';
import type { FilterCodec } from '../inbox/use-url-filters';

/** How the enquiry list reads and writes its filters in the URL. */
export const ENQUIRY_CODEC: FilterCodec<EnquiryFilters> = {
  parse: parseEnquirySearch,
  toSearch: toEnquirySearch,
  cleared: clearedEnquiryFilters,
};

export const ENQUIRY_NOUN = { one: 'enquiry', other: 'enquiries' } as const;
