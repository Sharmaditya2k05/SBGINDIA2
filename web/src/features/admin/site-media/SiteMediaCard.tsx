import { Film, ImagePlus, Images, RotateCcw } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { SITE_MEDIA_LIMITS } from '@sbg/shared/constants';
import type { SiteMediaSlotInfo } from '@sbg/shared/constants';
import type { SiteMediaItem } from '@sbg/shared/schemas';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { StatusPill } from '@/components/ui/StatusPill';
import { SwitchField } from '@/components/ui/Switch';
import { MediaPicker } from '@/features/admin/media/MediaPicker';
import { errorText } from '@/lib/admin/products/errors';
import { IMAGE_ACCEPT, UPLOAD_MAX_LABEL } from '@/lib/admin/media/format';
import {
  useResetSiteMedia,
  useUpdateSiteMedia,
  useUploadSiteMedia,
} from '@/lib/admin/super/site-media';
import { toastError, toastSuccess } from '@/lib/toast';
import { ORIGINALS } from './originals';

const VIDEO_ACCEPT = 'video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm';
const LOGO_ACCEPT = 'image/png,image/svg+xml,image/webp,image/jpeg,.svg';
const VIDEO_MAX_MB = SITE_MEDIA_LIMITS.videoMaxBytes / (1024 * 1024);
const LIVE_SOON = 'The website is rebuilding. It shows the change in a few minutes.';

type Kind = 'picture' | 'video';

/** Too big or too small is said before anything is sent; everything else is checked by the server, by content. */
function refuse(file: File, kind: Kind, info: SiteMediaSlotInfo): string | null {
  if (file.size === 0) return 'This file is empty. Please choose another one.';
  const max =
    kind === 'video'
      ? SITE_MEDIA_LIMITS.videoMaxBytes
      : info.kind === 'logo'
        ? SITE_MEDIA_LIMITS.logoMaxBytes
        : undefined;
  return max !== undefined && file.size > max
    ? `This file is too big. The most we can take is ${String(max / (1024 * 1024))} MB.`
    : null;
}

function Preview({ info, item }: { info: SiteMediaSlotInfo; item: SiteMediaItem }) {
  const image = item.live?.image?.src ?? ORIGINALS[item.slot];
  const film = item.live?.film;
  return (
    <div
      className="sm-preview"
      data-kind={info.kind}
      data-dark={item.slot === 'logo.dark' || undefined}
    >
      {film ? (
        // silent by design: the server removes the sound
        <video
          key={film.small}
          src={film.small}
          poster={image}
          muted
          loop
          playsInline
          controls
          preload="none"
          aria-label={`Video: ${info.page}, ${info.name}`}
        />
      ) : (
        <img
          src={image}
          alt={`Now shown: ${info.page}, ${info.name}`}
          loading="lazy"
          decoding="async"
        />
      )}
    </div>
  );
}

/** One place on the website: what it shows now, and the buttons to change it. */
export function SiteMediaCard({
  info,
  item,
  videoReady,
}: {
  info: SiteMediaSlotInfo;
  item: SiteMediaItem;
  videoReady: boolean;
}) {
  const upload = useUploadSiteMedia();
  const update = useUpdateSiteMedia();
  const reset = useResetSiteMedia();
  const pictureInput = useRef<HTMLInputElement | null>(null);
  const videoInput = useRef<HTMLInputElement | null>(null);
  const headingId = useId();
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [asking, setAsking] = useState(false);
  const [alt, setAlt] = useState(item.alt ?? '');

  const preparing = item.job?.state === 'processing';
  const busy = upload.isPending || update.isPending || reset.isPending;
  const inPage = info.kind === 'hero' || info.kind === 'picture';
  const hasFilm = item.hasVideo || (info.builtInFilm === true && item.picture === null);

  const send = async (kind: Kind, file: File | undefined): Promise<void> => {
    if (!file) return;
    const problem = refuse(file, kind, info);
    setError(problem);
    if (problem) return;
    setProgress(0);
    try {
      await upload.mutateAsync({ slot: item.slot, kind, file, onProgress: setProgress });
      if (kind === 'video') toastSuccess('Video received', 'We are preparing it now.');
      else toastSuccess('Saved', LIVE_SOON);
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      setProgress(null);
    }
  };

  const change = async (body: Parameters<typeof update.mutateAsync>[0]['body']): Promise<void> => {
    setError(null);
    try {
      await update.mutateAsync({ slot: item.slot, body });
      toastSuccess('Saved', LIVE_SOON);
    } catch (cause) {
      toastError('It could not be saved', errorText(cause));
    }
  };

  return (
    <article className="sm-card" aria-labelledby={headingId}>
      <Preview info={info} item={item} />
      <div className="sm-card__body">
        <div className="sm-card__head">
          <h3 id={headingId} className="sm-card__title">
            {info.name}
          </h3>
          <StatusPill tone={preparing ? 'warn' : item.changed ? 'success' : 'neutral'}>
            {preparing ? 'Preparing video' : item.changed ? 'Yours' : 'Original'}
          </StatusPill>
        </div>
        <p className="sm-card__note">{info.where}.</p>
        <p className="sm-card__note sm-card__note--size">
          {info.size}
          {info.kind === 'hero'
            ? `. Video: MP4, MOV or WebM, up to ${String(VIDEO_MAX_MB)} MB and ${String(SITE_MEDIA_LIMITS.videoMaxSeconds)} seconds, without sound.`
            : info.kind === 'logo'
              ? '.'
              : `, up to ${UPLOAD_MAX_LABEL}.`}
        </p>

        <div className="sm-card__actions">
          <Button
            size="sm"
            disabled={busy}
            loading={upload.isPending && upload.variables.kind === 'picture'}
            onClick={() => pictureInput.current?.click()}
          >
            <ImagePlus size={16} aria-hidden="true" />
            {info.kind === 'logo' ? 'Upload logo' : 'Upload picture'}
          </Button>
          {info.kind === 'hero' ? (
            <Button
              size="sm"
              variant="outline"
              disabled={busy || preparing || !videoReady}
              loading={preparing || (upload.isPending && upload.variables.kind === 'video')}
              onClick={() => videoInput.current?.click()}
            >
              <Film size={16} aria-hidden="true" />
              Upload video
            </Button>
          ) : null}
          {inPage ? (
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() => {
                setPicking(true);
              }}
            >
              <Images size={16} aria-hidden="true" />
              Photo library
            </Button>
          ) : null}
          {item.changed || item.job ? (
            <Button
              size="sm"
              variant="ghost"
              disabled={busy}
              onClick={() => {
                setAsking(true);
              }}
            >
              <RotateCcw size={16} aria-hidden="true" />
              Back to original
            </Button>
          ) : null}
        </div>

        <input
          ref={pictureInput}
          className="sr-only"
          type="file"
          tabIndex={-1}
          aria-hidden="true"
          data-testid={`picture-${item.slot}`}
          accept={info.kind === 'logo' ? LOGO_ACCEPT : IMAGE_ACCEPT}
          onChange={(event) => {
            void send('picture', event.target.files?.[0]);
            event.target.value = '';
          }}
        />
        {info.kind === 'hero' ? (
          <input
            ref={videoInput}
            className="sr-only"
            type="file"
            tabIndex={-1}
            aria-hidden="true"
            data-testid={`video-${item.slot}`}
            accept={VIDEO_ACCEPT}
            onChange={(event) => {
              void send('video', event.target.files?.[0]);
              event.target.value = '';
            }}
          />
        ) : null}

        {progress !== null ? (
          <div className="sm-progress">
            <progress value={progress} max={1} aria-label="Upload progress" />
            <span>{progress < 1 ? `${String(Math.round(progress * 100))} %` : 'Checking…'}</span>
          </div>
        ) : null}
        {preparing ? (
          <p className="sm-card__note" role="status">
            Preparing {item.job?.filename}. This takes a minute or two, and you can leave this page.
            The website shows the old one until it is ready.
          </p>
        ) : null}
        {(error ?? (item.job?.state === 'failed' ? item.job.error : null)) ? (
          <p className="sm-card__error" role="alert">
            {error ?? item.job?.error}
          </p>
        ) : null}

        {info.kind === 'hero' && hasFilm ? (
          <SwitchField
            label="Play the video"
            checked={item.showVideo}
            disabled={busy}
            onCheckedChange={(showVideo) => {
              void change({ showVideo });
            }}
          />
        ) : null}

        {info.kind === 'picture' ? (
          <form
            className="sm-alt"
            onSubmit={(event) => {
              event.preventDefault();
              void change({ alt });
            }}
          >
            <Field
              label="What the picture shows"
              hint="For Google and for people who cannot see it."
            >
              {(control) => (
                <Input
                  {...control}
                  value={alt}
                  maxLength={SITE_MEDIA_LIMITS.altMax}
                  onChange={(event) => {
                    setAlt(event.target.value);
                  }}
                />
              )}
            </Field>
            {alt.trim() !== (item.alt ?? '') ? (
              <Button type="submit" size="sm" variant="outline" loading={update.isPending}>
                Save words
              </Button>
            ) : null}
          </form>
        ) : null}
      </div>

      <MediaPicker
        open={picking}
        onOpenChange={setPicking}
        multiple={false}
        title={`Choose a picture: ${info.page}, ${info.name}`}
        onSelect={(assets) => {
          const chosen = assets[0];
          if (chosen) void change({ assetId: chosen.id });
        }}
      />
      <ConfirmDialog
        open={asking}
        onOpenChange={setAsking}
        title="Go back to the original?"
        description="The website shows its original here again. Your pictures stay in the photo library. An uploaded video or logo has to be uploaded again if you want it back."
        confirmLabel="Back to original"
        onConfirm={async () => {
          await reset.mutateAsync(item.slot);
          setAlt('');
          setError(null);
          toastSuccess('The original is back', LIVE_SOON);
        }}
      />
    </article>
  );
}
