import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Camera, Check, ImagePlus, Loader2, PencilRuler, Sparkles, Sun, Wand2, X } from 'lucide-react';
import { stones } from '../data';
import { PageHero, Swatch } from '../components/ui';
import type { Item, Surfaces } from '../seg';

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

/* ---------- automatic mode: the stone is painted onto the surfaces the models find ---------- */
const LEVELS = 9;
const GRAIN = 2;   // the slab photos are close-ups, so the grain is drawn at half their size (whole number keeps the repeat seamless)
const TILE = 0.6;  // metres along one side of a tile at the middle "Pattern size"
type Tex = { size: number; data: Uint8ClampedArray }[];
/** alpha, ref and lo are indexed by surface id. lo holds, at the surfaces' own resolution, which plane each pixel of that surface lies on. */
type Scene = { w: number; h: number; photo: ImageData; lum: Uint8Array; seg: Surfaces; alpha: Uint8Array[]; ref: number[]; lo: Uint8Array[] };

const texCache = new Map<string, Promise<Tex>>();
function loadTex(src: string) {
  let t = texCache.get(src);
  if (!t) {
    t = new Promise<Tex>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        // Even out the slab photo's own lighting (one side brighter than the other). Left in, it repeats on every tile as a
        // stripe. The broad light and dark is measured on a small copy, blurred with wrap-around, and taken out of the photo.
        const M = 64, sm = document.createElement('canvas'), flat = document.createElement('canvas');
        sm.width = sm.height = M; flat.width = flat.height = 512;
        const sg = sm.getContext('2d', { willReadFrequently: true })!, fg = flat.getContext('2d', { willReadFrequently: true })!;
        sg.imageSmoothingQuality = fg.imageSmoothingQuality = 'high';
        sg.drawImage(img, 0, 0, M, M);
        const lowI = sg.getImageData(0, 0, M, M), ld = lowI.data;
        let a = new Float32Array(M * M * 3), b = new Float32Array(M * M * 3);
        for (let i = 0; i < M * M; i++) for (let k = 0; k < 3; k++) a[i * 3 + k] = ld[i * 4 + k];
        for (let pass = 0; pass < 6; pass++) {          // three box blurs each way, 11 wide, is close to a smooth bell curve
          const dx = pass % 2 ? M : 1;
          for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) for (let k = 0; k < 3; k++) {
            let acc = 0;
            for (let d = -5; d <= 5; d++) { const xx = dx === 1 ? (x + d + M) % M : x, yy = dx === 1 ? y : (y + d + M) % M; acc += a[(yy * M + xx) * 3 + k]; }
            b[(y * M + x) * 3 + k] = acc / 11;
          }
          [a, b] = [b, a];
        }
        const mean = [0, 0, 0];
        for (let i = 0; i < M * M; i++) for (let k = 0; k < 3; k++) { mean[k] += a[i * 3 + k] / (M * M); ld[i * 4 + k] = a[i * 3 + k]; }
        sg.putImageData(lowI, 0, 0);
        fg.drawImage(sm, 0, 0, 512, 512);
        const low = fg.getImageData(0, 0, 512, 512).data;
        fg.drawImage(img, 0, 0, 512, 512);
        const full = fg.getImageData(0, 0, 512, 512), fd = full.data;
        for (let i = 0; i < fd.length; i += 4) for (let k = 0; k < 3; k++) fd[i + k] = fd[i + k] + mean[k] - low[i + k];
        fg.putImageData(full, 0, 0);
        const out: Tex = [];
        for (let l = 0; l < LEVELS; l++) {
          const size = 512 >> l;
          const c = document.createElement('canvas');
          c.width = c.height = size;
          const g = c.getContext('2d', { willReadFrequently: true })!;
          g.imageSmoothingQuality = 'high';
          g.drawImage(flat, 0, 0, size, size);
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

/** Prepares everything that does not depend on the chosen stone: soft masks and the room's light. */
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

  const alpha: Uint8Array[] = [], ref: number[] = [], lo: Uint8Array[] = [];
  tmp.width = seg.w; tmp.height = seg.h;
  const tg = tmp.getContext('2d')!;
  for (const it of seg.items) {
    const k = it.id;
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

    // the soft edge reaches a little past the surface, so spread each pixel's plane outwards to cover it
    let cur = new Uint8Array(seg.map.length).fill(255);
    for (let i = 0; i < cur.length; i++) if (seg.map[i] === k) cur[i] = seg.plane[i];
    for (let pass = 0; pass < 3; pass++) {
      const nx = cur.slice();
      for (let y = 1; y < seg.h - 1; y++) for (let x = 1; x < seg.w - 1; x++) {
        const i = y * seg.w + x;
        if (cur[i] !== 255) continue;
        const v2 = Math.min(cur[i - 1], cur[i + 1], cur[i - seg.w], cur[i + seg.w]);
        if (v2 !== 255) nx[i] = v2;
      }
      cur = nx;
    }
    for (let i = 0; i < cur.length; i++) if (cur[i] === 255) cur[i] = it.main;
    lo[k] = cur;
  }
  return { w, h, photo, lum, seg, alpha, ref, lo };
}

function paint(sc: Scene, picks: Record<number, Tex>, size: number) {
  const { w, h, lum, seg } = sc;
  const out = new ImageData(new Uint8ClampedArray(sc.photo.data), w, h);
  const o = out.data;
  const F = (seg.f * w) / seg.w, cx = w / 2, cy = h / 2;
  const K = 512 / (TILE * size);                 // texture units per metre: one tile is 512 units
  const xm = new Int32Array(w);
  for (let x = 0; x < w; x++) xm[x] = Math.min(seg.w - 1, (x * seg.w / w) | 0);
  for (const it of seg.items) {
    const k = it.id, tex = picks[k], a = sc.alpha[k], ref = sc.ref[k], lo = sc.lo[k];
    if (!tex) continue;
    const tiled = it.kind === 'floor' || it.kind === 'wall';   // floors and walls are laid as tiles with a thin joint; stairs and counters are one piece
    for (let y = 0; y < h; y++) {
      const ry = (y - cy) / F, row = Math.min(seg.h - 1, (y * seg.h / h) | 0) * seg.w;
      for (let x = 0, i = y * w; x < w; x++, i++) {
        const al = a[i];
        if (!al) continue;
        // where this pixel's line of sight meets the surface, measured in metres along the surface
        const p = seg.planes[lo[row + xm[x]]], n = p.n, e1 = p.e1, e2 = p.e2, rx = (x - cx) / F;
        let den = n[0] * rx + n[1] * ry + n[2];
        if (den < 1e-3) den = 1e-3;
        const t = p.d / den, px = rx * t, py = ry * t;
        const U = (px * e1[0] + py * e1[1] + t * e1[2] - p.o1) * K + 512 * 4096;
        const V = (px * e2[0] + py * e2[1] + t * e2[2] - p.o2) * K + 512 * 4096;
        // how much of the surface one pixel covers: more when it is far away or seen at a shallow angle
        const cos = den / Math.sqrt(rx * rx + ry * ry + 1), one = (t / F) * K;
        const wide = one / (cos < 0.08 ? 0.08 : cos);
        // The stone is read from two neighbouring sharpness levels and mixed, so detail fades evenly with distance.
        // Jumping from one level to the next shows as bands across a floor.
        const f = (one / Math.pow(cos < 0.06 ? 0.06 : cos, 0.8)) * GRAIN * 0.7;
        const lf = f <= 1 ? 0 : Math.min(LEVELS - 1.001, Math.log2(f)), l = lf | 0, mix = lf - l;
        const lv = tex[l], ts = lv.size, td = lv.data, shift = 512 / ts, mask = ts - 1;
        const lv2 = tex[l + 1], ts2 = lv2.size, td2 = lv2.data, shift2 = 512 / ts2, mask2 = ts2 - 1;
        let u = U * GRAIN, v = V * GRAIN, joint = 0;
        if (tiled) {
          const ti = Math.floor(U / 512), tj = Math.floor(V / 512), lu = U - ti * 512, lw = V - tj * 512;
          const hash = (Math.imul(ti, 73856093) ^ Math.imul(tj, 19349663)) >>> 0;   // each tile shows a different part of the slab
          u = (hash & 1 ? 511 - lu : lu) * GRAIN + (hash >>> 4 & 511);
          v = lw * GRAIN + (hash >>> 13 & 511);
          const jw = wide > 2.5 ? wide : 2.5;
          if (lu < jw || lw < jw) joint = (wide > 2.5 ? 2.5 / wide : 1) * 0.6;
        }
        const s = ((((v / shift) | 0) & mask) * ts + (((u / shift) | 0) & mask)) * 4, q = i * 4;
        const s2 = ((((v / shift2) | 0) & mask2) * ts2 + (((u / shift2) | 0) & mask2)) * 4, k1 = 1 - mix;
        let sh = lum[i] / ref;
        sh = (1 + ((sh < 0.35 ? 0.35 : sh > 1.3 ? 1.3 : sh) - 1) * 0.9) * (1 - joint);
        const m = (al / 255) * 0.97;
        o[q] += ((td[s] * k1 + td2[s2] * mix) * sh - o[q]) * m;
        o[q + 1] += ((td[s + 1] * k1 + td2[s2 + 1] * mix) * sh - o[q + 1]) * m;
        o[q + 2] += ((td[s + 2] * k1 + td2[s2 + 2] * mix) * sh - o[q + 2]) * m;
      }
    }
  }
  return out;
}

export default function Upload() {
  const [photo, setPhoto] = useState('');
  const [mode, setMode] = useState<'auto' | 'manual'>('auto');
  const [status, setStatus] = useState<'idle' | 'working' | 'ready' | 'failed'>('idle');
  const [found, setFound] = useState<Item[]>([]);
  const [more, setMore] = useState(-1); // share of the 3D model downloaded while a quick result is on show; -1 when there is nothing to wait for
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
    setPhoto(src); setMode('auto'); setStatus('working'); setMore(-1); setFound([]); setPicks({}); setPts(START); setStep(2); setAfter(true);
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
      let first: Item[] = [];
      const show = (seg: Surfaces) => {
        if (id !== job.current || !seg.items.length) return false;
        const before = first;
        scene.current = buildScene(base, seg);
        first = seg.items;
        setFound(seg.items);
        if (!before.length) { setActive(seg.items[0].id); setPicks({ [seg.items[0].id]: slug }); }
        else {
          // carry the visitor's choices over from the quick result: a stone on "Wall" goes on every wall now found
          const kindOf = (k: number) => before.find((x) => x.id === k)?.kind;
          setPicks((p) => { const n: Record<number, string> = {}; for (const it of seg.items) for (const k of Object.keys(p)) if (kindOf(+k) === it.kind) n[it.id] = p[+k]; return n; });
          setActive((a) => (seg.items.find((x) => x.kind === kindOf(a)) ?? seg.items[0]).id);
        }
        setStatus('ready');
        return true;
      };
      try {
        const seg = await detect(base, { rough: (r) => { if (show(r)) setMore(0); }, progress: (v) => { if (id === job.current) setMore(v); } });
        if (!show(seg) && !first.length && id === job.current) throw new Error('nothing-found');
      } catch (e) {
        if (!first.length) throw e;          // nothing on screen yet: fall through to marking by hand
        console.warn('3D detection failed, keeping the quick result', e);
      }
      if (id === job.current) setMore(-1);
    } catch (e) {
      if (id !== job.current) return;
      console.warn('Surface detection failed', e);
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
    if (k) { setActive(k); setAfter(true); }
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
  const name = (k: number) => found.find((x) => x.id === k)?.label ?? '';

  return (
    <>
      <PageHero title="Try it in your own home." sub="Upload a photo of your space. We find the floor, every wall and the stairs for you and lay our granite on them. Your photo stays on your device." img="/img/hero-visualizer.webp" />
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
                {status === 'working' && <div className="up__busy" role="status"><Loader2 size={28} className="spin" aria-hidden="true" /><b>Finding the floor, walls and stairs…</b><span>This runs on your device. Your photo is not uploaded.</span></div>}
                {status === 'ready' && found.length > 1 && <span className="up__tip">Tap a surface in the photo to change it.</span>}
                {status === 'ready' && more >= 0 && <span className="up__more" role="status"><Loader2 size={15} className="spin" aria-hidden="true" />{more < 1 ? `Quick preview. Loading the 3D view… ${Math.round(more * 100)}%` : 'Working out the shape of the room…'}</span>}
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
                      {found.map(({ id: k }) => (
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
              <li><Sparkles size={22} /><span><b>Missed a surface?</b>If something is not picked up, use “Mark an area by hand”.</span></li>
            </ul>
            <p className="mute sm">The preview is a guide only. Real slabs vary in colour and pattern.</p>
          </aside>
        </div>
      </section>
    </>
  );
}
