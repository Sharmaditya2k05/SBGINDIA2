import { ImageOff } from 'lucide-react';
import './ui.css';

export interface ThumbProps {
  /** A small public derivative (`asset.thumbUrl`, `coverThumb.url`); `null` = no image. */
  url: string | null | undefined;
  /** The image's dominant colour, shown while it loads. */
  color?: string | null | undefined;
  /** Side length in px. */
  size?: number;
  /** Describes the picture; empty (the default) when the name next to it already does. */
  alt?: string;
}

/** A fixed-size square thumbnail with its size on the element (no layout shift) and a calm empty state. */
export function Thumb({ url, color, size = 48, alt = '' }: ThumbProps) {
  if (!url) {
    return (
      <span
        className="tax-thumb tax-thumb--empty"
        style={{ width: size, height: size }}
        role={alt ? 'img' : undefined}
        aria-label={alt || undefined}
        aria-hidden={alt ? undefined : true}
      >
        <ImageOff size={Math.round(size / 2.5)} aria-hidden="true" />
      </span>
    );
  }
  return (
    <img
      className="tax-thumb"
      src={url}
      alt={alt}
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      style={color ? { backgroundColor: color } : undefined}
    />
  );
}
