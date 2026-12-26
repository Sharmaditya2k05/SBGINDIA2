import { Play } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { parseYouTubeUrl, youtubeEmbedUrl, youtubeWatchUrl } from '@sbg/shared/utils';
import type { YouTubeVideo } from '@sbg/shared/utils';
import { buttonClasses } from '@/components/ui/button-classes';
import { Section } from '@/components/ui/Section';
import { usePublicSettings } from '@/lib/site/public-settings';
import { Reveal } from '@/motion/Reveal';
import './home-video.css';

interface VideoCopy {
  title: string;
  /** The accessible name of the frame. */
  frame: string;
  /** The title of the player once it is loaded. */
  playerTitle: string;
  play: string;
  note: string;
  open: string;
  opensInNewTab: string;
}

const content = {
  title: 'Watch our story.',
  frame: 'Video',
  playerTitle: 'Our video on YouTube',
  play: 'Play video',
  note: 'This video is from YouTube. It loads only after you press Play.',
  open: 'Open on YouTube',
  opensInNewTab: '(opens in a new tab)',
} satisfies VideoCopy;

export interface HomeVideoProps {
  tone?: 'bg' | 'surface';
}

/**
 * The firm's own video (D-333), chosen in the back-office under "Site content → Home video" and delivered with
 * the public settings as a YouTube address. The same rule as the map (D-316): nothing is asked of YouTube until
 * the visitor presses Play. Until then the frame is a dark stone-coloured panel drawn in CSS (no thumbnail is
 * fetched from anywhere) with one large Play button; pressing it swaps in YouTube's no-cookie player. With no
 * video set — or a stored address that is not a YouTube video — nothing renders, so the page never shows an
 * empty box. A plain "Open on YouTube" link is always there as a fallback.
 */
export function HomeVideo({ tone = 'bg' }: HomeVideoProps): ReactElement | null {
  const { homeVideoUrl } = usePublicSettings();
  const video = useMemo(() => parseYouTubeUrl(homeVideoUrl), [homeVideoUrl]);
  if (video === null) return null;
  // keyed, so a changed video starts again from the poster instead of playing the old one
  return <HomeVideoBand key={video.id} video={video} tone={tone} />;
}

function HomeVideoBand({
  video,
  tone,
}: {
  video: YouTubeVideo;
  tone: 'bg' | 'surface';
}): ReactElement {
  const copy = content;
  const [playing, setPlaying] = useState(false);
  const player = useRef<HTMLIFrameElement>(null);

  // the Play button is gone once pressed: put the keyboard where the video is
  useEffect(() => {
    if (playing) player.current?.focus();
  }, [playing]);

  return (
    <Section tone={tone} divider={false} align="center" title={copy.title} className="home-video">
      <Reveal variant="rise" className="home-video__frame" role="group" aria-label={copy.frame}>
        {playing ? (
          <iframe
            ref={player}
            title={copy.playerTitle}
            src={youtubeEmbedUrl(video, { autoplay: true })}
            loading="lazy"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            sandbox="allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox"
          />
        ) : (
          <div className="home-video__poster on-dark" data-no-justify>
            <button
              type="button"
              className="home-video__play"
              onClick={() => {
                setPlaying(true);
              }}
            >
              <span className="home-video__disc" aria-hidden="true">
                <Play size={32} fill="currentColor" />
              </span>
              <span className="home-video__label">{copy.play}</span>
            </button>
          </div>
        )}
      </Reveal>
      <p className="home-video__note">
        <span>{copy.note}</span>{' '}
        <a
          className={buttonClasses({ variant: 'ghost', size: 'sm' })}
          href={youtubeWatchUrl(video)}
          target="_blank"
          rel="noopener noreferrer"
        >
          {copy.open}
          <span className="sr-only"> {copy.opensInNewTab}</span>
        </a>
      </p>
    </Section>
  );
}
