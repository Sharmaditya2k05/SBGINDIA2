/** Arrow keys move the divider by this many percent; Page Up / Down by twice as much. */
export const SLIDER_STEP = 5;

export const clampPercent = (value: number): number =>
  value < 0 ? 0 : value > 100 ? 100 : Math.round(value * 100) / 100;

/** Where a pointer at `clientX` is across a stage that starts at `left` and is `width` wide, 0‥100. */
export function percentAt(clientX: number, left: number, width: number): number {
  if (width <= 0) return 50;
  return clampPercent(((clientX - left) / width) * 100);
}

/**
 * The keyboard contract of a horizontal slider (WAI-ARIA APG): ←/↓ and →/↑ move by `SLIDER_STEP`,
 * Page Up / Down by twice that, Home / End jump to the ends. Returns `null` for any other key.
 */
export function valueAfterKey(key: string, value: number): number | null {
  switch (key) {
    case 'ArrowLeft':
    case 'ArrowDown':
      return clampPercent(value - SLIDER_STEP);
    case 'ArrowRight':
    case 'ArrowUp':
      return clampPercent(value + SLIDER_STEP);
    case 'PageDown':
      return clampPercent(value - 2 * SLIDER_STEP);
    case 'PageUp':
      return clampPercent(value + 2 * SLIDER_STEP);
    case 'Home':
      return 0;
    case 'End':
      return 100;
    default:
      return null;
  }
}
