import { PageHeader } from '@/components/ui/PageHeader';
import { LoadErrorState } from '@/features/admin/taxonomy/ui/LoadErrorState';
import { useSettings } from '@/lib/admin/super/hooks';
import { SettingsForm } from './SettingsForm';
import './super.css';

function SettingsSkeleton() {
  return (
    <div className="sup-settings" aria-busy="true" role="status" aria-label="Loading the settings">
      {Array.from({ length: 3 }, (_, index) => (
        <div key={index} className="sup-skeleton">
          <span className="skeleton-line skeleton-line--title sup-skel-lg" />
          <span className="skeleton-line sup-skeleton__line" />
          <span className="skeleton-line sup-skeleton__block" />
        </div>
      ))}
    </div>
  );
}

/**
 * `/admin/super/settings` — contact details, the WhatsApp number, social links, site switches and the
 * security policy. One form, saved as a partial update; what visitors see changes within seconds.
 */
export function SettingsPage() {
  const query = useSettings();
  return (
    <>
      <PageHeader
        title="Settings"
        description="Phone and WhatsApp numbers, e-mail, address, social links and website switches. Change what you need, then press Save. A saved change shows on the website within a few seconds."
      />
      {query.isPending ? (
        <SettingsSkeleton />
      ) : query.data ? (
        <SettingsForm response={query.data} />
      ) : (
        <LoadErrorState
          error={query.error}
          subject="the settings"
          retrying={query.isFetching}
          onRetry={() => {
            void query.refetch();
          }}
        />
      )}
    </>
  );
}
