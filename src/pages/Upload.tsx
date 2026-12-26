import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Camera, Check, ImagePlus, Sparkles, Sun } from 'lucide-react';
import { stones } from '../data';
import { PageHero, Swatch } from '../components/ui';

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

export default function Upload() {
  const [photo, setPhoto] = useState('');
  const [step, setStep] = useState(1);
  const [pts, setPts] = useState<Pt[]>(START);
  const [slug, setSlug] = useState('tan-brown-granite-slab');
  const [after, setAfter] = useState(true);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef(-1);
  const s = stones.find((x) => x.slug === slug) ?? stones[0];

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [photo]);
  useEffect(() => () => { if (photo.startsWith('blob:')) URL.revokeObjectURL(photo); }, [photo]);

  const choose = (file?: File | null) => {
    if (!file || !file.type.startsWith('image/')) return;
    setPhoto(URL.createObjectURL(file));
    setPts(START);
    setStep(2);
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

  return (
    <>
      <PageHero title="Try it in your own home." sub="Use a photo of your space and see how our granite will look. Your photo stays on your device." img="/img/hero-visualizer.webp" />
      <section className="wrap sec sec--tight">
        <ol className="stepper card">
          {['Upload photo', 'Mark the area', 'Pick a stone'].map((t, i) => (
            <li key={t} className={step === i + 1 ? 'is-on' : step > i + 1 ? 'is-done' : ''}><span>{step > i + 1 ? <Check size={16} /> : i + 1}</span>{t}</li>
          ))}
        </ol>

        <div className="up">
          <div className="up__main">
            {!photo ? (
              <label className="drop card">
                <ImagePlus size={40} aria-hidden="true" />
                <b>Choose a photo of your room</b>
                <span className="mute">A clear, straight photo of the counter, floor or wall works best.</span>
                <span className="btn btn--red">Upload photo</span>
                <input type="file" accept="image/*" onChange={(e) => choose(e.target.files?.[0])} />
                <button type="button" className="tlink" onClick={(e) => { e.preventDefault(); setPhoto('/rooms/kitchen.webp'); setPts([{ x: 22.5, y: 47.6 }, { x: 77.6, y: 47.6 }, { x: 85.3, y: 52.8 }, { x: 16, y: 52.8 }]); setStep(2); }}>or try with our sample kitchen</button>
              </label>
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

            {photo && (
              <>
                <div className="card up__stones">
                  <h2 className="label">Choose a stone</h2>
                  <div className="swrow">{stones.map((x) => <Swatch key={x.slug} s={x} active={x.slug === slug} onClick={() => { setSlug(x.slug); setAfter(true); }} />)}</div>
                  <label className="toggle">Before<input type="checkbox" checked={after} onChange={(e) => setAfter(e.target.checked)} /><i />After</label>
                </div>
                <div className="row row--center">
                  <label className="btn btn--line"><ImagePlus size={18} /> Change photo<input type="file" accept="image/*" hidden onChange={(e) => choose(e.target.files?.[0])} /></label>
                  {step === 2 ? (
                    <button type="button" className="btn btn--red" onClick={() => setStep(3)}>Looks good <ArrowRight size={18} /></button>
                  ) : (
                    <>
                      <button type="button" className="btn btn--line" onClick={() => setStep(2)}>Adjust the area</button>
                      <Link className="btn btn--red" to={`/contact?stone=${s.slug}&note=${encodeURIComponent('I tried this stone on a photo of my own room.')}`}>Get price for {s.name} <ArrowRight size={18} /></Link>
                    </>
                  )}
                </div>
              </>
            )}
          </div>

          <aside className="card pad up__tips">
            <h2>Tips for a better result</h2>
            <ul>
              <li><Sun size={22} /><span><b>Take the photo in daylight.</b>Natural light gives a more realistic look.</span></li>
              <li><Camera size={22} /><span><b>Stand straight in front.</b>Keep the camera level and the full area in frame.</span></li>
              <li><Sparkles size={22} /><span><b>Keep the area clear.</b>Remove loose items from the counter or floor.</span></li>
            </ul>
            <p className="mute sm">The preview is a guide only. Real slabs vary in colour and pattern.</p>
          </aside>
        </div>
      </section>
    </>
  );
}
