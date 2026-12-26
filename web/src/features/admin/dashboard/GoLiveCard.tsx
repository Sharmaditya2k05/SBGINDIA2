import { CircleCheck, Rocket, ShieldCheck } from 'lucide-react';
import { useId, useState } from 'react';
import { GO_LIVE_CHECKBOX_LABEL, GO_LIVE_RESPONSIBILITY_LABEL } from '@sbg/shared/constants';
import { Button } from '@/components/ui/Button';
import { CheckboxField } from '@/components/ui/Checkbox';
import { useConfirmGoLive, useGoLive } from '@/lib/admin/super/go-live';
import { errorText } from '@/lib/admin/products/errors';
import { useFormatters } from '@/lib/i18n';
import { toastSuccess } from '@/lib/toast';

/**
 * Super Admin only (D-382): "Make the website live". While the website is in testing — every public page carries the red
 * testing strip — it shows the two confirmation texts (the review, and who is responsible for the content, D-394), a tick box
 * for each and a button; the button works only once both are ticked.
 * Pressing it saves the confirmation (who, when, the exact wording), turns the website live and removes the strip. Once live
 * it shrinks to one line saying who confirmed and when; if the wording has changed since, the card asks for the new wording
 * and the website stays live. It draws nothing while loading or if the state cannot be read: the
 * rest of the home page never depends on it.
 */
export function GoLiveCard() {
  const { formatDate } = useFormatters();
  const status = useGoLive(true);
  const confirm = useConfirmGoLive();
  const [checked, setChecked] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const checkId = useId();
  const acceptId = useId();

  const data = status.data;
  if (!data) return null;

  if (data.live && !data.needsConfirmation) {
    const who = data.confirmation;
    return (
      <section className="adm-golive adm-golive--live" aria-labelledby="golive-heading">
        <CircleCheck size={22} aria-hidden="true" />
        <div>
          <h2 id="golive-heading" className="adm-golive__title">
            The website is live
          </h2>
          {who ? (
            <p className="adm-golive__note">
              Confirmed by {who.name} ({who.email}) on{' '}
              <time dateTime={who.confirmedAt}>
                {formatDate(who.confirmedAt, { dateStyle: 'medium', timeStyle: 'short' })}
              </time>
              .
            </p>
          ) : null}
        </div>
      </section>
    );
  }

  const again = data.live;

  return (
    <section className="adm-golive" aria-labelledby="golive-heading">
      <div className="adm-golive__head">
        <span className="adm-golive__icon" aria-hidden="true">
          {again ? <ShieldCheck size={22} /> : <Rocket size={22} />}
        </span>
        <div>
          <h2 id="golive-heading" className="adm-golive__title">
            {again ? 'Please confirm the new wording' : 'Make the website live'}
          </h2>
          <p className="adm-golive__note">
            {again
              ? 'The website is live and stays live. The confirmation text has changed, so please read it and confirm it again.'
              : 'The website is in testing. Every public page shows a red testing strip. When you have checked everything, confirm below to open the website to the public.'}
          </p>
        </div>
      </div>

      <blockquote className="adm-golive__statement">{data.statement.text}</blockquote>

      <CheckboxField
        id={checkId}
        label={GO_LIVE_CHECKBOX_LABEL}
        checked={checked}
        disabled={confirm.isPending}
        onCheckedChange={(next) => {
          setChecked(next === true);
        }}
      />

      <blockquote className="adm-golive__statement">{data.statement.responsibility}</blockquote>

      <CheckboxField
        id={acceptId}
        label={GO_LIVE_RESPONSIBILITY_LABEL}
        checked={accepted}
        disabled={confirm.isPending}
        onCheckedChange={(next) => {
          setAccepted(next === true);
        }}
      />

      {confirm.isError ? (
        <p className="adm-golive__error" role="alert">
          {errorText(confirm.error)}
        </p>
      ) : null}

      <div className="adm-golive__actions">
        <Button
          disabled={!checked || !accepted}
          loading={confirm.isPending}
          onClick={() => {
            confirm.mutate(data.statement.version, {
              onSuccess: () => {
                setChecked(false);
                setAccepted(false);
                if (again) toastSuccess('Your confirmation is saved', 'The website is still live.');
                else
                  toastSuccess(
                    'The website is live',
                    'Your confirmation is saved. The red testing strip is removed from the pages.',
                  );
              },
            });
          }}
        >
          {again ? 'Confirm' : 'Confirm and go live'}
        </Button>
      </div>
    </section>
  );
}
