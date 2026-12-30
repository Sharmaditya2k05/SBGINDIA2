import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Camera, Check, ImagePlus, Loader2, PencilRuler, Sparkles, Sun, Wand2, X } from 'lucide-react';
import { stones } from '../data';
import { PageHero, Swatch } from '../components/ui';
import type { Surfaces } from '../seg';

type Pt = { x: number; y: number };
const START: Pt[] = [{ x: 22, y: 52 }, { x: 78, y: 52 }, { x: 90, y: 70 }, { x: 10, y: 70 }]; // TL, TR, BR, BL in %
const T = 400;

/* Projective transform that maps a T x T square onto four corner points. */
function adj(m: number[]) {
  return [m[4] * m[8] - m[5] * m[7], m[2] * m[7] - m[1] * m[8], m[1] * m[5] - m[2] * m[4], m[5] * m[6] - m[3] * m[8], m[0] * m[8] - m[2] * m[6], m[2] * m[3] - m[0] * m[5], m[3] * m[7] - m[4] * m[6], m[1] * m[6] - m[0] * m[7], m[0] * m[4] - m[1] * m[3]];
}
function mm(a: number[], b: number[]) {
  const c = Array(9).fill(0);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) c[3 * i + j] += a[3 * i + k] * b[3 * k + j];
  return c;
}
function mv(m: number[], v: number[]) {
  return [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
}
function basis(p: Pt[]) {
  const m = [p[0].x, p[1].x, p[2].x, p[0].y, p[1].y, p[2].y, 1, 1, 1];
  const v = mv(adj(m), [p[3].x, p[3].y, 1]);
  return mm(m, [v[0], 0, 0, 0, v[1], 0, 0, 0, v[2]]);
}
function matrix3d(dst: Pt[]) {
  const src = [{ x: 0, y: 0 }, { x: T, y: 0 }, { x: 0, y: T }, { x: T, y: T }];
  const t = mm(basis(dst), adj(basis(src))).map((v, _i, a) => v / a[8]);
  return `matrix3d(${[t[0], t[3], 0, t[6], t[1], t[4], 0, t[7], 0, 0, 1, 0, t[2], t[5], 0, t[8]].join(',')})`;
}

/* ---------- automatic mode: the stone is painted onto the surfaces the model finds ---------- */
const KINDS = [{ k: 1, label: 'Floor' }, { k: 2, label: 'Wall' }, { k: 3, label: 'Stairs' }, { k: 4, label: 'Countertop' }];
const LEVELS = 9;
const GRAIN = 2; // the slab photos are close-ups, so the grain is drawn at half their size (whole number keeps the repeat seamless)
type Tex = { size: number; data: Uint8ClampedArray }[];
type Scene = { w: number; h: number; photo: ImageData; lum: Uint8Array; seg: Surfaces; alpha: Record<number, Uint8Array>; ref: Record<number, number>; top: number };

const texCache = new Map<string, Promise<Tex>>();
function loadTex(src: string) {
  let t = texCache.get(src);
  if (!t) {
    t = new Promise<Tex>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const out: Tex = [];
        for (let l = 0; l < LEVELS; l++) {
          const size = 512 >> l;
          const c = document.createElement('canvas');
          c.width = c.height = size;
          const g = c.getContext('2d', { willReadFrequently: true })!;
          g.drawImage(img, 0, 0, size, size);
          out.push({ size, data: g.getImageData(0, 0, size, size).data });
        }
        resolve(out);
      };
      img.onerror = reject;
      img.src = src;
    });
    texCache.set(src, t);
  }
  return t;
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/** Prepares everything that does not depend on the chosen stone: soft masks, the room's light, the floor's far edge. */
function buildScene(base: HTMLCanvasElement, seg: Surfaces): Scene {
  const w = base.width, h = base.height;
  const photo = base.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, w, h);

  const tmp = document.createElement('canvas');
  const big = document.createElement('canvas');
  big.width = w; big.height = h;
  const bg = big.getContext('2d', { willReadFrequently: true })!;
  bg.imageSmoothingQuality = 'high';

  // the room's light, blurred so the old surface's own pattern does not print through
  tmp.width = Math.max(8, w >> 3); tmp.height = Math.max(8, h >> 3);
  tmp.getContext('2d')!.drawImage(base, 0, 0, tmp.width, tmp.height);
  bg.drawImage(tmp, 0, 0, w, h);
  const soft = bg.getImageData(0, 0, w, h).data;
  const lum = new Uint8Array(w * h);
  for (let i = 0; i < lum.length; i++) lum[i] = (soft[i * 4] * 77 + soft[i * 4 + 1] * 150 + soft[i * 4 + 2] * 29) >> 8;

  const alpha: Record<number, Uint8Array> = {};
  const ref: Record<number, number> = {};
  let top = 0;
  tmp.width = seg.w; tmp.height = seg.h;
  const tg = tmp.getContext('2d')!;
  for (const k of seg.found) {
    const m = tg.createImageData(seg.w, seg.h);
    for (let i = 0; i < seg.map.length; i++) if (seg.map[i] === k) m.data[i * 4 + 3] = 255;
    tg.putImageData(m, 0, 0);
    bg.clearRect(0, 0, w, h);
    bg.drawImage(tmp, 0, 0, w, h);
    const d = bg.getImageData(0, 0, w, h).data;
    const a = new Uint8Array(w * h);
    const hist = new Uint32Array(256);
    let n = 0;
    for (let i = 0; i < a.length; i++) { a[i] = d[i * 4 + 3]; if (a[i] > 128) { hist[lum[i]]++; n++; } }
    alpha[k] = a;
    let acc = 0, v = 0;
    while (v < 255 && (acc += hist[v]) < n * 0.6) v++;
    ref[k] = Math.max(40, v);
    if (k === 1) {
      for (let y = 0; y < h && !top; y++) { let c = 0; for (let x = 0; x < w; x += 4) if (a[y * w + x] > 128) c++; if (c * 4 > w * 0.03) top = y; }
    }
  }
  return { w, h, photo, lum, seg, alpha, ref, top };
}

function paint(sc: Scene, picks: Record<number, Tex>, size: number) {
  const { w, h, lum } = sc;
  const out = new ImageData(new Uint8ClampedArray(sc.photo.data), w, h);
  const o = out.data;
  const S = 512 / (0.17 * w * size);           // texels per pixel along the bottom edge: one slab photo spans about a sixth of the width
  const horizon = sc.top - 0.16 * h, depth = h - horizon, focal = 0.9 * Math.max(w, h), cx = w / 2;
  const level = (f: number) => Math.min(LEVELS - 1, Math.max(0, Math.ceil(Math.log2(f))));
  for (const key of Object.keys(picks)) {
    const k = +key, tex = picks[k], a = sc.alpha[k], ref = sc.ref[k];
    if (!a) continue;
    const tiled = k === 1 || k === 2;            // floors and walls are laid as tiles with a thin joint; stairs and counters are one piece
    for (let y = 0; y < h; y++) {
      // texels per pixel across (su) and down (sv), and the texture row (tv), for this line; the floor recedes towards the horizon
      let su = S * 0.8, sv = su, tv = y * su;
      if (k === 1) {
        const dy = Math.max(1, y - horizon);
        su = (S * depth) / dy;
        tv = (focal * S * depth) / dy;
        sv = tv / dy;
      }
      const t = tex[level(Math.max(su, sv) * 0.75 * GRAIN)], ts = t.size, td = t.data, shift = 512 / ts, mask = ts - 1;
      const tj = Math.floor(tv / 512), lv = tv - tj * 512;
      const jv = tiled && lv < Math.max(3, sv) ? Math.min(1, 3 / sv) * 0.45 : 0;
      const ju = Math.max(3, su), jau = Math.min(1, 3 / su) * 0.45, u0 = -cx * su + 512 * 4096;
      for (let x = 0, i = y * w; x < w; x++, i++) {
        const al = a[i];
        if (!al) continue;
        const U = u0 + x * su;
        let u = U * GRAIN, v = lv * GRAIN, joint = 0;
        if (tiled) {
          const ti = Math.floor(U / 512), lu = U - ti * 512;
          const hash = (Math.imul(ti, 73856093) ^ Math.imul(tj, 19349663)) >>> 0;   // each tile shows a different part of the slab
          u = (hash & 1 ? 511 - lu : lu) * GRAIN + (hash >>> 4 & 511);
          v = lv * GRAIN + (hash >>> 13 & 511);
          joint = lu < ju ? (jau > jv ? jau : jv) : jv;
        }
        const p = ((((v / shift) | 0) & mask) * ts + (((u / shift) | 0) & mask)) * 4, q = i * 4;
        let sh = lum[i] / ref;
        sh = (1 + ((sh < 0.35 ? 0.35 : sh > 1.3 ? 1.3 : sh) - 1) * 0.9) * (1 - joint);
        const m = (al / 255) * 0.97;
        o[q] += (td[p] * sh - o[q]) * m;
        o[q + 1] += (td[p + 1] * sh - o[q + 1]) * m;
        o[q + 2] += (td[p + 2] * sh - o[q + 2]) * m;
      }
    }
  }
  return out;
}

export default function Upload() {
  const [photo, setPhoto] = useState('');
  const [mode, setMode] = useState<'auto' | 'manual'>('auto');
  const [status, setStatus] = useState<'idle' | 'working' | 'ready' | 'failed'>('idle');
  const [found, setFound] = useState<number[]>([]);
  const [active, setActive] = useState(1);
  const [picks, setPicks] = useState<Record<number, string>>({});
  const [scale, setScale] = useState(1);
  const [step, setStep] = useState(2);
  const [pts, setPts] = useState<Pt[]>(START);
  const [slug, setSlug] = useState('tan-brown-granite-slab');
  const [after, setAfter] = useState(true);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const box = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLCanvasElement>(null);
  const scene = useRef<Scene | null>(null);
  const job = useRef(0);
  const drag = useRef(-1);
  const auto = mode === 'auto';
  const current = auto ? picks[active] ?? slug : slug;
  const s = stones.find((x) => x.slug === current) ?? stones[0];

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [photo, mode]);
  useEffect(() => () => { if (photo.startsWith('blob:')) URL.revokeObjectURL(photo); }, [photo]);

  const open = async (src: string) => {
    const id = ++job.current;
    scene.current = null;
    setPhoto(src); setMode('auto'); setStatus('working'); setFound([]); setPicks({}); setPts(START); setStep(2); setAfter(true);
    try {
      const img = await loadImage(src);
      const f = Math.min(1, 1280 / img.naturalWidth, 1500 / img.naturalHeight);
      const base = document.createElement('canvas');
      base.width = Math.round(img.naturalWidth * f); base.height = Math.round(img.naturalHeight * f);
      base.getContext('2d', { willReadFrequently: true })!.drawImage(img, 0, 0, base.width, base.height);
      if (id !== job.current) return;
      const c = view.current;
      if (c) { c.width = base.width; c.height = base.height; c.getContext('2d')!.drawImage(base, 0, 0); }
      const { detect } = await import('../seg');
      const seg = await detect(base);
      if (id !== job.current) return;
      if (!seg.found.length) throw new Error('nothing-found');
      scene.current = buildScene(base, seg);
      setFound(seg.found); setActive(seg.found[0]); setPicks({ [seg.found[0]]: slug }); setStatus('ready');
    } catch {
      if (id !== job.current) return;
      setStatus('failed'); setMode('manual');
    }
  };
  const choose = (file?: File | null) => { if (file && file.type.startsWith('image/')) open(URL.createObjectURL(file)); };

  // repaint whenever the stones, the pattern size or the before/after switch change
  useEffect(() => {
    const sc = scene.current, c = view.current;
    if (!auto || status !== 'ready' || !sc || !c) return;
    let live = true;
    const keys = after ? Object.keys(picks) : [];
    Promise.all(keys.map((k) => loadTex((stones.find((x) => x.slug === picks[+k]) ?? stones[0]).macro.src))).then((tx) => {
      if (!live) return;
      const map: Record<number, Tex> = {};
      keys.forEach((k, i) => (map[+k] = tx[i]));
      if (c.width !== sc.w) { c.width = sc.w; c.height = sc.h; }
      c.getContext('2d')!.putImageData(paint(sc, map, scale), 0, 0);
    }).catch(() => {});
    return () => { live = false; };
  }, [auto, status, picks, scale, after]);

  const tap = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const sc = scene.current;
    if (!sc || status !== 'ready') return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = Math.min(sc.seg.w - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * sc.seg.w)));
    const y = Math.min(sc.seg.h - 1, Math.max(0, Math.floor(((e.clientY - r.top) / r.height) * sc.seg.h)));
    const k = sc.seg.map[y * sc.seg.w + x];
    if (k && found.includes(k)) { setActive(k); setAfter(true); }
  };
  const pick = (x: string) => {
    setSlug(x); setAfter(true);
    if (auto) setPicks((p) => ({ ...p, [active]: x }));
  };

  const move = (e: React.PointerEvent) => {
    if (drag.current < 0 || !box.current) return;
    const r = box.current.getBoundingClientRect();
    const x = Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100));
    const y = Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100));
    setPts((p) => p.map((q, i) => (i === drag.current ? { x, y } : q)));
  };
  const px = pts.map((p) => ({ x: (p.x / 100) * size.w, y: (p.y / 100) * size.h }));
  const quad = size.w ? matrix3d([px[0], px[1], px[3], px[2]]) : '';
  const stage = !photo ? 1 : auto ? (status === 'working' ? 2 : 3) : step;
  const name = (k: number) => KINDS.find((x) => x.k === k)?.label ?? '';

  return (
    <>
      <PageHero title="Try it in your own home." sub="Upload a photo of your space. We find the floor, walls and stairs for you and lay our granite on them. Your photo stays on your device." img="/img/hero-visualizer.webp" />
      <section className="wrap sec sec--tight">
        <ol className="stepper card">
          {['Upload photo', auto ? 'We find the surfaces' : 'Mark the area', 'Pick a stone'].map((t, i) => (
            <li key={t} className={stage === i + 1 ? 'is-on' : stage > i + 1 ? 'is-done' : ''}><span>{stage > i + 1 ? <Check size={16} /> : i + 1}</span>{t}</li>
          ))}
        </ol>

        <div className="up">
          <div className="up__main">
            {!photo ? (
              <label className="drop card">
                <ImagePlus size={40} aria-hidden="true" />
                <b>Choose a photo of your room</b>
                <span className="mute">A clear photo of the floor, wall or stairs works best.</span>
                <span className="btn btn--red">Upload photo</span>
                <input type="file" accept="image/*" onChange={(e) => choose(e.target.files?.[0])} />
                <button type="button" className="tlink" onClick={(e) => { e.preventDefault(); open('/rooms/living.webp'); }}>or try with our sample room</button>
              </label>
            ) : auto ? (
              <div className="up__photo up__photo--auto">
                <canvas ref={view} onClick={tap} role="img" aria-label={status === 'ready' ? `Your room with ${s.name} on the ${name(active).toLowerCase()}` : 'Your room'} />
                {status === 'working' && <div className="up__busy" role="status"><Loader2 size={28} className="spin" aria-hidden="true" /><b>Finding the floor, walls and stairs…</b><span>This runs on your device. The first time takes a little longer.</span></div>}
                {status === 'ready' && found.length > 1 && <span className="up__tip">Tap a surface in the photo to change it.</span>}
              </div>
            ) : (
              <div className="up__photo" ref={box} onPointerMove={move} onPointerUp={() => (drag.current = -1)} onPointerLeave={() => (drag.current = -1)}>
                <img src={photo} alt="Your room" draggable={false} />
                {after && quad && <div className="up__tex" style={{ width: T, height: T, transform: quad, backgroundImage: `url(${s.macro.src})` }} />}
                {step === 2 && (
                  <>
                    <svg className="up__outline" viewBox="0 0 100 100" preserveAspectRatio="none"><polygon points={pts.map((p) => `${p.x},${p.y}`).join(' ')} /></svg>
                    {pts.map((p, i) => (
                      <button
                        key={i} type="button" className="up__pt" style={{ left: `${p.x}%`, top: `${p.y}%` }} aria-label={`Corner ${i + 1}. Use arrow keys to move.`}
                        onPointerDown={(e) => { drag.current = i; e.currentTarget.setPointerCapture(e.pointerId); }}
                        onPointerMove={move}
                        onPointerUp={() => (drag.current = -1)}
                        onKeyDown={(e) => {
                          const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
                          if (!d) return;
                          e.preventDefault();
                          setPts((prev) => prev.map((q, k) => (k === i ? { x: Math.min(100, Math.max(0, q.x + d[0])), y: Math.min(100, Math.max(0, q.y + d[1])) } : q)));
                        }}
                      />
                    ))}
                    <span className="up__tip">Drag the corners to fit your counter, floor or wall.</span>
                  </>
                )}
              </div>
            )}

            {photo && status === 'failed' && <p className="up__note" role="status">We could not find a floor, wall or stairs in this photo on this device. Mark the area yourself by dragging the four corners.</p>}

            {photo && (auto ? status === 'ready' : true) && (
              <>
                <div className="card up__stones">
                  {auto && (
                    <div className="up__kinds" role="group" aria-label="Surface">
                      <span className="label">Surface</span>
                      {found.map((k) => (
                        <button key={k} type="button" className={`up__chip${k === active ? ' is-on' : ''}`} aria-pressed={k === active} onClick={() => setActive(k)}>
                          {picks[k] && <img src={(stones.find((x) => x.slug === picks[k]) ?? stones[0]).macro.src} alt="" />}{name(k)}
                        </button>
                      ))}
                      {picks[active] && <button type="button" className="tlink up__clear" onClick={() => setPicks((p) => { const n = { ...p }; delete n[active]; return n; })}><X size={15} /> Remove stone from {name(active).toLowerCase()}</button>}
                    </div>
                  )}
                  <h2 className="label">{auto ? `Choose a stone for the ${name(active).toLowerCase()}` : 'Choose a stone'}</h2>
                  <div className="swrow">{stones.map((x) => <Swatch key={x.slug} s={x} active={auto ? picks[active] === x.slug : x.slug === slug} onClick={() => pick(x.slug)} />)}</div>
                  <div className="up__opts">
                    {auto && <label className="up__size">Pattern size<input type="range" min={0.5} max={2} step={0.1} value={scale} onChange={(e) => setScale(+e.target.value)} /></label>}
                    <label className="toggle">Before<input type="checkbox" checked={after} onChange={(e) => setAfter(e.target.checked)} /><i />After</label>
                  </div>
                </div>
                <div className="row row--center">
                  <label className="btn btn--line"><ImagePlus size={18} /> Change photo<input type="file" accept="image/*" hidden onChange={(e) => choose(e.target.files?.[0])} /></label>
                  {auto ? (
                    <button type="button" className="btn btn--line" onClick={() => { setMode('manual'); setStep(2); }}><PencilRuler size={18} /> Mark an area by hand</button>
                  ) : (
                    <>
                      {status === 'ready' && <button type="button" className="btn btn--line" onClick={() => setMode('auto')}><Wand2 size={18} /> Back to automatic</button>}
                      {step === 2 ? <button type="button" className="btn btn--red" onClick={() => setStep(3)}>Looks good <ArrowRight size={18} /></button> : <button type="button" className="btn btn--line" onClick={() => setStep(2)}>Adjust the area</button>}
                    </>
                  )}
                  {(auto || step === 3) && <Link className="btn btn--red" to={`/contact?stone=${s.slug}&note=${encodeURIComponent('I tried this stone on a photo of my own room.')}`}>Get price for {s.name} <ArrowRight size={18} /></Link>}
                </div>
              </>
            )}
          </div>

          <aside className="card pad up__tips">
            <h2>Tips for a better result</h2>
            <ul>
              <li><Sun size={22} /><span><b>Take the photo in daylight.</b>Natural light gives a more realistic look.</span></li>
              <li><Camera size={22} /><span><b>Stand straight in front.</b>Keep the camera level and the full area in frame.</span></li>
              <li><Sparkles size={22} /><span><b>Countertops need a hand.</b>If a surface is not picked up, use “Mark an area by hand”.</span></li>
            </ul>
            <p className="mute sm">The preview is a guide only. Real slabs vary in colour and pattern.</p>
          </aside>
        </div>
      </section>
    </>
  );
}
