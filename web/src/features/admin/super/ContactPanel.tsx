import { ExternalLink } from 'lucide-react';
import type { UseFormReturn } from 'react-hook-form';
import { useWatch } from 'react-hook-form';
import type { AdminSettingsResponse } from '@sbg/shared/schemas';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Panel } from '@/components/ui/PageHeader';
import { Textarea } from '@/components/ui/Textarea';
import { CharCounter } from '@/features/admin/taxonomy/ui/CharCounter';
import { SETTING_LIMITS, groupUpdatedAt, whatsappPreview } from '@/lib/admin/super/settings-form';
import type { SettingsFormValues } from '@/lib/admin/super/settings-form';
import { When } from './When';
import './super.css';

export interface SettingsPanelProps {
  form: UseFormReturn<SettingsFormValues>;
  /** What the server holds now (the saved link, when each group last changed, what is enforced). */
  saved: AdminSettingsResponse;
}

/** "Last changed 3 Oct 2026" under a group's title, when it ever was. */
export function LastChanged({ saved, prefix }: { saved: AdminSettingsResponse; prefix: string }) {
  const latest = groupUpdatedAt(saved.updatedAt, prefix);
  if (latest === null) return null;
  return (
    <p className="sup-muted sup-panel-meta">
      Last changed <When value={latest} />
    </p>
  );
}

/**
 * How people reach the firm. The WhatsApp number feeds **every** product card's WhatsApp button, the
 * contact page and the quick-contact dock; the e-mail is shown on the contact page and receives the
 * "new enquiry" e-mail when no administrator can.
 */
export function ContactPanel({ form, saved }: SettingsPanelProps) {
  const { register, formState, control } = form;
  const { errors } = formState;
  const contact = errors.contact;
  const typed = useWatch({ control, name: 'contact' });
  const preview = whatsappPreview(typed.whatsappNumber);

  return (
    <Panel
      title="Contact details"
      description="Shown across the site: the contact page, the footer, the WhatsApp buttons."
    >
      <LastChanged saved={saved} prefix="contact." />
      <div className="sup-fields">
        <Field
          label="WhatsApp number"
          required
          error={contact?.whatsappNumber?.message}
          hint={
            <>
              Feeds <strong>every product card’s WhatsApp button</strong>, the contact page and the
              quick-contact buttons, the moment you save. Include the country code, like 91 90247
              80751.
              {preview ? (
                <span className="sup-wa-preview">
                  {' '}
                  Saved as <span className="sup-mono">{preview.digits}</span>; visitors open{' '}
                  <span className="sup-mono">{preview.link}</span>.
                </span>
              ) : null}
            </>
          }
        >
          {(c) => (
            <Input
              {...c}
              type="tel"
              inputMode="tel"
              autoComplete="off"
              aria-required="true"
              {...register('contact.whatsappNumber')}
            />
          )}
        </Field>
        <p className="sup-wa-test">
          <a
            href={saved.whatsappLink}
            target="_blank"
            rel="noopener noreferrer"
            className="sup-textlink"
          >
            Open the saved WhatsApp link
            <ExternalLink size={14} aria-hidden="true" />
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </p>

        <div className="tax-form__pair">
          <Field
            label="Phone"
            optional="optional"
            error={contact?.phone?.message}
            hint="Digits and + ( ) - . / , only."
          >
            {(c) => (
              <Input
                {...c}
                type="tel"
                inputMode="tel"
                autoComplete="off"
                maxLength={SETTING_LIMITS.phone}
                {...register('contact.phone')}
              />
            )}
          </Field>
          <Field
            label="E-mail"
            optional="optional"
            error={contact?.email?.message}
            hint="Shown on the contact page. New enquiries are e-mailed here too when no administrator can get them."
          >
            {(c) => (
              <Input
                {...c}
                type="email"
                inputMode="email"
                autoComplete="off"
                spellCheck={false}
                {...register('contact.email')}
              />
            )}
          </Field>
        </div>

        <Field
          label="Address"
          optional="optional"
          error={contact?.address?.message}
          hint={
            <>
              Each line you type is its own line in the footer and on the contact page.{' '}
              <CharCounter length={typed.address.length} max={SETTING_LIMITS.address} />
            </>
          }
        >
          {(c) => <Textarea {...c} rows={3} {...register('contact.address')} />}
        </Field>
        <Field
          label="Opening hours"
          optional="optional"
          error={contact?.hours?.message}
          hint={
            <>
              The website shows opening hours only when this is filled.{' '}
              <CharCounter length={typed.hours.length} max={SETTING_LIMITS.hours} />
            </>
          }
        >
          {(c) => <Input {...c} autoComplete="off" {...register('contact.hours')} />}
        </Field>
        <Field
          label="Map link"
          optional="optional"
          error={contact?.mapEmbedUrl?.message}
          hint="In Google Maps choose Share → Embed a map, then paste the whole snippet or just the address inside src=“…”. Only Google’s embed is shown unless the site was built to allow another map provider; a visitor sees the map after accepting cookies or pressing “Show the map”."
        >
          {(c) => (
            <Input
              {...c}
              type="text"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              placeholder="https://www.google.com/maps/embed?pb=…"
              {...register('contact.mapEmbedUrl')}
            />
          )}
        </Field>
      </div>
    </Panel>
  );
}
