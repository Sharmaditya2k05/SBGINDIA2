/**
 * YouTube addresses (D-333). The home page can show one video that an admin picks by pasting a link; the link
 * can be written in many ways (`watch?v=`, `youtu.be/`, `/embed/`, `/shorts/`, with tracking parameters, a
 * playlist, a start time …). Only two facts are kept: the 11-character video id and an optional start second.
 * Everything else is dropped, and anything that is not a YouTube video address is refused.
 *
 * Pure and dependency-free on purpose: the API validates with it and the web page reuses it, and it must stay
 * out of Zod (the first page's JavaScript never loads Zod).
 */

export interface YouTubeVideo {
  /** The 11-character video id. */
  id: string;
  /** Where playback starts, in whole seconds; `null` = from the beginning. */
  start: number | null;
}

const ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;
/** Hosts whose paths carry a video: the site itself, its mobile / music faces and the privacy-friendly embed host. */
const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
]);
const SHORT_HOSTS = new Set(['youtu.be', 'www.youtu.be']);
/** `/embed/videoseries?list=…` is a playlist, but "videoseries" happens to be 11 characters long. */
const NOT_AN_ID = new Set(['videoseries']);
const PATH_PREFIXES = new Set(['embed', 'shorts', 'live', 'v']);
/** Twelve hours: a start time further in than that is a typo, not a wish. */
const MAX_START_SECONDS = 12 * 3600;
const MAX_INPUT_LENGTH = 2048;

/** `90`, `90s`, `1m30s`, `1h2m3s` (YouTube's own forms) → seconds; anything else → `null`. */
export function parseStartTime(raw: string | null | undefined): number | null {
  if (!raw) return null;
  const text = raw.trim().toLowerCase();
  let seconds: number;
  if (/^\d{1,6}s?$/.test(text)) {
    seconds = Number.parseInt(text, 10);
  } else {
    const match = /^(?:(\d{1,3})h)?(?:(\d{1,4})m)?(?:(\d{1,6})s)?$/.exec(text);
    if (!match || (match[1] === undefined && match[2] === undefined && match[3] === undefined)) {
      return null;
    }
    seconds =
      Number.parseInt(match[1] ?? '0', 10) * 3600 +
      Number.parseInt(match[2] ?? '0', 10) * 60 +
      Number.parseInt(match[3] ?? '0', 10);
  }
  return seconds > 0 && seconds <= MAX_START_SECONDS ? seconds : null;
}

const validId = (value: string | undefined): string | null =>
  value !== undefined && ID_PATTERN.test(value) && !NOT_AN_ID.has(value.toLowerCase())
    ? value
    : null;

/**
 * The video in a pasted YouTube address, or `null` when it is not (or not clearly) a YouTube video. A playlist
 * address without a video, a channel, the YouTube home page, other sites and bare ids are all `null`.
 */
export function parseYouTubeUrl(input: unknown): YouTubeVideo | null {
  if (typeof input !== 'string') return null;
  let text = input.trim();
  if (text === '' || text.length > MAX_INPUT_LENGTH) return null;
  // eslint-disable-next-line no-control-regex -- refusing control characters is the point
  if (/[\u0000-\u001f\u007f\s]/.test(text)) return null;
  // people copy "youtu.be/…" and "www.youtube.com/…" without the scheme
  if (!/^[a-z][a-z0-9+.-]*:/i.test(text)) text = `https://${text}`;

  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  if (url.username !== '' || url.password !== '' || url.port !== '') return null;
  const host = url.hostname.toLowerCase();
  const segments = url.pathname.split('/').filter((segment) => segment !== '');

  let id: string | null = null;
  if (SHORT_HOSTS.has(host)) {
    id = validId(segments[0]);
  } else if (YOUTUBE_HOSTS.has(host)) {
    const first = segments[0]?.toLowerCase();
    if (first === 'watch') id = validId(url.searchParams.get('v') ?? undefined);
    else if (first !== undefined && PATH_PREFIXES.has(first)) id = validId(segments[1]);
  }
  if (id === null) return null;

  const hash = new URLSearchParams(url.hash.replace(/^#/, ''));
  const start =
    parseStartTime(url.searchParams.get('t')) ??
    parseStartTime(url.searchParams.get('start')) ??
    parseStartTime(hash.get('t'));
  return { id, start };
}

/** The one address form that is stored and shown back: `https://www.youtube.com/watch?v=ID[&t=Ns]`. */
export function youtubeWatchUrl(video: YouTubeVideo): string {
  return `https://www.youtube.com/watch?v=${video.id}${video.start === null ? '' : `&t=${String(video.start)}s`}`;
}

/** `watch?v=` form of whatever was pasted, or `null` when it is not a YouTube video. */
export function normaliseYouTubeUrl(input: unknown): string | null {
  const video = parseYouTubeUrl(input);
  return video === null ? null : youtubeWatchUrl(video);
}

/**
 * The privacy-friendly player address (no cookies until the visitor plays). `autoplay=1` is only ever used after
 * the visitor pressed Play on the site's own poster.
 */
export function youtubeEmbedUrl(video: YouTubeVideo, options: { autoplay?: boolean } = {}): string {
  const params = new URLSearchParams();
  if (options.autoplay === true) params.set('autoplay', '1');
  params.set('rel', '0');
  if (video.start !== null) params.set('start', String(video.start));
  return `https://www.youtube-nocookie.com/embed/${video.id}?${params.toString()}`;
}
