import { zodResolver } from '@hookform/resolvers/zod';
import type { Resolver } from 'react-hook-form';
import { enquiryFormSchema } from './form-schema';
import type { EnquiryFormInput, EnquiryFormValues } from './form-schema';

/** The enquiry form's validation: the API's own schema. A chunk of its own — `EnquiryForm` fetches it when the form is first touched. */
export const enquiryResolver: Resolver<EnquiryFormInput, unknown, EnquiryFormValues> =
  zodResolver(enquiryFormSchema);
