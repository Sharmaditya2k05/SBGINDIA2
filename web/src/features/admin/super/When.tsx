import { useFormatters } from '@/lib/i18n';
import './super.css';

export interface WhenProps {
  /** ISO-8601 timestamp, or `null` for "never". */
  value: string | null | undefined;
  /** What to say for `null`. */
  never?: string;
  className?: string;
  /** Show the time as well as the date. */
  withTime?: boolean;
}

/**
 * A moment for people, in the visitor's time zone — "3 Oct 2026, 4:12 pm" — with the exact ISO time
 * in `dateTime` and `title` for everything else.
 */
export function When({ value, never = 'Never', className, withTime = true }: WhenProps) {
  const { formatDate } = useFormatters();
  if (!value) return <span className={className ?? 'sup-muted'}>{never}</span>;
  return (
    <time dateTime={value} title={value} {...(className ? { className } : {})}>
      {formatDate(
        value,
        withTime ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'medium' },
      )}
    </time>
  );
}
