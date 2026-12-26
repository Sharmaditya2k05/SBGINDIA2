import { AppLink } from '@/components/ui/AppLink';
import { buttonClasses } from '@/components/ui/button-classes';
import { PageHeader } from '@/components/ui/PageHeader';
import { Seo } from '@/lib/seo';

/** An unknown address under `/admin/*`: stays inside the back-office instead of the public 404. */
export function Component() {
  return (
    <>
      <Seo title="Page not found" noindex path="/admin" />
      <PageHeader
        title="Page not found"
        description="There is no back-office page at this address."
        actions={
          <AppLink to="/admin" className={buttonClasses({ variant: 'primary' })}>
            Back to the dashboard
          </AppLink>
        }
      />
    </>
  );
}
