import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BrickWall, ChevronsLeftRight, CookingPot, Layers, MessageCircle, TreePine, TrendingUp } from 'lucide-react';
import { WA_HELLO, wa, type Stone } from '../data';
import { useCompare } from '../store';
import { Scene } from './Scene';

export const WhatsAppIcon = ({ size = 18 }: { size?: number }) => <MessageCircle size={size} aria-hidden="true" />;

export function useIconFor(slug: string) {
  return { kitchen: CookingPot, flooring: Layers, staircases: TrendingUp, cladding: BrickWall, landscaping: TreePine }[slug] ?? Layers;
}
export function UseIcon({ slug, size = 16 }: { slug: string; size?: number }) {
  const I = useIconFor(slug);
  return <I size={size} aria-hidden="true" />;
}

export function Reveal({ children, className = '', delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return setOn(true);
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setOn(true), io.disconnect()), { rootMargin: '0px 0px -8% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={`reveal ${on ? 'is-in' : ''} ${className}`} style={delay ? { transitionDelay: `${delay}ms` } : undefined}>
      {children}
    </div>
  );
}

export function Swatch({ s, active, onClick, size = 56, label = true }: { s: Stone; active?: boolean; onClick?: () => void; size?: number; label?: boolean }) {
  return (
    <button type="button" className={`swatch ${active ? 'is-on' : ''}`} onClick={onClick} aria-pressed={active} title={s.name}>
      <img src={s.macro.src} alt="" width={size} height={size} style={{ width: size, height: size }} loading="lazy" />
      {label && <span>{s.name}</span>}
    </button>
  );
}

export function Dots({ n }: { n: number }) {
  return (
    <span className="dots" aria-label={`${n} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => <i key={i} className={i <= n ? 'on' : ''} />)}
    </span>
  );
}

export function StoneCard({ s }: { s: Stone }) {
  const { has, toggle, full } = useCompare();
  const [hover, setHover] = useState(false);
  const kitchen = s.uses.some((u) => u.slug === 'kitchen');
  return (
    <article className="card stone" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      <Link to={`/stones/${s.slug}`} className="stone__img" aria-label={`${s.name} details`}>
        <img src={s.cover.src} alt={s.cover.alt} loading="lazy" />
        {hover && (
          <span className="stone__room">
            <Scene room={kitchen ? 'kitchen' : 'living'} picks={kitchen ? { counter: s } : { floor: s }} small />
          </span>
        )}
      </Link>
      <div className="stone__body">
        <h3><Link to={`/stones/${s.slug}`}>{s.name}</Link></h3>
        <p className="mute sm">{s.color.label} · {s.finishes[0]} · {s.finishes.length} {s.finishes.length === 1 ? 'finish' : 'finishes'}</p>
        <div className="stone__uses">
          {s.uses.map((u) => <span key={u.slug} title={u.label}><UseIcon slug={u.slug} /></span>)}
        </div>
        <div className="stone__act">
          <Link className="btn btn--line btn--sm" to={`/stones/${s.slug}`}>View details</Link>
          <label className="check">
            <input type="checkbox" checked={has(s.slug)} disabled={!has(s.slug) && full} onChange={() => toggle(s.slug)} />
            Compare
          </label>
        </div>
      </div>
    </article>
  );
}

export function SplitView({ left, right, leftLabel, rightLabel, hint }: { left: ReactNode; right: ReactNode; leftLabel?: string; rightLabel?: string; hint?: boolean }) {
  const [pos, setPos] = useState(50);
  const [anim, setAnim] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef(false);
  const move = (x: number) => {
    const r = ref.current!.getBoundingClientRect();
    setPos(Math.min(96, Math.max(4, ((x - r.left) / r.width) * 100)));
  };
  useEffect(() => {
    if (!hint || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setAnim(true);
    const t = [setTimeout(() => setPos(64), 500), setTimeout(() => setPos(40), 1200), setTimeout(() => setPos(50), 1900), setTimeout(() => setAnim(false), 2600)];
    return () => t.forEach(clearTimeout);
  }, [hint]);
  return (
    <div
      className={`split ${anim ? 'split--anim' : ''}`}
      ref={ref}
      onPointerDown={(e) => { drag.current = true; setAnim(false); e.currentTarget.setPointerCapture(e.pointerId); move(e.clientX); }}
      onPointerMove={(e) => drag.current && move(e.clientX)}
      onPointerUp={() => (drag.current = false)}
      onPointerCancel={() => (drag.current = false)}
    >
      <div className="split__layer">{right}</div>
      <div className="split__layer split__top" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>{left}</div>
      {leftLabel && <span className="tag split__l">{leftLabel}</span>}
      {rightLabel && <span className="tag split__r">{rightLabel}</span>}
      <div className="split__bar" style={{ left: `${pos}%` }}>
        <button
          type="button" className="split__handle" role="slider" aria-label="Drag to compare the two stones"
          aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pos)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft') setPos((p) => Math.max(4, p - 4));
            if (e.key === 'ArrowRight') setPos((p) => Math.min(96, p + 4));
          }}
        >
          <ChevronsLeftRight size={18} />
        </button>
      </div>
    </div>
  );
}

export function PageHero({ title, sub, img, children }: { title: string; sub?: string; img?: string; children?: ReactNode }) {
  return (
    <section className="phero">
      {img && <img className="phero__img" src={img} alt="" />}
      <div className="wrap phero__in">
        <h1>{title}</h1>
        {sub && <p className="lead">{sub}</p>}
        {children}
      </div>
    </section>
  );
}

export function CtaBand({ title = 'Tell us about your project.', text = 'Share your sizes and we will reply with expert advice and a quotation within one working day.', to = '/contact' }: { title?: string; text?: string; to?: string }) {
  return (
    <section className="cta">
      <img src="/img/cta-band.webp" alt="" loading="lazy" />
      <Reveal className="wrap cta__in">
        <p className="cta__kick">Have a project in mind?</p>
        <h2>{title}</h2>
        <p>{text}</p>
        <div className="row row--center">
          <Link className="btn btn--red" to={to}>Get my price <ArrowRight size={18} /></Link>
          <a className="btn btn--white" href={wa(WA_HELLO)} target="_blank" rel="noopener noreferrer"><span className="wa"><WhatsAppIcon /></span> Chat on WhatsApp</a>
        </div>
      </Reveal>
    </section>
  );
}

export function SectionHead({ title, sub, link, linkText }: { title: string; sub?: string; link?: string; linkText?: string }) {
  return (
    <div className="shead">
      <div>
        <h2>{title}</h2>
        {sub && <p className="mute">{sub}</p>}
      </div>
      {link && <Link className="tlink" to={link}>{linkText} <ArrowRight size={16} /></Link>}
    </div>
  );
}
