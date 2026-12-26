import { ChevronsLeftRight } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent, PointerEvent } from 'react';
import { interpolate } from '@/lib/i18n';
import { KitchenArt, SceneArt } from './scene-art';
import type { SceneName } from './scene-art';
import { clampPercent, percentAt, valueAfterKey } from './slider-math';
import { useNearViewport } from './useNearViewport';

export interface BeforeAfterSliderProps {
  /** The place the visitor picked in step 1: the slider compares a plain and a stone version of it. Default: the kitchen. */
  scene?: SceneName;
  /** A photograph of the stone, laid across the counter on the right of the divider. */
  stoneUrl: string;
  /** Accessible name of the slider. */
  label: string;
  plainLabel: string;
  stoneLabel: string;
  hint: string;
  /** `aria-valuetext`, with `{percent}` = how much of the counter shows the stone. */
  valueText: string;
  /** Where the divider starts, in percent from the left. Default 40. */
  initial?: number;
}

/**
 * A before / after comparison of a kitchen counter: plain on the left, the chosen stone on the
 * right, a divider you drag — or focus and move with ← → (±5), Page Up / Down (±10), Home and End.
 * It is a WAI-ARIA slider (`role="slider"`, `aria-valuenow`, `aria-valuetext`). Moving the divider
 * only changes a CSS variable that drives a `transform` (the handle) and a `clip-path` (the
 * reveal); the page still scrolls vertically over it on touch (`touch-action: pan-y`).
 */
export function BeforeAfterSlider({
  scene = 'kitchen',
  stoneUrl,
  label,
  plainLabel,
  stoneLabel,
  hint,
  valueText,
  initial = 40,
}: BeforeAfterSliderProps) {
  // React ids contain characters that are not safe inside `url(#…)`.
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const patternId = `home-stone-${id}`;
  const sheenId = `home-sheen-${id}`;
  const [value, setValue] = useState(clampPercent(initial));
  const stageRef = useRef<HTMLDivElement | null>(null);
  const handleRef = useRef<HTMLDivElement | null>(null);
  // The photograph is fetched when the slider is about to be seen (see `useNearViewport`), not with the page:
  // until then the right-hand counter is as plain as the left-hand one.
  const [nearRef, near] = useNearViewport<HTMLElement>();

  const moveTo = (clientX: number): void => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (rect) setValue(percentAt(clientX, rect.left, rect.width));
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>): void => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    moveTo(event.clientX);
    handleRef.current?.focus({ preventScroll: true });
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>): void => {
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) moveTo(event.clientX);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    const next = valueAfterKey(event.key, value);
    if (next === null) return;
    event.preventDefault();
    setValue(next);
  };

  const rounded = Math.round(value);

  return (
    <figure ref={nearRef} className="home-compare" style={{ '--split': value } as CSSProperties}>
      <div
        ref={stageRef}
        className="home-compare__stage"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
      >
        {scene === 'kitchen' ? (
          <KitchenArt />
        ) : (
          <SceneArt
            scene={scene}
            className="home-compare__art"
            preserveAspectRatio="xMidYMid slice"
          />
        )}
        <div className="home-compare__after">
          {scene !== 'kitchen' ? (
            <SceneArt
              scene={scene}
              stoneImage={stoneUrl}
              className="home-compare__art"
              preserveAspectRatio="xMidYMid slice"
            />
          ) : null}
          {scene === 'kitchen' ? (
            <KitchenArt
              counterFill={near ? `url(#${patternId})` : undefined}
              sheenId={sheenId}
              defs={
                <>
                  {near ? (
                    <pattern
                      id={patternId}
                      patternUnits="userSpaceOnUse"
                      x="0"
                      y="262"
                      width="640"
                      height="60"
                    >
                      <image
                        href={stoneUrl}
                        x="0"
                        y="0"
                        width="640"
                        height="60"
                        preserveAspectRatio="xMidYMid slice"
                      />
                    </pattern>
                  ) : null}
                  <linearGradient id={sheenId} x1="0" y1="0" x2="1" y2="0.35">
                    <stop offset="0" stopColor="#fff" stopOpacity="0" />
                    <stop offset="0.42" stopColor="#fff" stopOpacity="0" />
                    <stop offset="0.5" stopColor="#fff" stopOpacity="0.22" />
                    <stop offset="0.58" stopColor="#fff" stopOpacity="0" />
                    <stop offset="1" stopColor="#fff" stopOpacity="0" />
                  </linearGradient>
                </>
              }
            />
          ) : null}
        </div>

        <span className="home-compare__tag home-compare__tag--plain" aria-hidden="true">
          {plainLabel}
        </span>
        <span className="home-compare__tag home-compare__tag--stone" aria-hidden="true">
          {stoneLabel}
        </span>

        <div className="home-compare__rail">
          <span className="home-compare__line" aria-hidden="true" />
          <div
            ref={handleRef}
            className="home-compare__handle"
            role="slider"
            tabIndex={0}
            aria-label={label}
            aria-orientation="horizontal"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={rounded}
            aria-valuetext={interpolate(valueText, { percent: 100 - rounded })}
            onKeyDown={onKeyDown}
          >
            <ChevronsLeftRight size={20} aria-hidden="true" />
          </div>
        </div>
      </div>
      <figcaption className="home-compare__hint t-small">{hint}</figcaption>
    </figure>
  );
}
