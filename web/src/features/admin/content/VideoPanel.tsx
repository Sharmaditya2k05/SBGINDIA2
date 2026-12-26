import { CircleCheck, ExternalLink } from 'lucide-react';
import { useState } from 'react';
import type { YouTubeVideo } from '@sbg/shared/utils';
import { Button } from '@/components/ui/Button';
import { buttonClasses } from '@/components/ui/button-classes';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Panel } from '@/components/ui/PageHeader';
import { ChangedBanner, SaveError } from './PanelFooter';
import type { VideoSection } from './use-video-section';
import './content.css';

/** "1:30" / "1:02:03" for a start second. */
function clock(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const two = (n: number): string => String(n).padStart(2, '0');
  return h > 0 ? `${String(h)}:${two(m)}:${two(s)}` : `${String(m)}:${two(s)}`;
}

function Found({ video }: { video: YouTubeVideo }) {
  return (
    <p className="cnt-video__found" role="status">
      <CircleCheck size={18} aria-hidden="true" />
      <span>
        We found the video ✓ <span className="cnt-video__id">({video.id})</span>
        {video.start === null ? null : <> It will start at {clock(video.start)}.</>}
      </span>
    </p>
  );
}

/**
 * The video on the home page, in one box: paste a YouTube link, see at once whether it is a video we can
 * show, then Save. "Remove video" (after a question) takes it off the page again. Anyone who can edit
 * the home page (Admin or Super Admin) can do this; it is live on the site as soon as it is saved.
 */
export function VideoPanel({ section }: { section: VideoSection }) {
  const { check } = section;
  const [removing, setRemoving] = useState(false);
  return (
    <Panel
      title="Home video"
      description="A YouTube video for the home page. Visitors see a picture with a Play button. Nothing is sent to YouTube until they press Play."
    >
      {section.conflict ? <ChangedBanner what="video" onReload={section.reload} /> : null}
      <form
        className="cnt-video"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (section.canSave && section.dirty) void section.save();
        }}
      >
        <p className="cnt-video__state">
          {section.current === null
            ? 'No video is shown on the home page.'
            : 'The home page shows a video.'}
          {section.current === null ? null : (
            <>
              {' '}
              <a
                href={section.current}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClasses({ variant: 'ghost', size: 'sm' })}
              >
                See it on YouTube
                <ExternalLink size={16} aria-hidden="true" />
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </>
          )}
        </p>
        <Field
          label="Paste a YouTube link"
          error={
            check.kind === 'notYouTube'
              ? 'This is not a YouTube link. Copy the address of a YouTube video and paste it here.'
              : undefined
          }
          hint="On YouTube, open your video, press Share, copy the link, and paste it here."
        >
          {(c) => (
            <Input
              {...c}
              type="text"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              placeholder="https://www.youtube.com/watch?v=…"
              value={section.text}
              onChange={(event) => {
                section.setText(event.target.value);
              }}
            />
          )}
        </Field>
        {check.kind === 'found' ? <Found video={check.video} /> : null}

        <SaveError message={section.error} />
        <div className="cnt-footer">
          <p className="cnt-footer__state" role="status">
            {section.dirty ? 'You have unsaved changes.' : 'Everything is saved.'}
          </p>
          <div className="cnt-footer__actions">
            {section.current === null ? null : (
              <Button
                variant="ghost"
                disabled={section.saving}
                onClick={() => {
                  setRemoving(true);
                }}
              >
                Remove video
              </Button>
            )}
            <Button
              variant="ghost"
              disabled={!section.dirty || section.saving}
              onClick={section.discard}
            >
              Discard changes
            </Button>
            <Button
              type="submit"
              disabled={!section.dirty || !section.canSave}
              loading={section.saving}
            >
              Save video
            </Button>
          </div>
        </div>
      </form>
      <ConfirmDialog
        open={removing}
        onOpenChange={setRemoving}
        tone="danger"
        title="Take the video off the home page?"
        description="Visitors will not see the video any more. You can add a video again later."
        confirmLabel="Remove video"
        cancelLabel="Keep the video"
        onConfirm={() => section.remove()}
      />
    </Panel>
  );
}
