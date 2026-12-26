import { Controller } from 'react-hook-form';
import { Panel } from '@/components/ui/PageHeader';
import { SwitchField } from '@/components/ui/Switch';
import { LastChanged } from './ContactPanel';
import type { SettingsPanelProps } from './ContactPanel';
import './super.css';

/**
 * Site switches. *Newsletter* is stored for a sign-up form the site does not have yet.
 */
export function FeaturesPanel({ form, saved }: SettingsPanelProps) {
  const { control } = form;
  return (
    <Panel
      title="Site features"
      description="Switch parts of the site on or off. A saved change shows to visitors within seconds."
    >
      <LastChanged saved={saved} prefix="flags." />
      <div className="sup-switches">
        <div>
          <Controller
            control={control}
            name="flags.newsletter"
            render={({ field }) => (
              <SwitchField
                label="Show the newsletter sign-up"
                checked={field.value}
                onCheckedChange={field.onChange}
                aria-describedby="sup-flag-newsletter"
              />
            )}
          />
          <p id="sup-flag-newsletter" className="sup-note">
            Stored for the newsletter sign-up. The site has no sign-up form yet, so this changes
            nothing visitors can see today.
          </p>
        </div>
      </div>
    </Panel>
  );
}
