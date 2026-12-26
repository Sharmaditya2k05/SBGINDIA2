import { CircleAlert } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import type { AdminSettingsResponse } from '@sbg/shared/schemas';
import { Button } from '@/components/ui/Button';
import { UnsavedChangesGuard } from '@/components/ui/UnsavedChangesGuard';
import { useSaveSettings } from '@/lib/admin/super/hooks';
import {
  describeSettings,
  diffSettings,
  settingsFieldFor,
  settingsResolver,
  settingsUpdate,
  toSettingsValues,
} from '@/lib/admin/super/settings-form';
import type { SettingsFormValues } from '@/lib/admin/super/settings-form';
import { errorText } from '@/lib/admin/taxonomy/errors';
import { applyApiErrors } from '@/lib/admin/taxonomy/forms';
import { toastSuccess } from '@/lib/toast';
import { Disclosure } from '../shell/Disclosure';
import { ContactPanel } from './ContactPanel';
import { FeaturesPanel } from './FeaturesPanel';
import { SecurityPanel } from './SecurityPanel';
import { SocialPanel } from './SocialPanel';
import './super.css';

/**
 * The settings as one form in themed panels. Saving sends **only the keys that really changed** (a
 * partial update — everything else is left alone and never audited), the answer replaces what is
 * shown, and the success toast names what changed. Leaving with unsaved edits asks first.
 */
export function SettingsForm({ response }: { response: AdminSettingsResponse }) {
  const save = useSaveSettings();
  const [saved, setSaved] = useState(response);
  const [failure, setFailure] = useState<string | undefined>(undefined);
  const defaults = useMemo(() => toSettingsValues(saved.settings), [saved]);

  const form = useForm<SettingsFormValues>({
    resolver: settingsResolver(saved.settings),
    defaultValues: defaults,
    mode: 'onTouched',
  });
  const { control, handleSubmit, setError, reset, formState } = form;
  const values = useWatch({ control }) as SettingsFormValues;
  const { changed } = diffSettings(values, saved.settings);
  const dirty = changed.length > 0;

  const onSubmit = async (submitted: SettingsFormValues): Promise<void> => {
    setFailure(undefined);
    const { body, changed: keys } = settingsUpdate(submitted, saved.settings);
    if (keys.length === 0) return;
    try {
      const answer = await save.mutateAsync(body);
      setSaved(answer);
      reset(toSettingsValues(answer.settings));
      toastSuccess(
        keys.length === 1 ? 'Setting saved' : `${String(keys.length)} settings saved`,
        describeSettings(keys),
      );
    } catch (error) {
      const {
        form: message,
        hasFieldIssues,
        unplaced,
      } = applyApiErrors(error, setError, settingsFieldFor(submitted));
      if (!hasFieldIssues) setFailure(unplaced[0] ?? message ?? errorText(error));
    }
  };

  const message = failure ?? formState.errors.root?.['server']?.message;

  return (
    <form
      className="sup-settings"
      noValidate
      onSubmit={(event) => {
        void handleSubmit(onSubmit)(event);
      }}
    >
      <UnsavedChangesGuard when={dirty} />
      <ContactPanel form={form} saved={saved} />
      <SocialPanel form={form} saved={saved} />
      <FeaturesPanel form={form} saved={saved} />
      <Disclosure summary="More options: security rules" forceOpen={Boolean(formState.errors.auth)}>
        <SecurityPanel form={form} saved={saved} />
      </Disclosure>

      <div
        className="sup-savebar"
        data-dirty={dirty || undefined}
        role="region"
        aria-label="Save settings"
      >
        {message ? (
          <p className="tax-form-error sup-savebar__error" role="alert">
            <CircleAlert size={18} aria-hidden="true" />
            <span>{message}</span>
          </p>
        ) : null}
        <div className="sup-savebar__row">
          <p className="sup-savebar__state" role="status">
            {dirty
              ? `Unsaved: ${describeSettings(changed)}`
              : 'Everything is saved. Only the settings you change are saved.'}
          </p>
          <div className="sup-savebar__actions">
            <Button
              variant="ghost"
              disabled={!dirty || save.isPending}
              onClick={() => {
                reset(defaults);
                setFailure(undefined);
              }}
            >
              Discard changes
            </Button>
            <Button type="submit" disabled={!dirty} loading={save.isPending}>
              Save settings
            </Button>
          </div>
        </div>
      </div>
    </form>
  );
}
