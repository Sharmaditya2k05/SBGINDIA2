import { useState } from 'react';
import { parseYouTubeUrl, youtubeWatchUrl } from '@sbg/shared/utils';
import type { YouTubeVideo } from '@sbg/shared/utils';
import type { AdminHomeContent } from '@sbg/shared/schemas';
import { fetchHomeContent } from '@/lib/admin/content/api';
import { HomeContentChangedError, useSaveHomePart } from '@/lib/admin/content/hooks';
import { errorText } from '@/lib/admin/taxonomy/errors';
import { toastSuccess } from '@/lib/toast';

/** What the box holds, in the words the screen uses. */
export type VideoCheck =
  | { kind: 'empty' }
  | { kind: 'found'; video: YouTubeVideo; address: string }
  | { kind: 'notYouTube' };

export function checkVideoText(text: string): VideoCheck {
  if (text.trim() === '') return { kind: 'empty' };
  const video = parseYouTubeUrl(text);
  return video === null
    ? { kind: 'notYouTube' }
    : { kind: 'found', video, address: youtubeWatchUrl(video) };
}

export interface VideoSection {
  /** What is typed in the box. */
  text: string;
  setText: (text: string) => void;
  check: VideoCheck;
  /** The video the home page shows right now (`null` = none). */
  current: string | null;
  /** Something different from what the site shows is typed (and could be saved, or cleared). */
  dirty: boolean;
  /** The box holds a link that can be saved: a YouTube video, or nothing (which takes the video off). */
  canSave: boolean;
  saving: boolean;
  conflict: boolean;
  error: string | undefined;
  save: () => Promise<void>;
  remove: () => Promise<void>;
  discard: () => void;
  reload: () => Promise<void>;
}

/** The "Home video" draft: one box for a YouTube link, checked as it is typed, and its own Save / Remove. */
export function useVideoSection(home: AdminHomeContent): VideoSection {
  const saveMutation = useSaveHomePart();
  const [baseline, setBaseline] = useState<string | null>(home.homeVideoUrl);
  const [text, setText] = useState(home.homeVideoUrl ?? '');
  const [conflict, setConflict] = useState(false);
  const [failure, setFailure] = useState<string | undefined>(undefined);

  const check = checkVideoText(text);
  const target = check.kind === 'found' ? check.address : null;
  const canSave = check.kind !== 'notYouTube';
  // what would be saved differs from what the site shows (a different form of the same link is no change)
  const dirty =
    check.kind === 'notYouTube' ? text.trim() !== (baseline ?? '') : target !== baseline;

  const adopt = (saved: string | null): void => {
    setBaseline(saved);
    setText(saved ?? '');
    setConflict(false);
    setFailure(undefined);
  };

  const send = async (value: string | null, done: string, detail: string): Promise<void> => {
    setFailure(undefined);
    try {
      const saved = await saveMutation.mutateAsync({
        part: 'homeVideoUrl',
        body: { homeVideoUrl: value },
        baseline,
      });
      adopt(saved.homeVideoUrl);
      toastSuccess(done, detail);
    } catch (error) {
      if (error instanceof HomeContentChangedError) {
        setConflict(true);
        return;
      }
      setFailure(errorText(error));
    }
  };

  return {
    text,
    setText: (value) => {
      setText(value);
      setFailure(undefined);
    },
    check,
    current: baseline,
    dirty,
    canSave,
    saving: saveMutation.isPending,
    conflict,
    error: failure,
    save: () =>
      target === null
        ? send(null, 'Video removed', 'The home page no longer shows a video.')
        : send(target, 'Video saved', 'The home page now shows this video.'),
    remove: () => send(null, 'Video removed', 'The home page no longer shows a video.'),
    discard: () => {
      setText(baseline ?? '');
      setFailure(undefined);
    },
    reload: async () => {
      try {
        adopt((await fetchHomeContent()).homeVideoUrl);
      } catch (error) {
        setFailure(errorText(error));
      }
    },
  };
}
