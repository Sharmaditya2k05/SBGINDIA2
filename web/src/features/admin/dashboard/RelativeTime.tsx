import { useFormatters } from '@/lib/i18n';
import { relativeTime, useNow } from './relative-time';

export interface RelativeTimeProps {
  /** ISO-8601 timestamp. */
  value: string;
  className?: string;
}

/**
 * "5 min ago" for people, the exact moment in `title` and `dateTime` for everything else. Keeps
 * itself current once a minute.
 */
export function RelativeTime({ value, className }: RelativeTimeProps) {
  const now = useNow();
  const { formatDate } = useFormatters();
  return (
    <time
      dateTime={value}
      title={formatDate(value, { dateStyle: 'medium', timeStyle: 'short' })}
      {...(className ? { className } : {})}
    >
      {relativeTime(value, now)}
    </time>
  );
}
