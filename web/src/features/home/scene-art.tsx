import { useId } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { useNearViewport } from './useNearViewport';

/**
 * Procedural scene illustrations for the visualizer teaser: line-and-tone art drawn in SVG (no
 * images, no requests) in which the *stone* regions can be filled with a real catalogue photo
 * through a `<pattern>`. Colours come from CSS classes in explore.css (`.home-art__*`), so the
 * art follows the design tokens. Everything here is decorative.
 */

export type SceneName = 'kitchen' | 'floor' | 'wall' | 'stairs';

interface SceneArtProps {
  scene: SceneName;
  /** Replaces the small card's class: the compare slider draws the same art large, filling its stage. */
  className?: string;
  preserveAspectRatio?: string;
  /** A photograph to lay into the stone regions; they stay a plain tone when omitted. */
  stoneImage?: string | undefined;
}

/** A small scene card (160 × 110): the four spaces the real visualizer offers. */
export function SceneArt({ scene, stoneImage, className, preserveAspectRatio }: SceneArtProps) {
  // React ids contain characters that are not safe inside `url(#…)`.
  const patternId = `home-scene-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  // The photograph is only fetched when the scene is about to be seen (see `useNearViewport`): until then the
  // stone regions keep their plain tone, in the pre-rendered markup as well.
  const [nearRef, near] = useNearViewport<SVGSVGElement>();
  const photo = near ? stoneImage : undefined;
  const stone: CSSProperties | undefined = photo ? { fill: `url(#${patternId})` } : undefined;
  let art: ReactNode;
  switch (scene) {
    case 'kitchen':
      art = (
        <>
          <rect className="home-art__soft" x="0" y="0" width="160" height="62" />
          <rect className="home-art__line" x="14" y="10" width="46" height="24" rx="2" />
          <path className="home-art__line" d="M37 10v24" />
          <rect className="home-art__line" x="100" y="12" width="44" height="28" rx="2" />
          <path className="home-art__line" d="M122 12v28M100 26h44" />
          <path className="home-art__stone" style={stone} d="M6 62h148l6 8H0z" />
          <rect className="home-art__line" x="8" y="70" width="144" height="34" rx="2" />
          <path className="home-art__line" d="M56 70v34M104 70v34M28 78h12M76 78h12M124 78h12" />
          <path className="home-art__line" d="M80 61v-9q0-4 5-4h4" />
        </>
      );
      break;
    case 'floor':
      art = (
        <>
          <rect className="home-art__soft" x="0" y="0" width="160" height="56" />
          <path className="home-art__stone" style={stone} d="M0 110L36 56h88l36 54z" />
          <path
            className="home-art__line"
            d="M0 56h160M0 110L36 56h88l36 54zM18 83h124M9 96.5h142M60 56L48 110M80 56v54M100 56l12 54"
          />
        </>
      );
      break;
    case 'wall':
      art = (
        <>
          <rect
            className="home-art__stone"
            style={stone}
            x="12"
            y="8"
            width="136"
            height="70"
            rx="2"
          />
          <path className="home-art__line" d="M12 8h136v70H12zM57 8v70M103 8v70" />
          <rect className="home-art__line" x="30" y="84" width="100" height="14" rx="3" />
          <path className="home-art__line" d="M0 102h160" />
        </>
      );
      break;
    case 'stairs':
      art = (
        <>
          <path className="home-art__line" d="M14 98V84h28V70h28V56h28V42h28V28h28v70z" />
          <path
            className="home-art__stone"
            style={stone}
            d="M14 84h28v5H14zM42 70h28v5H42zM70 56h28v5H70zM98 42h28v5H98zM126 28h28v5h-28z"
          />
          <path className="home-art__line" d="M0 98h160" />
        </>
      );
      break;
  }
  return (
    <svg
      ref={stoneImage ? nearRef : undefined}
      className={className ?? 'home-art'}
      viewBox="0 0 160 110"
      {...(preserveAspectRatio ? { preserveAspectRatio } : {})}
      aria-hidden="true"
      focusable="false"
      xmlns="http://www.w3.org/2000/svg"
    >
      {photo ? (
        <defs>
          <pattern id={patternId} patternUnits="userSpaceOnUse" width="160" height="110">
            <image href={photo} width="160" height="110" preserveAspectRatio="xMidYMid slice" />
          </pattern>
        </defs>
      ) : null}
      {art}
    </svg>
  );
}

/** Subway-tile joints for the backsplash, as one path. */
const GROUT = (() => {
  let d = 'M0 208H640M0 230H640M0 252H640';
  for (let row = 0; row < 4; row += 1) {
    const y = 186 + row * 22;
    for (let x = row % 2 === 0 ? 40 : 80; x < 640; x += 80) d += `M${String(x)} ${String(y)}v22`;
  }
  return d;
})();

interface KitchenArtProps {
  /** `fill` of the counter: `url(#pattern)` for the stone version; omit for the plain one. */
  counterFill?: string | undefined;
  /** Polished sheen along the counter (stone version only). */
  sheenId?: string | undefined;
  /** `<defs>` content (the stone `<pattern>`, the sheen gradient). */
  defs?: ReactNode;
}

/**
 * The big kitchen the before/after slider compares: wall, tiled backsplash, cabinets, hood, sink, and
 * a counter slab in perspective. Two copies are stacked — one with the plain counter, one with the
 * stone — and the slider reveals one over the other, so the geometry must match exactly.
 */
export function KitchenArt({ counterFill, sheenId, defs }: KitchenArtProps) {
  const counter: CSSProperties | undefined = counterFill ? { fill: counterFill } : undefined;
  const counterClass = counterFill ? 'home-art__counter' : 'home-art__plain';
  return (
    <svg
      className="home-compare__art"
      viewBox="0 0 640 400"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
      xmlns="http://www.w3.org/2000/svg"
    >
      {defs ? <defs>{defs}</defs> : null}
      <rect className="home-art__wall" width="640" height="400" />
      <rect className="home-art__splash" x="0" y="186" width="640" height="88" />
      <path className="home-art__grout" d={GROUT} />

      {/* wall cabinets */}
      <rect className="home-art__cab" x="36" y="24" width="188" height="132" rx="4" />
      <rect className="home-art__cab" x="416" y="24" width="188" height="132" rx="4" />
      <path
        className="home-art__grout"
        d="M130 24v132M510 24v132M120 128v16M140 128v16M500 128v16M520 128v16"
      />
      {/* hood */}
      <path className="home-art__cab" d="M262 24h116l24 84H238z" />
      <path className="home-art__grout" d="M254 100h132" />

      {/* counter slab: top surface in perspective + front edge */}
      <path className={counterClass} style={counter} d="M44 262H596L640 296H0Z" />
      <path className={counterClass} style={counter} d="M0 296H640V322H0Z" />
      {sheenId ? (
        <>
          <path style={{ fill: `url(#${sheenId})` }} d="M44 262H596L640 296H0Z" />
          <path className="home-art__edge-light" d="M0 296H640" />
        </>
      ) : null}
      <path className="home-art__edge-shade" d="M0 318H640V322H0Z" />

      {/* on the counter */}
      <ellipse className="home-art__sink" cx="320" cy="280" rx="84" ry="9" />
      <path className="home-art__tap" d="M320 272V246q0-16 18-16h12" />
      <rect className="home-art__cab" x="76" y="236" width="24" height="28" rx="3" />
      <path className="home-art__cab" d="M538 262c-8 0-9-28-3-42h22c6 14 5 42-3 42z" />
      <path className="home-art__grout" d="M546 220c-2-14 6-26 16-30M550 222c8-12 18-14 28-12" />

      {/* base cabinets */}
      <rect className="home-art__cab" x="0" y="322" width="640" height="78" />
      <path
        className="home-art__grout"
        d="M160 322v78M320 322v78M480 322v78M60 342h40M220 342h40M380 342h40M540 342h40"
      />
    </svg>
  );
}
