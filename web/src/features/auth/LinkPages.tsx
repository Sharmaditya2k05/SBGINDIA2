import { AppLink } from '@/components/ui/AppLink';
import { buttonClasses } from '@/components/ui/button-classes';
import { confirmEnquiryLink } from '@/lib/auth/api';
import { AuthShell } from './AuthShell';
import { contactConfirmContent } from './content/links';
import { LinkResult } from './LinkResult';
import { useOneShotLink } from './use-one-shot';

const primary = buttonClasses({ variant: 'primary', size: 'lg' });

/** The sentence with the reference set apart and kept in one piece (`ENQ-2026-000042` must not break at its dashes). */
function withReference(template: string, ref: string) {
  const [before = '', after = ''] = template.split('{ref}');
  return (
    <>
      {before}
      <strong className="auth-ref">{ref}</strong>
      {after}
    </>
  );
}
const glass = buttonClasses({ variant: 'glass', size: 'lg' });

/** `/contact-us/confirm?token=…` — a guest confirms the e-mail address of their enquiry. */
export function ContactConfirmPage() {
  const copy = contactConfirmContent;
  const link = useOneShotLink('enquiry-confirm', confirmEnquiryLink);
  const ref = link.data?.ref ?? null;

  return (
    <AuthShell seoTitle={copy.seoTitle} path="/contact-us/confirm" title={copy.title}>
      <LinkResult
        phase={link.phase}
        working={copy.working}
        error={link.error}
        onRetry={link.retry}
        done={{
          title: copy.done.title,
          body: <p>{ref ? withReference(copy.done.body, ref) : copy.done.bodyNoRef}</p>,
          actions: (
            <>
              <AppLink to="/shop" className={primary}>
                {copy.done.browse}
              </AppLink>
              <AppLink to="/contact-us" className={glass}>
                {copy.done.again}
              </AppLink>
            </>
          ),
        }}
        invalid={{
          title: copy.invalid.title,
          body: <p>{copy.invalid.body}</p>,
          actions: (
            <AppLink to="/contact-us" className={primary}>
              {copy.invalid.contact}
            </AppLink>
          ),
        }}
      />
    </AuthShell>
  );
}
